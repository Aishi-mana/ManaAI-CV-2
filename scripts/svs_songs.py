"""Whole-score local English pilot. No external models or earlier score recordings."""
import json, shutil, sys, re
from pathlib import Path
import numpy as np
import soundfile as sf
from svs_content import render, out, check
from svs_pilot import bank, sing, RATE

dest=out/'whole'
dest.mkdir(exist_ok=True)
reserve=20
songs={'independent_song':'Together','artist':'Empty-Kitchen'}
scores={n:json.loads((out.parent/n/'report.json').read_text())['phraseScore'] for n in songs}

def guard():
    free=shutil.disk_usage(dest).free
    if free < reserve*1024**3+2**21 or sum(p.stat().st_size for p in dest.glob('*.wav'))>28*1024**2:
        raise RuntimeError(f'Stop before next phrase. Free space {free/1024**3:.3f} GiB')

def plan():
    for song,lines in scores.items():
        seen={}
        for i,line in enumerate(lines):
            key=json.dumps({k:v for k,v in line.items() if k!='reprise'},sort_keys=True)
            name=seen.setdefault(key,f'{song}-{i}')
            yield song,name,line

def jobs():
    return {name:line for _,name,line in plan()}

def passed(name):
    for path in dest.glob(name+'-cv*.json'):
        data=json.loads(path.read_text())
        if data['words']==data['target'] and data['similarity']>=.60:
            return True
    return False

def prepare(tags):
    from singing_quality import Diction
    d=Diction(check.root)
    with bank() as z:
        for name,line in jobs().items():
            if name.endswith('-0') or passed(name):
                continue
            meta=dest/f'{name}-auto.json'
            for tag in ['auto']+tags:
                if tag.startswith('dic') and name.endswith('-1'):
                    continue
                guard()
                path=dest/f'{name}-{tag}.wav'
                if path.exists():
                    continue
                timing=[]
                score=line
                kwargs={'compact':True}
                if tag!='auto':
                    timing0=json.loads(meta.read_text())['timing']
                    score=dict(line,notes=[[n-int(tag[3:]),ms] for n,ms in line['notes']])
                    if tag.startswith('sep'):
                        kwargs={'separate':True,'compact':True}
                    if tag.startswith('dic'):
                        from svs_pilot import allocate
                        phones=[p.split('/')[-1] for p,n in timing0]
                        counts=[n for p,n in timing0]
                        weights=[max(n,13) if p in ('m','r','w','n') else n for p,n in zip(phones,counts)]
                        if phones[1]=='aw':
                            weights[1]=25
                            weights[2]=30
                        if phones[-2:]==['r','m']:
                            weights[-3:]=[17,13,16]
                        kwargs={'articulation':(phones,allocate(weights,sum(counts)).tolist())}
                    if tag.startswith('ext'):
                        score=dict(line,notes=[[n-int(tag[3:]),round(ms*1.35)] for n,ms in line['notes']])
                        kwargs={'compact':False}
                    if tag.startswith('cap'):
                        kwargs={'compact':False}
                    if tag.startswith('low'):
                        kwargs={'articulation':([p.split('/')[-1] for p,n in timing0],[n for p,n in timing0])}
                a=sing(z,score,d.dictionary,english=True,merge=False,timing=timing,**kwargs)
                a*=min(.9/max(abs(a)),.1/np.std(a))
                if tag=='auto':
                    meta.write_text(json.dumps(dict(lyrics=line['lyrics'],timing=timing)))
                elif tag.startswith(('cap','ext','dic','sep')):
                    if tag.startswith('sep'):
                        merged=[]
                        for phone,count in timing:
                            if phone=='SP':
                                merged[-1]=(merged[-1][0],merged[-1][1]+count)
                            else:
                                merged.append((phone,count))
                        timing=merged
                    if [p for p,n in timing]!=[p for p,n in timing0]:
                        raise ValueError('Phone mismatch')
                    path.with_suffix('.json').write_text(json.dumps([n for p,n in timing]))
                guard()
                sf.write(path,a,RATE)
                print(name,tag,round(shutil.disk_usage(dest).free/1024**3,3))

def convert(tags):
    from trained_voice import TrainedVoice
    c=TrainedVoice(check.root,'mousey-trained-v2')
    for name in jobs():
        if name.endswith('-0') or passed(name):
            continue
        for tag in tags:
            if tag.startswith('dic') and name.endswith('-1'):
                continue
            if not (dest/f'{name}-cv{tag}.wav').exists():
                render([tag],phrases=[name],directory=dest,check_space=guard,converter=c)

