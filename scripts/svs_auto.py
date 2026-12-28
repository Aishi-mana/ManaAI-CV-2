"""English pilot for existing local scores. Run stages separately to release model memory."""
import json, re, shutil, sys
import numpy as np
import soundfile as sf
import check_svs_english as check
from svs_pilot import bank, sing, RATE

out = check.out

def guard():
    if shutil.disk_usage(out).free < 20*1024**3 + 16*1024**2:
        raise RuntimeError('Keep 20 GiB free')

def prepare(names,compact):
    from singing_quality import Diction
    dictionary = Diction(check.root).dictionary
    with bank() as z:
        for name in names:
            guard()
            song, index = name.rsplit('-',1)
            line = json.loads((out.parent/song/'report.json').read_text())['phraseScore'][int(index)]
            timing = []
            g = sing(z,line,dictionary,english=True,merge=False,timing=timing,compact=compact)
            g *= min(.9/max(abs(g)),.1/np.std(g))
            sf.write(out/f'{name}-auto.wav',g,RATE)
            (out/f'{name}-auto.json').write_text(json.dumps(dict(lyrics=line['lyrics'],timing=timing,compact=compact)))
            print(name,line['lyrics'])

def main():
    stage,*names = sys.argv[1:]
    if not names or any(not re.fullmatch(r'[a-z_]+-[0-9]+',n) for n in names):
        raise ValueError('Supply score directory names with zero-based phrase indices')
    guard()
    if stage=='run':
        import subprocess
        pending=names
        for mode in ('standard','guide'):
            for action in (mode,'convert','review'):
                guard()
                subprocess.run([sys.executable,'-B','-u',__file__,action,*pending],check=True)
            pending=[n for n in pending if not json.loads((out/f'{n}-review.json').read_text())['selected']]
            if not pending:
                break
        if pending:
            raise SystemExit('No automatic release for '+', '.join(pending))
    elif stage in ('guide','standard'):
        prepare(names,stage=='guide')
    elif stage=='convert':
        check.names = names
        check.convert('auto','auto-',0,['gentle'])
    elif stage=='review':
        review(names)
    else:
        raise ValueError(stage)

def final_word_start(target, timing, dictionary):
    from singing_score import pronunciation
    phones=pronunciation(target[-1],dictionary)
    tail=timing[-len(phones):]
    if [p.split('/')[-1].upper() for p,_ in tail]!=list(phones):
        return None
    return sum(n for _,n in timing[:-len(phones)])*512/RATE

def review(names):
    from singing_quality import Diction
    from singing_review import Encoder
    from scipy.signal import resample_poly
    from svs_envelope import protect_vowels
    d,enc = Diction(check.root),Encoder(check.root)
    refs = np.array(json.loads((check.root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
    for name in names:
        guard()
        meta=json.loads((out/f'{name}-auto.json').read_text())
        target=re.findall("[a-z]+(?:'[a-z]+)?",meta['lyrics'].lower())
        g,s=sf.read(out/f'{name}-auto.wav')
        y,r=sf.read(out/f'{name}-auto-gentle.wav')
        trials=[]
        def assess(label,a):
            x=resample_poly(a,16000,r)
            words=[w for _,w in d.transcribe(x)]
            sim=float(np.mean(refs@enc(x)))
            trials.append(dict(label=label,words=words,similarity=sim))
            print(name,label,round(sim,4),words)
            return words==target,sim
        exact,base=assess('raw',y)
        chosen='raw' if exact and base>=.60 else None
        best=y
        if not exact:
            last=None
            if len(target)>1 and trials[0]['words'][:-1]==target[:-1]:
                last=final_word_start(target,meta['timing'],d.dictionary)
            settings=[(1.1,3000),(.8,2400),(1.2,2000)]
            if last is not None:
                settings=[(.9,800),(1.1,1500),(.85,0),(1.3,1000)]
            for strength,cut in settings:
                guard()
                a=protect_vowels(g,s,y,r,meta['timing'],strength,cut)
                if last is not None:
                    fade=np.clip((np.arange(len(y))/r-last+.015)/.03,0,1)
                    a=y+(a-y)*np.sin(fade*np.pi/2)**2
                a=np.clip(np.floor(a*32768),-32768,32767)/32768
                ok,sim=assess(('tail-' if last is not None else '')+f'{strength}-{cut}',a)
                if ok and sim>=max(.60,base-.08):
                    chosen,best=trials[-1]['label'],a
                    break
        if chosen:
            sf.write(out/f'{name}-auto-{chosen}.wav',best,r)
        else:
            print('Needs review. Guide:',[w for _,w in d.transcribe(resample_poly(g,16000,s))])
        (out/f'{name}-review.json').write_text(json.dumps(dict(target=target,selected=chosen,trials=trials,compact=meta.get('compact')),indent=2))

if __name__=='__main__':
    main()


