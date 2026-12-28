"""Local Japanese cover previews. No network or external uploads."""
import json, re, subprocess, sys
from pathlib import Path
from math import gcd
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from singing_ja_voice import morae


def transcribe(root, x, temp):
    base = root/'data/whisper'
    prefix = temp/'reading'
    sf.write(temp/'vocal.wav', x, 16000)
    subprocess.run([str(base/'runtime/Release/whisper-cli.exe'), '-m',str(base/'ggml-small-q5_1.bin'),
                    '-l','ja','-ng','-t','4','-oj','-of',str(prefix),'-f',str(temp/'vocal.wav')],
                   check=True,timeout=180,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    rows=json.loads(prefix.with_suffix('.json').read_text(encoding='utf8'))['transcription']
    return ' '.join(row['text'].strip() for row in rows if not row['text'].strip().startswith(('(','[','（','【')))


def reading(root,text):
    sys.path.insert(0,str(root/'data/ja-cover-packages'))
    try:
        from pykakasi import kakasi
    finally:
        sys.path.pop(0)
    pieces=kakasi().convert(text)
    kana=''.join({'は':'わ','へ':'え'}.get(t['orig'],t['hira']) if t['orig'] in ('は','へ') and i else t['hira']
                 for i,t in enumerate(pieces))
    kana=re.sub(r'[\s「」『』、。,.!?…♪〜・]+','',kana)
    return re.sub(r'(?<=.)は$', 'わ', kana)


def phrases(x, count):
    rms=np.std(x[:len(x)//160*160].reshape(-1,160),axis=1)
    active=np.flatnonzero(rms>max(.0005,np.percentile(rms,95)*.055))
    if len(active)<45:
        raise ValueError('No clear lead vocal in this section.')
    a=max(0,int(active[0])-3)
    b=min(len(rms),int(active[-1])+4)
    if count==1:
        return [(a,b)]
    gaps=[(int(u+1),int(v)) for u,v in zip(active,active[1:]) if v-u>=15]
    cuts=sorted(sorted(gaps,key=lambda p:p[1]-p[0],reverse=True)[:count-1])
    if len(cuts)!=count-1:
        raise ValueError('Use a single line of kana for a continuous vocal.')
    return list(zip([a]+[v-2 for _,v in cuts],[u+2 for u,_ in cuts]+[b]))


def perform(job,root,folder,source,backing,temp):
    from singing_learn import align
    from singing_backing import render_cover
    from singing_score import render_score
    if not job.get('previewOnly') or not backing:
        raise ValueError('Japanese cover previews require an instrumental.')
    audio,sr=sf.read(source,dtype='float32',always_2d=True)
    div=gcd(sr,16000)
    x=resample_poly(audio.mean(1),16000//div,sr//div)
    if not np.isfinite(x).all() or np.std(x)<.001:
        raise ValueError('No usable vocal.')
    manual=job.get('kana','').strip()
    text=manual or transcribe(root,x,temp)
    kana=[s.strip() for s in manual.splitlines() if s.strip()] if manual else [reading(root,text)]
    (folder/'reading.txt').write_text('\n'.join(kana),encoding='utf8')
    score=[]
    starts=[]
    for row,(a,b) in zip(kana,phrases(x,len(kana))):
        units=morae(row)
        if not 2<=len(units)<=60 or not 120<=b-a<=1200:
            raise ValueError('Use a shorter vocal excerpt or correct reading.txt.')
        notes=align(x[a*160:b*160],[],None,japanese_units=units)
        for i,(pitch,ms) in enumerate(notes):
            if units[i]=='SP':
                notes[i][0]=notes[max(0,i-1)][0]
        starts.append(a*10)
        score.append(dict(lyrics=row,notes=notes,mood='bright' if np.median([t for _,t in notes])<300 else 'warm'))
    pitches=[n for line in score for n,_ in line['notes']]
    shifts=[s for s in (0,12,-12,24,-24) if min(pitches)+s>=50 and max(pitches)+s<=79]
    if not shifts:
        raise ValueError('Vocal pitch range exceeds CHiAKi range. Try a clearer section.')
    shift=min(shifts,key=lambda s:abs(np.median(pitches)+s-66))
    for line in score:
        for note in line['notes']:
            note[0]+=shift
    learned=dict(phraseScore=score,lineStartsMs=starts,transpose=shift,transcript=text)
    (folder/'alignment.json').write_text(json.dumps(learned,ensure_ascii=False,indent=2),encoding='utf8')
    if job.get('alignmentOnly'):
        return dict(learned,exportVerified=False)
    prepared={**job,**learned,'coverBacking':str(backing)}
    prepared.pop('source',None)
    result=render_cover(prepared,render_score)
    return {**learned,**result}