def review():
    from scipy.signal import resample_poly
    from singing_quality import Diction
    from singing_review import Encoder
    d,enc=Diction(check.root),Encoder(check.root)
    refs=np.array(json.loads((check.root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
    for name,line in jobs().items():
        if passed(name):
            continue
        if name.endswith('-0'):
            tag='low7' if name.startswith('independent_song') else 'mix16'
            paths=[out/f'{name}-cv{tag}.wav']
        else:
            paths=sorted(dest.glob(name+'-cv*.wav'))
        for path in paths:
            report=dest/(path.stem+'.json')
            if report.exists() and report.stat().st_mtime>path.stat().st_mtime:
                continue
            guard()
            y,r=sf.read(path)
            x=resample_poly(y,16000,r)
            words=[w for _,w in d.transcribe(x)]
            sim=float(np.mean(refs@enc(x)))
            target=re.findall("[a-z]+(?:'[a-z]+)?",line['lyrics'].lower())
            report.write_text(json.dumps(dict(words=words,target=target,similarity=sim)))
            print(path.stem,round(sim,3),words)



def distance(a,b):
    row=list(range(len(b)+1))
    for i,x in enumerate(a):
        nxt=[i+1]
        for j,y in enumerate(b):
            nxt.append(min(nxt[-1]+1,row[j+1]+1,row[j]+(x!=y)))
        row=nxt
    return row[-1]

def assemble():
    from singing_quality import Diction
    from scipy.signal import resample_poly
    d=Diction(check.root)
    for song,title in songs.items():
        pieces=[]
        report=[]
        for key,name,line in plan():
            if song!=key:
                continue
            guard()
            options=[]
            for file in dest.glob(name+'-cv*.json'):
                info=json.loads(file.read_text())
                sim=info['similarity']
                options.append((sim<.60,distance(info['words'],info['target']),-sim,file))
            _,_,neg,file=min(options)
            path=(out if name.endswith('-0') else dest)/file.with_suffix('.wav').name
            sim=-neg
            words=json.loads(file.read_text())['words']
            y,r=sf.read(path)
            if r!=40000 or len(y)!=40*sum(ms for _,ms in line['notes']) or not np.isfinite(y).all():
                raise ValueError(path)
            fade=np.sin(np.linspace(0,np.pi/2,240))**2
            y[:240]*=fade
            y[-240:]*=fade[::-1]
            if pieces:
                pieces.append(np.zeros(9600))
            pieces.append(y)
            report.append(dict(file=path.name,lyrics=line['lyrics'],heard=words,similarity=sim))
        path=dest/(title+'.wav')
        guard()
        sf.write(path,np.concatenate(pieces),40000)
        audio,r=sf.read(path)
        heard=[w for _,w in d.transcribe(resample_poly(audio,16000,r))]
        print(title,len(audio)/r,max(abs(audio)),heard)
        path.with_suffix('.json').write_text(json.dumps(dict(lines=report,whole=heard),indent=2))


def run():
    import subprocess
    def stage(*args):
        guard()
        subprocess.run([sys.executable,'-B','-u',__file__,*args],check=True)
    for tag in ('low7','low12','cap7','ext9','sep8','dic5','dic9'):
        if all(passed(n) for n in jobs()):
            break
        pending=[n for n in jobs() if not n.endswith('-0') and not passed(n)
                 and not (tag.startswith('dic') and n.endswith('-1'))]
        if all((dest/f'{n}-cv{tag}.json').exists() for n in pending):
            continue
        stage('guide',tag)
        stage('convert',tag)
        stage('review')
    stage('assemble')
    for song,title in songs.items():
        guard()
        subprocess.run([sys.executable,'-B','-u',str(Path(__file__).with_name('svs_word_repair.py')),
                        str(out.parent/song/'report.json'),str(dest/(title+'.wav'))],check=True)

if __name__=='__main__':
    guard()
    stage,*tags=sys.argv[1:]
    if any(not re.fullmatch(r'(low|cap|ext|dic|sep)([1-9]|1[0-2])',x) for x in tags):
        raise ValueError('Unknown guide setting')
    if stage=='guide':
        prepare(tags)
    elif stage=='convert':
        convert(tags)
    elif stage=='review':
        review()
    elif stage=='assemble':
        assemble()
    elif stage=='run':
        run()
    else:
        raise ValueError(stage)
