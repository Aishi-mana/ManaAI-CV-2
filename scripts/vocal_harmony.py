"""Scale-aware third guide followed by Mana Seed-VC singing regeneration."""
import json
from pathlib import Path
import numpy as np
import librosa,soundfile as sf
from scipy.ndimage import gaussian_filter1d

def choose_key(notes,choice):
 if choice!='auto':
  try:
   tonic,mode=choice.split(':');tonic=int(tonic)
   if not 0<=tonic<12 or mode not in ['major','minor']:raise ValueError()
   return tonic,mode
  except (ValueError,AttributeError):raise ValueError('Choose Auto or an available major/minor key.')
 hist=np.zeros(12)
 for a,b,p,c in notes:hist[p%12]+=(b-a)*c
 if not hist.any():raise ValueError('No melody found for harmony.')
 profiles={'major':[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],'minor':[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]}
 scored=[(float(np.corrcoef(hist,np.roll(profile,t))[0,1]),t,m) for m,profile in profiles.items() for t in range(12)]
 _,tonic,mode=max(scored)
 return tonic,mode

def third_steps(pitch,tonic,mode,direction='above'):
 if direction not in ['above','below']:raise ValueError('Choose a third above or below.')
 scale=[0,2,4,5,7,9,11] if mode=='major' else [0,2,3,5,7,8,10]
 allowed={(tonic+p)%12 for p in scale}
 intervals=[3,4] if direction=='above' else [-3,-4]
 options=[d for d in intervals if (pitch+d)%12 in allowed]
 return options[0] if len(options)==1 else min(intervals,key=lambda d:min(min((pitch+d-q)%12,(q-pitch-d)%12) for q in allowed))

def backing_choice(part,arrangement):
    """Leave room around intimate phrases, ornaments and quieter endings."""
    arc=part.get('arc',{})
    section=arc.get('section')
    mood=part.get('mood')
    intensity=arc.get('intensity',3)
    if (mood in ('neutral','tender','wistful','calm') or section in ('intro','outro')
            or intensity<=2.5 or part.get('ornament',{}).get('kind')=='run'
            or arrangement.get('cue') in ('drop','sparse','decrescendo')):
        return 'solo'
    refrain=section=='chorus' or ('returnOf' in arrangement and arrangement.get('cue')=='full')
    if refrain and intensity>=4 and mood in ('hopeful','joyful','defiant'):
        return 'layer'
    if refrain or (section=='bridge' and mood in ('hopeful','joyful') and intensity>=3.5):
        return 'harmony'
    if (section=='build' or part.get('gesture')=='accent' or arrangement.get('cue')=='entrance') and (
            intensity>=3.5 or mood in ('defiant','tense')):
        return 'double'
    return 'solo'


