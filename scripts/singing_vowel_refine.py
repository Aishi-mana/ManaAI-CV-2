"""Conservative, note-local vowel shaping for exported Mousey score vocals."""
import numpy as np
from scipy.signal import resample_poly
from singing_phones import RATE, VOWELS, IDS, Sound, LABELS
from singing_score import vowel_hits, vowel_context, protected_vowels

def variations(x,sr,center):
    # Window only the vowel nucleus and preserve onset, release and note timing.
    t=np.arange(len(x))/sr
    radius=min(.18,len(x)/sr*.39)
    envelope=np.sin(np.pi/2*np.clip((radius-abs(t-center))/(radius*.43),0,1))**2
    envelope*=np.clip(np.minimum(t,t[-1]-t)/.035,0,1)**2
    if not envelope.any():return
    spec=np.fft.rfft(x)
    freq=np.fft.rfftfreq(len(x),1/sr)
    for db in (3,5,7):
        for hz in (450,650,900,1200,1500,1850,2200,2500):
            curve=np.exp(-.5*((freq-hz)/max(145,hz*.125))**2)
            for sign in (-1,1):
                y=np.fft.irfft(spec*10**(curve*db*sign/20),len(x))
                gain=np.linalg.norm(x*envelope)/max(1.e-8,np.linalg.norm(y*envelope))
                if not .68<gain<1.45:continue
                out=x+envelope*(gain*y-x)
                if abs(out).max()>.965 or np.linalg.norm(out-x)>.32*np.linalg.norm(x):continue
                yield (hz,sign*db),np.rint(out*32768)/32768

def listen(model,device,signals,shift=False):
    import torch
    for a in range(0,len(signals),4):
        batch=np.stack(signals[a:a+4])
        if shift:batch=np.pad(batch,((0,0),(2080,1920)))
        with torch.inference_mode():
            wave=torch.as_tensor(batch,dtype=torch.float32,device=device)
            wave=(wave-wave.mean(1,keepdim=True))/wave.std(1,keepdim=True).clamp_min(1e-5)
            scores=model(wave).logits.softmax(-1).cpu().numpy()
        for row in scores:
            labels=row.argmax(1)
            events=[]
            for start,end in zip(np.r_[0,np.flatnonzero(np.diff(labels))+1],np.r_[np.flatnonzero(np.diff(labels))+1,len(labels)]):
                k=int(labels[start])
                if k in IDS.values():
                    frame=int(start+np.argmax(row[start:end,k]))
                    events.append(Sound(k,frame-(6.5 if shift else 0),float(row[frame,k])))
            yield events

def refine(x,sr,line,row,diction,model,device,bank=None):
    text,notes,goals,_=line
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    def evidence(audio):
        down=resample_poly(audio, RATE,sr)
        heard=next(listen(model,device,[down]))
        alt=next(listen(model,device,[down],True))
        hits=vowel_hits(heard,goals,beats,edges)
        decisions=vowel_context(text,diction,notes,beats,edges,hits,heard,lambda:alt)
        return hits|protected_vowels(decisions),heard,alt
    def confirmed(seq,j):
        return max([m.confidence for m in seq if m.label==goals[j] and edges[j]<=m.frame/50<edges[j+1] and abs(m.frame/50-beats[j])<.17] or [0])
    result=x.copy()
    changes=[]
    protected={m['syllable'] for m in row.get('textureReview',{}).get('listener',[])}
    for number in row['uncertainSyllables']:
        if number in protected:continue
        j=number-1
        valid,heard,alt=evidence(result)
        if j in valid:continue
        peaks=[m for m in heard if m.label in VOWELS and edges[j]<=m.frame/50<edges[j+1]]
        center=min(peaks,key=lambda m:abs(m.frame/50-beats[j])).frame/50 if peaks else beats[j]
        a,b=np.rint(edges[j:j+2]*sr).astype(int)
        trials=[];signals=[]
        pitch=notes[j][0]
        units=[]
        for (label,source),sounds in (bank or {}).items():
            if label!=LABELS[goals[j]] or abs(source-pitch)>2:continue
            if source==pitch:units.extend(sounds)
            else:
                from scipy.signal import resample
                units.extend(resample(sounds,round(sounds.shape[1]*2**((source-pitch)/12)),axis=1))
        for key,patch in (blends(result[a:b],sr,center-edges[j],units) if len(units) else variations(result[a:b],sr,center-edges[j])):
            y=result.copy();y[a:b]=patch
            trials.append((key,patch))
            signals.append(resample_poly(y,RATE,sr))
        options=[]
        for idx,seq in enumerate(listen(model,device,signals)):
            score=confirmed(seq,j)
            if score>=.55:options.append((idx,score))
        ranked=[]
        for (idx,score),seq in zip(options,listen(model,device,[signals[k] for k,_ in options],True)):
            hz,db=trials[idx][0]
            conf=min(score,confirmed(seq,j))
            if conf>=.5:ranked.append((min(conf,.85)-.065*abs(db),idx))
        for _,idx in sorted(ranked,reverse=True):
            key,patch=trials[idx]
            y=result.copy();y[a:b]=patch
            new,seq,seq2=evidence(y)
            if (valid|{j})<=new and all(confirmed(seq2,k)>=.5 for k,_ in changes):
                changes.append((j,key));result=y;break
        print(number,LABELS[goals[j]],len(options),len(ranked),changes,flush=True)
    return result,changes
def blends(x,sr,center,units):
    from scipy.signal import correlate
    t=np.arange(len(x))/sr
    for radius in (.088,.129,.062):
        span=min(radius,.46*len(x)/sr)
        env=np.sin(np.pi/2*np.clip((span-abs(t-center))/(span*.43),0,1))**2
        env*=np.sin(np.pi/2*np.clip(np.minimum(t,t[-1]-t)/.035,0,1))**2
        ids=np.flatnonzero(env>0)
        if not len(ids):continue
        a,b=ids[0],ids[-1]+1
        for k,sample in enumerate(units):
            if len(sample)<b-a+240:continue
            est=round(len(sample)/2+a-center*sr)
            low=max(est-820,0); high=min(len(sample),est+b-a+820)
            if high-low<=b-a:continue
            ref=x[a:b]; w=env[a:b]
            v=sample[low:high].astype(float)
            energy=np.maximum(correlate(v*v,w*w,mode='valid'),1e-9)
            similarity=correlate(v,ref*w*w,mode='valid')/np.sqrt(energy*max(1e-9,np.sum((ref*w)**2)))
            pos=int(similarity.argmax())
            if similarity[pos]<.15:continue
            donor=v[pos:pos+b-a]
            scale=np.linalg.norm(w*ref)/np.sqrt(energy[pos])
            if not .18<=scale<=5:continue
            y=x.copy()
            y[a:b]=ref+w*(scale*donor-ref)
            if np.max(abs(y))>.97:continue
            yield (k,round(float(np.linalg.norm(y-x)/np.linalg.norm(x))*10,2)),np.rint(y*32768)/32768

