"""Conservative offline phrasing for verified Mousey v2 leads."""
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter, map_coordinates
from scipy.signal import butter, sosfilt, sosfiltfilt
from singing_review import RATE,score,keeps_voice,qualified

DEPTH={'none':0,'light':12,'warm':21,'full':29}
BREATH={'before':0,'middle':.5,'after':1}

def runs(mask):
    return np.flatnonzero(np.diff(np.r_[False,mask,False])).reshape(-1,2)

def levels(x,rate):
    hop=rate//100
    frames=x[:len(x)//hop*hop].reshape(-1,hop)
    return np.sqrt(np.mean(frames**2,axis=1))

def choose_gap(part,quiet,occupied):
    where=part.get('breath')
    if where not in BREATH:
        return None
    target=part['start']+(part['end']-part['start'])*BREATH[where]
    options=[]
    for a,b in runs(quiet):
        # Guard the previous consonant and next attack, avoid long instrumental rests.
        if b-a<28 or b>=len(quiet)-2 or b-a>250:
            continue
        stop=int(b)-6
        start=max(int(a)+5,stop-34)
        if abs(stop/100-target)>1.65 or any(abs(start/100-t)<3.2 for t in occupied):
            continue
        options.append((abs(stop/100-target),start,stop))
    return min(options)[1:] if options else None

def air(length,sr,seed):
    # Filtered turbulent airflow with a gradual intake and quicker release.
    rng=np.random.default_rng(seed)
    t=np.linspace(0,1,length)
    noise=rng.standard_normal(length)
    def band(lo,hi):
        return sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),noise)
    signal=band(450,1350)*(.7-.3*t)+band(1550,3400)*(.35+.4*t)+.14*band(4000,7400)
    envelope=np.sin(np.pi*t**1.35)**1.7
    signal*=envelope*(1+.07*np.sin(2*np.pi*t*2.7))
    return signal/max(np.sqrt(np.mean(signal**2)),1e-8)

def held_notes(pitch):
    for a,b in runs((pitch>80)&(pitch<950)):
        if b-a<55:
            continue
        cents=1200*np.log2(pitch[a:b])
        center=gaussian_filter1d(median_filter(cents,5),4)
        steady=(abs(cents-center)<75)&(abs(np.gradient(center))<5)
        for left,right in runs(steady):
            if right-left<52 or np.ptp(center[left:right])>105:
                continue
            note=cents[left:right]
            existing=sosfiltfilt(butter(2,[4,8],fs=100,btype='bandpass',output='sos'),note)
            yield int(a+left),int(a+right),float(np.percentile(abs(existing),85))

def vibrate(x,sr,depth,seed):
    # Integrate small pitch deviations as fractional sample offsets. Both endpoints
    # stay fixed, so the rest of the performance and the backing remain in sync.
    t=np.arange(len(x))/sr
    rate=4.95+.18*np.sin(seed)+.35*t/t[-1]+.10*np.sin(2*np.pi*1.1*t)
    attack=np.clip((t-.14)/.23,0,1)
    release=np.clip((t[-1]-t)/.105,0,1)
    env=np.sin(attack*np.pi/2)**2*np.sin(release*np.pi/2)**2
    wave=np.sin(2*np.pi*np.cumsum(rate)/sr)
    speed=np.exp2(depth*env*wave/1200)-1
    speed-=env*speed.sum()/max(env.sum(),1)
    positions=np.arange(len(x))+np.cumsum(speed)
    return map_coordinates(x,[positions],order=3,mode='nearest')

def locate_focus(parts,delivery,intervals):
    import re
    for part in parts:
        start,end=part['start'],part['end']
        cue=next((p.get('focus') for p in delivery or [] if isinstance(p,dict)
                  and p.get('start')==start and p.get('end')==end),None)
        if not isinstance(cue,dict) or cue.get('action') not in ('emphasize','soften','sustain'):
            continue
        word=cue.get('word')
        if not isinstance(word,str) or not re.fullmatch("[a-z]+(?:'[a-z]+)?|[ぁ-ヺ一-鿿ー]+",word):
            continue
        hits=[(i,j) for token,i,j in intervals if start<=(i+j)/2<end
              and token.strip(" .,!?、。！？").lower()==word]
        if len(hits)==1:
            i,j=hits[0]
            if start-.05<=i<j<=end+.05 and .12<=j-i<=2.5:
                part['focusSpan']=(max(start,i),min(end,j),cue['action'])