def harmony_notes(pitch,offset,music):
    """Choose a nearby chord tone on each stable note. Mute ambiguous intervals."""
    from singing_phrasing import runs
    from scipy.ndimage import median_filter
    steps=np.zeros(len(pitch),dtype=int)
    if not music:
        return steps
    midi=69+12*np.log2(np.maximum(1,pitch)/440)
    centers=np.rint(median_filter(midi,5)).astype(int)
    valid=(pitch>130)&(pitch<710)&(abs(midi-centers)<.48)
    # Use the local backing, not a fixed third across chord changes.
    for a,b in zip(music['beats'],music['beats'][1:]):
        if b<=offset or a>=offset+len(pitch):
            continue
        block=music['chroma'][:,a//2:b//2]
        if block.shape[1]<4:
            continue
        power=block.mean(axis=1)
        triad=set(np.argsort(power)[-3:])
        if (power.max()<1e-6 or not triad<=music['scale'] or
                power[list(triad)].sum()<.55*power.sum() or min(power[list(triad)])<.14*power.max()
                or not any({r,(r+t)%12,(r+7)%12}==triad for r in triad for t in (3,4))):
            continue
        if any(set(np.argsort(half.mean(axis=1))[-3:])!=triad
               for half in np.array_split(block,2,axis=1)):
            continue
        for i in range(max(0,a-offset),min(len(steps),b-offset)):
            note=centers[i]
            if not valid[i] or note%12 not in triad:
                continue
            choices=[d for d in (3,4,-3,-4,5,-5,7,-7)
                     if (note+d)%12 in triad and 52<=note+d<=76]
            if choices:
                steps[i]=min(choices,key=lambda d:abs(d)+.35*abs(note+d-65))
    for step in np.unique(steps[steps!=0]):
        for i,j in runs(steps==step):
            if j-i<18:
                steps[i:j]=0
    return steps


def backing_take(review,source,pitch,offset,lo,hi,kind,music,seed):
    """Render a separate Mousey take and check its actual voicing, pitch and identity."""
    import torch
    from singing_phrasing import runs
    c=review.converter
    harmony=kind=='harmony'
    steps=harmony_notes(pitch,offset,music) if harmony else np.zeros(len(pitch))
    active=(steps!=0) if harmony else ((pitch>100)&(pitch<850))
    active[:lo]=False
    active[hi:]=False
    if active.sum()<(28 if harmony else 50):
        return None
    # A small continuous detuning separates the double from the center lead.
    target=pitch*2**(steps/12) if harmony else pitch*2**((5+2*np.sin(np.arange(len(pitch))*.051+seed))/1200)
    with torch.inference_mode(),torch.random.fork_rng(devices=[]):
        torch.random.default_generator.manual_seed(seed)
        rendered=c.render(source.copy(),0,c.settings('clear' if harmony else 'gentle'),melody=target)
    sr=c.sample_rate
    if abs(len(rendered)/sr-len(source)/16000)>.06 or not np.isfinite(rendered).all():
        return None
    audio=librosa.resample(rendered,orig_sr=sr,target_sr=16000)
    notes=review.f0(audio)
    if min(len(notes),len(audio)//160)<hi:
        return None
    similarity=float(np.mean(review.refs@review.encoder(audio[lo*160:hi*160])))
    original=float(np.mean(review.refs@review.encoder(source[lo*160:hi*160])))
    if not np.isfinite([original,similarity]).all() or similarity<max(.48,original-.09):
        return None
    error=np.full(len(pitch),np.inf)
    indices=np.flatnonzero(active)
    error[indices]=abs(1200*np.log2(np.maximum(1,notes[indices])/target[indices]))
    if not (np.median(error[active])<=45 and np.mean(error[active]<85)>=.8):
        return None
    # Gate weak or inaccurate notes and taper both ends of every audible region.
    env=np.zeros(len(pitch))
    for i,j in runs(active&(error<85)):
        if j-i<(13 if harmony else 7):
            continue
        ramp=np.minimum(np.arange(j-i)+.5,np.arange(j-i)[::-1]+.5)
        env[i:j]=np.sin(np.pi/2*np.minimum(1,ramp/(4 if harmony else 2)))**2
    if np.sum(env) < (18 if harmony else 30):
        return None
    return rendered,env,dict(kind=kind,similarity=round(similarity,4),
        medianCents=round(float(np.median(error[active])),1),seconds=round(float(np.sum(env))/100,2))


def arrange_backing(review,lead,sr,backing,report,scan):
    """Return a stereo backing stem. The center vocal is never modified."""
    import torch
    from singing_phrasing import accompaniment_map
    parts=report.get('passages') or []
    cues={row['start']:row for row in report.get('arrangement',[])}
    if not parts:
        parts=[dict(start=r['start'],end=r['end'],mood='instrumental') for r in cues.values()]
    music=None
    analyzed=False
    stem=None
    events=[]
    for index,part in enumerate(parts):
        start,end=part['start'],part['end']
        mode=backing_choice(part,cues.get(start,{}))
        if mode=='solo' or end-start<1.5 or end-start>45:
            continue
        windows=[r for r in scan.get('windows',[]) if r['start']<end and r['end']>start]
        if not windows or any(r['status'] not in ('ok','repaired') for r in windows):
            continue
        if any(not r.get('repaired') and r['start']<end and r['end']>start for r in scan.get('leaks',[])):
            continue
        first,last=max(0,round(start*100)),min(round(end*100),len(lead)*100//sr)
        left,right=max(0,first-45),min(len(lead)*100//sr,last+45)
        if last-first<150:
            continue
        lo,hi=first-left,last-left
        source=librosa.resample(lead[round(left*sr/100):round(right*sr/100)].astype('float32'),
                                orig_sr=sr,target_sr=16000)
        with torch.inference_mode():
            pitch=review.f0(source)
        if len(pitch)<hi:
            continue
        if mode!='double' and not analyzed:
            try:
                music=accompaniment_map(backing,sr)
            except (ValueError,RuntimeError,ImportError):
                music=None
            analyzed=True
        voices=[]
        a,b=round(first*sr/100),round(last*sr/100)
        group=np.zeros((b-a,2),dtype='float32')
        for kind in (['harmony','double'] if mode=='layer' else [mode]):
            if kind=='harmony' and not music:
                continue
            try:
                take=backing_take(review,source,pitch,left,lo,hi,kind,music,2000+index*2+int(kind=='double'))
            except (ValueError,RuntimeError) as exc:
                print(f'Skipping {kind} at {start:.1f}s after {type(exc).__name__}',flush=True)
                continue
            if take is None:
                continue
            rendered,env,metrics=take
            t=np.arange(b-a)/sr
            delay=.012 if kind=='double' else .006
            pos=t+lo/100-delay
            gate=np.interp(pos*100-.5,np.arange(len(env)),env,left=0,right=0)
            gate*=np.sin(np.pi/2*np.clip(np.minimum(t,t[-1]-t)/.06,0,1))**2
            voice=np.interp(pos*review.converter.sample_rate,np.arange(len(rendered)),rendered)*gate
            rms=np.sqrt(np.mean(voice**2))
            if rms<1e-5:
                continue
            ratio=.19 if kind=='double' else .25
            voice*=min(2.,ratio*np.sqrt(np.mean((lead[a:b]*gate)**2))/rms,.24/max(abs(voice)))
            pan=(.65,1.) if kind=='double' else (1.,.65)
            group+=voice[:,None]*pan
            voices.append(metrics)
        if voices:
            # Check the audible combination too. Try a quieter blend before going solo.
            center=source[lo*160:hi*160]
            support=librosa.resample(group.mean(axis=1),orig_sr=sr,target_sr=16000)
            support=librosa.util.fix_length(support,size=len(center))
            reference=float(np.mean(review.refs@review.encoder(center)))
            for level in (1.,.55):
                combined=center+support*level
                if np.max(abs(combined))>.99:
                    continue
                score=float(np.mean(review.refs@review.encoder(combined)))
                if np.isfinite(score) and score>=max(.48,reference-.025):
                    if stem is None:
                        stem=np.zeros((len(lead),2),dtype='float32')
                    stem[a:b]=group*level
                    events.append(dict(start=start,end=end,voices=voices,level=level,
                                       leadSimilarity=round(reference,4),blendSimilarity=round(score,4)))
                    break
    return stem,events


def load_section(path,start,seconds):
 # Validate against original file metadata, not a resampler's rounded frame count.
 info=sf.info(path)
 if start+seconds>info.frames/info.samplerate+1e-6:raise ValueError('Harmony section extends beyond the source vocal.')
 audio,sr=librosa.load(path,sr=24000,offset=start,duration=seconds)
 expected=round(seconds*sr)
 if abs(len(audio)-expected)>2:raise ValueError('Could not read the complete harmony section.')
 return librosa.util.fix_length(audio,size=expected),sr

def track_song(source,sr,tracker):
 """Bound pitch-tracking windows, retaining short context at joins."""
 notes=[];block=30*sr;context=round(.25*sr)
 for first in range(0,len(source),block):
  end=min(len(source),first+block);a=max(0,first-context);b=min(len(source),end+context)
  print(f'Tracking harmony melody {first/sr:.0f}–{end/sr:.0f}s…',flush=True)
  for start,stop,pitch,confidence in tracker(source[a:b],(b-a)/sr,'electric-piano'):
   begin=max(first/sr,start+a/sr);finish=min(end/sr,stop+a/sr)
   if finish-begin<.04:continue
   if notes and notes[-1][2]==pitch and abs(notes[-1][1]-begin)<.015:
    notes[-1][1]=finish;notes[-1][3]=max(notes[-1][3],confidence)
   else:notes.append([begin,finish,pitch,confidence])
 return notes

def harmony_guide(source,sr,decisions,direction):
 """Pitch shift bounded blocks with context; do not allocate whole-song STFTs."""
 guide=np.zeros(len(source));block=30*sr;context=round(.1*sr)
 for first in range(0,len(source),block):
  end=min(len(source),first+block);a=max(0,first-context);b=min(len(source),end+context)
  segment=source[a:b];mixed=np.zeros(len(segment))
  for delta in ([3,4] if direction=='above' else [-3,-4]):
   weight=np.zeros(len(segment))
   for start,stop,pitch,step in decisions:
    if step!=delta or stop<=a/sr or start>=b/sr:continue
    weight[max(0,round(start*sr)-a):min(len(segment),round(stop*sr)-a)]=1
   if weight.any():mixed+=librosa.effects.pitch_shift(segment,sr=sr,n_steps=delta)*gaussian_filter1d(weight,.015*sr)
  guide[first:end]=mixed[first-a:end-a]
 return guide

def run_harmony(p):
 from vocal_melody import track_vocal_notes
 from singing_job import run
 whole=bool(p.get('whole_song',False))
 start=0. if whole else float(p['start'])
 seconds=sf.info(p['source']).duration if whole else float(p['seconds'])
 direction=p.get('harmony_direction') or 'above'
 if direction not in ['above','below']:raise ValueError('Choose a third above or below.')
 choose_key([[0,1,60,1]],p['harmony_key'])
 if not np.isfinite(start) or start<0 or not np.isfinite(seconds) or not 1<=seconds<=(3600 if whole else 30) or p.get('separate'):raise ValueError('Choose a1–30second dry vocal section or a whole vocal up to one hour.')
 out=Path(p['output']).resolve();out.mkdir(parents=True,exist_ok=True)
 source,sr=load_section(p['source'],start,seconds)
 if not np.isfinite(source).all() or np.sqrt(np.mean(source**2))<1e-5:raise ValueError('No audible singing for harmony.')
 print('Tracking vocal melody and preparing a third '+direction+'…',flush=True)
 notes=track_song(source,sr,track_vocal_notes) if whole else track_vocal_notes(source,seconds,'electric-piano')
 if not notes:raise ValueError('No stable sung melody found. Try a cleaner lead section.')
 tonic,mode=choose_key(notes,p['harmony_key'])
 decisions=[]
 for a,b,pitch,c in notes:
  delta=third_steps(pitch,tonic,mode,direction)
  decisions.append([a,b,pitch,delta])
 guide=harmony_guide(source,sr,decisions,direction)
 if np.sqrt(np.mean(guide**2))<1e-6:raise ValueError('No audible harmony guide found.')
 guide*=min(1.,.95/max(float(np.max(np.abs(guide))),1e-9))
 guide_path=out/'harmony-guide.wav';sf.write(guide_path,guide,sr)
 conversion={**p,'source':str(guide_path),'start':0,'seconds':seconds,'whole_song':whole,'separate':False,'output':str(out/'conversion')}
 conversion.pop('harmony_key',None)
 conversion.pop('harmony_direction',None)
 result=run(conversion)
 audio,_=librosa.load(result['vocal'],sr=sr)
 if abs(len(audio)-len(source))/sr>.2 or not np.isfinite(audio).all() or np.sqrt(np.mean(audio**2))<1e-5:raise ValueError('Harmony conversion returned invalid audio.')
 audio=librosa.util.fix_length(audio,size=len(source))
 if whole:
  gate=np.zeros(len(source))
  for a,b,pitch,delta in decisions:gate[round(a*sr):round(min(b,seconds)*sr)]=1
  audio*=gaussian_filter1d(gate,.02*sr)
  if np.sqrt(np.mean(audio**2))<1e-6:raise ValueError('No audible regenerated harmony in the sung regions.')
 audio*=np.sqrt(np.mean(source**2))/np.sqrt(np.mean(audio**2))
 audio*=min(1.,.95/max(float(np.max(np.abs(audio))),1e-9))
 path=out/'mana-harmony.wav';sf.write(path,audio,sr)
 (out/'harmony.json').write_text(json.dumps(dict(tonic=tonic,mode=mode,direction=direction,wholeSong=whole,estimated=p['harmony_key']=='auto',decisions=decisions,start=start,seconds=seconds)),encoding='utf-8')
 return dict(vocal=str(path),mix='',seconds=seconds,wholeSong=whole,harmony=True,harmonyDirection=direction,harmonyKey=f'{tonic}:{mode}')
