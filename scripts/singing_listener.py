"""Local singing artifact detector. Higher votes mean more like a damaged example."""
import json
from functools import lru_cache
from pathlib import Path
import numpy as np


def features(x):
    """Measure short audio discontinuities at 16 kHz, independent of overall gain."""
    x = np.asarray(x,dtype=float)
    if len(x)<1600 or not np.isfinite(x).all() or np.std(x)<.001:
        return None
    x = x/np.std(x)
    frames = np.lib.stride_tricks.sliding_window_view(x,320)[::80]
    bands = abs(np.fft.rfft(frames*np.hanning(320),axis=1))[:,1:]
    energy = np.linalg.norm(bands,axis=1)
    active = energy>np.max(energy)*.06
    spectra = bands/(energy[:,None]+1e-8)
    flux = np.linalg.norm(np.diff(spectra,axis=0),axis=1)[active[1:] & active[:-1]]
    noise = (np.linalg.norm(spectra[:,80:],axis=1))[active]
    micro = x[:len(x)//32*32].reshape(-1,32)
    level = np.sqrt(np.mean(micro**2,axis=1))
    log = 20*np.log10(np.maximum(.01,level))
    jump = abs(np.diff(x))
    curve = abs(np.diff(x,n=2))
    def summary(v):
        return [np.median(v),np.percentile(v,95),np.max(v)] if len(v) else [0.]*3
    result = []
    for v in (flux,noise,abs(np.diff(log)),abs(np.diff(log,n=2)),jump,curve):
        result.extend(summary(v))
    result.extend([np.max(curve)/(np.percentile(curve,99)+1e-6),
                   np.mean((jump<1e-6)&(abs(x[1:])>.1)),np.max(abs(x)),
                   np.mean(level<.005),np.mean(abs(x)>.98*np.max(abs(x)))])
    return np.asarray(result)


@lru_cache(maxsize=1)
def forest():
    return json.loads(Path(__file__).with_name('singing_listener.json').read_text(encoding='utf8'))


def risk(x):
    v = features(x)
    if v is None:
        return None
    trees = forest()
    scores = []
    for tree in trees:
        node = tree[0]
        while len(node)>1:
            feature,threshold,left,right = node
            node = tree[left if v[feature]<=threshold else right]
        scores.append(node[0])
    return float(np.mean(scores))


def dynamics(x):
    """Relative loudness across a phrase, ignoring pauses and overall gain."""
    chunks = np.array_split(x,5)
    levels = np.array([np.std(c) for c in chunks])
    if levels.max()<.003:
        return None
    return 20*np.log10(np.maximum(levels/levels.max(),.1))


def tone_profile(x,sr=16000):
    """Relative presence, upper-band energy and dynamic range on active frames."""
    x=np.asarray(x)
    hop=round(.04*sr)
    if x.ndim!=1 or len(x)<3*hop or not np.isfinite(x).all():
        return None
    frames=x[:len(x)//hop*hop].reshape(-1,hop)
    levels=frames.std(axis=1)
    active=levels>max(.003,np.percentile(levels,90)*.15)
    if active.sum()<3:
        return None
    spectrum=abs(np.fft.rfft(frames[active]*np.hanning(hop),axis=1))**2
    hz=np.fft.rfftfreq(hop,1/sr)
    total=spectrum[:,(hz>=100)&(hz<7600)].sum(axis=1)
    def ratio(low,high):
        band=spectrum[:,(hz>=low)&(hz<high)].sum(axis=1)
        return 10*np.log10(max(1e-7,float(np.median(band/np.maximum(total,1e-12)))))
    low,high=np.percentile(levels[active],[15,85])
    return [round(float(v),3) for v in (ratio(1600,4000),ratio(4000,7600),20*np.log10(high/low))]


def preference_cost(tone,examples):
    """A bounded vote-derived adjustment, never a waiver of the defect checks."""
    if tone is None or not isinstance(examples,list):
        return 0.
    votes=[]
    for item in examples[:16]:
        if not isinstance(item,dict) or item.get('vote') not in ('more','less'):
            continue
        ref=item.get('tone')
        if (not isinstance(ref,list) or len(ref)!=3 or
                not all(type(v) in (int,float) and -100<=v<=100 for v in ref)):
            continue
        distance=np.mean(((np.asarray(tone)-ref)/[6,8,4])**2)
        weight=1 if item.get('sameGesture') is True else .5
        votes.append(weight*np.exp(-distance/2)*(-1 if item['vote']=='more' else 1))
    return float(.04*np.mean(votes)) if votes else 0.


def audition(original,guide,options,a,b,report,examples=None):
    """Rank alternative joins of one articulation. Input audio is 16 kHz."""
    region = slice(max(0,a-2400),b+2400)
    prior = risk(original[region])
    reference = dynamics(guide[a:b])
    report.update(originalRisk=prior,compared=report.get('compared',0),
                  rejected=report.get('rejected',0))
    ranked = []
    for index,(audio,payload) in enumerate(options):
        report['compared'] += 1
        value = risk(audio[region])
        if value is None or value>=.8 or (prior is not None and value>prior+.18):
            report['rejected'] += 1
            continue
        contour = dynamics(audio[a:b])
        mismatch = 0.
        if reference is not None and contour is not None:
            mismatch = float(np.mean(abs(reference-contour)))
        # Preserve tone-matched candidates when the learned scores are close.
        adjustment = preference_cost(tone_profile(audio[a:b]),examples) if examples else 0.
        cost = value+.005*min(mismatch,10)+.015*index+adjustment
        ranked.append((cost,index,value,mismatch,audio,payload,adjustment))
    for _,index,value,mismatch,audio,payload,adjustment in sorted(ranked,key=lambda x:x[0]):
        yield audio,payload,dict(risk=round(value,4),option=index+1,
                                 listenerAdjustment=round(adjustment,6),
                                 contourErrorDb=round(mismatch,3))
