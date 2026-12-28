"""Local same-score repairs. Never overwrite the two source recordings."""
import json,re,sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from singing_quality import Diction

root=Path(__file__).resolve().parents[1]
base=root/'work/practice-e2e'
dest=base/'svs-pilot/whole'
rate=40000
songs={'Together':'independent_song','Empty-Kitchen':'artist'}

def load(title):
    folder=base/songs[title]
    report=json.loads((folder/'report.json').read_text())
    x,s=sf.read(dest/(title+'.wav'))
    a,r=sf.read(folder/'Mana-score.wav')
    if s!=rate or r!=s or a.shape!=x.shape or report['voiceProfile']['profileId']!='mousey-trained-v2':
        raise ValueError('Expected aligned Mousey v2 takes')
    phrases=[]
    start=0
    for line in report['phraseScore']:
        edges=start+np.cumsum([0]+[ms*40 for _,ms in line['notes']])
        phrases.append((edges,re.findall("[a-z]+(?:'[a-z]+)?",line['lyrics'].lower())))
        start=edges[-1]+9600
    if start-9600!=len(x):
        raise ValueError('Unexpected score timing')
    return x,a,phrases

def insert(y,a,start,end):
    # Match local level. Crossfade only at internal note boundaries.
    old=a[start:end]
    gain=np.clip(np.std(y[start:end])/max(np.std(old),1e-6),.55,1.25)
    w=np.ones(len(old))
    fade=np.sin(np.linspace(0,np.pi/2,1800))**2
    if start: w[:len(fade)]=fade
    w[-len(fade):]=fade[::-1]
    y[start:end]+=w*(gain*old-y[start:end])

def edit(title,regions):
    y,a,lines=load(title)
    for i,lo,hi in regions:
        edges=lines[i][0]
        insert(y,a,edges[lo],edges[hi])
    if not np.isfinite(y).all() or max(abs(y))>.95:
        raise ValueError('Invalid audio')
    return y,lines

def hear(d,y):
    return [w for _,w in d.transcribe(resample_poly(y,16000,rate))]

def choices(title):
    # Bounded note ranges for these saved scores, smallest change first.
    if title=='Together':
        for release in (0,320,560,827):
            yield [(2,0,3)],release
    else:
        for end in (2,3,5,7,9):
            yield [(0,0,end),(2,-2,-1)],0

def repair(title,d):
    x,a,lines=load(title)
    target=[word for _,words in lines for word in words]
    for regions,release in choices(title):
        y,_=edit(title,regions)
        spans=[(int(lines[i][0][lo]),int(lines[i][0][hi])) for i,lo,hi in regions]
        if release:
            for i in (1,3):
                end=int(lines[i][0][-1])
                spans.append((end-release*40,end))
                insert(y,a,*spans[-1])
        y=np.round(y*32768)/32768
        if not np.isfinite(y).all() or max(abs(y))>=.95:
            continue
        words=hear(d,y)
        print(title,regions,release,words)
        if words!=target:
            continue
        # Verify the actual PCM, including the unchanged material.
        path=dest/(title+'-repaired.wav')
        sf.write(path,y,rate,subtype='PCM_16')
        saved,s=sf.read(path)
        unchanged=np.ones(len(y),dtype=bool)
        for start,end in spans:
            unchanged[start:end]=False
        if s!=rate or not np.array_equal(saved,y) or not np.array_equal(saved[unchanged],x[unchanged]):
            raise ValueError('Output verification failed')
        report=dict(words=words,source=songs[title],rangesSeconds=[[i/rate,j/rate] for i,j in spans],
                    seconds=len(y)/rate,peak=max(abs(y)),unchanged=float(unchanged.mean()))
        path.with_suffix('.json').write_text(json.dumps(report,indent=2))
        print(report['unchanged'],report['peak'])
        return
    raise ValueError('No exact whole-song match')

if __name__=='__main__':
    d=Diction(root)
    for title in songs:
        repair(title,d)
