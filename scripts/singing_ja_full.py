"""Whole-song, offline Japanese cover with bounded intermediate stem storage."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

RATE = 40000
WINDOW = 36
RESERVE = 20 * 2**30


def check_space(folder, remaining=0):
    # PCM16 mono lead, stereo backing and stereo mix, plus scratch space.
    need = RESERVE + 96 * 2**20 + remaining * 10
    if shutil.disk_usage(folder).free < need:
        raise RuntimeError(f'Japanese cover needs {need/2**30:.2f} GiB free including the 20 GiB Windows reserve.')


def sections(x):
    """Choose quiet boundaries on the lead, with a ten-second maximum."""
    power = np.sqrt(np.mean(x[:len(x)//160*160].reshape(-1,160)**2,axis=1))
    start = 0
    while len(power)-start > 1100:
        smooth = np.convolve(power[start+700:start+1000],np.ones(10),mode='valid')
        end = start+705+int(smooth.argmin())
        yield start,end
        start=end
    if len(power)>start:
        yield start,len(power)


def separate(root,temp,block):
    src=temp/'chunk.wav'
    sf.write(src,block,44100,subtype='FLOAT')
    # The desktop host hides CUDA for the singing process. Only the separate
    # lead extractor needs the GPU, as in the standard cover path.
    env=os.environ.copy()
    if env.get('CUDA_VISIBLE_DEVICES')=='':
        env.pop('CUDA_VISIBLE_DEVICES')
    subprocess.run([sys.executable,'-B',str(Path(__file__).with_name('cover_lead.py'))],
        input=json.dumps(dict(root=str(root),source=str(src),output=str(temp))),
        text=True,env=env,check=True,timeout=900,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    lead=sf.read(temp/'lead-extracted.wav',dtype='float32',always_2d=True)[0].mean(1)
    music=sf.read(temp/'backing-extracted.wav',dtype='float32',always_2d=True)[0]
    return lead,music


def fit(x,size):
    if abs(len(x)-size)>RATE*.08 or not np.isfinite(x).all():
        raise ValueError('Sung audio lost synchronization.')
    return np.pad(x[:size],[(0,max(0,size-len(x)))]+[(0,0)]*(x.ndim-1))


def release_indices(target,readings):
    """Yield transitions missed consistently across recognition views."""
    from difflib import SequenceMatcher
    from singing_ja_review import clean
    from singing_ja_voice import morae
    if len(readings)<2:
        return None
    shared=None
    for pair in readings.values():
        if len(pair)!=2:
            return None
        heard=morae(clean(pair[1]))
        if not heard or heard==target:
            return None
        matcher=SequenceMatcher(None,target,heard,autojunk=False)
        if matcher.ratio()<.55:
            return None
        misses=set()
        for op,a,b,_,_ in matcher.get_opcodes():
            if op!='equal' and b-a<=3:
                # Each transition covers two morae, including an inserted sound
                # at their boundary. A third missed mora needs another window.
                for pos in range(a,max(a+1,b),2):
                    misses.add(min(pos,len(target)-2))
        shared=misses if shared is None else shared & misses
    for i in sorted(shared or ()):
        if i>=0 and any(len(u)>1 for u in target[i:i+2]) and 'SP' not in target[i:i+2]:
            yield i


def release_index(target,readings):
    return next(release_indices(target,readings),None)


def release_candidate(line,guide,vocal,i):
    """Transfer only local spectral motion, retaining the converted phase."""
    from scipy.ndimage import gaussian_filter,uniform_filter1d
    from scipy.signal import stft,istft
    from svs_pilot import RATE as guide_rate
    notes=line['notes']
    windows=[]
    for index in ([i] if isinstance(i,int) else i):
        if not 0<=index<len(notes)-1:
            return None
        start=sum(t for _,t in notes[:index])+40
        end=start-40+notes[index][1]+min(120,notes[index+1][1]//2+10)
        if not 150<=end-start<=400:
            return None
        windows.append((start,end))
    if not windows:
        return None
    x=np.floor(vocal.astype(float)*32768)/32768
    g=resample_poly(guide.astype(float),RATE,guide_rate)[:len(x)]
    if len(g)!=len(x) or g.std()<1e-6:
        return None
    g*=x.std()/g.std()
    params=dict(nperseg=1600,noverlap=1400)
    spectrum=stft(x,**params)[2]
    def envelope(z):
        return np.log(gaussian_filter(abs(z),[2,1])+1.e-6)
    delta=envelope(stft(g,**params)[2])-envelope(spectrum)
    delta-=.3*np.median(delta,axis=1,keepdims=True)
    t=np.arange(delta.shape[1])*5
    # Adjacent repairs share a single envelope so overlaps never double the gain.
    mask=np.maximum.reduce([np.clip(np.minimum(t-start,end-t)/35,0,1)
                            for start,end in windows])
    gain=np.clip(delta*1.3,-28/8.686,28/8.686)*mask
    # Retain the converted voice's presence and upper air during release repair.
    hz=np.fft.rfftfreq(params['nperseg'],1/RATE)[:,None]
    for center in (2000,8000):
        gain*=1-np.clip((600-abs(hz-center))/180,0,1)
    y=istft(spectrum*np.exp(gain),**params)[1][:len(x)]
    # Ease excess energy toward the original 80 ms envelope without boosting gaps.
    def level(v):
        return np.sqrt(uniform_filter1d(v**2,RATE*80//1000)+.000025)
    y*=np.clip(level(x)/level(y),.35,1.)**.25
    if not np.isfinite(y).all() or abs(y).max()>.95:
        return None
    result=vocal.copy()
    for start,end in windows:
        a,b=(start-20)*40,(end+20)*40
        if b>len(x) or x[a:b].std()<1e-6 or y[a:b].std()>1.4*x[a:b].std():
            return None
        if y[a:b].std()<1e-6 or np.corrcoef(x[a:b],y[a:b])[0,1]<.70:
            return None
        result[a:b]=y[a:b]
    return result,windows[0] if len(windows)==1 else windows


def adaptive_notes(line,*,free_tempo=False):
    """Balance short voiced attacks against adjacent notes, retaining the line clock in covers."""
    units=line['ja_morae']
    notes=line['notes']
    if (len(units)!=len(notes) or len(notes)<4 or 'SP' in units
            or line.get('short_z') or any(t<140 for _,t in notes)):
        return None
    voiced=[i for i,u in enumerate(units) if u.startswith(('g','d','b','z'))]
    if not voiced:
        return None
    # Dense clusters need a narrower range in a solo rehearsal. Keep cover pitches
    # in key by only redirecting isolated peaks to a neighbouring score tone.
    dense=any(b-a<=2 for a,b in zip(voiced,voiced[1:]))
    trial=[list(n) for n in notes]
    if free_tempo:
        for n in trial:
            if dense:
                n[0]=round(61+(n[0]-65)*.45)
            n[1]=280 if dense else 300
        trial[-1][1]=360 if dense else 450
        if dense and units[1].startswith('g') and not units[0].startswith(('g','d','b','z')):
            trial[0][1]-=30
            trial[1][1]+=30
    else:
        for i in voiced:
            if 0<i<len(notes)-1:
                near=max(notes[i-1][0],notes[i+1][0])
                if 1<=notes[i][0]-near<=2:
                    trial[i][0]=near
    for i in voiced:
        if not i or i==len(notes)-1 or (dense and free_tempo):
            continue
        prev,cur=trial[i-1],trial[i]
        shift=min(60,prev[1]-140,round((.6*(prev[1]+cur[1])-cur[1])/10)*10)
        if shift>0:
            prev[1]-=shift
            cur[1]+=shift
    if sum(t for _,t in trial)>12000:
        return None
    return trial if trial!=[list(n) for n in notes] else None


def nasal_particle_trial(line,notes,before):
    """Separate a final nasal from a misheard Japanese object particle in solo singing."""
    from singing_ja_review import clean
    from singing_ja_voice import morae
    units=line['ja_morae']
    heard=[morae(clean(s)) for s in before]
    for k in range(1,len(units)-1):
        if units[k-1:k+1]!=['N','o'] or len(units)-k>6:
            continue
        if not any(s[:k]==units[:k] and s[k:k+1]!=['o'] for s in heard):
            continue
        if len(units)<=8:
            # On a short utterance a full rest can split the word. Keep the
            # nasal connected and place the particle above it on the next note.
            score=[list(n) for n in notes]
            nasal,particle=score[k-1:k+1]
            if not 220<=nasal[1]<=320 or nasal[0]>76:
                continue
            nasal[1]=160
            particle[:]=[nasal[0]+3,260]
            return score,score,units,None
        if notes[k-1][1]!=280 or any(p>77 for p,_ in notes[k:]):
            continue
        if sum(t for _,t in notes)+20>12000:
            continue
        # Keep a single score note for the nasal. The breath is internal to
        # the synth, so lyrics and the exported score still align one-to-one.
        score=[list(n) for n in notes]
        score[k-1][1]=300
        for n in score[k:]:
            n[0]+=2
        pitch=score[k-1][0]
        expanded=score[:k-1]+[[pitch,160],[pitch,140]]+score[k:]
        return score,expanded,units[:k]+['SP']+units[k:],k
    return None


def short_phrase(line):
    units,notes=line['ja_morae'],line['notes']
    return (2<=len(units)<=8 and len(notes)==len(units) and 'SP' not in units
            and not line.get('short_z') and sum(t for _,t in notes)<=2600)


def short_vowel_window(line,before):
    """Borrow a nearby matching vowel only for an isolated, repeated vowel error."""
    from singing_ja_review import clean
    from singing_ja_voice import morae
    units,notes=line['ja_morae'],line['notes']
    if not short_phrase(line):
        return None
    heard=[morae(clean(s)) for s in before]
    if len(heard)!=2 or heard[0]!=heard[1] or len(heard[0])!=len(units):
        return None
    errors=[i for i,(want,got) in enumerate(zip(units,heard[0])) if want!=got]
    if len(errors)!=1:
        return None
    i=errors[0]
    u,v=units[i],heard[0][i]
    if u[-1] not in 'aiueo' or v[-1] not in 'aiueo' or u[:-1]!=v[:-1]:
        return None
    starts=[sum(t for _,t in notes[:j])//10+12 for j in range(len(notes))]
    for j in (i+1,i-1,i+2,i-2):
        if not 0<=j<len(units) or units[j][-1]!=u[-1]:
            continue
        if units[j][:-1] not in ('','b','m','g','z','n','r','d') or abs(notes[i][0]-notes[j][0])>5:
            continue
        count=min(16,min(notes[i][1],notes[j][1])//10-12)
        if count>=8:
            return starts[i],starts[j],count,.5
    return None


def compact_attacks(line):
    """Rehearse a short consonant-heavy run with a sustained resolution."""
    if not short_phrase(line):
        return None
    units=line['ja_morae']
    # A quick change between a voiced obstruction and a nearby unvoiced
    # onset can occur anywhere in the run, including after a vowel start.
    voiced=[i for i,u in enumerate(units) if u.startswith(('z','g','d','b','j'))]
    attacks=[i for i,u in enumerate(units) if u.startswith(('f','s','h','k','t','p','ch'))]
    if (len(units)<4 or not any(abs(i-j)<=2 for i in voiced for j in attacks)
            or any(t<140 for _,t in line['notes'])):
        return None
    result=[]
    for u,(pitch,ms) in zip(units,line['notes']):
        limit=180 if u.startswith(('g','d','b')) else 200 if u.startswith('z') else 220
        result.append([pitch,min(limit,ms)])
    result[-1][1]=max(420,line['notes'][-1][1])
    return result if result!=line['notes'] else None


def voice_similarity(voice,samples):
    """Compare identical PCM boundaries, with and without 400 ms of silence."""
    import hashlib
    import torch
    from singing_review import Encoder,PIN
    if not hasattr(voice,'_ja_identity'):
        raw=(voice.root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_bytes()
        if hashlib.sha256(raw).hexdigest()!=PIN:
            raise ValueError('Unverified singing references')
        data=json.loads(raw)
        if data['model']!=voice.profile['modelSha256']:
            raise ValueError('Singing profile mismatch')
        with torch.random.fork_rng(devices=[]):
            voice._ja_identity=Encoder(voice.root),np.asarray(data['refs'])
    encoder,refs=voice._ja_identity
    pcm=np.floor(samples*32768).clip(-32768,32767).astype('float32')/32768
    return [float(np.mean(refs@encoder(resample_poly(np.pad(pcm,n),2,5))))
            for n in (16000,0)]


def identity_ok(voice,original,candidate,row):
    try:
        before=voice_similarity(voice,original)
        after=voice_similarity(voice,candidate)
    except (ImportError,AttributeError,KeyError,OSError,RuntimeError,ValueError) as exc:
        row['identitySkipped']=type(exc).__name__
        return False
    # Use the same absolute floor and allowable drift as singing_review.
    passed=len(before)==len(after)==2 and all(np.isfinite(a) and np.isfinite(b) and b>=max(.42,a-.005)
               for a,b in zip(before,after))
    row.setdefault('identityChecks',[]).append(dict(before=before,after=after,accepted=passed))
    return passed


def opening_span(line,phones,votes):
    """Keep a previously verified vowel entrance if restoring identity lost it."""
    from singing_ja_review import heard_morae
    units=line['ja_morae']
    if not phones or units[0] not in ('a','i','u','e','o') or min(phones)<2:
        return 0
    readings=[heard_morae(s) for pair in (votes or {}).values() for s in pair]
    if len(readings)!=4 or any(not seq or seq[0]==units[0] for seq in readings):
        return 0
    return min(3,min(phones))


def adaptive_retry(root,temp,voice,bank,line,seed,sung,row,*,free_tempo=False):
    """Try internal timing before a free-tempo retry. A backing track always locks the line duration."""
    from singing_ja_voice import sing_line,morae
    from singing_ja_review import (clean,review_window,heard_morae,shared_phone_errors,
                                   sung_phone_review,compare_sung_phones,envelope)
    if getattr(voice,'profile',{}).get('profileId')!='mousey-trained-v2':
        return sung
    notes=adaptive_notes(line,free_tempo=free_tempo)
    short=short_phrase(line)
    extended=(bank is not None and 9<=len(line['notes'])<=16
              and len(line['ja_morae'])==len(line['notes']) and not line.get('short_z')
              and sum(ms for _,ms in line['notes'])<=5000
              and all(ms>=140 for _,ms in line['notes'])
              and all(u and u[-1] in 'aiueo' for u in line['ja_morae'])
              and hasattr(voice,'hubert') and Path(__file__).with_name('ja_phones.npz').is_file())
    if (not notes and not short and not extended) or shutil.disk_usage(temp).free<RESERVE+256*2**20:
        return sung
    refs={}
    def views(audio):
        pcm=np.floor(audio*32768).clip(-32768,32767).astype('float32')/32768
        return [resample_poly(np.pad(pcm,n),2,5) for n in (16000,0,24000)]
    def exact(s):
        return morae(clean(s))==line['ja_morae']
    try:
        prior=row.get('releaseReview') or row.get('phrasingReview')
        if prior:
            side=1 if 'releaseReview' in row or 'beforePhrasing' in row else 0
            before=[pair[side] for pair in prior.values() if len(pair)==2]
        else:
            before=review_window(root,temp,{0:views(sung)[:2]},compare=True).get(0,[])
        if len(before)!=2 or all(map(exact,before)):
            return sung
        sparse=not all(heard_morae(s) for s in before)
        if sparse:
            if not (short and bank is not None and any(heard_morae(s) for s in before)
                    and not any(map(exact,before))):
                return sung
            # A blank transcript cannot identify a specific phone error.
            row['phoneDecision']='incomplete reading'
        if short and not sparse:
            if bank is not None and any(map(exact,before)):
                # A different silence boundary can change a speech decoder's
                # guess without changing even one sample of the sung phrase.
                v=views(sung)
                third=review_window(root,temp,{0:(v[2],v[0])},compare=True).get(0,[])
                row['boundaryReadings']=before+third[:1]
                miss=next(s for s in before if not exact(s))
                if not third or heard_morae(third[0])!=heard_morae(miss):
                    row['phoneDecision']='unstable reading'
                    return sung
                before=[miss,third[0]]
            row['sharedPhoneErrors']=shared_phone_errors(line['ja_morae'],before)
            if bank is not None:
                try:
                    evidence=sung_phone_review(bank,line,seed,sung,before,lambda:check_space(temp),
                                               reference_cache=refs,voice=voice)
                except (KeyError,ValueError,OSError) as exc:
                    row['phoneReviewSkipped']=type(exc).__name__
                    evidence=[]
                row['sungPhoneReview']=evidence
                row['suspectedPhoneErrors']=row['sharedPhoneErrors']
                row['sharedPhoneErrors']=[(p['index'],p['part']) for p in evidence
                                          if p['evidence']=='alternate']
                if (evidence and all(p['evidence']=='target' for p in evidence)
                        and len(evidence)==len(row['suspectedPhoneErrors'])
                        and all(len(heard_morae(s))==len(line['ja_morae']) for s in before)):
                    row['phoneDecision']='likely recognition error'
                    return sung
                # With unclear evidence, retain the existing whole-line audition
                # and its exact lyric + identity gates, but do not target phones.
                row['phoneDecision']='retry supported' if row['sharedPhoneErrors'] else 'uncertain'
                if 'boundaryReadings' in row:
                    if not row['sharedPhoneErrors']:
                        return sung
                    before=row['boundaryReadings'][:2]
        boundary=nasal_particle_trial(line,notes,before) if free_tempo and notes else None
        synth_notes,units=notes,line['ja_morae']
        if boundary:
            notes,synth_notes,units,k=boundary
        trial=dict(line,notes=synth_notes,ja_morae=units,review_short_voice=True,confirmed_voicing=[
            i for i,u in enumerate(units) if u[0] in 'gbdz'])
        window=short_vowel_window(line,before)
        # A partially clear reading is evidence to keep the score intact.
        fixed_notes=window is not None or (short and not boundary and
                                            (not notes or any(map(exact,before))))
        if fixed_notes:
            notes=line['notes']
            trial=dict(line,review_short_voice=True,vowel_window=window)
        compact=compact_attacks(line) if free_tempo and not (boundary or fixed_notes) else None
        # Backing tracks and partially clear readings keep the score clock.
        # Only change the internal conversion settings on a fixed score.
        if short and not boundary and window is None and (not free_tempo or fixed_notes):
            if compact_attacks(line):
                trial=dict(line,review_short_voice=True,compact_attacks=True)
                fixed_notes=True
        if compact:
            notes=compact
            trial=dict(line,notes=notes,review_short_voice=True,compact_attacks=True,
                       confirmed_voicing=[],compact_voiced=[])
        if short and not (window or boundary):
            trial['adapt_consonants']=True
            trial['compact_voiced']=[]
            trial['confirmed_voicing']=[]
        def assess(score,locked,*,conversion_offset=0):
            row.pop('adaptiveReview',None)
            check_space(temp)
            candidate=sing_line(bank,voice,score,seed+conversion_offset)
            if (locked and len(candidate)!=len(sung)) or not np.isfinite(candidate).all():
                return None
            if not .75*sung.std()<=candidate.std()<=1.25*sung.std() or abs(candidate).max()>.95:
                return None
            check_space(temp)
            v=views(candidate)
            contrast_ok=True
            aligned=bool(score.get('_aligned_phones') or score.get('_trained_phones'))
            entrance=aligned or score.get('lead_onsets') or score.get('_entry_features') is not None
            if score.get('contrast_phones') or (entrance and refs.get('changes')):
                checks=compare_sung_phones([envelope(v[1]),*refs['guides']],
                                           line['notes'],line['ja_morae'],refs['changes'],
                                           converted=refs.get('converted'))
                row.setdefault('contrastReviews',[]).append(checks)
                protected={p['index'] for p in row['sungPhoneReview'] if p['evidence']=='target'}
                required=protected.union(score.get('contrast_phones',{}))
                if entrance:
                    required.update(p['index'] for p in checks if p['evidence']=='alternate')
                contrast_ok=required.issubset(p['index'] for p in checks if p['evidence']=='target')
                if not contrast_ok and not score.get('phone_focus'):
                    return None
            if aligned and not identity_ok(voice,sung,candidate,row):
                return None
            votes=review_window(root,temp,{0:v[:2],1:(v[2],v[0])},compare=True)
            row['adaptiveReview']=votes
            if all(len(votes.get(i,[]))==2 and all(map(exact,votes[i])) for i in (0,1)):
                if not contrast_ok:
                    row['phoneReviewConflict']=sorted(required.difference(
                        p['index'] for p in checks if p['evidence']=='target'))
                    return None
                if aligned or identity_ok(voice,sung,candidate,row):
                    return candidate
            return None

        if (short and bank is not None and not (window or boundary or any(map(exact,before)))
                and getattr(getattr(voice,'net',None),'enc_p',None) is not None
                and hasattr(voice,'hubert') and Path(__file__).with_name('ja_phones.npz').is_file()
                and all(u[-1] in 'aiueo' and u[:-1] in
                        ('','k','g','s','sh','t','ch','ts','d','n','h','f','b','p','m','y','r','w','z','j')
                        for u in units)):
            try:
                phone_cache={}
                prior=len(row.get('identityChecks',[]))
                candidate=assess(dict(line,_formed_cache=phone_cache,_trained_phones=(.85,0.,False)),True)
                row['trainedPhoneReview']=row.get('adaptiveReview')
                if candidate is not None:
                    row['trainedPhoneAccepted']=True
                    return candidate
                rejected=len(row.get('identityChecks',[]))>prior and not row['identityChecks'][-1]['accepted']
                vowel_entry=units[0] in ('a','i','u','e','o')
                if (rejected or vowel_entry) and getattr(getattr(voice.net,'dec',None),'conv_pre',None) is not None:
                    candidate=assess(dict(line,_formed_cache=phone_cache,
                                          _trained_phones=(.95 if vowel_entry else .85,0.,vowel_entry),
                                          _reinforce_phones=True),True)
                    row['reinforcedPhoneReview']=row.get('adaptiveReview')
                    if candidate is not None:
                        row['reinforcedPhoneAccepted']=True
                        return candidate
                    if vowel_entry and any(u.startswith(('g','b','d')) for u in line['ja_morae']):
                        candidate=assess(dict(line,_formed_cache=phone_cache,
                                              _trained_phones=(1.,0.,True),
                                              _reinforce_phones=True,_focus_voiced=True),True)
                        row['focusedPhoneReview']=row.get('adaptiveReview')
                        if candidate is not None:
                            row['focusedPhoneAccepted']=True
                            return candidate
                if rejected and Path(__file__).with_name('ja_variation.npy').is_file():
                    # A rejected speaker comparison is never enough to accept
                    # a retry. Recheck all phones and all readings as well.
                    candidate=assess(dict(line,_formed_cache=phone_cache,
                                          _trained_phones=(.85,0.,False),
                                          _retain_variation=(4,1.)),True)
                    row['variationReview']=row.get('adaptiveReview')
                    if candidate is not None:
                        row['variationAccepted']=True
                        return candidate
            except (OSError,ImportError,ValueError,RuntimeError) as exc:
                row['trainedPhoneSkipped']=type(exc).__name__
                check_space(temp)

        def aligned_retry():
            if (not short or bank is None or window or boundary or any(map(exact,before))
                    or not hasattr(voice,'hubert') or len(units)<5):
                return sung
            # Audition only after existing retries have failed. Never transfer
            # reference pitch, note lengths or audio into the final take.
            vowel=units[0] in ('a','i','u','e','o')
            cache={}
            for mode in ('lower','compact'):
                plan=(mode,True,'entry' if vowel and mode=='compact' else vowel)
                candidate=assess(dict(line,_formed_cache=cache,_aligned_phones=plan),True)
                row.setdefault('alignedReviews',[]).append(dict(
                    mode=mode,readings=row.get('adaptiveReview'),accepted=candidate is not None))
                if candidate is not None:
                    return candidate
            return sung

        if short and bank is not None and not (window or boundary or any(map(exact,before))) and (
                sparse or row.get('phoneDecision')=='uncertain' and row.get('sungPhoneReview')):
            # Keep the early consonant features only for this line. A second
            # pass can use the original pitch, energy and closing syllables.
            from contextlib import nullcontext
            encoder=getattr(getattr(voice,'net',None),'enc_p',None)
            captured=[]
            def remember(module,args):
                captured.append(args[0].detach().clone())
            eligible=encoder is not None and len(units)>=5 and units[0] in ('a','i','u','e','o')
            formed_entry=dict(line,lead_onsets=True,_formed_cache={})
            with encoder.register_forward_pre_hook(remember) if eligible else nullcontext():
                early=assess(formed_entry,True)
            row['prebeatReview']=row.get('adaptiveReview')
            if early is not None:
                row['prebeatAccepted']=True
                return early
            if len(captured)==1:
                restored=assess(dict(line,_entry_features=captured.pop()),True)
                row['entryReview']=row.get('adaptiveReview')
                if restored is not None:
                    row['entryAccepted']=True
                    return restored
                # A reflected lead-in can be decoded as a consonant before
                # the first vowel. Silence only the encoder's left padding.
                votes=[heard_morae(s) for pair in (row['entryReview'] or {}).values() for s in pair]
                if len(votes)==4 and all(v and len(v[0])>1 and v[0][-1]==units[0] for v in votes):
                    unmirrored=assess(dict(formed_entry,native_retry=True,review_short_voice=True,
                                      reflection_ms=(0,1000)),True)
                    row['unmirroredReview']=row.get('adaptiveReview')
                    if unmirrored is not None:
                        row['unmirroredAccepted']=True
                        return unmirrored
        if extended and not boundary and not any(map(exact,before)):
            # Use only errors common to both alignments. The encoder receives
            # the original content elsewhere, including all padding.
            errors=shared_phone_errors(line['ja_morae'],before)
            focus={i for i,_ in errors}
            if 0<len(focus)<=3:
                cache={}
                # Vowel confusions need a sustained cue. For consonants, try
                # just the attack and transition before touching vowel bodies.
                plans=[(1,1.,.75),(0,1.,.75),(1,.85,0.)]
                if not any(part=='vowel' for _,part in errors):
                    plans.reverse()
                # A disputed initial attack can depend on decoder sampling.
                # Reuse the first Chiaki guide for one alternate conversion.
                attempts=[(*p,0) for p in plans]
                if 0 in focus:
                    attempts.insert(1,(1,.85,0.,3))
                for radius,strength,sustain,offset in attempts:
                    region=sorted(i for i in range(len(line['notes']))
                                  if any(abs(i-k)<=radius for k in focus))
                    if 2*len(region)>len(line['notes']):
                        continue
                    try:
                        retry=assess(dict(line,_formed_cache=cache,_phone_focus=region,
                                          _trained_phones=(strength,sustain,False)),True,
                                     conversion_offset=offset)
                    except (ValueError,RuntimeError,OSError,ImportError) as exc:
                        row['longPhoneSkipped']=type(exc).__name__
                        check_space(temp)
                        break
                    if retry is not None:
                        row.update(longPhoneFocus=sorted(focus),guidedMorae=region,
                                   phoneStrength=strength,phoneSustain=sustain,
                                   conversionOnly=True,conversionOffset=offset)
                        return retry
        if not notes and not short:
            return sung
        if sparse:
            return aligned_retry()
        if refs and not (window or boundary):
            phones={p['index']:p['alternative'] for p in row['sungPhoneReview']
                    if p['part']=='onset' and (p['evidence']=='alternate' or
                        (p['evidence']=='uncertain' and refs.get('converted')
                         and {p['target'][:-1],p['alternative'][:-1]}=={'r','n'}))
                    and len(p['target'])>1}
            if phones:
                # Keep the score clock and speaker fixed. Reuse each contrast
                # only with the guide it came from.
                adjusted=dict(line,_formed_cache={},native_retry=True,review_short_voice=True,
                              contrast_phones=phones,reflection_ms=1000)
                for amount,shape in ((.35,False),(.8,False),(.55,True)):
                    if shape:
                        # Give the release more space by limiting mirrored
                        # context at one edge, without changing note lengths.
                        edges=(400,0) if len(line['notes'])-1 in phones else (0,400)
                        adjusted.update(_formed_cache={},form_attacks=True,
                                        adapt_consonants=True,phone_focus=sorted(phones),
                                        reflection_ms=edges)
                    prior_checks=len(row.get('identityChecks',[]))
                    retry=assess(dict(adjusted,contrast_strength=amount),True)
                    if (shape and retry is None and 'content' in adjusted['_formed_cache']
                            and len(row.get('identityChecks',[]))>prior_checks):
                        # Only after an exact reading with a rejected speaker score.
                        from svs_pilot import sing
                        check_space(temp)
                        original=sing(bank,dict(line),{},seed=seed,
                                      contour=(line['notes'],line.get('mood','warm'),0,.6))
                        restored=dict(adjusted,preserve_voice=True,_original_guide=original)
                        retry=assess(restored,True)
                        span=opening_span(line,phones,row.get('adaptiveReview'))
                        if retry is None and span:
                            row['beforeOpeningReview']=row['adaptiveReview']
                            limit=min(4,min(phones))
                            prior_checks=len(row.get('identityChecks',[]))
                            for count,gain,smooth in ((span,1.7,False),(limit,1.9,False),(limit,1.9,True)):
                                if smooth and len(row.get('identityChecks',[]))==prior_checks:
                                    break
                                retry=assess(dict(restored,opening_retry=(count,gain),
                                                  decoder_smoothing=smooth),True)
                                row.setdefault('openingReviews',[]).append(dict(
                                    count=count,gain=gain,smoothing=smooth,readings=row.get('adaptiveReview'),
                                    accepted=retry is not None))
                                if retry is not None:
                                    break
                        row['voicePreservationRetry']=retry is not None
                    if retry is not None:
                        row.update(correctedOnsets=sorted(phones),contrastStrength=amount)
                        return retry
        if short and not (window or boundary) and compact_attacks(line):
            # Preserve Chiaki's learned durations for the first acoustic retry.
            formed=dict(line,form_attacks=True,adapt_consonants=False,_formed_cache={},
                        review_short_voice=True,compact_attacks=True,
                        confirmed_voicing=[],compact_voiced=[])
            formed_take=assess(formed,True)
            row['formationReview']=row.get('adaptiveReview')
            if formed_take is not None:
                row['chiakiConsonants']=True
                return formed_take
            # Mirrored syllables in ContentVec can obscure short consonants.
            # First isolate the phrase, then allow a little edge context.
            for keep in (0,120,80):
                # A smaller context is only useful here if the previous
                # pronunciation passed but the speaker check rejected it.
                if keep==80 and not (readings and all(
                        exact(s) for pair in readings.values() for s in pair)):
                    break
                checked=len(row.get('identityChecks',[]))
                retry=assess(dict(formed,reflection_ms=keep),True)
                row.setdefault('contextReviews',[]).append(
                    dict(keepMs=keep,readings=row.get('adaptiveReview')))
                if retry is not None:
                    row.update(chiakiConsonants=True,reflectionMs=keep)
                    return retry
                readings=row.get('adaptiveReview') or {}
                # If diction passed but identity drifted, keep the onset and
                # supply extra reflected context only after the final vowel.
                if (keep and len(row.get('identityChecks',[]))>checked
                        and units[-1][-1] in 'aiueo'):
                    edges=(keep,400)
                    retry=assess(dict(formed,reflection_ms=edges),True)
                    row['contextReviews'].append(dict(keepMs=edges,readings=row.get('adaptiveReview')))
                    if retry is not None:
                        row.update(chiakiConsonants=True,reflectionMs=edges)
                        return retry
                if not any(exact(s) for pair in readings.values() for s in pair):
                    break
            units=line['ja_morae']
            if units[0][:-1]=='k' and any(u[:-1]=='k' for u in units[1:]):
                from singing_ja_voice import repeated_k_window
                from svs_pilot import RATE
                phones=formed['_formed_cache'].get('phones')
                misses=[morae(clean(s)) for pair in readings.values() for s in pair if clean(s)]
                if (any(m and m[0]!=units[0] for m in misses)
                        and repeated_k_window(phones,RATE,100)):
                    release=dict(formed,native_retry=True,reflection_ms=1000,release_ms=100)
                    retry=assess(release,True)
                    if retry is not None:
                        row.update(chiakiConsonants=True,repeatedStop=True)
                        return retry
        if compact and short:
            locked_trial=dict(trial,notes=line['notes'])
            locked_take=assess(locked_trial,True)
            if locked_take is not None:
                row['conversionOnly']=True
                row['consonantFrames']=locked_trial.get('consonantFrames',[])
                return locked_take
            row['fixedTimingReview']=row.get('adaptiveReview')
        candidate=assess(trial,fixed_notes or not free_tempo)
        if candidate is not None:
            if trial.get('consonantFrames'):
                row['consonantFrames']=trial['consonantFrames']
            if fixed_notes:
                row['conversionOnly']=True
                if window:
                    row['conversionVowelFrames']=window
                return candidate
            row['beforeAdaptation']=line['notes']
            if compact:
                row['compactAttacks']=True
            if boundary and k is not None:
                row['nasalBreakBefore']=k
            elif boundary:
                row['connectedNasal']=True
            line['notes']=notes
            return candidate
        if short and not (window or boundary) and not any(map(exact,before)):
            focus=[j for j,part in row['sharedPhoneErrors']
                   if part in ('onset','missing') and len(line['ja_morae'][j])>1]
            if len(focus)>=2 or (focus and row.get('phoneDecision')=='retry supported'):
                # Keep the original clock and the predicted timing of clear syllables.
                targeted=dict(line,form_attacks=True,adapt_consonants=True,
                              phone_focus=focus,_formed_cache={},confirmed_voicing=[],
                              compact_voiced=[],review_short_voice=True,compact_attacks=True,
                              reflection_ms=(120,400))
                for native in (False,True):
                    if native:
                        targeted.update(native_retry=True,reflection_ms=0)
                    retry=assess(targeted,True)
                    row.setdefault('targetedReviews',[]).append(row.get('adaptiveReview'))
                    if retry is not None:
                        row.update(chiakiConsonants=True,phoneFocus=focus,
                                   consonantFrames=targeted.get('consonantFrames',[]),
                                   nativeRetry=native)
                        return retry
        return aligned_retry()
    except (OSError,RuntimeError,ValueError) as exc:
        row['adaptiveSkipped']=type(exc).__name__
    return sung


def connected_take(root,temp,voice,bank,line,seed,sung,row,original_guide=None):
    from singing_ja_voice import connected_notes,sing_line
    from singing_ja_review import review_window,prefer_connected
    if getattr(voice,'profile',{}).get('profileId')!='mousey-trained-v2':
        return sung
    notes=connected_notes(line)
    if shutil.disk_usage(temp).free<RESERVE+256*2**20:
        return sung
    try:
        capture=[]
        alternate=sing_line(bank,voice,dict(line,notes=notes),seed,capture=capture) if notes else sung
        if len(alternate)!=len(sung):
            return sung
        def pcm(x):
            return np.floor(x*32768).clip(-32768,32767).astype('float32')/32768
        if not notes:
            if original_guide is None:
                return sung
            views=[resample_poly(np.pad(pcm(sung),pad),2,5) for pad in (16000,0)]
            pair=review_window(root,temp,{0:views},compare=True).get(0,[])
            prior={i:(s,s) for i,s in enumerate(pair)}
            return verify_release(root,temp,line,original_guide,sung,row,prior)
        views={i:tuple(resample_poly(np.pad(pcm(x),pad),2,5) for x in (sung,alternate))
               for i,pad in enumerate((16000,0))}
        readings=review_window(root,temp,views,compare=True)
        row['phrasingReview']=readings
        if prefer_connected(line['lyrics'],readings):
            row['beforePhrasing']=line['notes']
            line['notes']=notes
            if capture:
                try:
                    return verify_release(root,temp,line,capture[0],alternate,row,readings)
                except (OSError,RuntimeError,ValueError) as exc:
                    row['releaseSkipped']=type(exc).__name__
            return alternate
        if original_guide is not None:
            prior={i:(pair[0],pair[0]) for i,pair in readings.items() if len(pair)==2}
            if len(prior)==2:
                return verify_release(root,temp,line,original_guide,sung,row,prior)
    except (OSError,RuntimeError,ValueError) as exc:
        row['phrasingSkipped']=type(exc).__name__
    return sung


def verify_release(root,temp,line,guide,vocal,row,readings):
    from singing_ja_review import clean,review_window
    from singing_ja_voice import morae
    target=line['ja_morae']
    indices=list(release_indices(target,readings))
    if not 1<=len(indices)<=4 or shutil.disk_usage(temp).free<RESERVE+192*2**20:
        return vocal
    candidate=release_candidate(line,guide,vocal,indices)
    if candidate is None:
        return vocal
    audio,window=candidate
    samples=np.floor(audio*32768)/32768
    views=[resample_poly(np.pad(samples,n),2,5) for n in (16000,0,24000)]
    votes=review_window(root,temp,{0:views[:2],1:(views[2],views[0])},compare=True)
    row['releaseReview']=votes
    if all(len(votes.get(i,[]))==2 and all(morae(clean(s))==target for s in votes[i]) for i in (0,1)):
        if len(indices)==1:
            row['releaseWindowMs']=window
            row['releaseIndex']=indices[0]
        row['releaseIndices']=indices
        row['releaseWindowsMs']=[window] if len(indices)==1 else window
        return audio
    return vocal


def perform_line(root,temp,voice,bank,x,seed,offset,override=None,review=None,cached=None):
    from singing_ja_cover import transcribe,reading,phrases
    from singing_ja_voice import morae,sing_line
    from singing_learn import align
    y=np.zeros(len(x)*5//2,dtype='float32')
    row={'start':round(offset,3)}
    if np.std(x)<.001:
        return y,dict(row,mode='instrumental')
    try:
        a,b=phrases(x,1)[0]
    except ValueError:
        return y,dict(row,mode='instrumental')
    lead=x[a*160:b*160]
    text=override or (cached['text'] if cached else transcribe(root,x,temp))
    row['text']=text
    try:
        kana=override or (cached['initialKana'] if cached else reading(root,text))
        if not override and review:
            from singing_ja_review import choose
            variants,prior=review
            selected,evidence=choose(kana,variants,prior,b-a)
            row.update(initialKana=kana,evidence=evidence,alternatives=variants)
            kana=selected
        units=morae(kana)
        if not 2<=len(units)<=60 or b-a<120:
            raise ValueError('Unclear or short reading')
        try:
            notes=align(lead,[],None,japanese_units=units)
        except ValueError:
            if kana==row.get('initialKana',kana):
                raise
            kana=row['initialKana']
            row['evidence']='uncertain'
            units=morae(kana)
            notes=align(lead,[],None,japanese_units=units)
        voiced=[i for i,u in enumerate(units) if u!='SP']
        if not voiced:
            raise ValueError('No sung syllables')
        for i,unit in enumerate(units):
            if unit=='SP':
                notes[i][0]=notes[min(voiced,key=lambda j: abs(i-j))][0]
        pitches=[p for p,_ in notes]
        changes=[s for s in (0,12,-12,24,-24) if min(pitches)+s>=50 and max(pitches)+s<=79]
        if not changes:
            raise ValueError('Pitch outside the singing range')
        shift=min(changes,key=lambda s:abs(s))
        for note in notes:
            note[0]+=shift
        line=dict(lyrics=kana,ja_morae=units,notes=notes,
                  mood='bright' if np.median([ms for _,ms in notes])<300 else 'warm')
    except ValueError as error:
        # Retain the source timing through Mousey conversion if recognition fails.
        # Never mix the raw source lead into the vocal output.
        audio=voice.render(x.copy(),0,voice.settings('gentle'))
        audio=fit(audio,len(y))
        if np.std(audio)<1e-5:
            raise ValueError('No converted vocal returned.')
        y[:]=audio*min(.87/np.max(abs(audio)),.105/audio.std())
        row.update(mode='Mousey only',reason=str(error))
    else:
        if (not override and row.get('evidence') in ('tempo partial','lead + mix')
                and b-a<=40*len(units)):
            from singing_ja_review import check_phones,voiced_timing
            try:
                revised,checks=check_phones(root,bank,line,lead,seed)
            except (ImportError,AttributeError,ValueError,OSError,RuntimeError) as error:
                row['phoneCheckSkipped']=type(error).__name__
            else:
                if checks:
                    row['phoneChecks']=checks
                if revised!=kana:
                    row.update(beforePhones=kana,evidence='phonetic review')
                    kana=revised
                    adjusted=voiced_timing(notes,checks)
                    if adjusted!=notes:
                        row['originalNotes']=notes
                        line['short_z']=[c['index'] for c in checks if c['accepted']
                                         and adjusted[c['index']][1]>notes[c['index']][1]
                                         and c['candidate'] in 'ざずぜぞ']
                        notes=adjusted
                    line.update(lyrics=kana,ja_morae=morae(kana),notes=notes)
                    line['confirmed_voicing']=[c['index'] for c in checks if c['accepted']
                                               and c['candidate'] in 'がぎぐげござずぜぞだでどばびぶべぼ']
        capture=[]
        check=(getattr(voice,'profile',{}).get('profileId')=='mousey-trained-v2'
               and (override or (review and row.get('evidence') not in (None,'uncertain','single pass','tempo partial'))))
        sung=sing_line(bank,voice,line,seed,capture=capture) if check else sing_line(bank,voice,line,seed)
        if check:
            if not short_phrase(line):
                trial_line=dict(line)
                trial_row={}
                alternate=connected_take(root,temp,voice,bank,trial_line,seed,sung,trial_row,capture[0] if capture else None)
                if alternate is sung or identity_ok(voice,sung,alternate,row):
                    line.update(trial_line)
                    row.update(trial_row)
                    sung=alternate
            if 'releaseIndices' not in row:
                sung=adaptive_retry(root,temp,voice,bank,line,seed,sung,row)
            notes=line['notes']
        if line.get('z_windows'):
            row['voicedWindowsMs']=line['z_windows']
        y[a*400:b*400]=fit(sung,(b-a)*400)
        row.update(mode='CHiAKi + Mousey',kana=kana,notes=notes,shift=shift,corrected=bool(override))
        row['autoCorrected']=kana!=row.get('initialKana',kana)
    n=min(300,len(y)//2)
    y[:n]*=np.linspace(0,1,n)
    y[-n:]*=np.linspace(1,0,n)
    return y,row


def revisit(root,temp,voice,z,report,pending,history,writers,gain):
    """A later, clearer reprise can resolve an earlier disputed reading."""
    from singing_ja_review import same,choose
    for i,start,segment,sig,backing,scale in pending:
        row=report[i]
        prior=[k for _,k,fast in history if same(fast,sig) and float(np.sum(fast[1]*sig[1]))>.995]
        if not prior:
            continue
        votes=row['alternatives']
        if choose(row['initialKana'],votes,prior,sig[0])[1]!='tempo + repeat':
            continue
        check_space(temp)
        part,new=perform_line(root,temp,voice,z,segment,42+i,row['start'],
                              review=(votes,prior),cached=row)
        if new.get('evidence')!='tempo + repeat' or not new.get('kana'):
            continue
        mixed=part[:,None]+backing*gain
        mixed*=min(scale,.95/max(.001,float(np.max(abs(mixed)))))
        for f,data in zip((writers[0],writers[2]),(part,mixed)):
            f.seek(start)
            f.write(data)
        report[i]=new


def corrections(path):
    file=Path(path).with_suffix('.ja-kana.txt')
    if not file.is_file():
        return {}
    if file.stat().st_size>256*1024:
        raise ValueError('Japanese corrections file too large.')
    result={}
    for line in file.read_text(encoding='utf-8-sig').splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        time,_,kana=line.partition('|')
        if kana.strip():
            result[round(float(time),3)]=kana.strip()
    return result


def run(job):
    from contextlib import ExitStack
    import torch
    from svs_pilot import bank,CREDIT
    from trained_voice import TrainedVoice
    from singing_ja_review import signature,same,review_window
    root=Path(job['data_root']).resolve()
    out=Path(job['output']).resolve()
    out.mkdir(parents=True,exist_ok=True)
    gain=float(job.get('backing_gain',1))
    if not 0<=gain<=1 or job.get('voice_profile')!='mousey-trained-v2':
        raise ValueError('Choose Mousey v2 and a backing level between zero and one.')
    torch.set_num_threads(4)
    files=['Mana-score.wav','instrumental.wav','Mana-guide-mix.wav']
    report=[]
    history=[]
    pending=[]
    edits=corrections(job['source'])
    try:
        stream=sf.SoundFile(job['source'])
    except sf.LibsndfileError as exc:
        raise ValueError('Could not decode this recording. Use a local WAV, MP3, OGG or FLAC file.') from exc
    with stream as source, tempfile.TemporaryDirectory(dir=out) as tmp:
        if not 1<=source.channels<=2 or not 8000<=source.samplerate<=192000 or not 1.2<=source.frames/source.samplerate<=3600:
            raise ValueError('Use a mono or stereo song of 1.2 seconds to one hour.')
        rate=source.samplerate
        total=round(len(source)*RATE/rate)
        check_space(out,total)
        temp=Path(tmp)
        if any((out/name).exists() for name in files):
            raise FileExistsError('Choose an empty output folder.')
        with ExitStack() as stack:
            writers=[stack.enter_context(sf.SoundFile(temp/name,'w',RATE,channels,subtype='PCM_16'))
                     for name,channels in zip(files,(1,2,2))]
            z=stack.enter_context(bank(root))
            voice=TrainedVoice(root,'mousey-trained-v2')
            if voice.sample_rate!=RATE:
                raise ValueError('Unexpected voice sample rate.')
            stack.enter_context(torch.inference_mode())
            pos=0
            while pos<len(source):
                start=round(pos*RATE/rate)
                check_space(out,total-start)
                end=min(len(source),pos+WINDOW*rate)
                if len(source)-end<2*rate:
                    end=len(source)
                # Supply context on both sides of each separation window.
                left=max(0,pos-rate)
                source.seek(left)
                raw=source.read(min(len(source),end+rate)-left,dtype='float32',always_2d=True)
                if not np.isfinite(raw).all():
                    raise ValueError('Invalid source audio.')
                if raw.shape[1]==1:
                    raw=np.repeat(raw,2,axis=1)
                print(f'Japanese cover {pos/rate:.1f} / {len(source)/rate:.1f} s',flush=True)
                block=resample_poly(raw,44100,rate,axis=0)
                lead,music=separate(root,temp,block)
                if end<len(source):
                    # Prefer a sustained pause to a single quiet consonant.
                    i=round((pos-left)*44100/rate)+(WINDOW-8)*44100
                    levels=np.mean(lead[i:i+8*44100].reshape(400,882)**2,axis=1)
                    quiet=np.convolve(levels,np.ones(15),mode='valid')
                    end-=round((400-7-int(quiet.argmin()))*rate/50)
                first=round((pos-left)*44100/rate)
                last=round((end-left)*44100/rate)
                size=round(end*RATE/rate)-start
                backing=fit(resample_poly(music[first:last],400,441,axis=0),size)
                x=resample_poly(lead[first:last],160,441)
                vocal=np.zeros(size,dtype='float32')
                ranges=list(sections(x))
                original=resample_poly(block[first:last].mean(axis=1),160,441)
                # Independent lead estimate from the exact PCM backing we export.
                native=resample_poly(raw[pos-left:end-left].mean(axis=1),16000,rate)
                pcm=np.floor(backing*32768).clip(-32768,32767)/32768
                bed=resample_poly(pcm.mean(axis=1),2,5)
                n=min(len(native),len(bed))
                residual=native[:n]-bed[:n]
                inputs={}
                for a,b in ranges:
                    segment=x[a*160:b*160]
                    if round(start/RATE+a/100,3) not in edits and np.std(segment)>=.001:
                        inputs[a]=(segment,original[a*160:b*160],residual[a*160:b*160])
                print('Japanese lyric review · comparing lead and mix',flush=True)
                votes=review_window(root,temp,inputs)
                disputed=[]
                for a,b in ranges:
                    check_space(out,total-start)
                    print(f'Japanese phrase {len(report)+1} at {start/RATE+a/100:.2f}s',flush=True)
                    offset=round(start/RATE+a/100,3)
                    segment=x[a*160:b*160]
                    sig=signature(segment)
                    fast_sig=signature(residual[a*160:b*160])
                    if len(votes.get(a,[]))==7:
                        prior=[k for _,k,fast in history if same(fast,fast_sig)
                               and float(np.sum(fast[1]*fast_sig[1]))>.995]
                    else:
                        prior=[k for old,k,fast in history if fast is None and same(old,sig)]
                    part,row=perform_line(root,temp,voice,z,segment,42+len(report),offset,edits.get(offset),
                                          (votes.get(a,[]),prior))
                    if row.get('kana') and row.get('evidence')=='lead + mix':
                        history.append((sig,row['kana'],None))
                    elif row.get('kana') and row.get('evidence')=='tempo + grammar' and fast_sig is not None:
                        history.append((sig,row['kana'],fast_sig))
                    elif (row.get('evidence') in ('prefix only','uncertain') and fast_sig is not None
                          and len(row.get('alternatives',[]))==7 and 'initialKana' in row):
                        disputed.append((len(report),a,b,fast_sig))
                    report.append(row)
                    take=vocal[a*400:b*400]
                    take[:]=part[:len(take)]
                mixed=vocal[:,None]+backing*gain
                scale=min(1.,.95/max(.001,float(np.max(abs(mixed)))))
                mixed*=scale
                for idx,a,b,fs in disputed:
                    if len(pending)<16 and b*400<=len(backing):
                        pending.append((idx,start+a*400,x[a*160:b*160].copy(),fs,
                                        backing[a*400:b*400].copy(),scale))
                for f,data in zip(writers,(vocal,backing,mixed)):
                    f.write(data)
                pos=end
            revisit(root,temp,voice,z,report,pending,history,writers,gain)
        counts=[sum(r['mode']==mode for r in report) for mode in ('CHiAKi + Mousey','Mousey only')]
        if not sum(counts):
            raise ValueError('No Japanese lead detected.')
        for name in files:
            if sf.info(temp/name).frames!=total:
                raise ValueError('Unexpected final duration.')
        (out/'japanese-review.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
        (out/'corrections.txt').write_text(''.join(
            f"# {row['mode']} {row.get('kana',row.get('text',''))}\n{row['start']:.3f}|\n"
            for row in report if row['mode']!='instrumental'),encoding='utf8')
        (out/'credits.txt').write_text(CREDIT,encoding='utf8')
        for name in files:
            (temp/name).rename(out/name)
    fixed=sum(bool(r.get('autoCorrected')) for r in report)
    unsure=sum(r.get('evidence') in ('uncertain','single pass','prefix only','tempo partial','phonetic review') for r in report)
    return dict(vocal=str(out/files[0]),mix=str(out/files[2]),seconds=total/RATE,wholeSong=True,
                voiceProfile=voice.profile,exportVerified=False,
                singingReview=f'Japanese · {counts[0]} CHiAKi + Mousey sections · {counts[1]} Mousey only · {fixed} automatic edits · {unsure} uncertain')
