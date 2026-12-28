"""Conservative local edits of score-aligned saved Mousey v2 vocals."""
import argparse
import json
from pathlib import Path
import shutil
import numpy as np
import soundfile as sf
from scipy.signal import iirpeak, filtfilt, resample_poly, welch
from singing_score import texture_review, texture_improved

ROOT=Path(__file__).resolve().parents[1]


def candidates(x,sr,flag):
    # Keep note attacks and releases intact. Apply a smooth change inside the vowel.
    u=np.arange(len(x))/len(x)
    window=np.sin(np.clip(np.minimum(u-.13,.84-u)/.14,0,1)*np.pi/2)**2
    if flag['ring']>flag['rigid']:
        f,p=welch(x*window,sr,nperseg=round(.065*sr))
        region=np.flatnonzero((f>=2700)&(f<4800))
        center=f[region[p[region].argmax()]]
        band=filtfilt(*iirpeak(center,9,fs=sr),x)
        for amount in (1.5,2.5,3.5):
            yield x-window*band*(1-10**(-amount/20)),dict(peakHz=round(center),cutDb=amount)
    else:
        # Follow the existing energy contour without adding periodic pitch changes.
        power=np.array([np.mean(chunk**2) for chunk in np.array_split(x,10)])
        sign=1 if power[2:5].mean()>power[5:8].mean() else -1
        curve=sign*np.cos(np.pi*np.clip((u-.23)/.48,0,1))*window
        for amount in (.8,1.2,1.6,2.0):
            yield x*10**(curve*amount/20),dict(contourDb=amount)


def repair(x,sr,notes,protected=()):
    measured=set()
    flags=texture_review(x,sr,notes,range(len(notes)),measured)
    edges=np.rint(np.cumsum([0]+[ms for _,ms in notes])*sr/1000).astype(int)
    y=x.copy()
    changes=[]
    for i,flag in flags.items():
        lo,hi=edges[i:i+2]
        if any(lo<end and hi>start for start,end in protected):
            continue
        for sample,setting in candidates(x[lo:hi],sr,flag):
            trial=np.round(sample*32768)/32768
            if not np.isfinite(trial).all() or max(abs(trial))>=.95:
                continue
            if abs(20*np.log10(np.std(trial)/np.std(x[lo:hi])))>.8:
                continue
            valid=set()
            after=texture_review(trial,sr,[notes[i]],{0},valid)
            if not texture_improved({0:flag},after,valid):
                continue
            y[lo:hi]=trial
            changes.append(dict(note=i+1,range=[int(lo),int(hi)],before=flag,
                                remainingFlag=after.get(0),setting=setting))
            break
    return y,changes,len(measured),len(flags)


def inspect(report,vocal,gap=240,protected=()):
    lines=json.loads(report.read_text(encoding='utf-8-sig'))['phraseScore']
    info=sf.info(vocal)
    if info.channels!=1 or info.samplerate!=40000 or info.subtype!='PCM_16' or gap<0:
        raise ValueError('Expected mono 40 kHz PCM16 with nonnegative pause')
    expected=sum(ms for line in lines for _,ms in line['notes'])+gap*(len(lines)-1)
    if not lines or info.frames!=40*expected:
        raise ValueError('Score alignment mismatch')
    x,sr=sf.read(vocal)
    y=x.copy()
    offset=0
    audit=[]
    for line in lines:
        end=offset+40*sum(ms for _,ms in line['notes'])
        keep=[(a-offset,b-offset) for a,b in protected]
        z,changes,measured,flags=repair(x[offset:end],sr,line['notes'],keep)
        y[offset:end]=z
        audit.append(dict(lyrics=line['lyrics'],start=offset,end=end,measured=measured,flags=flags,changes=changes))
        offset=end+40*gap
    return x,y,audit

def space(folder):
    # This pass never loads a generator or writes model caches.
    if shutil.disk_usage(folder).free<6*1024**3+16*1024**2:
        raise RuntimeError('Low space. Pausing local preview checks.')


def run(paths,report=None,protected=()):
    from singing_quality import Diction
    from singing_review import Encoder
    import torch
    torch.set_num_threads(4)
    space(ROOT)
    d=Diction(ROOT)
    enc=Encoder(ROOT)
    refs=np.array(json.loads((ROOT/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
    def check(samples):
        space(ROOT)
        down=resample_poly(samples,16000,40000)
        return float(np.mean(refs@enc(down))),[w for _,w in d.transcribe(down)]
    for path in paths:
        space(path.parent)
        x,y,rows=inspect(report or path.parent/'report.json',path,protected=protected)
        for row in rows:
            if not row['changes']:
                continue
            a,b=row['start'],row['end']
            old,words=check(x[a:b])
            new,heard=check(y[a:b])
            ok=bool(words and words==heard and np.isfinite([old,new]).all() and new>=max(.60,old-.01))
            row.update(accepted=ok,identity=[old,new],transcripts=[words,heard])
            if not ok:
                y[a:b]=x[a:b]
            print(path.parent.name,row)
        space(path.parent)
        output=path.with_name(path.stem+'-realism.wav')
        audit=output.with_suffix('.json')
        if output.is_symlink() or audit.is_symlink():
            raise ValueError('Redirected output')
        changed=not np.array_equal(x,y)
        if changed:
            sf.write(output,y,40000,subtype='PCM_16')
            if not np.array_equal(sf.read(output)[0],y):
                raise RuntimeError('PCM verification failed')
        audit.write_text(json.dumps(dict(source=path.name,preview=output.name if changed else None,phrases=rows),indent=2))
        print(path.parent.name,'preview' if changed else 'unchanged',shutil.disk_usage(ROOT).free/1024**3)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('paths',type=Path,nargs='+')
    parser.add_argument('--report',type=Path,help='Matching score report for a single vocal')
    parser.add_argument('--preserve',type=float,action='append',default=[],help='Protect note at this time in seconds')
    args=parser.parse_args()
    if (args.report or args.preserve) and len(args.paths)!=1:
        parser.error('Use one vocal with a custom report or protected times')
    run(args.paths,args.report,[(round(t*40000),round(t*40000)+1) for t in args.preserve])
