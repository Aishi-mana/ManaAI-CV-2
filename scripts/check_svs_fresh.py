from svs_fresh import *
import re

def hear(d,y):
    return [w for _,w in d.transcribe(resample_poly(y,16000,40000))]

def candidate(title,tags):
    y,s=sf.read(folder/(title+'.wav'))
    if s!=40000: raise ValueError(s)
    regions=[]
    for tag in tags:
        key=tag.split('-')[0]
        song,i,start,end,_=specs[key]
        line=score(song,i)
        offset=sum(sum(ms for _,ms in score(song,j)['notes'])+240 for j in range(i))
        a,s=sf.read(tmp/(tag+'.wav'))
        if key=='warm':
            start=-1
            a=a[-40*line['notes'][-1][1]:]
        lo=40*(offset+sum(ms for _,ms in line['notes'][:start]))
        hi=lo+len(a)
        ref=y[lo:hi]
        a*=np.clip(np.std(ref)/max(.001,np.std(a)),.6,1.3)
        w=np.ones(len(a))
        ramp=np.sin(np.linspace(0,np.pi/2,1200))**2
        if lo: w[:1200]=ramp
        w[-1200:]=ramp[::-1]
        ref+=w*(a-ref)
        regions.append((lo,hi))
    if max(abs(y))>=.97 or not np.isfinite(y).all():raise ValueError(title)
    return np.round(y*32768)/32768,regions

def blend(title,tags,boundary):
    y,spans=candidate(title,tags)
    x,s=sf.read(folder/(title+'.wav'))
    for index,(i,j) in enumerate(spans):
        if tags[index].startswith('warm'):
            k=j-6400
            y[i:k]=x[i:k]
            w=np.linspace(0,1,1600)
            y[k:k+1600]=w*y[k:k+1600]+(1-w)*x[k:k+1600]
        elif boundary:
            k=i+round(boundary*40000)
            y[k:j]=x[k:j]
            w=np.linspace(1,0,1600)
            y[k-1600:k]=w*y[k-1600:k]+(1-w)*x[k-1600:k]
    return np.round(y*32768)/32768

def select(title):
    d=Diction(ROOT)
    song='artist' if title=='Empty-Kitchen' else 'independent_song'
    target=re.findall("[a-z]+(?:'[a-z]+)?",' '.join(score(song,i)['lyrics'] for i in range(4)).lower())
    candidates=[(['kettle-7','warm-7'],b) for b in (.49,.55,.70,0)] if song=='artist' else [([tag],b) for b in (.85,0,.52) for tag in ('now-9','now-10','now-7','now-12')]
    for tags,b in candidates:
        guard()
        y=blend(title,tags,b)
        words=hear(d,y)
        print(title,tags,b,words)
        release=False
        if song!='artist' and 'aye' in words and 'now it ends where it starts' in ' '.join(words):
            trial=y.copy()
            for end in (len(y)-40*(sum(ms for _,ms in score(song,2)['notes'])+480+sum(ms for _,ms in score(song,3)['notes'])),len(y)):
                k=end-8000
                trial[k-4800:k]*=np.cos(np.linspace(0,np.pi/2,4800))**2
                trial[k:end]=0
            trial=np.round(trial*32768)/32768
            if hear(d,trial)==target:
                y,words,release=trial,target,True
        ok=words==target
        if ok:
            from singing_review import Encoder
            import torch
            torch.set_num_threads(4)
            enc=Encoder(ROOT)
            refs=np.array(json.loads((ROOT/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
            sims=[float(np.mean(refs@enc(resample_poly(z,16000,40000)))) for z in (sf.read(folder/(title+'.wav'))[0],y)]
            if not np.isfinite(sims).all() or sims[1]<max(.60,sims[0]-.03):
                continue
            path=tmp/(title+'.wav')
            sf.write(path,y,40000,subtype='PCM_16')
            assert np.array_equal(y,sf.read(path)[0])
            path.with_suffix('.json').write_text(json.dumps(dict(tags=tags,similarity=sims,shortRelease=release,boundary=b,words=words,target=target,exact=words==target),indent=2))
            return
    raise RuntimeError('No passing candidate')

if __name__=='__main__':
    for title in sys.argv[1:]:
        select(title)