def shape_focus(audio,sr,f0,span,left):
    """Support a single voiced nucleus without moving note or consonant boundaries."""
    start,end,action=span
    i,j=round(start*100)-left,round(end*100)-left
    if i<0 or j>len(f0) or j<=i:
        return None
    a,b=max(runs(f0[i:j]>65),key=lambda pair:pair[1]-pair[0],default=(0,0))
    if b-a<10:
        return None
    a,b=int(i+a),int(i+b)
    hop=sr//100
    x=audio[a*hop:b*hop]
    t=np.linspace(0,1,len(x))
    if action=='sustain':
        if b-a<28:
            return None
        energy=levels(x,sr)
        mid,late=np.median(energy[len(energy)//4:len(energy)//2]),np.median(energy[-len(energy)//3:])
        if not .25*mid<late<.85*mid:
            return None
        db=min(1.6,10*np.log10(mid/late))*np.sin(np.pi*np.clip((t-.32)/.68,0,1))**2
    else:
        db=(1.5 if action=='emphasize' else -1.5)*np.sin(np.pi*t)**2
    x*=10**(db/20)
    return dict(start=(a+left)/100,end=(b+left)/100,action=action)


# Relative body, presence and upper harmonics in dB. Never synthesize breath noise here.
COLORS={'tender':(1.,-1.2,.9),'wistful':(.65,-.85,.65),'calm':(.55,-.65,-.4),
        'hopeful':(.25,.65,.65),'joyful':(-.3,1.,.8),'defiant':(.65,1.6,-.45),
        'tense':(-.55,1.25,.25)}


def performance_reference(data,examples):
    if examples or not isinstance(data,dict):
        return None
    tone=data.get('tone')
    songs=data.get('songs')
    if (type(songs) is not int or not 2<=songs<=12 or not isinstance(tone,list)
            or len(tone)!=3 or not all(type(v) in (int,float) and -100<=v<=100 for v in tone)
            or max(tone[:2])>0 or tone[2]<0):
        return None
    return data


def vocal_color(x,sr,pitch,part,examples=None,reference=None):
    """Shape existing harmonics inside voiced runs and match their original energy."""
    from singing_listener import tone_profile,preference_cost
    mood=part.get('mood')
    if mood not in COLORS or sr<16000 or not np.isfinite(x).all():
        return None
    hop=sr//100
    n=min(len(pitch),len(x)//hop)
    if n<20:
        return None
    level=levels(x,sr)[:n]
    voiced=(pitch[:n]>65)&(pitch[:n]<1100)&(level>max(.003,.12*np.percentile(level,90)))
    windows=[(int(a+1)*hop,int(b-1)*hop) for a,b in runs(voiced) if b-a>=10]
    if sum(b-a for a,b in windows)<.18*sr:
        return None
    env=np.zeros(len(x))
    for a,b in windows:
        ramp=np.minimum(np.arange(b-a),np.arange(b-a)[::-1])
        env[a:b]=np.sin(np.pi/2*np.minimum(1,ramp/(.035*sr)))**2
    contour={'swell':(.55,1.),'release':(1.,.55),'accent':(1.,.6)}
    env*=np.linspace(*contour.get(part.get('gesture'),(.85,.85)),len(x))
    delta=np.zeros(len(x))
    for band,db in zip(((220,950),(1550,3800),(4400,7400)),COLORS[mood]):
        filtered=sosfiltfilt(butter(2,band,btype='bandpass',fs=sr,output='sos'),x)
        delta+=filtered*(10**(db/20)-1)
    # Remove the component parallel to the original so a louder take cannot win.
    for a,b in windows:
        block=x[a:b].astype(float)
        change=delta[a:b]
        change-=block*((block*env[a:b])@change/max(1e-10,(block*env[a:b])@block))
    delta*=env
    if np.linalg.norm(delta)<.001*np.linalg.norm(x):
        return None
    options=[]
    strengths=(1.,.55)
    matching=False
    if reference and not examples:
        target=np.asarray(reference['tone'])
        prior=tone_profile(x,sr)
        # Different vowels or recording conditions can make the old tone irrelevant.
        if prior is not None and np.all(abs(target-prior)<=[6,8,5]):
            matching=True
            strengths=(1.,.8,.55,1.15) if reference.get('sameGenre') is True else (1.,.8)
    for strength in strengths:
        trial=(x+delta*strength).astype(x.dtype)
        if np.max(abs(trial))>=.985:
            continue
        cost=preference_cost(tone_profile(trial,sr),examples) if examples else 0.
        if matching:
            tone=tone_profile(trial,sr)
            if tone is None:
                continue
            cost=float(np.mean(((target-tone)/[6,8,4])**2))+.01*abs(strength-1)
        options.append((cost,strength,trial))
    if not options:
        return None
    cost,strength,trial=min(options,key=lambda item:item[0])
    if examples and cost>preference_cost(tone_profile(x,sr),examples)+.0005:
        return None
    return trial,strength


def register_bridge(x,sr,f):
    """Measure and soften abrupt H1/H2 changes inside a continuous pitch glide."""
    from scipy.ndimage import maximum_filter1d,minimum_filter1d
    hop=sr//100
    correction=np.zeros(len(f))
    notes=12*np.log2(f/f[0])
    if len(f)<24 or np.ptp(notes)<3:
        return correction
    # Follow the changing period instead of reading fixed FFT bins on a slide.
    phase=np.cumsum(np.repeat(f,hop))*(2*np.pi/sr)
    carrier=np.exp(-1j*phase)
    wave=x[:len(phase)]
    def smooth(values):
        frames=values.reshape(-1,hop).mean(axis=1)
        return gaussian_filter1d(frames,1.2)
    one=abs(smooth(wave*carrier))
    two=abs(smooth(wave*carrier**2))
    power=smooth(wave**2)
    ratio=20*np.log10((one+1e-7)/(two+1e-7))
    moving=abs(gaussian_filter1d(notes,4,order=1))>.09
    stable=(2*(one**2+two**2)>.42*power)&(np.minimum(one,two)**2>.007*power)
    stable&=maximum_filter1d(power,9)<3*minimum_filter1d(power,9)
    stable&=maximum_filter1d(abs(np.diff(notes,prepend=notes[0])),7)<1.5
    for a,b in runs(stable):
        if b-a<18 or np.ptp(notes[a:b])<3:
            continue
        balance=ratio[a:b]
        residual=gaussian_filter1d(balance,5,mode='nearest')-balance
        fade=np.clip(np.minimum(np.arange(b-a),np.arange(b-a)[::-1])/5,0,1)
        amount=np.sign(residual)*np.maximum(abs(residual)-.45,0)*.65
        correction[a:b]=fade*gaussian_filter1d(np.clip(amount,-1.6,1.6)*moving[a:b],1)
    return correction

def register_blend(x,sr,pitch,expected,mood):
    """Vary fundamental prominence with pitch. Preserve phase and frame energy."""
    from singing_pitch import MANA_TARGET_HZ
    hop=sr//100
    n=min(len(x)//hop,len(pitch),len(expected))
    if n<20 or mood not in COLORS or sr<16000:
        return None
    f,g=pitch[:n],expected[:n]
    reliable=(f>=120)&(f<=900)&(g>0)&(abs(f-g)<.05*g)&(levels(x,sr)[:n]>.004)
    delta=np.zeros(len(x))
    win=np.hanning(4*hop+1)[:-1]**.5
    hz=np.fft.rfftfreq(len(win),1/sr)
    changes=[]
    bridged=0
    lightness={'tender':1.5,'wistful':1.35,'calm':1.15,'defiant':.55,'tense':.7}.get(mood,1.)
    for a,b in runs(reliable):
        if b-a<14:
            continue
        # Smooth in semitones within each voiced run so vibrato cannot pump the tone.
        notes=12*np.log2(f[a:b]/MANA_TARGET_HZ)
        curve=gaussian_filter1d(median_filter(notes,5,mode='nearest'),5,mode='nearest')
        db=np.interp(curve,[-8,-2,2,9,15],[-.85,0,0,lightness,1.35*lightness])
        bridge=register_bridge(x[a*hop:b*hop],sr,f[a:b])
        for k in range(2,b-a-1):
            gain=np.clip(db[k]+bridge[k],-2.,2.5)*min(1.,(k-1)/5,(b-a-k-1)/5)
            if abs(gain)<.05:
                continue
            i=a+k
            region=slice((i-2)*hop,(i+2)*hop)
            frame=x[region]*win
            spectrum=np.fft.rfft(frame)
            weight=np.exp(-.5*((hz-f[i])/max(32,.16*f[i]))**2)
            energy=abs(spectrum)**2
            power=energy.sum()
            if power<1e-8 or energy@weight<.08*power:
                continue
            shaped=spectrum*(1+weight*(10**(gain/20)-1))
            shaped*=np.sqrt(power/np.sum(abs(shaped)**2))
            delta[region]+=(np.fft.irfft(shaped)-frame)*win*.5
            changes.append(float(gain))
            bridged+=int(abs(bridge[k])>=.1)
    if len(changes)<10:
        return None
    return (x+delta).astype(x.dtype),dict(frames=len(changes),bridgeFrames=bridged,minDb=round(min(changes),2),
                                         maxDb=round(max(changes),2))


def ornament_plan(part,pitch,guide,energy):
    """Choose one small gesture on a steady vowel shared by both performances."""
    mood,gesture=part.get('mood'),part.get('gesture')
    if mood not in COLORS or mood=='calm' or gesture=='hold':
        return None
    n=min(len(pitch),len(guide),len(energy))
    choices=[]
    for a,b,present in held_notes(pitch[:n]):
        if present>12 or b-a<60:
            continue
        f,g=pitch[a:b],guide[a:b]
        v=energy[a:b]
        if (not np.all(np.isfinite(g)&(g>65)) or min(v)<max(.004,.32*np.median(v))
                or np.ptp(1200*np.log2(g))>48 or np.ptp(1200*np.log2(f))>48
                or np.max(abs(1200*np.log2(f/g)))>35):
            continue
        if (mood in ('wistful','tender','tense') and gesture in ('release','swell')
                and part.get('arc',{}).get('intensity',0)>=3):
            # Keep the catch inside the vowel, clear of the consonant and release.
            start=b-38 if gesture=='release' else a+12
            local=energy[start:start+24]
            if (min(local)>.68*np.median(v) and max(local)<1.6*np.median(v)
                    and np.std(1200*np.log2(pitch[start:start+24]))<10):
                depth={'tender':24,'wistful':30,'tense':34}[mood]
                choices.append((b-a,start,start+24,'catch',depth))
                continue
        if gesture=='release':
            start,end,kind=b-41,b-5,'fall'
        elif mood in ('joyful','hopeful') and b-a>=85 and gesture=='swell':
            start,end,kind=b-57,b-7,'turn'
        elif gesture in ('accent','swell'):
            start,end,kind=a+5,a+41,'scoop'
        else:
            continue
        depth=28 if mood in ('tender','wistful') else 40
        choices.append((b-a,start,end,kind,depth))
    return max(choices)[1:] if choices else None


def slide_plan(part,pitch,guide,energy):
    """Find a quick step between connected notes with two stable anchors."""
    mood=part.get('mood')
    if mood not in ('wistful','tender','hopeful','calm') or part.get('gesture')=='accent':
        return None
    n=min(len(pitch),len(guide),len(energy))
    f,g,v=pitch[:n],guide[:n],energy[:n]
    safe=(f>90)&(f<820)&(g>90)&(v>.005)&(abs(f-g)<.023*g)
    choices=[]
    for left,right in runs(safe):
        if right-left<28:
            continue
        cents=1200*np.log2(f[left:right])
        for k in np.flatnonzero(abs(np.diff(cents))>28)+1:
            if k<14 or k+14>len(cents):
                continue
            a=int(left+k)-12
            b=a+24
            note=cents[k-12:k+12]
            step=np.median(note[-6:])-np.median(note[:6])
            if (not 100<=abs(step)<=480 or max(np.ptp(note[:6]),np.ptp(note[-6:]))>45
                    or np.sum(abs(np.diff(note)))>abs(step)+100
                    or min(v[a:b])<.48*np.median(v[a:b])):
                continue
            slope=abs(np.diff(note))
            if slope[11]<max(slope) or slope[11]>155:
                continue
            depth={'wistful':42,'tender':36,'hopeful':32,'calm':26}[mood]
            choices.append((float(slope[11]),a,b,'slide',depth))
    return max(choices)[1:] if choices else None


def ornament_audio(x,kind,depth,pitch=None):
    # Balance the speed change inside the gesture so its endpoints stay in sync.
    t=np.linspace(0,1,len(x))
    if kind=='slide':
        cents=1200*np.log2(pitch)
        correction=gaussian_filter1d(cents,3,mode='nearest')-cents
        curve=np.interp(t,np.arange(len(cents))/len(cents),correction)*np.sin(np.pi*t)**2
        depth=min(depth,np.max(abs(curve)))
        if depth<1:
            return x.copy()
    elif kind=='catch':
        # Short upward slip followed by a gentler settling pitch.
        curve=np.exp(-((t-.38)/.12)**2)-.55*np.exp(-((t-.65)/.21)**2)
        curve*=np.sin(np.pi*t)**2
    elif kind=='turn':
        curve=np.sin(2*np.pi*t)*np.sin(np.pi*t)**2
    else:
        u=1-t if kind=='fall' else t
        curve=-np.sin(np.pi*np.minimum(1,u/.34))**2
        curve+=.34/.66*np.sin(np.pi*np.maximum(0,(u-.34)/.66))**2
    speed=np.exp2(depth*curve/(1200*np.max(abs(curve))))-1
    env=np.sin(np.pi*t)**2
    speed-=env*speed.sum()/env.sum()
    pos=np.arange(len(x))+np.cumsum(speed)
    y=map_coordinates(x,[pos],order=3,mode='nearest')
    if kind=='catch':
        dip=np.exp(-((t-.41)/.14)**2)*env
        y*=10**(-min(3.5,depth*.09)*dip/20)
    y[0],y[-1]=x[0],x[-1]
    return y


def rhythm_beats(backing,sr,duration):
    import librosa
    if abs(backing.shape[-1]/sr-duration)>.1 or duration<6:
        return []
    mono=backing.mean(axis=0) if backing.ndim==2 else backing
    y=librosa.resample(mono,orig_sr=sr,target_sr=16000)
    if not np.isfinite(y).all() or y.std()<.001:
        return []
    onset=librosa.onset.onset_strength(y=y,sr=16000,hop_length=160)
    _,beats=librosa.beat.beat_track(onset_envelope=onset,sr=16000,hop_length=160)
    threshold=max(.1,np.median(onset))
    return [int(i) for i in beats if max(onset[max(0,i-2):i+3])>threshold]


def rhythm_plan(part,beats,lo,quiet,voiced):
    """Place one isolated sung group slightly ahead of or behind a steady beat."""
    mood=part.get('mood')
    intensity=part.get('arc',{}).get('intensity',3)
    if mood in ('tender','wistful','calm') and intensity<=3:
        sign=1
    elif mood in ('joyful','defiant') and intensity>=4:
        sign=-1
    else:
        return None
    gaps=[(int(a),int(b)) for a,b in runs(quiet) if b-a>=6]
    choices=[]
    for (_,a),(b,_) in zip(gaps,gaps[1:]):
        if not 24<=b-a<=220:
            continue
        notes=np.flatnonzero(voiced[a:b])
        if len(notes)<.4*(b-a) or notes[0]>25:
            continue
        onset=a+int(notes[0])
        for prev,beat,nxt in zip(beats,beats[1:],beats[2:]):
            period=nxt-beat
            if not 32<=period<=95 or abs(period-(beat-prev))>4:
                continue
            offset=10*(lo+onset-beat)
            if abs(offset)>30 or sign*offset>=10:
                continue
            ms=sign*min(20,round(period*.28))
            if sign*(offset+ms)<=0 or abs(offset+ms)>24:
                continue
            choices.append((abs(offset),a,b,ms,int(beat),lo+onset))
    return min(choices)[1:] if choices else None


def move_phrase(x,sr,a,b,ms):
    # Crossfade only in the surrounding silence. No resampling or cumulative drift.
    hop=sr//100
    start,end=(a-3)*hop,(b+3)*hop
    shift=round(ms*sr/1000)
    y=x.copy()
    mix=np.ones(end-start)
    mix[:hop]=np.sin(np.linspace(0,np.pi/2,hop))**2
    mix[-hop:]=mix[:hop][::-1]
    y[start:end]=x[start:end]*(1-mix)+x[start-shift:end-shift]*mix
    return y


def accompaniment_map(backing,sr):
    """Estimate a diatonic key and beat grid once from the actual instrumental."""
    import librosa
    from vocal_harmony import choose_key
    y=librosa.resample(backing.mean(axis=0),orig_sr=sr,target_sr=16000)
    if len(y)<6*16000 or not np.isfinite(y).all() or np.std(y)<.001:
        return None
    hop=320
    _,beats=librosa.beat.beat_track(y=y,sr=16000,hop_length=hop)
    if len(beats)<6:
        return None
    chroma=librosa.feature.chroma_stft(y=y,sr=16000,n_fft=4096,hop_length=hop,norm=None)
    hist=chroma.sum(axis=1).astype(float)
    if hist.sum()<=0 or np.ptp(hist)<1e-6:
        return None
    hist/=hist.sum()
    tonic,mode=choose_key([(0,1,k,w) for k,w in enumerate(hist)],'auto')
    scale={(tonic+i)%12 for i in ([0,2,4,5,7,9,11] if mode=='major' else [0,2,3,5,7,8,10])}
    if hist[list(scale)].sum()<.74 or np.count_nonzero(hist>.045)<4:
        return None
    return dict(beats=beats*2,chroma=chroma,scale=scale,key=f'{tonic}:{mode}')


def run_plan(music,lo,cue,pitch):
    """Two scale neighbours on weak subdivisions returning to a stable chord tone."""
    if not music or cue[2]!='turn':
        return None
    a,b=cue[:2]
    midi=69+12*np.log2(np.median(pitch[a:b])/440)
    note=int(round(midi))
    if abs(midi-note)>.22 or not all((note+d)%12 in music['scale'] for d in (-2,0,2)):
        return None
    for prev,beat,end in zip(music['beats'],music['beats'][1:],music['beats'][2:]):
        size=int(end-beat)
        if not 40<=size<=72 or abs(size-(beat-prev))>4:
            continue
        start=int(beat+round(size/4))
        finish=int(beat+round(3*size/4))
        if not lo+a<=start<finish<=lo+b:
            continue
        chords=[]
        for block in np.array_split(music['chroma'][:,beat//2:end//2],2,axis=1):
            if not block.size:
                return None
            energy=block.mean(axis=1)
            if energy.max()<1e-6:
                return None
            triad=set(np.argsort(energy)[-3:])
            if (note%12 not in triad or not triad<=music['scale'] or
                    not any({r,(r+third)%12,(r+7)%12}==triad for r in triad for third in (3,4))
                    or energy[list(triad)].sum()<.56*energy.sum()
                    or min(energy[list(triad)])<.15*energy.max()):
                return None
            chords.append(triad)
        if chords[0]==chords[1]:
            # Continue the approach to the held note if a preceding note is clear.
            prior=pitch[max(0,a-110):max(0,a-45)]
            prior=prior[(prior>65)&(prior<950)]
            step=-2 if len(prior)>=12 and np.median(prior)>np.median(pitch[a:b])*1.06 else 2
            return dict(start=start/100,end=finish/100,kind='run',key=music['key'],
                        chord=sorted(map(int,chords[0])),notes=[note,note+step,note-step,note])
    return None


def run_speed(t,descending=False):
    # A longer lower neighbour balances the faster upper one exactly in continuous time.
    if descending:
        t=1-t
    up=2**(2/12)
    split=1/(1+up)
    u=np.where(t<split,t/split,(t-split)/(1-split))
    fade=np.sin(np.pi/2*np.clip(np.minimum(u,1-u)/.23,0,1))**2
    return 1+np.where(t<split,up-1,1/up-1)*fade


def run_target(f0,offset,events):
    result=np.asarray(f0,dtype=float).copy()
    times=offset+np.arange(len(f0))/100
    for event in events:
        t=(times-event['start'])/(event['end']-event['start'])
        mask=(t>=0)&(t<=1)
        notes=event.get('notes',[0,2])
        result[mask]*=run_speed(t[mask],notes[1]<notes[0])
    return result


def run_audio(x,descending=False):
    speed=run_speed(np.linspace(0,1,len(x)),descending)-1
    pos=np.arange(len(x))+np.cumsum(speed-speed.mean())
    y=map_coordinates(x,[pos],order=3,mode='nearest')
    y[0],y[-1]=x[0],x[-1]
    return y


def ornament_preference(history,kind):
    """Only use matching mood and gesture examples supplied by the saved library."""
    rows=[r for r in history[:32] if isinstance(r,dict) and r.get('kind')==kind
          and r.get('vote') in (None,'more','less')] if isinstance(history,list) else []
    votes=[r for r in rows if r.get('vote')]
    if votes:
        balance=sum(1 if r['vote']=='more' else -1 for r in votes)
        if not balance:
            return 0,None,None
        selected=[r for r in votes if r['vote']=='more']
        strength,basis=(2 if balance>0 else -2),'listener'
    elif len(rows)>=2:
        selected=rows
        strength,basis=1,'takes'
    else:
        return 0,None,None
    directions=sum(1 if r.get('direction')=='up' else -1 if r.get('direction')=='down' else 0
                   for r in selected)
    direction='up' if directions>0 else 'down' if directions<0 else None
    return strength,basis,direction


def mark_ornament(event,baseline,metrics,basis):
    event['strong']=bool(metrics['score']>=baseline['score'] and
                         metrics['similarity']>=baseline['similarity']-.001 and
                         metrics['offNote']<=baseline['offNote']+.002)
    if basis:
        event['basis']=basis
    return event


def vocal_power(x,sr,pitch,expected,part):
    """Give strong vowels more harmonic presence at the same frame energy."""
    arc=part.get('arc',{})
    intensity=arc.get('intensity',0)
    if (sr<16000 or intensity<4 or part.get('mood') not in ('defiant','joyful','hopeful')
            or arc.get('section') not in ('build','chorus','bridge')):
        return None
    return harmonic_delivery(x,sr,pitch,expected,arc)


def light_high_notes(x,sr,pitch,expected,part):
    """Thin upper harmonics only on soft high vowels with a clear fundamental."""
    from singing_pitch import MANA_TARGET_HZ
    arc=part.get('arc',{})
    if (sr<16000 or part.get('mood') not in ('tender','wistful','calm','hopeful')
            or arc.get('intensity',3)>3 or part.get('gesture')=='accent'):
        return None
    return harmonic_delivery(x,sr,pitch,expected,arc,high=MANA_TARGET_HZ*2**(5/12))


def harmonic_delivery(x,sr,pitch,expected,arc,high=None):
    intensity=arc.get('intensity',3)
    hop=sr//100
    n=min(len(x)//hop,len(pitch),len(expected))
    if n<30 or not np.isfinite(x).all():
        return None
    f,g=pitch[:n],expected[:n]
    rms=levels(x,sr)[:n]
    safe=(f>=200)&(f<=700)&(abs(f-g)<.035*g)&(rms>max(.005,.4*np.percentile(rms,90)))
    if high:
        safe&=(f>=high)&(g>=high)
    win=np.sqrt(np.hanning(4*hop+1)[:-1])
    hz=np.fft.rfftfreq(len(win),1/sr)
    delta=np.zeros_like(x,dtype=float)
    gains=[]
    for a,b in runs(safe):
        if b-a<26:
            continue
        for i in range(a+3,b-3):
            region=slice((i-2)*hop,(i+2)*hop)
            frame=x[region]*win
            spec=np.fft.rfft(frame)
            energy=abs(spec)**2
            total=energy.sum()
            if total<1e-8 or energy[hz>=3500].sum()>.1*total:
                continue
            harmonic=np.rint(hz/f[i])
            weight=np.exp(-.5*((hz-harmonic*f[i])/45)**2)
            weight*= (harmonic>=2)&(harmonic<=5)&(hz<3000)
            share=energy@weight/total
            fade=min(1,(i-a-2)/7,(b-i-3)/7)
            if high:
                fundamental=energy[abs(hz-f[i])<65].sum()/total
                if fundamental<.16 or share<.12 or fundamental+share<.68:
                    continue
                # Keep the second harmonic for vowel clarity. Taper progressively above it.
                weight*=np.clip(.45+.28*(harmonic-2),0,1)
                lift=min(1.,12*np.log2(f[i]/high)/4)
                gain=-(2.5-.4*intensity)*fade*lift*min(1,(share-.12)/.24)
            else:
                if not .06<share<.58:
                    continue
                gain=(1.4+.8*(intensity-4))*min(fade,(.58-share)/.28)
                if arc['section']=='build':
                    gain*=.45+.55*i/n
            if abs(gain)<.1:
                continue
            shaped=spec*(1+weight*np.expm1(gain*np.log(10)/20))
            shaped*=np.sqrt(total/np.sum(abs(shaped)**2))
            delta[region]+=(np.fft.irfft(shaped)-frame)*win*.5
            gains.append(gain)
    if len(gains)<15:
        return None
    y=(x+delta).astype(x.dtype)
    if np.max(abs(y))>=.985 or abs(20*np.log10(y.std()/x.std()))>.15:
        return None
    return y,dict(frames=len(gains),peakDb=round(float(max(gains,key=abs)),2))


def phonation_plan(part,pitch,expected,energy):
    """Find a sustained vowel interior. Preserve attacks, consonants and note releases."""
    mood=part.get('mood')
    intensity=part.get('arc',{}).get('intensity',3)
    if mood in ('tender','wistful') and intensity<=3:
        style='airy'
    elif mood in ('defiant','joyful') and intensity>=4:
        style='firm'
    else:
        return None
    options=[]
    for a,b,_ in held_notes(pitch):
        if b-a<62 or b>min(len(expected),len(energy)):
            continue
        f,g=pitch[a:b],expected[a:b]
        v=energy[a:b]
        if (not np.all((g>80)&(g<850)) or min(v)<max(.005,.35*np.median(v))
                or np.max(abs(1200*np.log2(f/g)))>60):
            continue
        if style=='airy':
            i,j=max(a+9,b-40),b-8
        else:
            i,j=a+8,min(b-9,a+74)
        options.append((b-a,i,j,style))
    return max(options)[1:] if options else None


def periodicity(x,sr,pitch):
    """Median waveform correlation one pitch period apart on overlapping short frames."""
    hop=sr//100
    values=[]
    for i in range(2,len(pitch)-2,2):
        lag=int(round(sr/pitch[i]))
        frame=x[(i-2)*hop:(i+2)*hop].astype(float)
        if lag<2 or lag>=len(frame)//2:
            continue
        frame-=frame.mean()
        a,b=frame[:-lag],frame[lag:]
        values.append((a@b)/max(1e-9,np.linalg.norm(a)*np.linalg.norm(b)))
    return float(np.median(values)) if values else 0.


def phonation_trial(review,source,current,pitch,span):
    from singing_phones import aligned_splice
    from singing_listener import tone_profile
    c=review.converter
    sr=c.sample_rate
    hop=sr//100
    i,j,style=span
    lo=max(0,i-70)
    hi=min(len(source)//160,len(pitch),j+70)
    region=slice(i*hop,j*hop)
    f=pitch[i:j]
    if len(f)!=j-i or not np.all((f>80)&(f<850)):
        return None
    x=current[region]
    old=periodicity(x,sr,f)
    if old<.75 or (style=='airy' and old<.9):
        return None
    try:
        voice=c.expressive_render(source[lo*160:hi*160],pitch[lo:hi].copy(),style)
    except (RuntimeError,ValueError):
        return None
    if voice is None or len(voice)<(j-lo+4)*hop or not np.isfinite(voice).all():
        return None
    # Follow the already reviewed lead's level contour, including deliberate word emphasis.
    base=current[lo*hop:hi*hop]
    n=min(len(voice),len(base))//hop
    energy=levels(voice,sr)[:n]
    ratio=levels(base,sr)[:n]/np.maximum(energy,.001)
    if not .45<np.median(ratio[i-lo:j-lo])<2.2:
        return None
    rendered=current.copy()
    gain=gaussian_filter1d(np.clip(ratio,.45,2.2),2)
    rendered[lo*hop:(lo+n)*hop]=voice[:n*hop]*np.interp(
        np.arange(n*hop)/hop,np.arange(n)+.5,gain)
    trial=aligned_splice(current,rendered,sr,(i,j),True)
    if trial is None:
        return None
    y=trial[region]
    tone,updated=tone_profile(x,sr),tone_profile(y,sr)
    if tone is None or updated is None or np.max(abs(np.subtract(tone,updated)))>5:
        return None
    if abs(20*np.log10(max(y.std(),1e-7)/max(x.std(),1e-7)))>1.5:
        return None
    return trial,old


def express_words(audio,sr,f0,left,part,cues):
    """Shape the attack and release of verified stressed vowels without retiming."""
    mood=part.get('mood')
    soft=mood in ('tender','wistful','calm')
    focus=part.get('focusSpan')
    choices=[]
    hop=sr//100
    for cue in cues:
        start,end=cue['start'],cue['end']
        if not part['start']<=start<end<=part['end'] or (focus and start<focus[1] and end>focus[0]):
            continue
        i,j=round(start*100)-left,round(end*100)-left
        if i<0 or j>len(f0) or j-i<10 or not np.all((f0[i:j]>65)&(f0[i:j]<850)):
            continue
        x=audio[i*hop:j*hop]
        if len(x)!=(j-i)*hop or np.max(abs(x))<.005:
            continue
        if cue['ending'] and soft:
            action,attack,release='taper',.35,-1.05
        elif cue['clustered'] or mood in ('defiant','tense'):
            action,attack,release='accent',1.15,-.25
        elif soft:
            action,attack,release='ease in',-.7,.45
        else:
            action,attack,release='lift',.25,1.
        t=np.linspace(0,1,len(x))
        curve=attack*np.sin(np.pi*np.minimum(1,t/.66))**2+release*np.sin(np.pi*np.maximum(0,(t-.34)/.66))**2
        trial=x*10**(curve/20)
        if np.isfinite(trial).all() and np.max(abs(trial))<.99:
            x[:]=trial
            choices.append(dict(word=cue['word'],start=start,end=end,action=action))
    return choices


def articulate(audio,sr,f0,left,part,cues):
    """Move an internal vowel boundary by whole pitch cycles, returning to the beat."""
    choices=[]
    focus=part.get('focusSpan')
    soft=part.get('mood') in ('calm','wistful','tender')
    width=round(.018*sr)
    occupied=0
    for cue in cues:
        for unit in cue.get('syllables',()):
            a,b=unit['center'],unit['releaseAt']
            if (a-.04<part['start'] or b+.04>part['end']
                    or (focus and a-.04<focus[1] and b+.04>focus[0])):
                continue
            i,j=round(a*100)-left,round(b*100)-left
            if i<4 or j+4>len(f0):
                continue
            pitch=f0[i-3:i+4]
            if not np.all((pitch>90)&(pitch<750)):
                continue
            movement=1200*np.log2(max(pitch)/min(pitch))
            if movement>155:
                continue
            hold=unit['stressed'] and movement<85 and (soft or cue['ending'] or b-a>=.19)
            period=sr/np.median(pitch)
            cycles=max(1,round(sr*(.012 if hold else .008)/period))
            lo,hi=i*(sr//100),j*(sr//100)
            if lo-width<occupied or hi+2*width>len(audio):
                continue
            def similarity(delta):
                x=audio[lo-width:lo+width]
                y=audio[lo-width-delta:lo+width-delta]
                return float(np.dot(x,y)/(np.linalg.norm(x)*np.linalg.norm(y)+1e-10))
            guess=round(cycles*period)*(1 if hold else -1)
            radius=max(1,round(.1*period))
            shift=max(range(guess-radius,guess+radius+1),key=similarity)
            if similarity(shift)<.83:
                continue
            # Crossfade into the shifted vowel, then out inside the consonant.
            x=audio[lo-width:hi+width]
            y=audio[lo-width-shift:hi+width-shift]
            tail=x[-2*width:]
            other=y[-2*width:]
            corr=float(np.dot(tail,other)/(np.linalg.norm(tail)*np.linalg.norm(other)+1e-10))
            if (np.std(tail)<.001 or corr<-.15 or
                    (unit['release'] in ('M','N','L','R') and corr<.65)):
                continue
            w=np.ones(len(x))
            fade=np.sin(np.linspace(0,np.pi/2,2*width))**2
            w[:2*width],w[-2*width:]=fade,fade[::-1]
            trial=(1-w)*x+w*y
            trial[-2*width:]/=np.sqrt(1-2*(1-min(corr,1))*fade*(1-fade))
            if not np.isfinite(trial).all() or np.max(abs(trial))>=.99:
                continue
            x[:]=trial
            occupied=hi+width
            choices.append(dict(unit,word=cue['word'],vowelMs=round(1000*shift/sr,2)))
    return choices


def shape_phrases(audio,sr,f0,left,part,groups):
    """Build a continuous gain curve through a phrase's voiced syllable centers."""
    from scipy.interpolate import PchipInterpolator
    applied=[]
    hop=sr//100
    occupied=0
    focus=part.get('focusSpan')
    for group in groups:
        units=[u for word in group for u in word['vowels']]
        if len(units)<2:
            continue
        start,end=units[0]['start'],units[-1]['end']
        if not part['start']<=start<end<=part['end'] or (focus and start<focus[1] and end>focus[0]):
            continue
        a,b=round(start*100)-left,round(end*100)-left
        centers=np.array([round(u['center']*100)-left for u in units])
        if a<occupied or b>len(f0) or b*hop>len(audio) or np.min(np.diff([a,*centers,b]))<2:
            continue
        gaps=runs(f0[a:b]<65)
        if any(j-i>=40 for i,j in gaps):
            continue
        pitch=np.array([np.median(f0[i-1:i+2]) for i in centers])
        level=np.array([np.std(audio[(i-2)*hop:(i+2)*hop]) for i in centers])
        if not np.all((pitch>65)&(pitch<850)&(level>.003)):
            continue
        position=(centers-centers[0])/(centers[-1]-centers[0])
        gesture=part.get('gesture')
        soft=part.get('mood') in ('wistful','tender','calm')
        if gesture=='release' or (soft and gesture!='swell'):
            arc=.45-1.35*position**2
            action='taper'
        elif gesture=='swell' or part.get('mood') in ('hopeful','joyful'):
            arc=1.4*position-.55
            action='build'
        else:
            arc=.8*np.sin(position*np.pi)-.25
            action='sustain'
        stress=np.array([.32 if u['strong'] else -.45 for u in units])
        contour=np.clip(12*np.log2(pitch/np.median(pitch)),-4,4)
        balance=np.clip(20*np.log10(np.median(level)/level),-4,4)
        gains=np.clip(arc+stress+.07*contour+.12*balance,-1.45,1.45)
        if max(abs(gains))<.2:
            continue
        # Flat endpoints keep the join smooth, without moving the next attack.
        curve=PchipInterpolator(np.r_[a,a+.5,centers,b-.5,b],np.r_[0,0,gains,0,0])
        x=audio[a*hop:b*hop]
        t=np.arange(len(x))/hop
        db=curve(t+a)
        for i,j in gaps:
            if j-i>=5:
                # Bring gain back to unity over consonants and breaths.
                db*=np.sin(np.pi/2*np.clip(np.maximum(i-t,t-j)/3,0,1))**2
        trial=x*10**(db/20)
        if not np.isfinite(trial).all() or np.max(abs(trial))>=.99:
            continue
        x[:]=trial
        occupied=b
        applied.append(dict(words=[w['word'] for w in group],start=start,end=end,action=action,
                            vowels=[dict(center=u['center'],vowel=u['vowel'],gainDb=round(float(db),3))
                                    for u,db in zip(units,gains)]))
    return applied


def perform(review,guide,take,parts):
    import librosa
    sr=review.converter.sample_rate
    n=min(len(take)//(sr//100),len(guide)//160)
    groups=getattr(review.converter,'profile',{}).get('quality',{}).get('phraseGroups',[])
    if n<100 or not (groups or any(p.get('mood') in COLORS or p.get('focusSpan') or p.get('breath') in BREATH or DEPTH.get(p.get('vibrato'),0) for p in parts)):
        return take,parts
    v=levels(take,sr)[:n]
    g=levels(guide,RATE)[:n]
    strength=np.percentile(v,90)
    if strength<.002:
        return take,parts
    quiet=(v<strength*.045)&(g<np.percentile(g,90)*.05)
    out=take.copy()
    planned=[dict(p) for p in parts]
    occupied=[]
    last_ornament=-500
    last_catch=-1800
    last_source=-600
    accompaniment=getattr(review.converter,'accompaniment',None)
    backing=accompaniment
    beats=None
    last_timing=-400
    music=None
    for part in planned:
        start,end=part['start'],part['end']
        lo=max(0,round(start*100))
        hi=min(n,round(end*100))
        if hi-lo<55:
            continue
        gap=choose_gap(part,quiet,occupied)
        depth=DEPTH.get(part.get('vibrato'),0)
        local_groups=[group for group in groups if start<=group[0]['vowels'][0]['start']<end]
        if not local_groups and not gap and not depth and not part.get('focusSpan') and part.get('mood') not in COLORS:
            continue
        left=max(0,min(lo,gap[0] if gap else lo)-70)
        right=min(n,max(hi,gap[1] if gap else hi)+70)
        if right-left<180:
            continue
        region=slice(left*(sr//100),right*(sr//100))
        original=out[region]
        candidate=original.copy()
        def down(samples):
            return librosa.resample(samples,orig_sr=sr,target_sr=RATE)
        before=down(original)
        f0=review.f0(before)
        applied={}
        if depth:
            for a,b,present in held_notes(f0[lo-left:hi-left]):
                if present>=max(9,depth*.65):
                    continue
                amount=int(round(depth-present))
                section=slice((lo-left+a)*(sr//100),(lo-left+b)*(sr//100))
                candidate[section]=vibrate(original[section],sr,amount,lo+a)
                applied['depth']=max(applied.get('depth',0),amount)
        if part.get('focusSpan'):
            focus=shape_focus(candidate,sr,f0,part['focusSpan'],left)
            if focus:
                applied['wordShape']=focus
        cues=getattr(review.converter,'profile',{}).get('quality',{}).get('wordCues',[])
        arcs=shape_phrases(candidate,sr,f0,left,part,local_groups)
        if arcs:
            applied['phraseShapes']=arcs
        choices=express_words(candidate,sr,f0,left,part,[cue for cue in cues if not any(
            cue['start']<arc['end'] and cue['end']>arc['start'] for arc in arcs)])
        if choices:
            applied['wordExpression']=choices
        timing_choices=articulate(candidate,sr,f0,left,part,cues)
        if timing_choices:
            applied['articulation']=timing_choices
        if gap:
            a,b=gap
            pos=slice((a-left)*(sr//100),(b-left)*(sr//100))
            if np.all(f0[a-left:b-left]<50) and np.any(f0[b-left:b-left+50]>70):
                noise=air(len(candidate[pos]),sr,a)
                candidate[pos]+=strength*.042*noise
                applied['breathAt']=a/100
        section=slice((lo-left)*(sr//100),(hi-left)*(sr//100))
        delivery=next((p for p in getattr(review.converter,'delivery',None) or []
                       if isinstance(p,dict) and p.get('start')==start and p.get('end')==end),{})
        examples=delivery.get('listener')
        reference=performance_reference(delivery.get('performanceTone'),examples)
        color=vocal_color(candidate[section],sr,f0[lo-left:hi-left],part,examples,reference)
        source=guide[left*160:right*160]
        target=review.f0(source)
        blend=register_blend(color[0] if color else candidate[section],sr,f0[lo-left:hi-left],
                             target[lo-left:hi-left]*2**(review.shift/12),part.get('mood'))
        bounds=slice(lo-left,hi-left)
        expected=target*2**(review.shift/12)
        cue=ornament_plan(part,f0[bounds],expected[bounds],v[lo:hi])
        if not cue:
            cue=slide_plan(part,f0[bounds],expected[bounds],v[lo:hi])
        if cue and cue[2] in ('catch','slide'):
            a,b=cue[:2]
            scan=review.converter.profile.get('quality',{})
            if ((cue[2]=='catch' and lo+a-last_catch<1800) or any(r.get('status')!='ok' and
                    r['start']<(lo+b)/100 and r['end']>(lo+a)/100 for r in scan.get('windows',[]))):
                cue=None
        if cue and (lo+cue[0]-last_ornament<500 or applied.get('depth',0)>15):
            cue=None
        style=None
        if hasattr(review.converter,'expressive_render') and not cue and lo-last_source>=600:
            style=phonation_plan(part,f0[bounds],expected[bounds],v[lo:hi])
        timing=None
        if not cue and backing is not None and lo-last_timing>=400:
            if beats is None:
                try:
                    beats=rhythm_beats(*backing,len(take)/sr)
                except (ValueError,RuntimeError,ImportError):
                    beats=[]
            if beats:
                voiced=(f0[bounds]>80)&(expected[bounds]>80)
                timing=rhythm_plan(part,beats,lo,quiet[lo:hi],voiced)
        if not applied and color is None and blend is None and not cue and not style and not timing:
            continue
        anchor=review.encoder(source)
        try:
            first=score(review.refs,review.encoder(before),anchor,target,f0,review.shift)
        except ValueError:
            continue
        # A rejected color must not discard an otherwise good breath or word shape.
        baseline=first
        for mode in (['blend'] if blend else [])+(['color'] if color else [])+(['plain'] if applied else []):
            trial=candidate.copy() if mode!='plain' else candidate
            if mode=='blend':
                trial[section]=blend[0]
            elif mode=='color':
                trial[section]=color[0]
            if not np.isfinite(trial).all() or np.max(abs(trial))>=.999:
                continue
            try:
                after=down(trial)
                last=score(review.refs,review.encoder(after),anchor,target,review.f0(after),review.shift)
            except ValueError:
                continue
            if mode=='blend' and not qualified(last):
                continue
            if keeps_voice(first,last):
                baseline=last
                out[region]=trial
                part.update(applied)
                if mode=='blend':
                    part['registerBlend']=blend[1]
                if color and mode!='plain':
                    part['timbreStrength']=color[1]
                    if reference and color[1]!=1.:
                        part['styleSongs']=reference['songs']
                if 'breathAt' in applied:
                    occupied.append(applied['breathAt'])
                break
        if not cue:
            if timing and 'breathAt' not in part:
                a,b,ms,beat,onset=timing
                scan=getattr(review.converter,'profile',{}).get('quality',{})
                blocked=any(r.get('status')!='ok' and r['start']<(lo+b+5)/100
                            and r['end']>(lo+a-5)/100 for r in scan.get('windows',[]))
                attempts=dict.fromkeys((ms,round(ms/2),6 if ms>0 else -6))
                for shift_ms in ([] if blocked else attempts):
                    if (10*(onset-beat)+shift_ms)*ms<=0:
                        continue
                    trial=out[region].copy()
                    trial[section]=move_phrase(trial[section],sr,a,b,shift_ms)
                    try:
                        after=down(trial)
                        metrics=score(review.refs,review.encoder(after),anchor,target,review.f0(after),review.shift)
                    except ValueError:
                        metrics=None
                    if qualified(metrics) and keeps_voice(first,metrics) and keeps_voice(baseline,metrics):
                        out[region]=trial
                        part['rhythm']=dict(start=(lo+a)/100,end=(lo+b)/100,shiftMs=shift_ms,beat=beat/100,
                                            onset=onset/100)
                        last_timing=lo+b
                        break
                if 'rhythm' in part:
                    continue
            power=vocal_power(out[region][section],sr,f0[bounds],expected[bounds],part)
            effect='vocalPower'
            if power is None:
                power=light_high_notes(out[region][section],sr,f0[bounds],expected[bounds],part)
                effect='lightHighNotes'
            if power:
                trial=out[region].copy()
                trial[section]=power[0]
                try:
                    after=down(trial)
                    notes=review.f0(after)
                    metrics=score(review.refs,review.encoder(after),anchor,target,notes,review.shift)
                except ValueError:
                    continue
                if qualified(metrics) and keeps_voice(first,metrics) and keeps_voice(baseline,metrics):
                    out[region]=trial
                    part[effect]=power[1]
                    continue
        if style:
            a,b,kind=style
            i,j=lo-left+a,lo-left+b
            scan=review.converter.profile.get('quality',{})
            windows=[r for r in scan.get('windows',[]) if r['start']<(lo+b)/100 and r['end']>(lo+a)/100]
            if any(r.get('status')!='ok' for r in windows):
                continue
            actual=review.f0(down(out[region]))
            attempt=phonation_trial(review,source,out[region],actual,(i,j,kind))
            if attempt is None:
                continue
            trial,prior=attempt
            after=down(trial)
            notes=review.f0(after)
            f=notes[i:j]
            if len(f)!=j-i or not np.all((f>80)&(f<850)):
                continue
            updated=periodicity(trial[i*(sr//100):j*(sr//100)],sr,f)
            improvement=(updated-prior)*(1 if kind=='firm' else -1)
            if (not .0005<improvement<.08 or updated<.85 or
                    np.percentile(abs(1200*np.log2(f/actual[i:j])),95)>35):
                continue
            try:
                metrics=score(review.refs,review.encoder(after),anchor,target,notes,review.shift)
            except ValueError:
                continue
            if qualified(metrics) and keeps_voice(first,metrics) and keeps_voice(baseline,metrics):
                out[region]=trial
                last_source=lo+b
                part['phonation']=dict(style=kind,start=(lo+a)/100,end=(lo+b)/100,
                                       before=round(prior,5),after=round(updated,5))
        if not cue:
            continue
        history=delivery.get('ornaments')
        preference,basis,_=ornament_preference(history,cue[2])
        run_pref,run_basis,direction=ornament_preference(history,'run')
        try_run=cue[2]=='turn' and run_pref>=max(0,preference)
        if try_run and accompaniment is not None:
            try:
                music=accompaniment_map(*accompaniment)
            except (ValueError,ImportError,RuntimeError):
                music=None
            accompaniment=None
        event=run_plan(music,lo,cue,expected[bounds]) if try_run else None
        if event:
            melody=event['notes']
            if direction and (direction=='down')!=(melody[1]<melody[0]):
                melody[1],melody[2]=melody[2],melody[1]
            event['direction']='down' if melody[1]<melody[0] else 'up'
            i,j=[round(event[key]*100)-left for key in ('start','end')]
            patch=slice(i*(sr//100),j*(sr//100))
            trial=out[region].copy()
            trial[patch]=run_audio(trial[patch],event['notes'][1]<event['notes'][0])
            if np.isfinite(trial).all() and np.max(abs(trial))<.999:
                planned_pitch=run_target(target,left/100,[event])
                try:
                    after=down(trial)
                    notes=review.f0(after)
                    goal=planned_pitch*2**(review.shift/12)
                    if len(notes)>=j+4 and np.all(notes[i-3:j+4]>65):
                        errors=abs(1200*np.log2(notes[i-3:j+4]/goal[i-3:j+4]))
                        metrics=score(review.refs,review.encoder(after),anchor,planned_pitch,notes,review.shift)
                        if (np.median(errors)<40 and np.percentile(errors,90)<95 and
                                max(errors[-3:])<55 and qualified(metrics) and
                                keeps_voice(first,metrics) and keeps_voice(baseline,metrics)):
                            out[region]=trial
                            part['ornament']=mark_ornament(event,baseline,metrics,run_basis)
                            last_ornament=left+j
                            continue
                except ValueError:
                    pass
        if preference<0:
            continue
        a,b,kind,amount=cue
        if preference>0:
            amount=min(44,amount+2*preference)
        i,j=lo-left+a,lo-left+b
        patch=slice(i*(sr//100),j*(sr//100))
        trial=out[region].copy()
        if kind=='slide':
            prior=review.f0(down(trial))[i:j]
            if len(prior)!=j-i or not np.all((prior>90)&(prior<820)):
                continue
            trial[patch]=ornament_audio(trial[patch],kind,amount,prior)
        else:
            trial[patch]=ornament_audio(trial[patch],kind,amount)
        if not np.isfinite(trial).all() or np.max(abs(trial))>=.999:
            continue
        try:
            after=down(trial)
            notes=review.f0(after)
            if len(notes)<j or np.any(notes[i:j]<=65):
                continue
            deviation=1200*np.log2(notes[i:j]/expected[i:j])
            if np.max(abs(deviation))>75 or abs(np.mean(deviation))>25:
                continue
            if kind=='slide':
                shift=1200*np.log2(notes[i:j]/prior)
                slope=lambda f:np.max(abs(np.diff(1200*np.log2(f))))
                if (slope(notes[i:j])>.92*slope(prior) or
                        np.max(abs(shift[[0,1,-2,-1]]))>15):
                    continue
                amount=round(float(np.max(abs(shift))),1)
            metrics=score(review.refs,review.encoder(after),anchor,target,notes,review.shift)
        except ValueError:
            continue
        if qualified(metrics) and keeps_voice(first,metrics) and keeps_voice(baseline,metrics):
            out[region]=trial
            last_ornament=lo+b
            if kind=='catch':
                last_catch=lo+b
            event=dict(kind=kind,start=(lo+a)/100,end=(lo+b)/100,depthCents=amount)
            if kind=='slide':
                event['direction']='up' if prior[-1]>prior[0] else 'down'
            part['ornament']=mark_ornament(event,baseline,metrics,basis)
    return out,planned

