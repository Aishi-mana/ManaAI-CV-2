"""Small in-memory articulation changes for disputed score words."""
import numpy as np
from scipy.signal import butter, sosfiltfilt


def articulate(audio, rate, edges, a, b, gain_db, edge_db):
    if not 0<=a<b<len(edges) or not 0<=edges[a]<edges[b]<=len(audio):
        raise ValueError('Invalid word interval')
    y=audio.copy()
    sos=butter(2,1800,fs=rate,btype='highpass',output='sos')
    for start,end in zip(edges[a:b],edges[a+1:b+1]):
        x=audio[start:end]
        t=np.arange(len(x))/rate
        remaining=t[-1]-t
        taper=np.sin(np.minimum(1,np.minimum(t,remaining)/.025)*np.pi/2)**2
        edge=np.exp(-(t/.13)**2)+np.exp(-(remaining/.135)**2)
        high=sosfiltfilt(sos,x)
        enhanced=x*10**(gain_db/20)+high*edge*(10**(edge_db/20)-1)
        y[start:end]=np.rint((x+taper*(enhanced-x))*32768)/32768
    return y


def resolve(audio,rate,parts,gap,target,plain,padded,listen,similarity,spans):
    """Try subtle articulation edits when a correct full transcript is unstable."""
    if plain!=target or padded==target:
        return audio,[]
    changes=[]
    start=index=0
    for words,edges in parts:
        stop=start+int(edges[-1])
        for left,right in spans(target,padded):
            a,b=left-index,right-index
            if a<0 or b>len(words) or a>=b:
                continue
            local=audio[start:stop]
            baseline=similarity(local)
            old=listen(local,0)
            for level,boost in [(-1,3),(0,5),(1.5,3),(2.5,5)]:
                trial=articulate(local,rate,edges,a,b,level,boost)
                if not np.isfinite(trial).all() or max(abs(trial))>=.97:
                    continue
                sim=similarity(trial)
                if not np.isfinite([sim,baseline]).all() or sim<max(.60,baseline-.02):
                    continue
                candidate=audio.copy()
                candidate[start:stop]=trial
                second=listen(candidate,3200)
                if (second!=target or listen(candidate,0)!=target or
                        listen(candidate,5600)!=target or listen(trial,0)!=words):
                    continue
                changes.append(dict(words=words[a:b],samples=[start+int(edges[a]),start+int(edges[b])],
                    settings=dict(levelDb=level,edgeDb=boost),before=baseline,after=sim,
                    isolatedBefore=old,isolatedAfter=words,paddedBefore=padded))
                return candidate,changes
        start,index=stop+gap*rate//1000,index+len(words)
    return audio,changes
