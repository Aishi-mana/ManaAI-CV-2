"""Offline English lead recording to one pitched note per syllable."""
from pathlib import Path
import numpy as np
import soundfile as sf


def align(y, words, dictionary, *, japanese_units=None):
    import librosa
    from singing_score import pronunciation
    from singing_phones import IDS,VOWELS
    # 10 ms grid. Fit pitch plateaus jointly, including unvoiced consonants.
    n=len(y)//160
    power=np.std(y[:n*160].reshape(n,160),axis=1)
    f=librosa.pyin(y,sr=16000,fmin=90,fmax=850,frame_length=1024,hop_length=160)[0][:n]
    midi=librosa.hz_to_midi(f)
    if japanese_units and np.isfinite(midi).any():
        # Drop brief octave errors on attacks when both neighbours support
        # the other octave. Keep sustained register changes intact.
        ref=np.nanmedian(midi)
        for delta in (-12,12):
            bad=np.flatnonzero(np.abs(midi+delta-ref)<np.abs(midi-ref)-7)
            for run in np.split(bad,np.flatnonzero(np.diff(bad)>1)+1):
                if not 0<len(run)<=25:
                    continue
                left=midi[max(0,run[0]-25):run[0]]
                right=midi[run[-1]+1:run[-1]+26]
                neighbors=[np.nanmedian(x) for x in (left,right) if np.isfinite(x).sum()>=5]
                if neighbors and all(abs(np.median(midi[run])+delta-v)<2.5 for v in neighbors):
                    midi[run]+=delta
    targets=[None]*len(japanese_units) if japanese_units else []
    for start,word in words:
        count=sum(IDS.get(p) in VOWELS for p in pronunciation(word,dictionary))
        if not count:
            raise ValueError('Unknown English pronunciation: '+word)
        targets.extend([start]+[None]*(count-1))
    k=len(targets)
    if not k or not 14*k<=n<=160*k:
        raise ValueError('Lyrics do not fit the sung phrase.')
    # Robust cost per possible MIDI note and prefix. Ignore slides up to 40 cents.
    pitches=np.arange(36,85)
    loss=np.clip(abs(midi[:,None]-pitches)-.4,0,2)
    acc=np.vstack([np.zeros(len(pitches)),np.nan_to_num(loss).cumsum(0)])
    voiced=np.r_[0,np.isfinite(midi).cumsum()]
    cost=np.full(n+1,np.inf)
    cost[0]=0
    trace=[]
    for j,target in enumerate(targets):
        new=np.full(n+1,np.inf)
        prev={}
        prior=np.arange(n+1)*1.
        penalty=((prior-j*n/k)/20)**2
        if target is not None:
            penalty+=((prior-target)/14)**2
        penalty[:n]+=2*np.minimum(power/max(.001,np.median(power)),1)
        for b in range(max(14*(j+1),n-160*(k-j-1)),min(160*(j+1),n-14*(k-j-1))+1):
            a=np.arange(max(0,b-160),b-13)
            minimum=7
            if japanese_units:
                minimum=0 if japanese_units[j]=='SP' else 3
            a=a[np.isfinite(cost[a]) & (voiced[b]-voiced[a]>=minimum)]
            if not len(a):continue
            fit=acc[b]-acc[a]
            values=cost[a]+penalty[a]+fit.min(1)+((b-a-n/k)/24)**2
            idx=values.argmin()
            new[b]=values[idx]
            prev[b]=(int(a[idx]),int(pitches[fit[idx].argmin()]))
        trace.append(prev)
        cost=new
    if not np.isfinite(cost[n]):
        raise ValueError('Insufficient voiced pitch for every syllable.')
    notes=[]
    b=n
    for row in reversed(trace):
        a,pitch=row[b]
        notes.append([pitch,10*(b-a)])
        b=a
    return notes[::-1]


