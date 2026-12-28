"""Generate replacement phrases only from the existing lyric and note score."""
import json,sys,shutil
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from svs_pilot import ROOT,bank,sing,RATE,allocate
from singing_quality import Diction

base=ROOT/'work/practice-e2e'
folder=base/'svs-pilot/whole'
tmp=folder/'fresh'
tmp.mkdir(exist_ok=True)
def guard():
    if shutil.disk_usage(tmp).free<20*1024**3+8*1024**2:
        raise RuntimeError('20 GiB safeguard')
    if sum(f.stat().st_size for f in tmp.glob('*.wav'))>12*1024**2:
        raise RuntimeError('Local trial budget')
def score(song,index):
    return json.loads((base/song/'report.json').read_text())['phraseScore'][index]
specs={'now':('independent_song',2,0,3,'now it ends'),
       'warm':('artist',2,-3,None,'second warm'),
       'kettle':('artist',0,0,5,'Kettle clicks in the')}
def guide(tags):
    d=Diction(ROOT)
    with bank() as z:
        for tag in tags:
            guard()
            name,shift=tag.split('-')
            song,i,start,end,text=specs[name]
            line=score(song,i)
            notes=line['notes'][start:end]
            phrase=dict(line,lyrics=text,notes=[[n-int(shift),ms] for n,ms in notes])
            kwargs={'compact':True}
            if name=='now':
                kwargs=dict(separate=True,articulation=('n aw SP ih t SP eh n d z'.split(),allocate([7,33,5,19,7,4,24,9,5,6],round(sum(ms for n,ms in notes)*RATE/512000)).tolist()))
            if name=='warm':
                kwargs=dict(articulation=('s eh k ah n d w ao r m'.split(),allocate([10,32,6,6,5,4,7,18,10,13],round(sum(ms for n,ms in notes)*RATE/512000)).tolist()))
            if name=='now' and shift!='7':
                kwargs=dict(separate=True,articulation=('n aw SP ih t SP eh n d z'.split(),allocate([9,25,8,15,6,7,27,11,5,6],round(sum(ms for n,ms in notes)*RATE/512000)).tolist()))
            if name=='warm' and shift!='7':
                kwargs=dict(articulation=('s eh k ah n d w ao r m'.split(),allocate([10,32,6,6,5,4,10,15,14,10],round(sum(ms for n,ms in notes)*RATE/512000)).tolist()))
            lexicon=d.dictionary.copy()
            if name=='now' and shift in ('9','10','5'):
                vowel='AA' if shift=='10' else 'AW'
                lexicon['now']=('N',vowel,'W')
                kwargs=dict(articulation=(['n',vowel.lower()]+['w','ih','t','eh','n','d','z'],[9,27,11,18,9,23,9,5,9]))
            y=sing(z,phrase,lexicon,english=True,merge=False,**kwargs)
            y*=min(.9/max(abs(y)),.1/np.std(y))
            sf.write(tmp/f'{tag}-guide.wav',y,RATE)
            print(tag,shutil.disk_usage(tmp).free/1024**3)

def convert(tags):
    import torch
    from trained_voice import TrainedVoice
    c=TrainedVoice(ROOT,'mousey-trained-v2')
    for tag in tags:
        guard()
        a,s=sf.read(tmp/f'{tag}-guide.wav',dtype='float32')
        with torch.inference_mode():
            torch.manual_seed(42)
            y=c.render(resample_poly(a,16000,s),int(tag.split('-')[1]),c.settings('gentle'))
        n=round(len(a)*c.sample_rate/s)
        y=np.pad(y[:n],(0,max(0,n-len(y))))
        if np.std(y)<.001 or not np.isfinite(y).all():
            raise ValueError(tag)
        y*=min(.93/max(abs(y)),.1/np.std(y))
        sf.write(tmp/f'{tag}.wav',y,c.sample_rate)
        print(tag,shutil.disk_usage(tmp).free/1024**3)

if __name__=='__main__':
    guard()
    {'guide':guide,'convert':convert}[sys.argv[1]](sys.argv[2:])
