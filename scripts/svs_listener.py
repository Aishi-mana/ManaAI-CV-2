"""Replay Music Studio marks against saved local score vocals, without generation."""
import json
from pathlib import Path
import argparse
import re
import numpy as np
import soundfile as sf
from scipy.ndimage import map_coordinates
from scipy.signal import resample_poly
from singing_score import listener_examples,listener_targets,compile_score,texture_review
from svs_realism import ROOT,space,candidates


def variants(x,sr,issue):
    if issue=='metallic':
        yield from candidates(x,sr,dict(ring=1,rigid=0))
        return
    # Smooth, zero-net-time pitch movement. Leave the start and release untouched.
    t=np.arange(len(x),dtype=float)
    u=np.clip((t/len(x)-.15)/.68,0,1)
    for cents in (5,-5,9,-9,13,-13):
        shift=(2**(cents/1200)-1)*len(x)*.68/np.pi
        positions=t+shift*np.sin(np.pi*u)**2
        y=map_coordinates(x,[positions],order=3,mode='nearest')
        y[(u==0)|(u==1)]=x[(u==0)|(u==1)]
        yield y,dict(motionCents=cents)


def apply_marks(x,sr,notes,marks):
    out=x.copy()
    audit=[]
    edges=np.cumsum([0]+[round(ms*sr/1000) for _,ms in notes])
    for j,issue in marks.items():
        if issue=='natural':
            audit.append(dict(note=j+1,issue=issue,status='protected'))
            continue
        a,b=edges[j:j+2]
        local=x[a:b]
        def evaluate(y,listener):
            measured=set()
            flags=texture_review(y,sr,[notes[j]],{0},measured,listener)
            return flags.get(0,dict(ring=0,rigid=0)) if measured else None
        before=evaluate(local,{0:issue})
        plain=evaluate(local,None)
        key,other=('ring','rigid') if issue=='metallic' else ('rigid','ring')
        record=dict(note=j+1,issue=issue,automatic=plain,before=before,status='no safe change')
        audit.append(record)
        if not before or not plain or before[key]<.08:
            continue
        for y,setting in variants(local,sr,issue):
            y=np.round(y*32768)/32768
            if not np.isfinite(y).all() or max(abs(y))>=.95 or abs(20*np.log10(np.std(y)/np.std(local)))>.8:
                continue
            after=evaluate(y,{0:issue})
            if not after or after[other]>before[other]+.025 or before[key]-after[key]<.08:
                continue
            out[a:b]=y
            record.update(status='candidate',setting=setting,after=after)
            break
    return out,audit


def analyze(folder,feedback,dictionary,job):
    if not re.fullmatch('original-[0-9]+',job):
        raise ValueError('Invalid job')
    path=folder/job
    report=json.loads((path/'result.json').read_text(encoding='utf8'))
    if report['voiceProfile']['profileId']!='mousey-trained-v2':
        raise ValueError('Expected Mousey v2')
    lines=compile_score(report['phraseScore'],dictionary)
    x,sr=sf.read(path/'Mana-score.wav')
    if x.ndim!=1 or sr!=40000:
        raise ValueError('Expected mono 40 kHz')
    examples=listener_examples(ROOT,feedback,dictionary,library=folder)
    y=x.copy()
    start=0
    audit=[]
    for i,line in enumerate(lines):
        text,notes,_,_=line
        marks=listener_targets(examples,line,i)
        direct={e[3]:e[-1] for e in examples if e[0]==job and e[2]==i}
        for j,((pitch,ms),vowel) in enumerate(zip(notes,line[2])):
            repeated={e[-1] for e in examples if e[0]==job and e[1]==text.lower() and e[3]==j
                      and e[4]==vowel and e[5]==pitch and e[6]==ms and e[7]==line[3]}
            if len(repeated)==1:
                marks[j]=next(iter(repeated))
        marks.update(direct)
        end=start+sum(ms for _,ms in notes)*40
        if marks:
            y[start:end],rows=apply_marks(x[start:end],sr,notes,marks)
            for row in rows:
                row['source']='direct' if row['note']-1 in direct else 'learned'
            audit.append(dict(line=i+1,start=start,end=end,items=rows))
        start=end+40*report['scoreReview'][i].get('delivery',{}).get('pauseMs',240)
    if end!=len(x):
        raise ValueError('Mismatched score timing')
    return x,y,audit


def review(folder,feedback,jobs,*,transfer=None):
    import torch
    from singing_quality import Diction
    from singing_review import Encoder
    torch.set_num_threads(4)
    space(ROOT)
    d=Diction(ROOT)
    enc=Encoder(ROOT)
    refs=np.asarray(json.loads((ROOT/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
    def check(samples):
        space(ROOT)
        z=resample_poly(samples,16000,40000)
        return float(np.mean(refs@enc(z))),[w for _,w in d.transcribe(z)]
    dest=ROOT/'work/listener-previews'
    dest.mkdir(exist_ok=True)
    for job in jobs:
        space(ROOT)
        if transfer is None:
            x,y,audit=analyze(folder,feedback,d.dictionary,job)
        else:
            x,y,audit=transfer(job,folder,feedback)
            job=job.name+'-transfer'
        for row in audit:
            a,b=row['start'],row['end']
            if np.array_equal(x[a:b],y[a:b]):
                continue
            old,words=check(x[a:b])
            new,heard=check(y[a:b])
            ok=bool(words and words==heard and np.isfinite([old,new]).all() and new>=max(.60,old-.01))
            if not ok:
                y[a:b]=x[a:b]
            row.update(accepted=ok,similarity=[old,new],beforeWords=words,afterWords=heard)
        print(job,audit)
        space(ROOT)
        path=dest/(job+'.wav')
        log=path.with_suffix('.json')
        if path.is_symlink() or log.is_symlink():
            raise ValueError('Invalid output')
        changed=not np.array_equal(x,y)
        if changed:
            sf.write(path,y,40000,subtype='PCM_16')
            if not np.array_equal(sf.read(path)[0],y):
                raise RuntimeError('Output mismatch')
        log.write_text(json.dumps(dict(job=job,preview=path.name if changed else None,review=audit),indent=2))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('feedback',type=Path)
    parser.add_argument('jobs',nargs='+')
    args=parser.parse_args()
    review(args.folder,json.loads(args.feedback.read_text(encoding='utf-8-sig')),args.jobs)