def learn(root,path):
    from singing_chiaki import guard
    from singing_quality import Diction
    from scipy.signal import resample_poly
    from math import gcd
    guard(root)
    with sf.SoundFile(path) as src:
        if not (1<=src.channels<=2 and 8000<=src.samplerate<=96000 and 1.2<=len(src)/src.samplerate<=200):
            raise ValueError('Use a 1.2-200 second isolated English vocal.')
        div=gcd(src.samplerate,16000)
        x=resample_poly(src.read(dtype='float32',always_2d=True).mean(1),16000//div,src.samplerate//div)
    if not np.isfinite(x).all() or np.std(x)<.001:
        raise ValueError('No usable vocal.')
    d=Diction(root)
    energy=np.std(x[:len(x)//160*160].reshape(-1,160),axis=1)
    active=np.flatnonzero(energy>np.percentile(energy,95)*.014)
    if not len(active):
        raise ValueError('No English lyrics detected.')
    groups=np.split(active,np.flatnonzero(np.diff(active)>18)+1)
    spans=[(max(0,int(g[0])-2),min(len(energy),int(g[-1])+3)) for g in groups if len(g)>12]
    if not 1<=len(spans)<=16 or any(not 120<=b-a<=1200 for a,b in spans):
        raise ValueError('Use up to 16 distinct phrases of 1.2-12 seconds each.')
    # Keep instrumental intros out of Whisper's first word timestamp.
    origin=spans[0][0]
    words=d.transcribe(x[origin*160:spans[-1][1]*160])
    cuts=[(a+b)/2 for (_,a),(b,_) in zip(spans,spans[1:])]
    score=[]
    for i,(a,b) in enumerate(spans):
        guard(root)
        row=[((words.bounds[j][0] if words.bounds[j] else t)*100+origin-a,w)
             for j,(t,w) in enumerate(words) if np.searchsorted(cuts,t*100+origin)==i]
        notes=align(x[a*160:b*160],row,d.dictionary)
        score.append(dict(lyrics=' '.join(w for _,w in row),notes=notes))
    pitches=[p for line in score for p,_ in line['notes']]
    shift=max(50-min(pitches),min(0,79-max(pitches)))
    if max(pitches)+shift>79:
        raise ValueError('Melody exceeds singing range.')
    for line in score:
        for pair in line['notes']:pair[0]+=shift
        center=np.mean([p for p,_ in line['notes']])
        line['mood']='bright' if center>np.mean(pitches)+shift else 'tender'
    return dict(phraseScore=score,lineStartsMs=[a*10 for a,_ in spans],transpose=shift)


def audition(root,folder,learned,feedback=None):
    import torch
    from singing_quality import Diction
    from singing_score import compile_score
    from singing_identity import identity
    from singing_chiaki import guard,bank,synthesize_line,directed_delivery
    from trained_voice import TrainedVoice
    from scipy.signal import resample_poly
    guard(root)
    d=Diction(root)
    lines=compile_score(learned['phraseScore'],d.dictionary)
    profile=identity(root,feedback)
    voice=TrainedVoice(root,'mousey-trained-v2')
    starts=learned['lineStartsMs']
    out=np.zeros(40*(starts[-1]+sum(t for _,t in lines[-1][1])),dtype='float32')
    plans=[]
    with torch.inference_mode(),bank(root) as z:
        for i,line in enumerate(lines):
            plan=directed_delivery(lines,i,d,profile,None)
            if not plan:
                bright=line[3]=='bright'
                plan=dict(peak=.54,strength=.71 if bright else .5,release=.22 if bright else -.32,
                          intent='resolve' if bright else 'intimacy')
            plans.append(plan)
            y=synthesize_line(root,z,lines,i,voice,d,plan)[0]
            start=40*starts[i]
            out[start:start+len(y)]=y
            print('Sang line',i+1,flush=True)
    guard(root)
    folder.mkdir(parents=True,exist_ok=True)
    path=folder/'Mana-learned-preview.wav'
    with path.open('xb') as f:
        sf.write(f,out,40000,format='WAV')
    text=[w for _,w in d.transcribe(resample_poly(out,2,5))]
    return dict(learned,vocal=str(path),transcript=text,delivery=plans,exportVerified=False,
                seconds=len(out)/40000,wordsMatched=text==' '.join(r['lyrics'] for r in learned['phraseScore']).split())


def run(job):
    """Use a local lead, or separate an instrumental mix in temporary storage."""
    import json,subprocess,sys,tempfile,shutil
    from math import gcd
    from scipy.signal import resample_poly
    from singing_chiaki import guard
    root=Path(job.get('data_root',Path(__file__).resolve().parents[1])).resolve()
    folder=Path(job['output']).resolve()
    source=Path(job['source']).resolve()
    guard(root)
    folder.mkdir(exist_ok=True,parents=True)
    if shutil.disk_usage(folder).free<20*1024**3+512*1024**2:
        raise RuntimeError('Keep room for temporary stems above the Windows reserve.')
    with sf.SoundFile(source) as src:
        if not (1<=src.channels<=2 and 8000<=src.samplerate<=96000 and
                1.2<=len(src)/src.samplerate<=min(job.get('duration',200),200)):
            raise ValueError('Choose a mono or stereo clip within the preview duration.')
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        backing=job.get('coverBacking')
        if job.get('separate'):
            with sf.SoundFile(source) as src:
                div=gcd(44100,src.samplerate)
                audio=resample_poly(src.read(dtype='float32',always_2d=True),44100//div,src.samplerate//div,axis=0)
            segment=Path(temp)/'segment.wav'
            sf.write(segment,np.broadcast_to(audio,(len(audio),2)),44100,subtype='FLOAT')
            del audio
            subprocess.run([sys.executable,str(Path(__file__).with_name('cover_lead.py'))],
                input=json.dumps(dict(root=str(root),source=str(segment),output=temp)),
                text=True,check=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            source=Path(temp)/'lead-extracted.wav'
            backing=Path(temp)/'backing-extracted.wav'
        if job.get('language')=='ja':
            from singing_ja_cover import perform
            return perform(job,root,folder,source,backing,Path(temp))
        learned=learn(root,source)
        if job.get('alignmentOnly'):
            return dict(learned,exportVerified=False)
        from singing_quality import Diction
        from singing_score import render_score
        retry=stress_retry(learned['phraseScore'],Diction(root))
        starts=learned['lineStartsMs']
        if retry and any(start+sum(t for _,t in line['notes'])>end
                         for start,end,line in zip(starts,starts[1:],retry)):
            retry=None
        prepared=dict(job,**learned,fullySung=True,uninterrupted=True)
        prepared.pop('source',None)
        if retry:
            prepared['phraseScore']=retry
        if job.get('strictCover'):
            if not backing or learned['transpose']:
                raise ValueError('Strict covers need a matching instrumental in the vocal key.')
            from singing_backing import render_cover
            result=render_cover(dict(prepared,coverBacking=str(backing)),render_score)
        else:
            preview=audition(root,folder,learned,job.get('artisticFeedback'))
            if preview['wordsMatched']:
                return preview
            try:
                result=render_score(prepared)
            except ValueError as error:
                return dict(preview,pronunciationReview=str(error))
            result['firstTranscript']=preview['transcript']
        return dict(result,learnedScore=learned['phraseScore'],phraseScore=prepared['phraseScore'],
                    stressAdjusted=bool(retry),sourceStartsMs=starts,transpose=learned['transpose'])


def stress_retry(score,diction):
    """Recover a regular sung pulse only when phrase lengths support a shared tempo."""
    from singing_composer import syllables
    weights=[]
    bpms=[]
    texts=[line['lyrics'] for line in score]
    for line in score:
        w=[.88 if s else .52 for s in syllables(line['lyrics'],diction)]
        w[-1]=1.35 if texts.count(line['lyrics'])>1 else 1.1
        if line['mood']=='tender':
            w=[v*1.08 for v in w]
        weights.append(w)
        bpms.append(60000*sum(w)/sum(ms for _,ms in line['notes']))
    bpm=round(float(np.median(bpms)))
    if len(score)<2 or not 75<=bpm<=176 or max(abs(b-bpm) for b in bpms)>bpm*.025:
        return None
    result=[]
    for line,w in zip(score,weights):
        notes=[[n,round(60000*v/bpm)] for (n,_),v in zip(line['notes'],w)]
        if abs(sum(t for _,t in notes)-sum(t for _,t in line['notes']))>50:
            return None
        mood=line['mood']
        if mood=='bright' and texts.count(line['lyrics'])==1:
            mood='warm'
        result.append(dict(line,notes=notes,mood=mood))
    return result

