"""Offline comparison of Mousey v2 lead takes. All clips are mono at 16 kHz."""
import hashlib
import json
import os
import sys
from pathlib import Path
import numpy as np

RATE=16000
ENCODER='3388cf5fd3493c9ac9c69851d8e7a8badcfb4f3dc631020c4961371646d5ada8'
TAKES=('Baseline','Trails','Persona','Scarborough')

def windows(samples):
    # Compare two strong phrases spaced across the performance, avoiding long rests.
    length=min(len(samples),5*RATE)
    if length<3*RATE:
        return []
    starts=np.arange(0,len(samples)-length+1,RATE//2)
    strength=[]
    for start in starts:
        x=samples[start:start+length]
        frames=x[:len(x)//800*800].reshape(-1,800)
        strength.append(np.mean(np.sqrt(np.mean(frames**2,axis=1))))
    chosen=[]
    for i in np.argsort(strength)[::-1]:
        if strength[i]<.001 or strength[i]<max(strength)*.25:
            break
        if all(abs(starts[i]-s)>=max(length,len(samples)//4) for s in chosen):
            chosen.append(int(starts[i]))
        if len(chosen)==2:
            break
    return [(s,s+length) for s in sorted(chosen)]

class Encoder:
    def __init__(self,root):
        import torch
        repo=root/'data/seed-vc'
        path=repo/'checkpoints/models--funasr--campplus/blobs'/ENCODER
        if hashlib.sha256(path.read_bytes()).hexdigest()!=ENCODER:
            raise ValueError('Speaker encoder checksum changed')
        sys.path.insert(0,str(repo))
        try:
            from modules.campplus.DTDNN import CAMPPlus
        finally:
            sys.path.pop(0)
        self.model=CAMPPlus(feat_dim=80,embedding_size=192)
        self.model.load_state_dict(torch.load(path,map_location='cpu',weights_only=True))
        self.model.eval()

    def __call__(self,x):
        import torch
        from torchaudio.compliance.kaldi import fbank
        with torch.inference_mode():
            features=fbank(torch.from_numpy(x).float()[None,:],num_mel_bins=80,sample_frequency=RATE,dither=0)
            vector=self.model((features-features.mean(0))[None,:,:]).flatten().numpy()
            norm=np.linalg.norm(vector)
            if not np.isfinite(norm) or norm<1e-8:
                raise ValueError('Unusable voice signature')
            return vector/norm


# The shipped settings contain no voice data. The four fixed signatures stay local.
PIN='7192d269ca0f266d01bf46308fd6459f13fa0e54d09dfc9753cb5439a7155199'
# protect unvoiced sounds, volume envelope, smooth pitch conditioning
PRESETS={'original':(.33,1,False),'gentle':(.16,.75,True),
         'clear':(.5,.85,False),'steady':(.33,.55,True)}

def score(refs,voice,source,guide_pitch,take_pitch,shift):
    n=min(len(guide_pitch),len(take_pitch))
    expected=guide_pitch[:n]*2**(shift/12)
    actual=take_pitch[:n]
    voiced=expected>50
    both=voiced & (actual>50)
    if both.sum()<40 or both.sum()<.6*voiced.sum():
        raise ValueError('Too few matching sung frames')
    cents=np.abs(1200*np.log2(actual[both]/expected[both]))
    identity=float(np.mean(refs@voice))
    guide=float(voice@source)
    wrong=float(np.mean(cents>100))
    missing=float(1-both.sum()/voiced.sum())
    median=float(np.median(cents))
    if not np.isfinite([identity,guide,wrong,missing,median]).all():
        raise ValueError('Invalid singing measurements')
    quality=identity-.18*max(0,guide-identity)-.35*wrong-.25*missing-.001*min(100,median)
    return dict(similarity=round(identity,5),guideSimilarity=round(guide,5),
                offNote=round(wrong,5),missing=round(missing,5),
                medianCents=round(median,2),score=round(quality,5))

def acceptable(m):
    return m['similarity']>=.42 and m['medianCents']<=60 and m['offNote']<=.30 and m['missing']<=.25

def expression(guide,take,sr):
    """Match the lead's soft/loud contour, retaining small details and the pauses."""
    from scipy.ndimage import gaussian_filter1d
    def levels(x,rate):
        hop=rate//20
        blocks=x[:len(x)//hop*hop].reshape(-1,hop)
        return 10*np.log10(np.mean(blocks**2,axis=1)+1e-10)
    g,v=levels(guide,RATE),levels(take,sr)
    n=min(len(g),len(v))
    g,v=g[:n],v[:n]
    if n<60 or not np.isfinite(g+v).all():
        return take,dict(applied=False)
    active=(g>max(-65,np.percentile(g,90)-32))&(v>max(-65,np.percentile(v,90)-32))
    if active.sum()<40:
        return take,dict(applied=False)
    def difference(render):
        delta=g-render[:n]
        return delta-np.median(delta[active])
    def error(delta):
        return float(np.mean(np.abs(delta[active])))
    delta=difference(v)
    before=error(delta)
    # Limit changes around rests, smooth over syllables, never boost quiet noise.
    gain=gaussian_filter1d(np.where(active,np.clip(.8*delta,-3,3),0.),2)
    gain*=gaussian_filter1d(active.astype(float),1)
    out=take.copy()
    # Interpolate in chunks to keep peak memory bounded for long songs.
    hop=sr//20
    centers=(np.arange(n)+.5)*hop
    for i in range(0,len(out),sr*10):
        part=out[i:i+sr*10]
        db=np.interp(np.arange(i,i+len(part)),centers,gain,left=gain[0],right=gain[-1])
        part*=np.power(10,db/20)
    out*=min(1.,.985/max(float(np.max(np.abs(out))),1e-8))
    after=error(difference(levels(out,sr)))
    improved=before-after>=.12
    return (out if improved else take),dict(applied=improved,beforeDb=round(before,3),
        candidateDb=round(after,3),activeSeconds=round(float(active.sum()/20),2))

# The language model chooses the interpretation. Only these modest controls reach the audio.
# Each pair is relative loudness and high-frequency emphasis, in dB.
MOOD={'tender':(-1.25,-.85),'wistful':(-.85,-.65),'hopeful':(.55,.5),
      'joyful':(1.1,.8),'defiant':(1.55,.65),'tense':(.3,.75),
      'calm':(-.65,-.35),'neutral':(0.,0.)}
GESTURE={'hold':(0.,0.,0.),'swell':(-1.,.25,1.25),'release':(.8,0.,-1.4),'accent':(1.25,-.15,-.45)}

def arrangement_curve(backing,sr):
    """Measure sustained instrumental changes on a 100 ms grid, preserving stereo power."""
    from scipy.ndimage import median_filter,gaussian_filter1d
    hop=sr//10
    if backing.ndim!=2 or sr<8000 or not backing.shape[0] or backing.shape[1]<80*hop:
        return None
    n=backing.shape[1]//hop
    power=np.empty((n,3))
    chroma=np.zeros((n,12))
    window=np.hanning(hop)
    hz=np.fft.rfftfreq(hop,1/sr)
    bands=[(hz>=lo)&(hz<hi) for lo,hi in ((40,180),(180,2000),(2000,8000))]
    bins=np.flatnonzero((hz>=180)&(hz<=1800))
    classes=np.rint(69+12*np.log2(hz[bins]/440)).astype(int)%12
    # Bound temporary FFT storage for long stereo tracks.
    for i in range(0,n,80):
        j=min(n,i+80)
        frames=backing[:,i*hop:j*hop].reshape(len(backing),j-i,hop)
        if not np.isfinite(frames).all():
            return None
        spectrum=(abs(np.fft.rfft(frames*window,axis=-1))/hop)**2
        for k,mask in enumerate(bands):
            power[i:j,k]=spectrum[:,:,mask].sum(axis=2).mean(axis=0)
        tones=spectrum[:,:,bins].mean(axis=0)
        for k in range(12):
            chroma[i:j,k]=np.sqrt(tones[:,classes==k].sum(axis=1))
    total=power.sum(axis=1)
    peak=np.percentile(total,90)
    if peak<1e-8:
        return None
    active=total>peak*.001
    if active.sum()<50:
        return None
    # Limit the influence of a single instrument appearing or dropping out.
    ref=np.median(power[active],axis=0)
    balance=np.clip(10*np.log10((power+peak*.001)/(ref+peak*.001)),-8,8).mean(axis=1)
    db=10*np.log10(np.maximum(total,peak*.0001)/np.median(total[active]))
    contour=gaussian_filter1d(median_filter(.75*db+.25*balance,7,mode='nearest'),1.6)
    low,high=np.percentile(contour[active],[10,90])
    if high-low<3:
        return None
    # Look ahead to a sustained entrance. Pull back briefly before a strong downbeat.
    past=np.interp(np.arange(n)-6,np.arange(n),contour)
    future=np.interp(np.arange(n)+6,np.arange(n),contour)
    change=future-past
    gain=np.clip(contour*.15,-.9,.9)
    gain-=np.clip((change-4)/8,0,1)*.5*(contour<(past+future)/2)
    gain=gaussian_filter1d(np.clip(gain,-1,1),1.1)
    chroma=gaussian_filter1d(chroma,1,axis=0)
    chroma/=np.maximum(1e-8,np.linalg.norm(chroma,axis=1,keepdims=True))
    chroma[~active]=0
    return contour,change,gain,chroma


def returning_phrases(parts,chroma):
    """Compare changing pitch-class patterns near passage starts, allowing small timing offsets."""
    prior=[]
    matches={}
    for p in parts:
        i=round(p['start']*10)
        x=chroma[i:i+40]
        if len(x)<40 or np.count_nonzero(x.sum(axis=1))<35:
            continue
        x=x-x.mean(axis=0)
        norm=np.linalg.norm(x)
        if norm<1.2:
            continue
        x/=norm
        best=.78
        for j,y in prior:
            if i-j<80:
                continue
            for shift in range(-4,5):
                left=x[max(0,shift):40+min(0,shift)]
                right=y[max(0,-shift):40-max(0,shift)]
                score=float(np.sum(left*right))
                if score>best:
                    matches[i]=j
                    best=score
        prior.append((i,x))
    return matches


def follow_arrangement(take,sr,parts,accompaniment):
    """Apply the backing contour only to interpreted, active vocal passages."""
    if accompaniment is None or not parts:
        return take,[]
    backing,rate=accompaniment
    if abs(backing.shape[-1]/rate-len(take)/sr)>.25:
        return take,[]
    curve=arrangement_curve(backing,rate)
    if curve is None:
        return take,[]
    contour,change,gain,chroma=curve
    returns=returning_phrases(parts,chroma)
    result=take
    cues=[]
    for part in parts:
        a,b=round(part['start']*sr),min(len(take),round(part['end']*sr))
        lo,hi=round(a*10/sr),min(len(gain),round(b*10/sr))
        if hi-lo<5 or part.get('mood')=='neutral':
            continue
        arc=part.get('arc',{})
        intensity=arc.get('intensity',3)
        local=gain[lo:hi].copy()
        if part.get('mood')=='instrumental':
            local*=.6
        prior=returns.get(lo)
        if prior is not None and intensity>3:
            # Follow a stronger reprise only when the lyric plan supports it.
            rise=np.median(contour[lo:lo+40])-np.median(contour[prior:prior+40])
            if rise>2:
                local=np.minimum(1.,local+np.clip((rise-2)*.08,0,.3))
        if intensity<=2 or arc.get('section')=='outro' or part.get('mood') in ('calm','wistful','tender'):
            local=np.minimum(local,0)
        # Respect dynamics already in the take. Don't boost a vocal that is already peaking.
        x=take[a:b]
        hop=sr//10
        rms=x[:len(x)//hop*hop].reshape(-1,hop).std(axis=1)
        active=rms[rms>.004]
        if len(active)<4:
            continue
        existing=20*np.log10(np.maximum(.001,rms)/np.median(active))
        existing=np.interp(np.arange(len(local)),np.arange(len(existing)),existing)
        local*=np.clip(1-existing*np.sign(local)/8,0,1)
        local*=np.interp(np.arange(len(local)),np.arange(len(rms)),np.clip((rms-.001)/.003,0,1))
        if np.max(abs(local))<.2:
            continue
        t=np.arange(len(x))/sr
        fade=np.sin(np.pi/2*np.clip(np.minimum(t,t[-1]-t)/.18,0,1))**2
        db=fade*np.interp(t+part['start'],(np.arange(lo,hi)+.5)/10,local)
        # Reserve headroom locally without normalizing the rest of the song.
        if np.max(abs(x)*10**(db/20))>=.985:
            db=np.minimum(db,0)
        if np.max(abs(db))<.15:
            continue
        if result is take:
            result=take.copy()
        result[a:b]=x*10**(db/20)
        trend=change[lo:hi]
        level=np.median(contour[lo:hi])
        cue=('entrance' if trend.max()>4 and trend.max()>-trend.min() else
             'drop' if trend.min()<-4 else 'crescendo' if np.median(trend)>1.5 else
             'decrescendo' if np.median(trend)<-1.5 else
             'full' if level>1 else 'sparse' if level<-1 else 'steady')
        cues.append(dict(start=part['start'],end=part['end'],cue=cue,
                         lowDb=round(float(db.min()),2),highDb=round(float(db.max()),2)))
        if prior is not None:
            cues[-1]['returnOf']=prior/10
    return result,cues


def arc_adjustments(take,sr,passages):
    """Leave existing contrast intact when it already conveys the planned intensity."""
    levels=[]
    hop=sr//20
    for p in passages:
        x=take[round(p['start']*sr):round(p['end']*sr)]
        frames=x[:len(x)//hop*hop].reshape(-1,hop).std(axis=1)
        active=frames[frames>.003]
        levels.append(20*np.log10(np.percentile(active,65)) if len(active)>=4 else None)
    valid=[level for level,p in zip(levels,passages) if level is not None and 'arc' in p]
    if not valid:
        return
    center=np.median(valid)
    for level,p in zip(levels,passages):
        if level is None or 'arc' not in p:
            continue
        target=(p['arc']['intensity']-3)*.7
        contrast=max(0,(level-center)*np.sign(target))
        p['arcDb']=round(float(np.sign(target)*max(0,abs(target)-contrast)),3)


def song_dynamics(take,sr,passages):
    """Compare the rendered lead across neighboring and returning sections."""
    groups=[]
    hop=sr//20
    for index,p in enumerate(passages):
        arc=p.get('arc')
        if not arc:
            continue
        a,b=round(p['start']*sr),round(p['end']*sr)
        x=take[a:b]
        frames=x[:len(x)//hop*hop].reshape(-1,hop).std(axis=1)
        active=frames[frames>.003]
        if len(active)<max(5,.2*len(frames)):
            continue
        level=20*np.log10(np.percentile(active,65))
        if (not groups or groups[-1][-1][0]!=index-1 or
                groups[-1][-1][1]['section']!=arc['section'] or
                p['start']-passages[index-1]['end']>5):
            groups.append([])
        groups[-1].append((index,arc,float(level)))
    if len(groups)<3:
        return take,[]
    intent=[np.mean([arc['intensity'] for _,arc,_ in group]) for group in groups]
    levels=[np.median([level for _,_,level in group]) for group in groups]
    # Reserve the largest correction for the most intense or restrained sections.
    limits=np.abs(np.asarray(intent)-3)*.675
    changes=np.zeros(len(groups))
    previous={}
    for i,group in enumerate(groups):
        section=group[0][1]['section']
        peers={i-1,previous.get(section,-1)}
        previous[section]=i
        for j in sorted(peers):
            if j<0 or abs(intent[i]-intent[j])<.75:
                continue
            high,low=(i,j) if intent[i]>intent[j] else (j,i)
            # Repair only missing contrast. Never flatten an existing crescendo.
            missing=1.6*(intent[high]-intent[low])-(levels[high]-levels[low])
            remaining=missing-(changes[high]-changes[low])
            if remaining<=.15:
                continue
            if intent[high]>3:
                changes[high]+=min(limits[high]-changes[high],remaining*(.5 if intent[low]<3 else 1))
            if intent[low]<3:
                changes[low]-=min(limits[low]+changes[low],missing-(changes[high]-changes[low]))
    result=take
    cues=[]
    for group,change,limit in zip(groups,changes,limits):
        if abs(change)<.15:
            continue
        for index,arc,_ in group:
            p=passages[index]
            if (arc['intensity']-3)*change<=0:
                continue
            a,b=round(p['start']*sr),round(p['end']*sr)
            x=take[a:b]
            db=change*.675*abs(arc['intensity']-3)/limit
            if db>0:
                db=min(db,20*np.log10(.98/max(abs(x).max(),1e-8)))
            if db*change<=0 or abs(db)<.15:
                continue
            # Fade within the passage, without rescaling adjacent lyrics or rests.
            t=np.arange(len(x))/sr
            fade=np.sin(np.pi/2*np.minimum(1,np.minimum(t,t[-1]-t)/.22))**2
            if result is take:
                result=take.copy()
            result[a:b]=x*10**(db*fade/20)
            cues.append(dict(start=p['start'],end=p['end'],section=arc['section'],
                             intensity=arc['intensity'],changeDb=round(float(db),3)))
    return result,cues


def lyric_shape(take,sr,plan):
    from scipy.signal import butter,sosfiltfilt
    if not isinstance(plan,list) or not 0<len(plan)<=120:
        return take,[]
    previous=0
    passages=[]
    for part in plan:
        if not isinstance(part,dict):
            return take,[]
        a,b=part.get('start'),part.get('end')
        mood,gesture=part.get('mood'),part.get('gesture')
        if (not all(type(t) in (float,int) and np.isfinite(t) for t in (a,b))
            or not previous<=a<b<=len(take)/sr+.1 or not .5<=b-a<=45
            or not isinstance(mood,str) or mood not in MOOD
            or not isinstance(gesture,str) or gesture not in GESTURE):
            return take,[]
        previous=b
        if mood!='neutral':
            item=dict(start=a,end=b,mood=mood,gesture=gesture)
            arc=part.get('arc')
            if (isinstance(arc,dict) and arc.get('section') in ('intro','verse','build','chorus','bridge','outro','other')
                    and type(arc.get('intensity')) in (int,float) and 1<=arc['intensity']<=5):
                item['arc']=dict(section=arc['section'],intensity=arc['intensity'])
            if part.get('breath') in ('before','middle','after','skip') and part.get('vibrato') in ('none','light','warm','full'):
                item.update(breath=part['breath'],vibrato=part['vibrato'])
            passages.append(item)
    if not passages:
        return take,[]
    if any('arc' in p for p in passages):
        arc_adjustments(take,sr,passages)
    y=take.copy()
    filt=butter(2,2600,fs=sr,btype='highpass',output='sos')
    for part in passages:
        a,b=round(part['start']*sr),round(part['end']*sr)
        x=take[a:b]
        level,brightness=MOOD[part['mood']]
        level+=part.get('arcDb',0)
        brightness+=part.get('arcDb',0)*.3
        pos=np.linspace(0,1,len(x))
        # Ease back to the original at lyric boundaries. No time or pitch edits.
        fade=.5-.5*np.cos(np.pi*np.minimum(1,np.minimum(pos,1-pos)*max(3,len(x)/(.24*sr))))
        gain=fade*(level+np.interp(pos,[0,.45,1],GESTURE[part['gesture']]))
        high=sosfiltfilt(filt,x)
        y[a:b]=(x+high*(10**(fade*brightness/20)-1))*10**(gain/20)
    y*=min(1.,.985/max(float(np.max(np.abs(y))),1e-8))
    return y,passages

def keeps_voice(before,after):
    return bool(after and acceptable(after) and after['similarity']>=before['similarity']-.005
                and after['score']>=before['score']-.005 and after['offNote']<=before['offNote']+.01
                and after['missing']<=before['missing']+.01 and after['medianCents']<=before['medianCents']+3)

def qualified(metrics):
    return bool(metrics and acceptable(metrics) and metrics['score']>=.45
                and metrics['similarity']>=metrics['guideSimilarity']+.05)

def preference(saved,bucket,previous):
    for t in saved:
        if (isinstance(t,dict) and t.get('bucket')==bucket and isinstance(t.get('preset'),str)
            and t['preset'] in PRESETS and isinstance(t.get('score'),(int,float)) and .45<=t['score']<=1):
            favorite=t.get('favorite') is True
            if favorite or t['score']>=previous.get('score',0):
                return t['preset'],favorite
    return previous.get('preset'),False

PRACTICE={'offNote':('pitch accuracy',.08,.015),'missing':('voiced note coverage',.09,.015),
          'similarity':('voice consistency',.56,.012)}


def practice_review(report,scan):
    """Summarize measured singing only, including imperfect saved performances."""
    if not report.get('bucket'):
        return None
    checked={r['start']:r['after'] for r in scan.get('phrasingChecks',[])
             if r.get('accepted') and r.get('after') and report.get('beforePhrasing')}
    samples=[]
    for row in scan.get('windows',[]):
        if row.get('status')=='sparse' or row.get('guideFrames',0)<50:
            continue
        metrics=checked.get(row['start']) or row.get('after') or row.get('before')
        if metrics and all(type(metrics.get(k)) in (float,int) and 0<=metrics[k]<=1 for k in PRACTICE):
            samples.append((row['guideFrames'],metrics))
    if len(samples)<3:
        return None
    total=sum(n for n,_ in samples)
    return dict(bucket=report['bucket'],windows=len(samples),
                **{k:round(sum(n*m[k] for n,m in samples)/total,5) for k in PRACTICE})


def practice_focus(saved,bucket):
    """Require a recurring issue in recent distinct songs at this register."""
    rows=next((r['practice'] for r in saved if isinstance(r,dict) and r.get('bucket')==bucket
               and isinstance(r.get('practice'),list)),[])
    rows=[r for r in rows[:6] if isinstance(r,dict) and r.get('bucket')==bucket
          and type(r.get('windows')) is int and 3<=r['windows']<=3600
          and all(type(r.get(k)) in (float,int) and 0<=r[k]<=1 for k in PRACTICE)]
    if len(rows)<3:
        return None
    choices=[]
    for key,(_,limit,step) in PRACTICE.items():
        values=np.array([r[key] for r in rows])
        sign=-1 if key=='similarity' else 1
        gaps=sign*(values-limit)
        if (gaps[:3]>0).sum()<2:
            continue
        recent=float(np.median(values[:3]))
        focus=dict(metric=key,songs=6 if len(rows)>=6 else 3,recent=recent)
        if len(rows)>=6:
            difference=sign*(float(np.median(values[3:6]))-recent)
            focus['trend']='improving' if difference>=step else 'worsening' if difference<=-step else 'steady'
        choices.append((sign*(recent-limit)/step,focus))
    return max(choices,key=lambda item:item[0])[1] if choices else None


def practice_passage(guide,parts,metric,f0):
    """Compare up to four unused phrases for a short extra rehearsal."""
    size=5*RATE
    candidates=[]
    for a in range(0,len(guide)-size+1,RATE):
        if any(a<b and a+size>start for start,b,*_ in parts):
            continue
        frames=guide[a:a+size].reshape(-1,800).std(axis=1)
        active=frames>max(.003,.12*np.percentile(frames,90))
        if active.sum()<35:
            continue
        edges=np.count_nonzero(np.diff(active))
        rank=edges if metric=='missing' else active.sum()
        candidates.append((rank,a))
    tried=[]
    best=None
    for _,a in sorted(candidates,reverse=True):
        if any(abs(a-other)<size for other in tried):
            continue
        tried.append(a)
        pitch=f0(guide[a:a+size])
        voiced=(pitch>80)&(pitch<950)
        if voiced.sum()>=150:
            if metric=='offNote':
                both=voiced[:-10]&voiced[10:]
                steps=abs(1200*np.log2(pitch[10:][both]/pitch[:-10][both]))
                value=int(np.count_nonzero((steps>100)&(steps<800)))
            elif metric=='missing':
                value=int(np.count_nonzero(~voiced[:-1]&voiced[1:]))
            else:
                value=int(voiced.sum())
            if value and (best is None or value>best[0]):
                best=(value,a,pitch)
        if len(tried)==4:
            break
    if best:
        _,a,pitch=best
        return a,a+size,pitch


def choose(results,prior,favorite=False,practice=None):
    base=results.get('original')
    viable={k:v for k,v in results.items() if acceptable(v) and
            (not base or not acceptable(base) or
             (v['offNote']<=base['offNote']+.025 and v['missing']<=base['missing']+.025
              and v['medianCents']<=base['medianCents']+5 and v['similarity']>=base['similarity']-.005))}
    if not viable:
        return 'original'
    best=max(viable,key=lambda k:viable[k]['score'])
    if favorite and prior in viable and viable[prior]['score']>=viable[best]['score']-.012:
        return prior
    # Learned preference breaks close ties only if it passes the current audition.
    if prior in viable and viable[prior]['score']>=viable[best]['score']-.004:
        best=prior
    if 'original' in viable and viable[best]['score']<base['score']+.006:
        best='original'
    if practice:
        key=practice['metric']
        sign=-1 if key=='similarity' else 1
        baseline=viable[best]
        candidates=[k for k,m in viable.items() if qualified(m) and keeps_voice(baseline,m)
                    and sign*(baseline[key]-m[key])>=PRACTICE[key][2]]
        if candidates:
            best=min(candidates,key=lambda k:sign*viable[k][key])
            practice['preferred']=best
    return best

def history(path):
    try:
        raw=json.loads(path.read_text())
        if raw['pin']==PIN and isinstance(raw['best'],dict):
            return {k:v for k,v in raw['best'].items() if isinstance(v,dict)
                    and isinstance(v.get('preset'),str) and v['preset'] in PRESETS
                    and isinstance(v.get('score'),(int,float)) and .45<=v['score']<=1}
    except (OSError,ValueError,TypeError,KeyError):
        pass
    return {}

def remember(path,bucket,preset,metrics):
    if not qualified(metrics):
        return False
    best=history(path)
    if best.get(bucket,{}).get('score',0)>=metrics['score']:
        return False
    best[bucket]=dict(preset=preset,score=metrics['score'])
    tmp=path.with_suffix('.'+str(os.getpid())+'.tmp')
    tmp.write_text(json.dumps(dict(pin=PIN,best=best),indent=2))
    os.replace(tmp,path)
    return True

class Review:
    def __init__(self,converter,guide,shift):
        self.converter=converter
        self.shift=shift
        self.folder=converter.root/'data/custom-voice/mousey-v2-rvc-trial-v1'
        raw=(self.folder/'approved-singing-v1.json').read_bytes()
        if hashlib.sha256(raw).hexdigest()!=PIN:
            raise ValueError('Approved singing references changed')
        data=json.loads(raw)
        if data['model']!=converter.profile['modelSha256']:
            raise ValueError('Reference voice mismatch')
        self.refs=np.array(data['refs'])
        self.encoder=Encoder(converter.root)
        self.parts=[]
        for a,b in windows(guide):
            x=guide[a:b]
            pitch=self.f0(x)
            if (pitch>50).sum()>=80:
                self.parts.append((a,b,x,self.encoder(x),pitch))
        if not self.parts:
            raise ValueError('Insufficient clear singing for comparison')
        hz=converter.profile['register']['medianHz']
        self.bucket=str(shift)+'/'+str(int(hz//50))
        self.path=self.folder/'singing-best-v1.json'
        self.prior,self.favorite=preference(getattr(converter,'saved_takes',[]),self.bucket,
                                             history(self.path).get(self.bucket,{}))
        self.report=dict(bucket=self.bucket,prior=self.prior,favorite=self.favorite,previews={},phrases=[a/RATE for a,*_ in self.parts])
        focus=practice_focus(getattr(converter,'saved_takes',[]) or [],self.bucket)
        if focus:
            self.report['practice']=focus
            try:
                extra=practice_passage(guide,self.parts,focus['metric'],self.f0)
                if extra:
                    a,b,pitch=extra
                    x=guide[a:b]
                    self.parts.append((a,b,x,self.encoder(x),pitch))
                    self.report['phrases'].append(a/RATE)
                    focus['rehearsal']=a/RATE
            except ValueError:
                pass

    def f0(self,x):
        return np.asarray(self.converter.pipeline.get_f0(x,len(x)//160,'rmvpe')[1])

    def measure(self,render,events=()):
        import librosa
        stats=[]
        for a,b,guide,source,f0 in self.parts:
            x=render(a,b,guide)
            if not np.isfinite(x).all() or np.mean(x*x)<1e-9 or np.mean(abs(x)>=.999)>.001:
                raise ValueError('Silent, clipped or invalid vocal')
            x=librosa.resample(x,orig_sr=self.converter.sample_rate,target_sr=RATE)
            if abs(len(x)-len(guide))>RATE*.1:
                raise ValueError('Timing changed')
            if events:
                from singing_phrasing import run_target
                f0=run_target(f0,a/RATE,events)
            stats.append(score(self.refs,self.encoder(x),source,f0,self.f0(x),self.shift))
        return {key:round(float(np.mean([m[key] for m in stats])),5) for key in stats[0]}

    def audition(self):
        import torch
        results=self.report['previews']
        for name in dict.fromkeys(['original',self.prior or 'gentle','clear','steady','gentle']):
            print('Comparing singing preview:',name,flush=True)
            try:
                with torch.random.fork_rng(devices=[]):
                    results[name]=self.measure(lambda a,b,x:self.converter.render(x,self.shift,PRESETS[name]))
            except ValueError as e:
                self.report.setdefault('skipped',{})[name]=str(e)
        if not results:
            focus=self.report.get('practice',{})
            if 'rehearsal' in focus and len(self.parts)>1:
                # Keep the normal audition available if the optional phrase is unmeasurable.
                self.parts.pop()
                self.report['phrases'].pop()
                focus.pop('rehearsal')
                self.report.pop('skipped',None)
                return self.audition()
            raise ValueError('No measurable singing previews')
        return choose(results,self.prior,self.favorite,self.report.get('practice'))

    def check(self,take,events=()):
        sr=self.converter.sample_rate
        return self.measure(lambda a,b,x:take[a*sr//RATE:b*sr//RATE],events)

def summary(report):
    if report['status']=='unavailable':
        return 'Voice comparison unavailable. Used the usual Mousey v2 settings.'
    count=len(report['previews'])
    line=f"Mousey v2 · Compared {count} settings · {report['selected'].capitalize()} take."
    focus=report.get('practice')
    if focus:
        key=focus['metric']
        line+=f" Practice focus · {PRACTICE[key][0]} based on {focus['songs']} covers in this range."
        if report.get('practiceReview'):
            fmt='.2f' if key=='similarity' else '.1%'
            label={'offNote':'Off-note frames','missing':'Missing voiced frames','similarity':'Voice similarity'}[key]
            line+=f" {label} · {report['practiceReview'][key]:{fmt}} this cover, {focus['recent']:{fmt}} recent median."
        if 'rehearsal' in focus:
            line+=f" Rehearsed an extra passage at {focus['rehearsal']:.1f}s."
        if focus.get('trend'):
            line+=f" Recent trend · {focus['trend']} across the last six covers."
        if focus.get('preferred')==report['selected']:
            line+=" Chose a stronger preview for this focus."
    if report.get('passages'):
        line+=f" Lyric delivery · {len(report['passages'])} passages."
        shaped=sum(len(p.get('wordExpression',())) for p in report['passages'])
        connected=sum(len(p.get('phraseShapes',())) for p in report['passages'])
        if connected:
            line+=f" Linked syllables across {connected} vocal group{'s' if connected!=1 else ''}."
        if shaped:
            line+=f" Shaped stressed vowels in {shaped} word{'s' if shaped!=1 else ''}."
        timing=sum(len(p.get('articulation',())) for p in report['passages'])
        if timing:
            line+=f" Adjusted vowel and consonant timing in {timing} syllable{'s' if timing!=1 else ''}."
        learned=sum(1 for p in report['passages'] if p.get('styleSongs'))
        if learned:
            line+=f" Used past performances to shape tone in {learned} passage{'s' if learned!=1 else ''}."
        if report.get('songDynamics'):
            line+=f" Balanced section contrast across {len(report['songDynamics'])} passages."
        shifts=[p['rhythm']['shiftMs'] for p in report['passages'] if p.get('rhythm')]
        if shifts:
            line+=f" Beat placement · {sum(s<0 for s in shifts)} early, {sum(s>0 for s in shifts)} late."
        slides=sum(1 for p in report['passages'] if (p.get('ornament') or {}).get('kind')=='slide')
        if slides:
            line+=f" Smoothed {slides} note transition{'s' if slides!=1 else ''}."
        catches=sum(1 for p in report['passages'] if (p.get('ornament') or {}).get('kind')=='catch')
        if catches:
            line+=f" Added {catches} vocal catch{'es' if catches!=1 else ''}."
        transitions=sum(1 for p in report['passages'] if p.get('registerBlend',{}).get('bridgeFrames'))
        if transitions:
            line+=f" Smoothed register changes in {transitions} passage{'s' if transitions!=1 else ''}."
        high=sum(1 for p in report['passages'] if p.get('lightHighNotes'))
        if high:
            line+=f" Lightened high notes in {high} passage{'s' if high!=1 else ''}."
        power=sum(1 for p in report['passages'] if p.get('vocalPower'))
        if power:
            line+=f" Added vocal power in {power} passage{'s' if power!=1 else ''}."
        styles=[p['phonation']['style'] for p in report['passages'] if p.get('phonation')]
        if styles:
            line+=f" Sustained notes · {styles.count('airy')} airy, {styles.count('firm')} firm."
    elif 'passages' in report:
        line+=' Kept the guide delivery.'
    cues=report.get('arrangement',[])
    if cues:
        line+=f" Followed the backing in {len(cues)} passages."
    if report.get('backingVocals'):
        line+=f" Backing vocals in {len(report['backingVocals'])} passages. Vocal track stays solo."
    if report.get('retry'):
        line+=(' Restored the original settings after checking the full vocal.' if report['selected']=='original' else ' Kept the correction after comparing both renders.')
    if report['status']=='uncertain':
        return line+' Voice or pitch match uncertain. Please listen before using.'
    m=report['final']
    line+=f" Sampled voice similarity {m['similarity']:.2f} · Median pitch difference {m['medianCents']:.0f} cents."
    dynamics=report.get('expression',{})
    if dynamics.get('applied'):
        line+=f" Dynamics error {dynamics['beforeDb']:.1f} to {dynamics['candidateDb']:.1f} dB."
    if report.get('favorite') and report['prior']==report['selected']:
        line+=' Preferred delivery.'
    if report.get('learned'):
        line+=' Remembered for similar vocal ranges.'
    return line
