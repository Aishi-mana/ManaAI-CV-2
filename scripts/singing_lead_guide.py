"""Source-preserving Mousey conversion with CHiAKi calibration for sung vowels."""
import numpy as np
from scipy.signal import resample_poly
from scipy.ndimage import gaussian_filter1d


def features(samples):
    frames=samples[:len(samples)//160*160].reshape(-1,160)
    power=np.abs(np.fft.rfft(frames*np.hanning(160)))**2
    level=np.sqrt(power.sum(1))
    brightness=power[:,24:52].sum(1)/(power.sum(1)+1.e-9)
    return level,brightness


def calibrate(root,diction):
    from singing_chiaki import guard,bank,sing,RATE,phrase_plan
    from singing_score import compile_score
    guard(root)
    # Original single-pitch warmup, independent of the recording.
    exercise=dict(lyrics='may me my moon more',notes=[[63,610] for _ in range(5)],mood='warm')
    line=compile_score([exercise],diction.dictionary)[0]
    score,_,timing=phrase_plan(line,diction.dictionary,0)
    with bank(root) as z:
        sound=sing(z,score,diction.dictionary,english=True,merge=False,seed=52,
                   expression=1.,articulation=timing,contour=(line[1],line[3],0,1.))
    level,high=features(resample_poly(sound,16000,RATE))
    strong=level>np.percentile(level,55)
    return float(np.percentile(high[strong],75)),float(np.percentile(level,30)/np.percentile(level,90))


def controls(source,f0,reference,motion=1.):
    level,high=features(source)
    if len(f0)!=len(level) or not np.any(f0>0):
        raise ValueError('No aligned voiced frames.')
    target,floor=reference
    energy=np.clip(level/(np.percentile(level,90)+1.e-7),0,1)
    # Preserve noisy consonants and changes at attacks.
    stable=(f0>0)*np.clip((energy-floor*.4)*2,0,1)*np.clip(1-high*3,0,1)
    excess=np.clip((high-target)/(high+target+.0001),0,1)
    rolloff=gaussian_filter1d(stable*(.07+.32*excess),2)
    blend=gaussian_filter1d(stable*.09,2)
    pressure=gaussian_filter1d(stable*(energy-floor)*.075,3)
    if motion:
        from scipy.ndimage import minimum_filter1d
        # Leave a 40 ms margin around transitions. Follow the local vowel arc
        # in the decoder's excitation, content and output features.
        core=gaussian_filter1d(minimum_filter1d(stable,9,mode='constant'),1)*motion
        arc=gaussian_filter1d(energy,4)-gaussian_filter1d(energy,20)
        color=gaussian_filter1d(excess,4)-gaussian_filter1d(excess,20)
        pressure+=core*np.clip(.18*arc,-.055,.055)
        rolloff+=core*np.clip(.08+.12*color-.10*arc,0,.19)
        blend+=core*np.clip(.035-.09*arc,0,.07)
    return (rolloff,blend),pressure


def convert(root,voice,source,reference,preset='original',motion=1.):
    from singing_chiaki import guard
    guard(root)
    _,pitch=voice.pipeline.get_f0(source,len(source)//160,'rmvpe')
    pitch=pitch[:len(source)//160]
    articulation,pressure=controls(source,pitch,reference,motion)
    take=voice.expressive_render(source,pitch,'neutral',preset=preset,
                                 pressure_curve=pressure,articulation=articulation)
    if take is None or not np.isfinite(take).all() or np.std(take)<.001:
        raise ValueError('CHiAKi controls unavailable for this segment.')
    return take*min(.94/max(abs(take)),.105/np.std(take))


def consonants(source,take,reference):
    """Match brief noisy releases to the lead's spectral balance, using Mousey audio only."""
    from scipy.signal import stft,istft
    if source.shape!=take.shape or take.ndim!=1 or len(take)<4000:
        return take,[]
    def bands(x):
        _,_,h=stft(x,40000,nperseg=800,noverlap=600)
        power=abs(h)**2
        total=power.sum(0)
        mid=power[40:100].sum(0)
        high=power[100:240].sum(0)
        ratio=10*np.log10((high+1e-10)/(mid+1e-10))
        return h,total,(mid+high)/(total+1e-10),ratio
    _,p,noise,target=bands(source)
    h,q,converted,current=bands(take)
    floor=max(.25,min(.55,reference[0]*24))
    mask=((noise>floor)&(converted>.12)&(p>max(1e-8,p.max()*.001))
          &(q>max(1e-8,q.max()*.0005)))
    edges=np.flatnonzero(np.diff(np.r_[False,mask,False]))
    gains=np.zeros(len(q))
    edits=[]
    for i,j in edges.reshape(-1,2):
        if not 4<=j-i<=36 or i<5 or j+5>=len(q):
            continue
        error=float(np.median(target[i:j]-current[i:j]))
        if abs(error)<3:
            continue
        # Only transfer a bounded tilt, never the singer's waveform or pitch.
        change=float(np.clip(.45*error,-6,4))
        gains[i:j]=change
        edits.append(dict(startMs=int(i*5),endMs=int(j*5),tiltDb=round(change,2)))
    if not edits:
        return take,[]
    tilt=np.interp(np.arange(len(h))*50,[0,1500,2400,4200,6200,11000,16000],[0,0,-.5,-.5,.5,.5,0])
    gain=tilt[:,None]*gaussian_filter1d(gains,1.3)
    delta=istft(h*(10**(gain/20)-1),40000,nperseg=800,noverlap=600)[1][:len(take)]
    trial=(take+delta).astype(take.dtype)
    if not np.isfinite(trial).all() or np.max(abs(trial))>=1:
        return take,[]
    return trial,edits


def cover_consonants(root,source,rate,take,sr,reference=None):
    import json,hashlib
    from math import gcd
    from singing_quality import Diction
    from singing_chiaki import guard
    from singing_review import Encoder,PIN
    from singing_preferences import identity
    if sr!=40000 or take.ndim!=1 or abs(len(source)/rate-len(take)/sr)>.03:
        return take,[]
    guard(root)
    data=(root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_bytes()
    if hashlib.sha256(data).hexdigest()!=PIN:
        raise ValueError('Singing reference mismatch')
    refs=np.asarray(json.loads(data)['refs'])
    diction=Diction(root)
    ref=reference or calibrate(root,diction)
    encoder=None
    result=take.copy()
    report=[]
    div=gcd(rate,sr)
    for start in range(0,len(take),8*sr):
        guard(root)
        old=take[start:start+8*sr]
        if len(old)<sr*2 or np.std(old)<.002:
            continue
        offset=start*rate//sr
        lead=source[offset:offset+8*rate]
        if lead.ndim==2:
            lead=lead.mean(1)
        lead=resample_poly(lead,sr//div,rate//div)[:len(old)]
        new,events=consonants(lead,old,ref)
        if not events:
            continue
        if encoder is None:
            encoder=Encoder(root)
        if not identity(old,new,encoder,refs):
            continue
        def words(x):
            return [w for _,w in diction.transcribe(resample_poly(x,2,5))]
        before=words(old)
        if before and words(new)==before:
            result[start:start+len(old)]=new
            report.extend(dict(e,startMs=e['startMs']+start//40,endMs=e['endMs']+start//40)
                          for e in events)
    return result,report


def release_jobs(expected,sounds):
    """Locate sibilant substitutions between aligned sounds, allowing sung vowels."""
    from singing_phones import alignment,IDS,VOWELS
    wanted=[p for p,_,_ in expected]
    heard=[s.label for s in sounds]
    pairs=dict(alignment(wanted,heard))
    for i,j in pairs.items():
        goal,time,ambiguous=expected[i]
        if ambiguous or goal not in {IDS['JH'],IDS['CH'],IDS['SH']}:
            continue
        if heard[j] not in {IDS['S'],IDS['Z']} or sounds[j].confidence<.75:
            continue
        if abs(sounds[j].frame*.02-time)>.65 or not 0<j<len(heard)-1:
            continue
        def matches(k):
            return (pairs.get(i+k)==j+k and sounds[j+k].confidence>=.5 and
                    (wanted[i+k]==heard[j+k] or {wanted[i+k],heard[j+k]}<=VOWELS))
        if matches(-1) and matches(1):
            yield i,j


def reshape_release(x,frame,stop,ratio):
    """Locate the noisy burst and lower its spectral centre without moving the syllable."""
    frames=x[:len(x)//400*400].reshape(-1,400)
    power=abs(np.fft.rfft(frames*np.hanning(400)))**2
    level=power.sum(1)
    active=(power[:,24:].sum(1)>.75*level)&(level>level.max()*.0001)
    mid=frame*2
    spans=np.flatnonzero(np.diff(np.r_[False,active,False])).reshape(-1,2)
    choices=[(a,b) for a,b in spans if a-2<=mid<=b+2 and 3<=b-a<=16]
    if len(choices)!=1:
        return None
    a,b=choices[0]
    start,end=int(a*400),int(b*400)
    if start<4000 or end>len(x)-800:
        return None
    n=end-start
    block=resample_poly(x[start:end],ratio,10)
    left=(len(block)-n)//2
    t=np.arange(n)
    blend=np.sin(np.minimum(1,np.minimum(t,n-1-t)/280)*np.pi/2)**2
    y=x.copy()
    y[start:end]+=blend*(block[left:left+n]-x[start:end])
    if stop:
        # Brief closure before an affricate. Never borrow audio from the lead.
        width=min(2800,n)
        t=np.arange(width)
        y[start-width:start]*=1-.92*np.sin(np.minimum(1,np.minimum(t,width-1-t)/520)*np.pi/2)**2
    if not np.isfinite(y).all() or max(abs(y))>=1:
        return None
    return y,start,end


def improves(words,old,new,index):
    from difflib import SequenceMatcher
    def retained(seq):
        match=SequenceMatcher(None,words,seq,autojunk=False)
        return {i for a,_,size in match.get_matching_blocks() for i in range(a,a+size)}
    before,after=retained(old),retained(new)
    return index in after-before and before<=after and len(new)-len(after)<=len(old)-len(before)


def repair_release(x,rows,confirmed,diction,listen,identity,guard):
    from singing_phones import targets,IDS,LABELS
    expected=targets(rows,diction.dictionary,[])
    words=[word for _,word in rows]
    def read(audio):
        return [word for _,word in diction.transcribe(resample_poly(audio,2,5))]
    old=read(x)
    if words==old:
        return x,[]
    sounds=listen(resample_poly(x,2,5))
    for i,j in release_jobs(expected,sounds):
        goal,time,_=expected[i]
        indices=[k for k,(t,w) in enumerate(rows) if t==time and k in confirmed]
        if len(indices)!=1:
            continue
        index=indices[0]
        for ratio in (20,17,23):
            guard()
            result=reshape_release(x,sounds[j].frame,goal!=IDS['SH'],ratio)
            if result is None:
                break
            trial,a,b=result
            pcm=(np.floor(trial*32768)/32768).astype('float32')
            if not identity(x,pcm):
                continue
            if improves(words,old,read(pcm),index):
                return trial,[dict(startMs=a//40,endMs=b//40,heard=LABELS[sounds[j].label],
                                   goal=LABELS[goal],ratio=ratio/10,basis=confirmed[index])]
    return x,[]




def lyric_evidence(rows,plan,offset,context):
    """Anchor written replacements between matching words or require a second ASR window."""
    import re
    from difflib import SequenceMatcher
    rows=list(rows)
    written=[]
    for part in plan or []:
        if not isinstance(part,dict) or not isinstance(part.get('start'),(int,float)) or not isinstance(part.get('end'),(int,float)):
            continue
        if part['end']<offset or part['start']>offset+10:
            continue
        for w in re.findall("[a-z]+(?:'[a-z]+)?",str(part.get('pronunciationText','')).lower()):
            written.append((w,part['start']-offset,part['end']-offset))
    confirmed={}
    if written:
        heard=[w for t,w in rows]
        text=[w for w,a,b in written]
        for tag,a,b,c,d in SequenceMatcher(None,heard,text,autojunk=False).get_opcodes():
            if tag=='equal':
                matches=zip(range(a,b),range(c,d))
            elif (tag=='replace' and b-a==d-c==1 and a and c and b<len(rows) and d<len(text)
                  and heard[a-1]==text[c-1] and heard[b]==text[d]):
                matches=[(a,c)]
            else:
                continue
            for i,k in matches:
                word,start,end=written[k]
                if start-.4<=rows[i][0]<=end+.4:
                    rows[i]=(rows[i][0],word)
                    confirmed[i]='timed lyrics'
    else:
        for i,(time,word) in enumerate(rows):
            if sum(w==word and abs(t-time)<.6 for t,w in context)==1:
                confirmed[i]='two transcript windows'
    return rows,confirmed


def pronunciation_pass(root,source,rate,take,sr,plan,reference=None):
    from singing_chiaki import guard
    from singing_quality import Diction
    from singing_phones import IDS,recognize
    from singing_preferences import identity
    from singing_review import Encoder,PIN
    from transformers import Wav2Vec2ForCTC
    import hashlib,json
    from math import gcd
    if sr!=40000 or take.ndim!=1 or abs(len(source)/rate-len(take)/sr)>.03:
        return take,[]
    guard(root)
    diction=Diction(root)
    model=encoder=None
    folder=root/'data/english-phones-v1'
    if not (folder/'model.safetensors').is_file():
        return take,[]
    data=(root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_bytes()
    if hashlib.sha256(data).hexdigest()!=PIN:
        raise ValueError('Singing reference mismatch')
    refs=np.asarray(json.loads(data)['refs'])
    result=take.copy()
    events=[]
    div=gcd(rate,16000)
    for sec in range(0,len(take)//sr,6):
        guard(root)
        start=sec*sr
        final=len(take)-start<9*sr
        old=take[start:None if final else start+6*sr]
        if len(old)<2*sr or np.std(old)<.004:
            if final:break
            continue
        left=max(0,sec-6)
        lead=source[left*rate:None if final else (sec+12)*rate]
        if lead.ndim==2:
            lead=lead.mean(1)
        audio=resample_poly(lead,16000//div,rate//div)
        offset=(sec-left)*16000
        part=audio[offset:offset+round(len(old)*16000/sr)]
        rows=diction.transcribe(part)
        rows,confirmed=lyric_evidence(rows,plan,sec,[])
        def relevant(word):
            return nasal_ending(diction.dictionary.get(word,())) or any(p in ('JH','CH','SH') for p in diction.dictionary.get(word,()))
        if any(relevant(w) for t,w in rows):
            if not confirmed and len(audio)>len(part)+8000:
                context=[(t+left-sec,w) for t,w in diction.transcribe(audio)]
                rows,confirmed=lyric_evidence(rows,plan,sec,context)
            if any(relevant(rows[i][1]) for i in confirmed):
                if model is None:
                    model=Wav2Vec2ForCTC.from_pretrained(folder,local_files_only=True,use_safetensors=True).eval()
                    encoder=Encoder(root)
                trial,changes=repair_release(old,rows,confirmed,diction,lambda x:recognize(model,x),
                                     lambda a,b:identity(a,b,encoder,refs),lambda:guard(root))
                trial,connected=repair_connected(trial,rows,confirmed,diction,lambda x:recognize(model,x),
                                           lambda y:identity(old,y,encoder,refs),lambda:guard(root))
                changes.extend(connected)
                if changes:
                    result[start:start+len(old)]=trial
                    events.extend(dict(e,startMs=e['startMs']+sec*1000,endMs=e['endMs']+sec*1000)
                                  for e in changes)
        if reference is not None and rows:
            if model is None:
                model=Wav2Vec2ForCTC.from_pretrained(folder,local_files_only=True,use_safetensors=True).eval()
                encoder=Encoder(root)
            current=result[start:start+len(old)]
            protected=[dict(startMs=e['startMs']-sec*1000,endMs=e['endMs']-sec*1000)
                       for e in events if e['startMs']>=sec*1000]
            try:
                shaped,marks=review_vowels(current,part,recognize(model,resample_poly(current,2,5)),
                    reference,protected,lambda y:[w for _,w in diction.transcribe(resample_poly(y,2,5))],
                    lambda a,b:identity(a,b,encoder,refs),lambda:guard(root))
                if marks:
                    result[start:start+len(old)]=shaped
                    events.extend(dict(m,startMs=m['startMs']+sec*1000,endMs=m['endMs']+sec*1000)
                                  for m in marks)
            except (ValueError,FloatingPointError) as exc:
                print('Keeping original vowels:',exc,flush=True)
        if final:
            break
    return result,events


def nasal_ending(phones):
    return (len(phones)>=5 and phones[-5] in ('N','M') and phones[-4]=='T'
            and phones[-3] in ('AH','IH') and phones[-2]=='N' and phones[-1] in ('S','Z'))


def connected_jobs(rows,confirmed,dictionary,sounds):
    """Find a reduced nasal-stop syllable with one long shared release."""
    from singing_phones import LABELS,VOWELS
    for index,(time,word) in enumerate(rows[:-1]):
        if index not in confirmed or not nasal_ending(dictionary.get(word,())):
            continue
        matches=[]
        for i in range(len(sounds)-5):
            group=sounds[i:i+6]
            n,t,v,m,h,next_v=[LABELS[s.label] for s in group]
            if not (n in ('M','N') and t in ('TH','T','D') and v in ('IY','IH','AH')
                    and m in ('N','M') and h in ('S','Z') and group[5].label in VOWELS):
                continue
            times=np.array([s.frame for s in group])*.02
            if (abs(times[0]-time)<.5 and times[4]<rows[index+1][0]+.25
                    and np.all((np.diff(times)>.06)&(np.diff(times)<.42))
                    and group[4].confidence>.55):
                matches.append(times)
        if len(matches)==1:
            yield index,matches[0]


def split_ending(x,times):
    """Separate fused sibilants, keeping the original vocal and sample count."""
    from scipy.signal import stft,istft
    sr=40000
    frames=x[:len(x)//400*400].reshape(-1,400)
    power=abs(np.fft.rfft(frames*np.hanning(400)))**2
    level=power.sum(1)
    noise=(power[:,24:].sum(1)>.75*level)&(level>level.max()*.0001)
    spans=np.flatnonzero(np.diff(np.r_[False,noise,False])).reshape(-1,2)
    found=[(int(a*400),int(b*400)) for a,b in spans if a<=times[4]*100<b and 14<=b-a<=28]
    if len(found)!=1:
        return None
    lo,hi=found[0]
    # Include the short decay through the onset of the following vowel.
    hi=min(hi+800,round((times[5]-.04)*sr))
    v,t0,end=times[0]-.02,times[1]-.02,times[3]-.01
    start=round((v-.275)*sr)
    if start<0 or lo<end*sr or hi>=len(x) or t0-v<.12:
        return None
    split=lo+round((hi-lo)*.45)
    n=hi-split
    block=resample_poly(x[split:hi],18,10)
    left=(len(block)-n)//2
    t=np.arange(n)
    w=np.sin(np.pi/2*np.clip(np.minimum(t,n-1-t)/240,0,1))**2
    z=x.copy()
    z[split:hi]+=w*(block[left:left+n]*.75-z[split:hi])
    z[lo:hi]*=1-.84*np.exp(-.5*((np.arange(lo,hi)-split)/430)**2)
    def pcm(a):
        return np.floor(a*32768).astype('float32')/32768
    f,t,h=stft(pcm(z),sr,nperseg=1600,noverlap=1400)
    def bell(center,width):
        return np.exp(-.5*((f[:,None]-center)/width)**2)
    def env(a,b,ramp):
        return np.sin(np.pi*.5*np.clip(np.minimum(t-a,b-t)/ramp,0,1))**2
    db=3*((bell(1650,550)-bell(3300,850)-.3)*env(t0+.04,end,.06)
          +(bell(650,280)-bell(1450,480))*env(v-.23,v,.10))
    db-=8*env(t0-.085,t0+.005,.02)
    db+=3*env(t0+.006,t0+.046,.01)*bell(4700,2500)
    db+=3*env(v,t0-.09,.04)*bell(2100,600)
    z=pcm(istft(h*10**(db/20),sr,nperseg=1600,noverlap=1400)[1][:len(x)])
    z[lo:hi]=pcm(x[lo:hi]+.72*(z[lo:hi]-x[lo:hi]))
    z[:start]=x[:start]
    z[hi:]=x[hi:]
    if np.isfinite(z).all() and max(abs(z))<1:
        return z,start,hi


def repair_connected(x,rows,confirmed,diction,listen,identity,guard):
    if not any(nasal_ending(diction.dictionary.get(rows[i][1],())) for i in confirmed):
        return x,[]
    def down(y):
        return resample_poly(y,2,5)
    def read(y):
        return [word for _,word in diction.transcribe(down(y))]
    pcm=(np.floor(x*32768)/32768).astype('float32')
    sounds=listen(down(pcm))
    for i,times in connected_jobs(rows,confirmed,diction.dictionary,sounds):
        guard()
        candidate=split_ending(pcm,times)
        if candidate is None:
            continue
        trial,a,b=candidate
        if not identity(trial):
            continue
        old=read(pcm)
        words=[word for _,word in rows]
        if words[i] in old:
            continue
        new=read(trial)
        # Restrict the lexical comparison to the edited word and preceding anchors.
        # Later ASR tokens can be resegmented even though their samples are identical.
        limit=len(words) if 'timed lyrics' in confirmed.values() else i+1
        if not improves(words[:limit],old,new,i):
            continue
        if any(w in old and w not in new for w in words[limit:] if len(w)>3):
            continue
        result=x.copy()
        result[a:b]=trial[a:b]
        return result,[dict(startMs=a//40,endMs=b//40,goal='nasal plural',basis=confirmed[i])]
    return x,[]




def vowel_motion(x,lead,sounds,reference):
    """Rebalance vowel harmonics with the lead's relative motion and CHiAKi brightness."""
    from singing_phones import VOWELS
    from scipy.signal import stft,istft
    from scipy.ndimage import gaussian_filter
    if len(x)<4000 or len(lead)<len(x)*.4-160:
        return x,[]
    f,t,h=stft(x,40000,nperseg=1600,noverlap=1400)
    power=abs(h)**2
    energy=power.sum(0)
    mid=power[8:80].sum(0)
    high=power[96:208].sum(0)
    active=(energy>max(1.e-8,.035*energy.max()))&(mid>.42*energy)
    # A phone centre is only an anchor. Stop at energy gaps and consonants.
    mask=np.zeros_like(t)
    spans=[]
    for i,sound in enumerate(sounds):
        if sound.label not in VOWELS or sound.confidence<.65:
            continue
        c=sound.frame*.02+.01
        a=max(.05,c-.22)
        b=min(t[-1]-.05,c+.48)
        if i:
            prev=sounds[i-1]
            edge=prev.frame*.02+.01
            a=max(a,(edge+c)/2,edge+(.075 if prev.label not in VOWELS else 0))
        if i+1<len(sounds):
            nxt=sounds[i+1]
            edge=nxt.frame*.02+.01
            b=min(b,edge-(.09 if nxt.label not in VOWELS else 0),c+.72*(edge-c))
        k=int(np.argmin(abs(t-c)))
        if not active[k]:
            continue
        left=np.flatnonzero(~active[:k])
        right=np.flatnonzero(~active[k:])
        if left.size:a=max(a,t[left[-1]]+.02)
        if right.size:b=min(b,t[k+right[0]]-.02)
        if b-a<.14:
            continue
        strength=np.sin(np.pi*.5*np.clip(np.minimum(t-a,b-t)/.055,0,1))**2
        mask=np.maximum(mask,strength)
        spans.append(dict(startMs=round(float(a)*1000),endMs=round(float(b)*1000)))
    # Long, steady voiced regions sometimes have no CTC vowel peak.
    held=(mid>.72*energy)&(energy>.075*energy.max())&(high<.12*energy)
    for phone in sounds:
        if phone.label not in VOWELS:
            held[np.abs(t-(phone.frame*.02+.01))<.10]=False
    for left,right in np.flatnonzero(np.diff(np.r_[False,held,False])).reshape(-1,2):
        if right-left<110 or mask[left:right].any():
            continue
        a,b=t[left]+.06,t[right-1]-.06
        mask=np.maximum(mask,np.sin(np.pi*.5*np.clip(np.minimum(t-a,b-t)/.08,0,1))**2)
        spans.append(dict(startMs=round(float(a)*1000),endMs=round(float(b)*1000)))
    if not spans:
        return x,[]
    # Follow smooth changes in the source spectrum, never its absolute formants or phase.
    _,_,g=stft(lead,16000,nperseg=640,noverlap=560)
    n=min(len(t),g.shape[1])
    def movement(p):
        db=10*np.log10(gaussian_filter(p[:220,:n],(9,6))+1.e-9)
        db-=db.mean(0)
        return db-gaussian_filter1d(db,32,axis=1)
    difference=movement(abs(g)**2)-movement(power)
    excess=np.clip(np.log2((high+1.e-9)/(energy+1.e-9)/max(.01,reference[0])),0,3)
    tilt=np.interp(f[:220],[0,200,850,1700,3100,4300,5475],[0,0,.24,0,-1,-.65,0])
    gain=np.clip(.32*difference,-1.8,1.8)+tilt[:,None]*gaussian_filter1d(excess[:n],6)
    gain*=np.interp(f[:220],[0,250,4400,5475],[0,1,1,0])[:,None]
    delta=np.zeros_like(h)
    delta[:220,:n]=h[:220,:n]*(10**(gain/20)-1)
    diff=istft(delta,40000,nperseg=1600,noverlap=1400)[1][:len(x)]
    weight=np.interp(np.arange(len(x))/40000,t,mask)
    trial=(x+diff*weight).astype(x.dtype)
    if not np.isfinite(trial).all() or np.max(abs(trial))>=1 or np.max(abs(trial-x))<.0001:
        return x,[]
    return trial,spans



def review_vowels(x,lead,sounds,ref,protected,read,identity,guard):
    """Keep only vowel groups that survive PCM export, word and speaker checks."""
    pcm=(np.floor(x*32768)/32768).astype('float32')
    candidate,spans=vowel_motion(pcm,lead,sounds,ref)
    spans=sorted((s for s in spans if not any(
        s['startMs']<p['endMs']+40 and s['endMs']>p['startMs']-40 for p in protected)),
        key=lambda s:s['startMs'])
    if not spans:
        return x,[]
    groups=[]
    for span in spans:
        if not groups or span['startMs']-groups[-1][-1]['endMs']>650 or span['endMs']-span['startMs']>650:
            groups.append([])
        groups[-1].append(span)
    before=read(pcm)
    if not before:
        return x,[]
    for group in [spans]+(sorted(groups,key=len,reverse=True)[:2] if len(groups)>1 else []):
        guard()
        y=x.copy()
        for span in group:
            sl=slice(span['startMs']*40,span['endMs']*40)
            y[sl]=candidate[sl]
        check=(np.floor(y*32768)/32768).astype('float32')
        if not np.array_equal(pcm,check) and identity(pcm,check) and read(check)==before:
            accepted=[dict(s,kind='vowel') for s in group]
            # A softer sustain may pass even when the full phrase failed.
            held=[s for s in spans if s not in group and s['endMs']-s['startMs']>=650]
            if held:
                guard()
                extra=y.copy()
                for s in held:
                    sl=slice(s['startMs']*40,s['endMs']*40)
                    target=np.floor(candidate[sl]*32768)/32768
                    extra[sl]=pcm[sl]+.25*(target-pcm[sl])
                check=(np.floor(extra*32768)/32768).astype('float32')
                if identity(pcm,check) and read(check)==before:
                    return extra,accepted+[dict(s,kind='vowel',strength=.25) for s in held]
            return y,accepted
    return x,[]


def decoder_pass(voice,guide,baseline,shift,preset,reference):
    """Audition bounded decoder variations; retain baseline at joins and on uncertainty."""
    import hashlib,json,torch
    from singing_quality import Diction
    from singing_chiaki import guard
    from singing_preferences import identity
    from singing_review import Encoder,PIN
    root=voice.root
    guard(root)
    data=(root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_bytes()
    if hashlib.sha256(data).hexdigest()!=PIN:
        raise ValueError('Singing reference mismatch')
    refs=np.asarray(json.loads(data)['refs'])
    encoder=Encoder(root)
    diction=Diction(root)
    out=baseline.copy()
    accepted=[]
    def words(y):
        return [w for _,w in diction.transcribe(resample_poly(y,2,5))]
    for start in range(0,len(guide),320000):
        guard(root)
        segment=guide[start:start+320000]
        if len(segment)<32000 or np.std(segment)<.003:
            continue
        with torch.inference_mode():
            _,pitch=voice.pipeline.get_f0(segment,len(segment)//160,'rmvpe')
            pitch=pitch[:len(segment)//160]*2**(shift/12)
            if not np.any(pitch>0):
                continue
            articulation,pressure=controls(segment,pitch,reference)
            trial=voice.expressive_render(segment,pitch,'neutral',preset=preset,shift=shift,
                                           pressure_curve=pressure,articulation=articulation)
        if trial is None or not np.isfinite(trial).all():
            continue
        a=start*5//2
        old=baseline[a:a+len(trial)]
        if abs(len(trial)-len(segment)*2.5)>4000 or len(old)!=len(trial):
            continue
        trial=trial*min(.96/max(1.e-7,max(abs(trial))),np.std(old)/max(1.e-7,np.std(trial)))
        t=np.arange(len(old))
        mix=np.clip((np.minimum(t,len(old)-1-t)-2000)/1200,0,1)
        candidate=(old+mix*(trial-old)).astype(old.dtype)
        if not np.any(candidate!=old) or not identity(old,candidate,encoder,refs):
            continue
        # Long instrumental intros can make Whisper skip the entire lead.
        rms=np.std(old[:len(old)//800*800].reshape(-1,800),axis=1)
        voiced=np.flatnonzero(rms>max(.002,.05*rms.max()))
        if not len(voiced):
            continue
        lo=max(0,int(voiced[0])*800-8000)
        hi=min(len(old),int(voiced[-1]+1)*800+8000)
        before=words(old[lo:hi])
        if before and before==words(candidate[lo:hi]):
            out[a:a+len(old)]=candidate
            accepted.append(dict(start=a/40000,end=(a+len(old))/40000))
    return out,accepted
