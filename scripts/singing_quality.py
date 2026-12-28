"""Local, windowed quality checks for whole Mousey v2 covers."""
import json
import os
import re
import subprocess
import tempfile
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt, welch
from singing_review import RATE, acceptable, expression, lyric_shape, score

def spans(length, rate):
    # Merge short tails so every sample belongs to a measurable passage.
    start=0
    while start<length:
        end=min(start+8*rate,length)
        if length-end<3*rate:
            end=length
        yield start,end
        start=end

def fade(n,sr):
    w=np.ones(n,dtype=np.float32)
    m=min(n//2,int(sr*.12))
    if m:
        w[:m]=np.sin(np.linspace(0,np.pi/2,m))**2
        w[-m:]=w[:m][::-1]
    return w

def rms(x):
    return float(np.sqrt(np.mean(x*x)))

def leak_channel(lead,back,sr):
    # Only subtract a time-aligned positive copy supported by independent bands.
    if len(lead)<sr or rms(lead)<.002 or rms(back)<.001:
        return back,None
    def projection(a,b):
        return float(np.mean(a*b)/max(np.mean(a*a),1e-10))
    # Bandpass skirts share energy around a single note. Require independent
    # spectral content before considering subtraction.
    freq,power=welch(lead,fs=sr,nperseg=2048)
    total=float(power.sum())
    estimates=[]
    for lo,hi in [(140,550),(550,1700),(1700,4800)]:
        if power[(freq>=lo)&(freq<hi)].sum()<.015*total:
            continue
        filt=butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos')
        a,b=sosfilt(filt,lead),sosfilt(filt,back)
        if rms(a)>.0005:
            estimates.append(projection(a,b))
    if len(estimates)<2:
        return back,None
    level=projection(lead,back)
    corr=level*rms(lead)/rms(back)
    if not .035<=level<=1.2 or corr<.09:
        return back,None
    record=dict(correlation=round(corr,4),repaired=False)
    if min(estimates)<.35*level or max(estimates)>1.8*level:
        return back,record
    amount=min(level*.92,float(np.median(estimates)),1.)
    y=back-lead*fade(len(lead),sr)*amount
    remaining=abs(projection(lead,y))
    if remaining<.55*level and np.max(abs(y))<1 and np.isfinite(y).all():
        record.update(repaired=True,remaining=round(remaining,4),original=round(level,4))
        return y,record
    return back,record

def clean_backing(vocal,backing,sr):
    output=backing.copy()
    events=[]
    for a,b in spans(min(vocal.shape[-1],backing.shape[-1]),sr):
        for channel in range(len(output)):
            fixed,info=leak_channel(vocal[min(channel,len(vocal)-1),a:b],backing[channel,a:b],sr)
            if info:
                output[channel,a:b]=fixed
                events.append(dict(start=a/sr,end=b/sr,channel=channel,**info))
    return output,events

def phones(words,dictionary):
    return [p for w in words for p in dictionary.get(w,tuple(w))]

def disagreement(a,b,dictionary):
    if len(a)<3 or len(set(a))<2:
        return None
    x,y=phones(a,dictionary),phones(b,dictionary)
    distance=1-SequenceMatcher(None,x,y,autojunk=False).ratio()
    # A deleted word is easy to miss in a long string of matching phonemes.
    # Compare word pronunciations too, so homophones still count as matches.
    left=[tuple(dictionary.get(w,w)) for w in a]
    right=[tuple(dictionary.get(w,w)) for w in b]
    aligned=SequenceMatcher(None,left,right,autojunk=False)
    lost=sum(i2-i1 for tag,i1,i2,_,_ in aligned.get_opcodes() if tag=='delete')
    return round(max(distance,lost/len(left)),4)

class Diction:
    def __init__(self,root):
        self.exe=root/'data/whisper/runtime/Release/whisper-cli.exe'
        self.model=root/'data/whisper/ggml-small.en.bin'
        if not self.exe.is_file() or not self.model.is_file():
            raise FileNotFoundError('English Whisper unavailable')
        self.dictionary={}
        self.stress={}
        self.unstressed={}
        path=Path('C:/AI/GPT-SoVITS/GPT_SoVITS/text/cmudict.rep')
        if path.is_file():
            for line in path.read_text(encoding='latin1').splitlines():
                if line.startswith(';;;'):
                    continue
                pieces=line.split()
                if len(pieces)>1:
                    self.dictionary[pieces[0].lower()]=tuple(p.rstrip('012') for p in pieces[1:])
                    self.stress[pieces[0].lower()]=tuple(i for i,p in enumerate(pieces[1:]) if p.endswith('1'))
                    weak=tuple(i for i,p in enumerate(pieces[1:]) if p.endswith('0'))
                    if weak:
                        self.unstressed[pieces[0].lower()]=weak

    def transcribe(self,x):
        import soundfile as sf
        with tempfile.TemporaryDirectory(prefix='mana-diction-') as temp:
            src=Path(temp)/'lead.wav'
            dest=Path(temp)/'words'
            sf.write(src,x,RATE)
            subprocess.run([str(self.exe),'-m',str(self.model),'-f',str(src),'-l','en','-ng',
                '-oj','-ml','1','-sow','-of',str(dest),'-t','4'],timeout=max(90,2*len(x)/RATE),
                check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            rows=json.loads(dest.with_suffix('.json').read_text(encoding='utf8'))['transcription']
        from singing_words import Transcript
        result=Transcript()
        for row in rows:
            mid=(row['offsets']['from']+row['offsets']['to'])/2000
            text=row['text'].strip().lower()
            if not text.startswith(('[','(')):
                tokens=re.findall("[a-z]+(?:'[a-z]+)?",text)
                for w in tokens:
                    result.append((mid,w))
                    result.bounds.append((row['offsets']['from']/1000,row['offsets']['to']/1000)
                                         if len(tokens)==1 else None)
        return result

def words(rows,start=0,end=float('inf')):
    return [word for t,word in rows if start<=t<end]

def corroborated(full,local,guess,dictionary):
    # Ignore edge words whose timestamps may have drifted. A repair based solely on
    # diction needs independent agreement on the reference and a missing inner word.
    if len(local)<4 or len(set(local))<3 or len(full)<3:
        return False
    agreement=disagreement(local,full,dictionary)
    if agreement is None or agreement>.18:
        return False
    known=set(full)-set(guess)
    return any(w in known and len(w)>=3 for w in local[1:-1])

def reliable_pitch(source,pitch):
    """Discard only isolated, very quiet tracker blips. Keep connected soft tails."""
    n=min(len(source)//160,len(pitch))
    levels=source[:n*160].reshape(n,160).std(axis=1)
    filtered=pitch.copy()
    if not n:
        return filtered
    floor=min(.0005,float(np.percentile(levels,95))*.01)
    for a,b in np.flatnonzero(np.diff(np.r_[False,pitch[:n]>50,False])).reshape(-1,2):
        if b-a<=15 and np.max(levels[max(0,a-10):b+10])<floor:
            filtered[a:b]=0
    return filtered


def vocal_context(source,pitch):
    """Use the same guide-defined crop on both takes for sparse intros and breaks."""
    frames=np.flatnonzero(pitch>50)
    if len(frames)<100 or len(frames)>.45*len(pitch):
        return slice(None)
    a=max(0,int(frames[0])*160-4000)
    b=min(len(source),int(frames[-1]+1)*160+4000)
    if b-a<1.5*RATE or b-a>.8*len(source):
        return slice(None)
    return slice(a,b)


def drift(m):
    return (not acceptable(m) or m['similarity']<.50 or
            m['guideSimilarity']>m['similarity']+.035)

def better(old,new,old_error,new_error):
    if not new or not acceptable(new) or new['similarity']<.50:
        return False
    if old_error is not None and (new_error is None or new_error>old_error+.02):
        return False
    if old is None:
        return not drift(new)
    if (new['similarity']<old['similarity']-.005 or new['offNote']>old['offNote']+.015
        or new['missing']>old['missing']+.02 or new['medianCents']>old['medianCents']+4
        or new['guideSimilarity']-new['similarity']>max(.035,old['guideSimilarity']-old['similarity'])):
        return False
    clearer=old_error is not None and old_error>=.20 and new_error<=old_error-.10
    return bool((clearer and new['score']>=old['score']-.005) or
                (drift(old) and new['score']>old['score']+.015 and not drift(new)))

def alternate(review,guide,take,a,b,name,passages):
    import torch
    c=review.converter
    sr=c.sample_rate
    left,right=max(0,a-RATE),min(len(guide),b+RATE)
    clip=guide[left:right]
    with torch.random.fork_rng(devices=[]):
        rendered=c.render(clip.copy(),review.shift,c.settings(name))
    if abs(len(rendered)-round(len(clip)*sr/RATE))>.1*sr:
        return None
    rendered,_=expression(clip,rendered,sr)
    plan=[dict(p,start=max(0,p['start']-left/RATE),end=min(p['end'],right/RATE)-left/RATE)
          for p in passages if min(p['end'],right/RATE)-max(p['start'],left/RATE)>=.5]
    rendered,_=lyric_shape(rendered,sr,plan)
    start=round((a-left)*sr/RATE)
    x=rendered[start:start+len(take)]
    # A final render can end one model frame early. Keep the existing tail
    # inside the fade rather than discarding the entire alternate.
    if b==len(guide) and 0<len(take)-len(x)<=round(.03*sr):
        x=np.concatenate((x,take[len(x):]))
    if len(x)!=len(take) or not np.isfinite(x).all() or rms(x)<1e-6:
        return None
    target=rms(take) if rms(take)>.001 else rms(guide[a:b])
    x=x*min(target/rms(x),.98/max(np.max(abs(x)),1e-6))
    w=fade(len(take),sr)
    return take*(1-w)+x*w

def japanese_review(review,guide,original,a,b,report,analysis,old,evaluate,down,row):
    from singing_japanese import run,timing_faults
    error=analysis['error']
    row.update(language='ja',moraCount=analysis.get('moraCount',0),before=old,
               moraMismatch=error,writtenMismatch=analysis.get('writtenError'),status='review')
    if error is None or not old or (analysis.get('writtenError') or 0)>.15:
        row['reason']='uncertain Japanese reading'
        return None
    source=guide[a:b]
    grid=analysis.get('grid',[])
    faults=[]
    if grid and analysis['confirmed']:
        row['estimatedMorae']=len(grid)
        faults=timing_faults(source,original,review.converter.sample_rate,grid)
        if not faults:
            from singing_japanese import restore_closures
            from singing_review import keeps_voice
            candidate,closures=restore_closures(source,original,review.converter.sample_rate,grid)
            if closures:
                row['reason']='Japanese stop timing'
                row['stopClosures']=[dict(start=a/RATE+i/100,end=a/RATE+j/100,overrunMs=10*n)
                                     for i,j,n in closures]
                new=evaluate(candidate)
                if not keeps_voice(old,new) or drift(new):
                    return None
                try:
                    after=run(source,down(candidate),[(0,len(source),False,'',analysis['reference'])])[0]['error']
                except (OSError,ValueError,IndexError,subprocess.SubprocessError):
                    return None
                if after is None or after>.15 or after>error+.02:
                    return None
                row.update(status='repaired',preset='stop timing',after=new,afterMismatch=after)
                return candidate
    if faults:
        from singing_phones import aligned_splice,join_syllable
        from singing_listener import risk
        sr=review.converter.sample_rate
        before_audio=down(original)
        pitch=review.f0(source)*2**(review.shift/12)
        row['timingFaults']=[dict(start=a/RATE+i/100,end=a/RATE+j/100,mora=p)
                             for i,j,p in faults]
        row['reason']='Japanese timing'
        from singing_japanese import recover_level
        for preset in ('level','clear','gentle'):
            rendered=(recover_level(original,sr,faults) if preset=='level' else
                      alternate(review,guide,original,a,b,preset,report.get('passages',[])))
            if rendered is None:
                continue
            candidate=rendered if preset=='level' else original
            for i,j,p in (() if preset=='level' else faults):
                patch=aligned_splice(candidate,rendered,sr,(i,j),True)
                if patch is None:
                    lo,hi=(i-3)*(sr//100),(j+3)*(sr//100)
                    patch=join_syllable(candidate,rendered[lo:hi],lo,sr,True)
                candidate=patch
                if candidate is None:
                    break
            if candidate is None or timing_faults(source,candidate,review.converter.sample_rate,grid):
                continue
            y=down(candidate)
            notes=review.f0(y)
            def restored(i,j):
                ref,actual=pitch[i:j],notes[i:j]
                if len(ref)!=j-i or len(actual)!=j-i:
                    return False
                valid=(ref>50)&(actual>50)
                if valid.mean()<.8 or np.median(abs(1200*np.log2(actual[valid]/ref[valid])))>55:
                    return False
                region=slice((i-14)*160,(j+14)*160)
                prior,updated=risk(before_audio[region]),risk(y[region])
                return prior is not None and updated is not None and updated<min(.65,prior-.1)
            if not all(restored(i,j) for i,j,_ in faults):
                continue
            new=evaluate(candidate)
            # A level-only repair retains every original waveform cycle.
            # Require better voicing and no pitch degradation for that case.
            same=(preset=='level' and new and new['missing']<old['missing']
                  and new['medianCents']<=old['medianCents']+1 and new['offNote']<=old['offNote']+.001)
            limit=.01 if same else .005
            if (not new or drift(new) or new['similarity']<old['similarity']-limit
                    or new['score']<old['score']-limit or new['offNote']>old['offNote']+.01
                    or new['missing']>old['missing']+.005
                    or new['guideSimilarity']-new['similarity']>
                       max(-.1,old['guideSimilarity']-old['similarity']+.005)):
                continue
            try:
                after=run(source,down(candidate),[(0,len(source),False,'',analysis['reference'])])[0]['error']
            except (OSError,ValueError,IndexError,subprocess.SubprocessError):
                return None
            if after is not None and after<.25 and (after<=error+.02 or (same and after<=.10)):
                row.update(status='repaired',preset=preset,after=new,afterMismatch=after)
                return candidate
        return None
    pairs=analysis.get('accents',[])
    if pairs and grid and analysis['confirmed'] and error<=.15 and not drift(old):
        from singing_japanese import accent_errors
        from singing_review import keeps_voice
        from singing_phones import aligned_splice
        lead=review.f0(source)
        def measure_accents(audio):
            return accent_errors(grid,pairs,lead,review.f0(down(audio)),review.shift)
        prior=measure_accents(original)
        targets=[k for k,(gap,peak,*_) in prior.items() if gap>=70 and 60<=peak<=250]
        row['accentsChecked']=len(prior)
        if targets:
            row['reason']='Japanese phrase pitch'
            row['accentFaults']=[dict(start=a/RATE+grid[k][1]/100,end=a/RATE+grid[k+1][2]/100,
                                      kind=dict(pairs)[k],cents=round(prior[k][0])) for k in targets]
            spans=[]
            affected={k+n for k in targets for n,value in enumerate(prior[k][2:]) if abs(value)>40}
            for k in sorted(affected):
                _,i,j=grid[k]
                if spans and i<=spans[-1][1]+4:
                    spans[-1][1]=j
                else:
                    spans.append([i,j])
            for preset in ('clear','gentle'):
                rendered=alternate(review,guide,original,a,b,preset,report.get('passages',[]))
                if rendered is None:
                    continue
                candidate=original
                for span in spans:
                    candidate=aligned_splice(candidate,rendered,review.converter.sample_rate,span,True)
                    if candidate is None:
                        break
                if candidate is None:
                    continue
                updated=measure_accents(candidate)
                if any(k not in updated or updated[k][0]>gap+15 or updated[k][1]>peak+15
                       for k,(gap,peak,*_) in prior.items()):
                    continue
                if any(updated[k][1]>40 or updated[k][0]>40 for k in targets):
                    continue
                new=evaluate(candidate)
                if not keeps_voice(old,new) or drift(new):
                    continue
                try:
                    after=run(source,down(candidate),[(0,len(source),False,'',analysis['reference'])])[0]['error']
                except (OSError,ValueError,IndexError,subprocess.SubprocessError):
                    return None
                if after is not None and after<=error:
                    for fault,k in zip(row['accentFaults'],targets):
                        fault['afterCents']=round(updated[k][0])
                    row.update(status='repaired',preset=preset,after=new,afterMismatch=after)
                    return candidate
            return None
    if error<.25 and not drift(old):
        row['status']='ok'
        return None
    row['reason']='Japanese pronunciation or voice'
    if not analysis['confirmed']:
        return None
    for preset in ('clear','gentle'):
        candidate=alternate(review,guide,original,a,b,preset,report.get('passages',[]))
        if candidate is None:
            continue
        new=evaluate(candidate)
        if not new or drift(new):
            continue
        try:
            result=run(source,down(candidate),[(0,len(source),False,'',analysis['reference'])])
            after=result[0]['error']
        except (OSError,ValueError,IndexError,subprocess.SubprocessError):
            return None
        if (after is not None and after<.25 and after<=error-.10
                and better(old,new,error,after)):
            row.update(status='repaired',preset=preset,after=new,afterMismatch=after)
            return candidate
    return None


def inspect_song(review,guide,take,report):
    import librosa
    c=review.converter
    sr=c.sample_rate
    def down(x):
        return librosa.resample(x,orig_sr=sr,target_sr=RATE)
    out=take.copy()
    scan=dict(windows=[],diction='unavailable',repairs=0,pending=0)
    diction=None
    checker=None
    from singing_japanese import passages
    windows=list(spans(len(guide),RATE))
    print('Checking sung languages and pronunciation locally…',flush=True)
    audio=down(take)
    japanese=passages(guide,audio,windows,getattr(c,'delivery',None),
                      bool(getattr(c,'root',None) and hasattr(c,'hubert')))
    if japanese:
        scan['diction']='Japanese' if len(japanese)==len(windows) else 'mixed'
    english_guide,english_take=guide,audio
    if japanese and len(japanese)<len(windows):
        english_guide,english_take=guide.copy(),audio.copy()
        for a,b in windows:
            if a in japanese:
                english_guide[a:b]=0
                english_take[a:b]=0
    try:
        if len(japanese)<len(windows):
            checker=Diction(c.root)
            source_words=checker.transcribe(english_guide)
            take_words=checker.transcribe(english_take)
            if len(source_words)>=3:
                diction=checker
                if not japanese:
                    scan['diction']='phones' if checker.dictionary else 'words'
    except (OSError,subprocess.SubprocessError,ValueError,KeyError):
        pass
    from singing_words import correct, mismatches, word_windows
    timed=diction and hasattr(source_words,'bounds') and hasattr(c,'hubert')
    if report.get('passages'):
        from singing_phrasing import locate_focus
        intervals=[(word,a/RATE+i,a/RATE+j) for a,line in japanese.items()
                   if line.get('confirmed') for word,i,j in line.get('wordTimes',[])]
        if timed:
            intervals.extend((word,*span) for (_,word),span in zip(source_words,source_words.bounds) if span)
        locate_focus(report['passages'],getattr(c,'delivery',None),intervals)
    if timed:
        suspect=mismatches(source_words,take_words,diction.dictionary)
    if timed and not japanese:
        windows=word_windows(windows,source_words.bounds,RATE,len(guide))
    for a,b in windows:
        i,j=round(a*sr/RATE),round(b*sr/RATE)
        source=guide[a:b]
        original=take[i:j]
        row=dict(start=a/RATE,end=b/RATE,status='sparse')
        scan['windows'].append(row)
        print(f"Checking passage {a/RATE:.1f} to {b/RATE:.1f} seconds",flush=True)
        if len(source)<2*RATE or rms(source)<.001:
            continue
        raw=review.f0(source)
        pitch=reliable_pitch(source,raw)
        ignored=int(np.count_nonzero((raw>50)&(pitch==0)))
        if ignored:
            row['uncertainFrames']=ignored
        if (pitch>50).sum()<50:
            continue
        context=vocal_context(source,pitch)
        anchor=review.encoder(source[context])
        row['guideFrames']=int((pitch>50).sum())
        if context.start is not None:
            row['voiceContext']=[(a+context.start)/RATE,(a+context.stop)/RATE]
        def evaluate(audio):
            if rms(audio)<1e-6:
                return None
            x=down(audio)
            try:
                return score(review.refs,review.encoder(x[context]),anchor,pitch,review.f0(x),review.shift)
            except ValueError:
                return None
        old=evaluate(original)
        if a in japanese:
            fixed=japanese_review(review,guide,original,a,b,report,japanese[a],old,evaluate,down,row)
            if fixed is not None:
                out[i:j]=fixed
                scan['repairs']+=1
            scan['pending']+=int(row['status']=='review')
            continue
        error=None
        if diction:
            error=disagreement(words(source_words,a/RATE,b/RATE),words(take_words,a/RATE,b/RATE),diction.dictionary)
        row.update(before=old,wordMismatch=error,status='ok')
        if getattr(c,'root',None) and (c.root/'data/english-phones-v1/model.safetensors').is_file():
            from singing_phones import sung_gaps
            if sung_gaps(source,original,sr):
                row['awaitingAlignment']=True
                continue
        if timed and old and not drift(old):
            def render(name):
                return alternate(review,guide,original,a,b,name,report.get('passages',[]))
            fixed,new,count,events=correct(review,source,original,a/RATE,source_words.bounds,
                                           suspect,down,evaluate,render,old,pitch)
            row.update(wordsChecked=count,wordEvents=events)
            if events:
                repaired=sum(e['status']=='repaired' for e in events)
                pending=repaired<len(events)
                if repaired:
                    # Recheck the finished splice in identical listening context.
                    # A full-song transcript can drift across passage boundaries.
                    try:
                        reference=words(diction.transcribe(source))
                        initial=disagreement(reference,words(diction.transcribe(down(original))),diction.dictionary)
                        final=disagreement(reference,words(diction.transcribe(down(fixed))),diction.dictionary)
                        row.update(localMismatch=initial,afterMismatch=final)
                        if initial is not None and (final is None or final>initial+.02):
                            for event in events:
                                event['status']='review'
                            row.update(reason='pronunciation',status='review')
                            scan['pending']+=1
                            continue
                        pending |= final is None or final>=.20
                    except (OSError,subprocess.SubprocessError,ValueError,KeyError):
                        pending=True
                    out[i:j]=fixed
                    scan['repairs']+=1
                    row['after']=new
                row.update(reason='pronunciation',status='partial' if repaired and pending else
                           'repaired' if repaired else 'review')
                scan['pending']+=int(pending)
                continue
        if old and not drift(old) and (error is None or error<.20):
            continue
        # Compare exact same local context before accepting a change. Whole-song
        # recognition sometimes places a word on the other side of a boundary.
        reference=None
        certain=False
        if diction:
            try:
                reference=words(diction.transcribe(source))
                guess=words(diction.transcribe(down(original)))
                error=disagreement(reference,guess,diction.dictionary)
                certain=corroborated(words(source_words,a/RATE,b/RATE),reference,guess,diction.dictionary)
                row['corroborated']=certain
                row['localMismatch']=error
            except (OSError,subprocess.SubprocessError,ValueError,KeyError):
                row.update(status='review',reason='diction unavailable')
                scan['pending']+=1
                continue
        voice_problem=not old or drift(old)
        word_problem=error is not None and error>=.20
        if word_problem and (timed or not certain) and not voice_problem:
            row.update(status='review',reason='uncertain words')
            scan['pending']+=1
            continue
        if not voice_problem and not word_problem:
            if error is None:
                row.update(status='review',reason='uncertain words')
                scan['pending']+=1
            continue
        row['reason']='voice and words' if voice_problem and word_problem else 'voice' if voice_problem else 'words'
        row['status']='review'
        for name in (['gentle','clear'] if word_problem else ['clear','steady']):
            candidate=alternate(review,guide,original,a,b,name,report.get('passages',[]))
            if candidate is None:
                continue
            new=evaluate(candidate)
            if not new or not acceptable(new):
                continue
            new_error=None
            if reference and error is not None:
                try:
                    new_error=disagreement(reference,words(diction.transcribe(down(candidate))),diction.dictionary)
                except (OSError,subprocess.SubprocessError,ValueError,KeyError):
                    continue
            if better(old,new,error,new_error) and (certain or not drift(new)):
                out[i:j]=candidate
                row.update(status='repaired',preset=name,after=new,afterMismatch=new_error)
                scan['repairs']+=1
                if drift(new) or (new_error is not None and new_error>=.20):
                    row['status']='partial'
                break
        if row['status']!='repaired':
            scan['pending']+=1
    has_written = any(isinstance(part,dict) and part.get('pronunciationText')
                      for part in getattr(c,'delivery',None) or [])
    if (timed and diction.dictionary) or (has_written and checker) or any(r.get('awaitingAlignment') for r in scan['windows']):
        try:
            from singing_phones import inspect_phones
            print('Checking English sounds against dictionary pronunciations...',flush=True)
            out=inspect_phones(review,guide,out,source_words if diction else [],
                               checker.dictionary if checker else {},down,scan,report.get('passages',[]),
                               getattr(checker,'stress',{}),take_words if diction else ())
        except (OSError,ImportError,ValueError,RuntimeError,KeyError) as exc:
            print('Independent pronunciation check unavailable:',type(exc).__name__,flush=True)
    for r in scan['windows']:
        if r.pop('awaitingAlignment',False) and 'phonesChecked' not in scan:
            r.update(status='review',reason='sound alignment unavailable')
            scan['pending']+=1
    return out,scan

def verify_phrasing(review,guide,before,after,scan,events):
    """Recheck changed windows after stacked effects, including those outside previews."""
    import librosa
    from singing_phrasing import run_target
    from singing_review import keeps_voice
    sr=review.converter.sample_rate
    results=[]
    for row in scan.get('windows',[]):
        start,end=row['start'],row['end']
        region=slice(round(start*sr),round(end*sr))
        if np.array_equal(before[region],after[region]):
            continue
        x=guide[round(start*RATE):round(end*RATE)]
        if len(x)<2*RATE:
            continue
        pitch=reliable_pitch(x,review.f0(x))
        if (pitch>50).sum()<50:
            continue
        context=vocal_context(x,pitch)
        anchor=review.encoder(x[context])
        def evaluate(take,goal):
            y=librosa.resample(take[region],orig_sr=sr,target_sr=RATE)
            try:
                return score(review.refs,review.encoder(y[context]),anchor,goal,review.f0(y),review.shift)
            except ValueError:
                return None
        revised=evaluate(after,run_target(pitch,start,events))
        # Reuse the original score only for untouched passages.
        prior=row.get('before') if row.get('status')=='ok' and not scan.get('repairs') else None
        if not prior:
            prior=evaluate(before,pitch)
        ok=bool(prior and revised and keeps_voice(prior,revised) and (drift(prior) or not drift(revised)))
        results.append(dict(start=start,end=end,accepted=ok,before=prior,after=revised))
    scan['phrasingChecks']=results
    return all(r['accepted'] for r in results)


def retry_passages(parts,checks):
    """Remove whole overlapping gestures so a retry never cuts a word or breath in two."""
    failed=[r for r in checks if not r['accepted']]
    keep=[]
    for index,part in enumerate(parts):
        start=min(part['start'],part.get('breathAt',part['start']))
        end=max(part['end'],part['breathAt']+.34) if 'breathAt' in part else part['end']
        if not any(r['start']<end and r['end']>start for r in failed):
            keep.append(index)
    return keep


def describe(scan):
    if 'windows' not in scan:
        return 'Full-song check unavailable. Kept the reviewed vocal.'
    checked=sum(r['status']!='sparse' for r in scan['windows'])
    compared=sum(r.get('wordMismatch') is not None for r in scan['windows'])
    lines=[f"Checked {checked} sung passages. English word comparisons: {compared}. Vocal repairs: {scan['repairs']}."]
    uncertain=sum(r.get('uncertainFrames',0) for r in scan['windows'])
    if uncertain:
        lines.append(f"Excluded {uncertain/100:.2f}s of isolated near-silent pitch detections from the guide.")
    checks=scan.get('firstPhrasingChecks',scan.get('phrasingChecks',[]))
    if checks:
        lines.append(f"Rechecked {len(checks)} changed vocal passages after phrasing.")
        for check in checks:
            if not check['accepted']:
                lines.append(f"{check['start']:.1f}–{check['end']:.1f}s · uncertain phrasing, kept the previous vocal.")
    for row in scan['windows']:
        if row.get('language')=='ja':
            lines.append(f"{row['start']:.2f}–{row['end']:.2f}s Japanese · {row['moraCount']} guide morae · {row['status']}")
            for event in row.get('accentFaults',[]):
                change=f" → {event['afterCents']}" if 'afterCents' in event else ''
                lines.append(f"{event['start']:.2f}–{event['end']:.2f}s phrase {event['kind']} · pitch difference {event['cents']}{change} cents · {row['status']}")
            for stop in row.get('stopClosures',[]):
                lines.append(f"{stop['start']:.2f}–{stop['end']:.2f}s small っ · {stop['overrunMs']} ms vowel overrun · {row['status']}")
            for fault in row.get('timingFaults',[]):
                lines.append(f"{fault['start']:.2f}–{fault['end']:.2f}s estimated {fault['mora']} · short vocal dropout · {row['status']}")
    count=sum(r.get('wordsChecked',0) for r in scan['windows'])
    if count:
        events=[e for r in scan['windows'] for e in r.get('wordEvents',[])]
        repaired=sum(e['status']=='repaired' for e in events)
        lines.append(f"Compared {count} timed words with the guide. Re-sang {repaired}.")
        for event in events:
            lines.append(f"{event['start']:.2f}-{event['end']:.2f}s pronunciation - {event['status']}")
    aligned=sum(r.get('alignedSounds',0) for r in scan['windows'])
    if aligned:
        lines.append(f"Located {aligned} dictionary sounds in the sung guide.")
    if scan.get('sungNames'):
        lines.append(f"Matched {len(scan['sungNames'])} written name(s) to sung sounds.")
    sources=scan.get('pronunciationSources',[])
    if sources:
        names=sum(item['source']=='name' for item in sources)
        variants=sum(item['source']=='variant' for item in sources)
        kana=sum(item['source']=='kana' for item in sources)
        if kana:
            lines.append(f"Estimated {kana} Japanese reading(s) from kana using English sounds.")
        lines.append(f"Extra pronunciations from names ({names}) and spelling variants ({variants}).")
        for item in sources:
            if item['source']=='unresolved':
                lines.append(f"{item['time']:.2f}s · unknown pronunciation · review")
    if 'phonesChecked' in scan:
        lines.append(f"Compared {scan['phonesChecked']} sounds with English dictionary pronunciations.")
        for event in scan['phoneEvents']:
            if event['status']=='confirmed':
                lines.append(f"{event['start']:.2f}-{event['end']:.2f}s {event['target']} confirmed after phrasing, no insertion needed")
                continue
            timing = ' (re-sung from guide)' if event.get('aligned') and event['status']=='repaired' else ''
            if event.get('fastGroup'):
                timing = ' (fast phrase)'
                if event.get('shortenedMs'):
                    timing = f" (articulation shortened by {event['shortenedMs']} ms)"
            if event.get('timingMs'):
                action = 'made room' if event['status']=='repaired' else 'timing unchanged'
                timing = f" ({action}, {event['timingMs']} ms)"
            if event.get('vowelEvidence'):
                timing += f" ({event['vowelEvidence']})"
            if event.get('lyricTrial'):
                trial=event['lyricTrial']
                outcome='accepted' if trial['accepted'] else ('rejected' if trial.get('listening',{}).get('rendered') else 'unavailable')
                timing += f" (whole syllable {trial['word']} {outcome})"
                blend=trial.get('listening',{}).get('vowelBlend')
                if blend and trial['accepted']:
                    timing += f" (blended {round(1000*(blend[1]-blend[0]))} ms of generated vowel, kept consonants)"
            if event.get('generated'):
                timing += ' (generated in Mousey v2)'
            if event.get('vowelMatched'):
                timing += ' (vowel tone matched to this take)'
            listening = event.get('listening',{})
            if listening.get('compared'):
                timing += f" (listened to {listening['compared']} options, flagged {listening['rejected']} for artifacts)"
                if listening.get('selected',{}).get('listenerAdjustment'):
                    timing += ' (considered your passage ratings)'
            if event.get('syllable'):
                timing += ' (syllable)'
                if event.get('retuned'):
                    timing += ' (retuned from the same take)'
                if event.get('matchedRepetition'):
                    timing += ' (voice checked against repeated lyric)'
            lines.append(f"{event['start']:.2f}-{event['end']:.2f}s {event['heard']} to {event['target']} - {event['status']}{timing}")
    else:
        lines.append("Independent English sound check unavailable.")
    if scan.get('backingChecked'):
        events=scan.get('leaks',[])
        fixed=sum(e['repaired'] for e in events)
        lines.append(f"Backing channel repairs: {fixed}.")
    else:
        lines.append('No separate backing checked.')
    for r in scan['windows']:
        if r['status'] in ('review','partial','repaired'):
            lines.append(f"{r['start']:.0f}–{r['end']:.0f}s · {r['reason']} · {r['status']}")
    for r in scan.get('leaks',[]):
        label='reduced' if r['repaired'] else 'review'
        lines.append(f"{r['start']:.0f}–{r['end']:.0f}s · possible guide bleed, channel {r['channel']+1} · {label}")
    return '\n'.join(lines)

