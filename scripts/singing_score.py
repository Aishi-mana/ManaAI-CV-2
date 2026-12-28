"""Local English score singing. No recording of a singer is used for timing or pitch."""
import hashlib
import json
import re
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from singing_phones import speech_seed, RATE, LABELS, IDS, VOWELS, _speak, recognize


def parse_lines(lyrics):
    """[Mana Score] followed by lyric | midi:ms ... | optional mood."""
    lines=[]
    for row in lyrics.strip().splitlines()[1:]:
        if not row.strip():
            continue
        fields=[field.strip() for field in row.split('|')]
        if len(fields) not in (2,3) or not all(re.fullmatch(r'[0-9]{2}:[0-9]{3,4}',s)
                                               for s in fields[1].split()):
            raise ValueError('Write each line as lyrics | 62:400 64:500 ... | warm')
        lines.append(dict(lyrics=fields[0],notes=[[int(n) for n in item.split(':')]
                         for item in fields[1].split()],mood=fields[2].lower() if len(fields)==3 else 'warm'))
    return lines


def pronunciation(word,dictionary):
    if word in dictionary:
        return dictionary[word]
    if word.endswith("'s") and dictionary.get(word[:-2]):
        base=dictionary[word[:-2]]
        suffix=('IH','Z') if base[-1] in ('S','Z','SH','ZH','CH','JH') else ('Z',)
        return (*base,*suffix)
    return ()


def compile_score(lines,dictionary):
    if not isinstance(lines,list) or not 1<=len(lines)<=16:
        raise ValueError('Provide one to sixteen lyric lines.')
    result=[]
    for line in lines:
        if not isinstance(line,dict):
            raise ValueError('Expected a lyric line with notes.')
        text=line.get('lyrics')
        mood=line.get('mood','warm')
        if not isinstance(text,str) or not re.fullmatch("[a-zA-Z][a-zA-Z ',.!?-]{0,149}",text):
            raise ValueError('Use plain English lyrics.')
        words=re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
        vowels=[]
        for word in words:
            sounds=[IDS.get(p) for p in pronunciation(word,dictionary) if IDS.get(p) in VOWELS]
            if not sounds:
                raise ValueError(f'No local pronunciation for {word}.')
            vowels.extend(sounds)
        notes=line.get('notes')
        if not isinstance(notes,list) or len(notes)!=len(vowels):
            raise ValueError(f'Provide one [MIDI, milliseconds] note per syllable ({len(vowels)} expected).')
        for note in notes:
            if (not isinstance(note,list) or len(note)!=2 or any(type(n)!=int for n in note)
                    or not 50<=note[0]<=79 or not 140<=note[1]<=1600):
                raise ValueError('Use MIDI 50–79 and durations of 140–1600 ms.')
        if not 1200<=sum(ms for _,ms in notes)<=12000 or mood not in ('warm','tender','bright'):
            raise ValueError('Use 1.2–12 second lines with warm, tender or bright delivery.')
        result.append((text,notes,vowels,mood))
    return result


def fit_time(seed,source,dest):
    """Variable-rate waveform overlap-add with a local phase search at each hop."""
    hop=320
    n=round(dest[-1]*RATE)
    if np.any(np.diff(source)<=0) or np.any(np.diff(dest)<=0):
        raise ValueError('Ambiguous syllable boundaries.')
    x=np.pad(seed,(hop*2,hop*2))
    out=np.zeros(n+hop*2,dtype=np.float32)
    fade=np.sin(np.linspace(0,np.pi/2,hop))**2
    for j in range(0,n,hop):
        pos=round(float(np.interp(j/RATE,dest,source))*RATE)+hop
        ref=out[j:j+hop]
        if j and np.std(ref)>.001:
            margin=120
            buf=x[pos-margin:pos+margin+hop].astype(float)
            energy=np.convolve(buf**2,np.ones(hop),'valid')
            corr=np.correlate(buf,ref,'valid')/np.sqrt(energy*(ref@ref)+1e-10)
            pos+=int(np.argmax(corr-.1*np.abs(np.linspace(-1,1,len(corr)))))-margin
        out[j:j+hop]=ref*(1-fade)+x[pos:pos+hop]*fade
        out[j+hop:j+2*hop]=x[pos+hop:pos+2*hop]
    return out[hop:hop+n]


def syllable_anchors(marks,text,dictionary):
    """Handle syllabic consonants and r-colored vowels in the pronunciation seed."""
    expected=[IDS.get(p,-1) for word in re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
              for p in pronunciation(word,dictionary)]
    required=sum(p in VOWELS for p in expected)
    count=sum(m.label in VOWELS for m in marks)
    if abs(required-count)!=1:
        return marks
    candidates=[]
    k=0
    for i,m in enumerate(marks):
        if m.label in VOWELS:
            k+=1
        if not 0<i<len(marks)-1:
            continue
        prev=marks[i-1]
        # A single vowel may produce two consecutive CTC peaks. Merge only
        # when both surrounding consonants agree with the written sequence.
        if (count>required and i>=2 and m.label in VOWELS and m.label==prev.label
                and 0<m.frame-prev.frame<=5 and marks[i-2].label not in VOWELS
                and marks[i+1].label not in VOWELS):
            for j in range(1,len(expected)-1):
                if (expected[j-1]==marks[i-2].label and expected[j] in VOWELS
                        and (expected[j]==m.label or
                             (expected[j+1]==marks[i+1].label and min(m.confidence,prev.confidence)>=.5))
                        and sum(p in VOWELS for p in expected[:j])==k-2
                        and (expected[j+1]==marks[i+1].label or
                             expected[j+1:j+3]==[IDS['T'],marks[i+1].label])):
                    candidates.append([*marks[:i-1],max((prev,m),key=lambda mark:mark.confidence),*marks[i+1:]])
        if count<required and m.label in (IDS['L'],IDS['N']) and m.confidence>=.75:
            before=IDS['T'] if prev.label==IDS['DX'] else prev.label
            if any(expected[j-1:j+2]==[before,IDS['AH'],m.label]
                   and sum(p in VOWELS for p in expected[:j])==k for j in range(1,len(expected)-1)):
                candidates.append([*marks[:i],m._replace(label=IDS['AH']),*marks[i+1:]])
        if (count>required and m.label==IDS['ER'] and prev.label in VOWELS and m.frame-prev.frame<=6
                and any(expected[j:j+2]==[prev.label,IDS['R']]
                        and sum(p in VOWELS for p in expected[:j])==k-2 for j in range(len(expected)-1))):
            candidates.append([*marks[:i],m._replace(label=IDS['R']),*marks[i+1:]])
    return candidates[0] if len(candidates)==1 else marks


def vowel_hits(heard,vowels,beats,edges):
    return frozenset(i for i,(v,beat) in enumerate(zip(vowels,beats))
                     if any(m.label==v and m.confidence>=.35 and edges[i]<=m.frame/50<edges[i+1]
                            and abs(m.frame/50-beat)<.18 for m in heard))


def vowel_context(text,diction,notes,beats,edges,hits,heard,second_listen):
    """Classify strong, independently re-framed evidence without inflating exact hits."""
    words=re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
    phones=[]
    targets=[]
    for word in words:
        strong=diction.stress.get(word,())
        weak=getattr(diction,'unstressed',{}).get(word,())
        for j,phone in enumerate(pronunciation(word,diction.dictionary)):
            if IDS.get(phone) in VOWELS:
                targets.append((word,len(phones),True if j in strong else False if j in weak else None))
            phones.append(phone)

    def evidence(seq,i,left,right):
        # Bound the search to one note. Require both consonants, even across words.
        indices=[j for j,m in enumerate(seq) if m.label in VOWELS
                 and edges[i]<=m.frame/50<edges[i+1] and m.confidence>=.35]
        if not indices or len(indices)>2 or indices[-1]-indices[0]!=len(indices)-1:
            return None
        a,b=indices[0],indices[-1]
        if not a or b+1>=len(seq):
            return None
        before,after=seq[a-1],seq[b+1]
        if (before.label!=IDS.get(left) or after.label!=IDS.get(right)
                or min(before.confidence,after.confidence)<.55
                or before.frame/50<edges[i]-.14 or after.frame/50>edges[i+1]+.14
                or abs(seq[a].frame/50-beats[i])>.18):
            return None
        return seq[a:b+1]

    second=None
    decisions={}
    for i,(word,k,stressed) in enumerate(targets):
        if i in hits or not 0<k<len(phones)-1:
            continue
        left,goal,right=phones[k-1:k+2]
        # "The" can end in IY immediately before a vowel. Require both
        # boundaries and stable recognition of the next syllable as well.
        if (word=='the' and left=='DH' and goal=='AH' and IDS.get(right) in VOWELS
                and i+1<len(notes) and notes[i][1]<=380):
            def article(seq):
                core=[m for m in seq if m.label in VOWELS and m.confidence>=.35
                      and edges[i]<=m.frame/50<edges[i+1]]
                if len(core)!=1 or core[0].label!=IDS['IY'] or core[0].confidence<.8:
                    return None
                pos=seq.index(core[0])
                if pos==0 or pos+1>=len(seq):
                    return None
                a,b,c=seq[pos-1:pos+2]
                if (a.label==IDS['DH'] and c.label==IDS[right] and min(a.confidence,c.confidence)>=.55
                        and edges[i]-.14<=a.frame/50<b.frame/50 and abs(b.frame/50-beats[i])<.1
                        and edges[i+1]<=c.frame/50<edges[i+2] and abs(c.frame/50-beats[i+1])<.18):
                    return a,b,c
            primary=article(heard)
            if primary:
                if second is None:
                    second=second_listen()
                alternate=article(second)
                if alternate and all(abs(a.frame-b.frame)<=3 for a,b in zip(primary,alternate)):
                    decisions[i]=dict(word=word,expected=goal,heard=['IY'],reason='prevocalic article')
            continue
        if IDS.get(left) in VOWELS or IDS.get(right) in VOWELS:
            continue
        first=evidence(heard,i,left,right)
        if not first:
            continue
        if second is None:
            second=second_listen()
        again=evidence(second,i,left,right)
        if not again or len(first)!=len(again) or any(
                a.label!=b.label or abs(a.frame-b.frame)>3 for a,b in zip(first,again)):
            continue
        actual=tuple(LABELS[m.label] for m in first)
        confidence=min(m.confidence for m in [*first,*again])
        duration=notes[i][1]
        if (stressed is False and duration<=380 and confidence>=.5
                and goal in ('AH','IH') and actual in (('IH',),('AH',))):
            reason='weak vowel'
        elif (duration>=450 and confidence>=.55 and len(first)==2 and
              all(2<=seq[1].frame-seq[0].frame<=duration/20 for seq in (first,again)) and
              (goal,actual) in {('AY',('AA','IY')),('AW',('AA','UW')),
                                ('EY',('EH','IY')),('OY',('AA','IH')),('OW',('UH','UW'))}):
            reason='sustained glide'
        elif (stressed is True and confidence>=.85 and len(first)==1
              and IDS[goal]!=first[0].label and
              (goal,actual[0]) in {('UW','IH'),('IY','UW'),('IY','AA'),('AA','IY'),
                                   ('AE','UW'),('UW','AE'),('IH','UW')}):
            reason='possible substitution'
        else:
            continue
        decisions[i]=dict(word=word,expected=goal,heard=list(actual),reason=reason)
    return decisions


def protected_vowels(decisions):
    return {i for i,d in decisions.items() if d['reason'] in ('weak vowel','sustained glide','prevocalic article')}


def preserves_delivery(before,after,hits):
    if not protected_vowels(before)<=hits|protected_vowels(after):
        return False
    return all(d['reason']!='possible substitution' or
               before.get(i,{}).get('reason')=='possible substitution' for i,d in after.items())


def clearer_take(old,new,before,after):
    # Never trade away an already confirmed sound for a higher count.
    return (after>before and new['similarity']>=old['similarity']-.01
            and new['score']>=old['score']-.01 and new['medianCents']<=old['medianCents']+3
            and new['offNote']<=old['offNote']+.01 and new['missing']<=old['missing']+.01)


def independent_seed(seed,marks,text,dictionary,targets,decisions,listen,stress=None):
    """Rebuild a vowel between known consonants, even if its source label is wrong."""
    phones=[IDS.get(p) for word in re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
            for p in pronunciation(word,dictionary)]
    expected=[k for k,p in enumerate(phones) if p in VOWELS]
    nuclei=[k for k,m in enumerate(marks) if m.label in VOWELS]
    if len(nuclei)!=len(expected):
        return
    def priority(i):
        return (decisions.get(i,{}).get('reason')!='possible substitution',
                marks[nuclei[i]].label==phones[expected[i]],i)
    for i in sorted(targets,key=priority):
        k,j=expected[i],nuclei[i]
        if not (0<k<len(phones)-1 and 0<j<len(marks)-1):
            continue
        pattern=phones[k-1:k+2]
        left,mid,right=marks[j-1:j+2]
        if (left.label in VOWELS or right.label in VOWELS or
                (left.label,right.label)!=(pattern[0],pattern[2]) or
                min(left.confidence,right.confidence)<.55):
            continue
        # Work inside the consonants. Keep the original note timing and attacks.
        # Retain a consonant margin while replacing the onset of long vowels.
        a=round((left.frame+min(1.25,.3*(mid.frame-left.frame)))*RATE/50)
        b=round((right.frame-min(1.25,.3*(right.frame-mid.frame)))*RATE/50)
        if not 0<=a<b<=len(seed) or not .065*RATE<=b-a<=.36*RATE:
            continue
        # Synthesize through a following R to keep its preceding vowel distinct.
        request=pattern
        if right.label==IDS['R'] and k+2<len(phones) and phones[k+2] in VOWELS:
            request=phones[k-1:k+3]
        strong=False
        if pattern[1]==IDS['AH'] and stress:
            offset=k
            for word in re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
                length=len(pronunciation(word,dictionary))
                if offset<length:
                    strong=offset in stress.get(word,())
                    break
                offset-=length
        generated=speech_seed(request,strong_ah=True) if strong else speech_seed(request)
        if generated is None or not np.isfinite(generated).all():
            return
        heard=listen(generated)
        for h in range(1,len(heard)-1):
            block=heard[h-1:h+2]
            if ([m.label for m in block]!=pattern or min(m.confidence for m in block)<.55
                    or block[1].confidence<.75):
                continue
            l,v,r=[m.frame/50 for m in block]
            start,end=l+.3*(v-l),r-.3*(r-v)
            if not .05<=end-start<=.32 or not 0<=start<v<end<=len(generated)/RATE:
                continue
            segment=fit_time(generated,[start,v,end],[0,mid.frame/50-a/RATE,(b-a)/RATE])
            if np.std(segment)<.003 or np.std(seed[a:b])<.003:
                continue
            segment*=np.clip(np.std(seed[a:b])/np.std(segment),.35,2.5)
            ramp=np.sin(np.linspace(0,np.pi/2,round(.018*RATE)))**2
            weight=np.ones(b-a)
            weight[:len(ramp)]=ramp
            weight[-len(ramp):]=ramp[::-1]
            result=seed.copy()
            result[a:b]+=weight*(segment-seed[a:b])
            return i,result
        return  # Bound the extra speech work to one targeted unit per call.


def sustain_nasal(audio,sr,start,end,midi,release,share):
    """Move a stable nasal earlier by blending adjacent cycles at the written pitch."""
    duration=end-start
    if not (.45<=duration<=.9 and .65*duration<=release-start<=.88*duration
            and .32<=share<=.46 and 0<=start<end<=len(audio)/sr):
        return None
    period=round(sr/(440*2**((midi-69)/12)))
    if period<2 or release-start-share*duration>.3:
        return None
    pos=np.arange(round(start*sr),round(end*sr))
    src=np.interp(pos/sr,[start,start+duration*share,end],[start,release,end])*sr
    shift=np.maximum(0,(src-pos)/period)
    low=np.floor(shift).astype(int)
    w=shift-low
    # Never sample across the following note boundary.
    left=np.minimum(pos+low*period,pos[-1])
    right=np.minimum(left+period,pos[-1])
    trial=audio.copy()
    trial[pos]=(1-w)*audio[left]+w*audio[right]
    return trial


def nasal_anchor(marks,goal,tail,start,end):
    inside=[m for m in marks if start<=m.frame/50<end and m.confidence>=.35]
    return (len(inside)>=2 and [m.label for m in inside[-2:]]==[goal,tail]
            and inside[-2].confidence>=.75 and inside[-1].confidence>=.55
            and sum(m.label in VOWELS for m in inside)==1)


def local_vowel(audio,sr,source,target,shift):
    """Reuse a short vowel center from this performance at a nearby pitch."""
    from scipy.signal import resample_poly
    if abs(shift)>2 or min(source,target)<.21 or max(source,target)+.21>len(audio)/sr:
        return None
    part=audio[round((source-.2)*sr):round((source+.2)*sr)]
    part=resample_poly(part,1000,round(1000*2**(shift/12)))
    half=round(.12*sr)
    center=round(target*sr)
    a,b=center-half,center+half
    sample=part[len(part)//2-half:len(part)//2+half]
    if min(np.std(sample),np.std(audio[a:b]))<.005:
        return None
    gain=np.std(audio[a:b])/np.std(sample)
    if not .5<=gain<=2:
        return None
    distance=np.abs(np.arange(-half,half))/sr
    weight=np.sin(np.pi/2*np.clip((.09-distance)/.045,0,1))**2
    out=audio.copy()
    out[a:b]+=weight*(gain*sample-audio[a:b])
    if np.max(abs(out[a:b]))>.98:
        return None
    return out


def rhotic_evidence(heard,goal,center):
    # Keep the R release. Reject a new consonant between vowel and release.
    local=[m for m in heard if -.08<m.frame/50-center<.215 and m.confidence>=.55]
    return (len(local)==2 and local[0].label==goal and local[0].confidence>=.8
            and abs(local[0].frame/50-center)<.08 and local[1].label in (IDS['R'],IDS['ER'])
            and local[1].frame>local[0].frame)


def sustained_window(guide,converted,goal,beat,start,end):
    """Use the converted consonants to cover the vowel onset and release."""
    if end-start<.45:
        return None
    def peaks(seq):
        return [j for j,m in enumerate(seq) if m.label in VOWELS and m.confidence>=.35
                and start<=m.frame/50<end]
    for seq in (guide,converted):
        indices=peaks(seq)
        if (not indices or any(seq[j].label!=goal for j in indices)
                or not any(seq[j].confidence>=.75 and abs(seq[j].frame/50-beat)<.18 for j in indices)):
            return None
    if len(indices)!=1 or not 0<indices[0]<len(converted)-1:
        return None
    j=indices[0]
    left,vowel,right=converted[j-1:j+2]
    if (min(left.confidence,right.confidence)<.65 or left.label in VOWELS or right.label in VOWELS
            or left.frame/50<start-.12 or right.frame/50>end+.12):
        return None
    # Leave room for the phase search and fades inside this note.
    lo=max(start+.032,left.frame/50+.04)
    hi=min(end-.032,right.frame/50-.04)
    if not lo+.06<vowel.frame/50<hi-.06:
        return None
    return [round(100*lo),round(100*hi)]


def articulation_knots(source,dest,marks,notes,beats,mood,targets):
    """Redistribute time inside existing syllables without moving their beats."""
    nuclei=[m for m in marks if m.label in VOWELS]
    consonants=np.array([m.frame/50 for m in marks if m.label not in VOWELS and m.confidence>=.5])
    knots=list(zip(source,dest))
    extra=[]
    changed=[]
    for i,m in enumerate(nuclei):
        if i not in targets or m.confidence<.55 or notes[i][1]<320:
            continue
        k=2*i+1
        t=m.frame/50
        left,right=source[k:k+2]
        onset,release=dest[k:k+2]
        # Leave a margin around the nearest phone peaks. Never carry a stop
        # or fricative into the long held portion of a vowel.
        before=consonants[(consonants<t)&(consonants>source[k-1])]
        after=consonants[(consonants>t)&(consonants<source[k+2])]
        if before.size:
            left=max(left,t-.55*(t-before.max()))
        if after.size:
            right=min(right,t+.55*(after.min()-t))
        if min(t-left,right-t)<.022:
            continue
        duration=notes[i][1]/1000
        # Carry the final consonant cluster into the next onset as a unit.
        if after.size and i+1<len(notes) and i+1 in targets:
            gap=dest[k+2]-release
            budget=max(.065,after.max()-after.min()+.065)
            release+=min(.075*duration,max(0,gap-budget)*.55)
        beat=beats[i]
        if min(beat-onset,release-beat)<.045:
            continue
        knots[k:k+2]=[(left,onset),(right,release)]
        extra.append((t,beat))
        if LABELS[m.label] in ('EY','AY','AW','OW','OY'):
            # Sustain the open part, then travel through the closing glide.
            hold={'bright':.57,'warm':.63,'tender':.69}[mood]
            extra.append((t+.42*(right-t),beat+hold*(release-beat)))
        else:
            # Let the attack settle quickly and retain the approach to the next sound.
            extra.append((left+.45*(t-left),onset+.34*(beat-onset)))
        changed.append(i+1)
    ordered=sorted(knots+extra)
    return [a for a,_ in ordered],[b for _,b in ordered],changed


def arrange(seed,marks,notes,mood,emphasize=(),*,articulate=None):
    nuclei=[m for m in marks if m.label in VOWELS]
    if len(nuclei)!=len(notes):
        raise ValueError('Could not align every lyric syllable to a note.')
    times=np.array([m.frame/50 for m in nuclei])
    edges=np.r_[0,np.cumsum([ms for _,ms in notes])/1000]
    beats=edges[:-1]+.43*np.diff(edges)
    first=max(0,marks[0].frame/50-.09)
    last=min(len(seed)/RATE,marks[-1].frame/50+.17)
    source=[first]
    dest=[0.]
    for i,t in enumerate(times):
        left=t-(times[i-1] if i else first)
        right=(times[i+1] if i+1<len(times) else last)-t
        # Stretch the vowel more than the attack or the final consonant.
        for sign,gap in ((-1,left),(1,right)):
            width=min(.07,.25*gap)
            source.append(t+sign*width)
            duration=edges[i+1]-edges[i]
            span=min(.32*duration,width+max(0,duration-(left+right)/2)*.32)
            if i in emphasize:
                # Give quick vowels space, but ease excessive stretching on long holds.
                # Keep note boundaries and the vowel center fixed.
                if span>2*width and duration>.45:
                    span=max(width,span-.035)
                else:
                    span=min(.35*duration,span+.04)
            dest.append(beats[i]+sign*span)
    source.append(last)
    dest.append(edges[-1])
    if articulate is not None:
        source,dest,changed=articulation_knots(source,dest,marks,notes,beats,mood,articulate)
        if not changed:
            return None
    fitted=fit_time(seed,source,dest)
    t=np.arange(len(fitted)//160)/100
    idx=np.searchsorted(edges[1:],t,side='right').clip(max=len(notes)-1)
    midi=np.array([n for n,_ in notes])[idx]
    pitch=gaussian_filter1d(midi.astype(float),1.45)
    age=t-edges[idx]
    depth={'tender':.12,'warm':.19,'bright':.24}[mood]
    pitch+=depth*np.sin(2*np.pi*5.35*t)*np.clip((age-.28)/.23,0,1)
    hz=440*2**((pitch-69)/12)
    return fitted,hz,beats


def review_export(path,sr,lines,clips,report,diction,model):
    """Listen to the actual PCM after all edits, fades, normalization and encoding."""
    import soundfile as sf
    from scipy.signal import resample_poly
    audio,rate=sf.read(path,dtype='float32')
    if (rate!=sr or audio.ndim!=1 or len(audio)!=sum(map(len,clips))
            or len(lines)!=len(report) or len(clips)!=2*len(lines)-1
            or not np.isfinite(audio).all() or np.max(abs(audio))>=1):
        raise ValueError('Invalid exported vocal or changed score timing.')
    offset=0
    unresolved=0
    for i,((text,notes,vowels,_),row) in enumerate(zip(lines,report)):
        end=offset+len(clips[2*i])
        line_audio=audio[offset:end]
        x=resample_poly(line_audio,RATE,sr)
        offset=end+(len(clips[2*i+1]) if i+1<len(lines) else 0)
        edges=np.r_[0,np.cumsum([ms for _,ms in notes])/1000]
        beats=edges[:-1]+.43*np.diff(edges)
        heard=recognize(model,x)
        hits=vowel_hits(heard,vowels,beats,edges)
        alternate=None
        def shifted():
            nonlocal alternate
            if alternate is None:
                alternate=[m._replace(frame=m.frame-6.5) for m in recognize(model,np.pad(x,(2080,1920)))]
            return alternate
        # Recover an absent CTC peak only when two other views of the
        # exported audio agree. Never override a competing vowel.
        missing=[j for j in range(len(notes)) if j not in hits and not any(
            m.label in VOWELS and m.confidence>=.35 and edges[j]<=m.frame/50<edges[j+1] for m in heard)]
        recovered=[]
        if missing and sr!=RATE:
            import librosa
            other=recognize(model,librosa.resample(line_audio,orig_sr=sr,target_sr=RATE))
            for j in missing:
                views=[[m for m in seq if m.label in VOWELS and m.confidence>=.35
                        and edges[j]<=m.frame/50<edges[j+1]] for seq in (shifted(),other)]
                if (all(len(v)==1 and v[0].label==vowels[j] and v[0].confidence>=.75
                        and abs(v[0].frame/50-beats[j])<.18 for v in views)
                        and abs(views[0][0].frame-views[1][0].frame)<=3):
                    recovered.append(j)
            hits=hits.union(recovered)
        decisions=vowel_context(text,diction,notes,beats,edges,hits,heard,shifted)
        pending=set(range(len(notes)))-hits-protected_vowels(decisions)
        # Recheck the final nasal release as well as the vowel itself.
        repair=row.get('nasalRepair')
        if repair:
            j=repair['syllable']-1
            if not nasal_anchor(heard,vowels[j],IDS[repair['tail']],edges[j],edges[j+1]):
                pending.add(j)
        unresolved+=len(pending)
        row.update(preExportMatched=row['matched'],matched=len(hits),
                   preExportUncertain=row.get('uncertainSyllables'),
                   confirmedOnReplay=[j+1 for j in recovered],
                   uncertainSyllables=[j+1 for j in sorted(pending)],
                   vowelContext=[dict(syllable=j+1,**d) for j,d in decisions.items()])
    transcript=[word for _,word in diction.transcribe(resample_poly(audio,RATE,sr))]
    written=re.findall("[a-z]+(?:'[a-z]+)?",' '.join(line[0] for line in lines).lower())
    return transcript,transcript==written,unresolved


def delivery_plan(score,diction):
    """Plan a continuous arc in dB while conserving the score's rest budget."""
    from singing_composer import feeling,syllables
    seen={}
    plans=[]
    previous=0.
    for i,line in enumerate(score):
        text=line['lyrics']
        notes=line['notes']
        mood=line.get('mood','warm')
        section=line.get('section','verse')
        key=' '.join(re.findall("[a-z]+",text.lower()))
        visit=seen.get(key,0)
        seen[key]=visit+1
        hook=section in ('hook','chorus','refrain')
        last=i==len(score)-1
        progress=i/max(1,len(score)-1)
        emotion=np.clip(feeling(text),-2,2)*.35
        energy={'tender':-1.4,'warm':0.,'bright':1.}[mood]+emotion
        energy+=.55*hook-.65*(section in ('turn','bridge'))+.55*(progress-.5)
        direction_plan=line.get('_reading')
        if direction_plan:
            from singing_story import DELIVERY,focus_position
            intensity,inflection=DELIVERY[direction_plan['emotion']]
            energy+=intensity*3
        if visit:
            # A return after a quiet turn can swell, or settle into a soft ending.
            direction=-1 if mood=='tender' or emotion<0 else 1
            energy+=direction*(.8 if last else .45)
        level=float(np.clip(.82*energy+.18*previous,-2.6,2.2))
        slope=float(np.clip((energy-previous)*.38,-.9,.9))
        if direction_plan:
            slope=float(np.clip(slope+inflection,-.9,.9))
        previous=energy
        stress=syllables(text,diction)
        pitch=np.array([n for n,_ in notes])
        duration=np.array([ms for _,ms in notes])
        # Move focus along the line as the same lyric returns.
        focus=.72 if visit else .42 if hook else .58
        if visit>1 and not last:
            focus=.28 if visit%2==0 else .6
        positions=(np.arange(len(notes))+.5)/len(notes)
        accent=np.array(stress)*1.1+np.clip((pitch-pitch.mean())*.1,-.4,.4)
        accent+=np.minimum(duration/900,.65)-abs(positions-focus)*1.3
        strongest=int(np.argmax(accent))
        if direction_plan:
            strongest=focus_position(text,direction_plan,diction)
        contour=level+slope*(positions-.5)+.55*(accent-accent.mean())
        contour[strongest]+=.85 if hook else .6
        contour[0]-=.35 if visit else .1
        release=1.9 if last or mood=='tender' else .65 if hook else 1.1
        plans.append(dict(section=section,visit=visit+1,focusSyllable=strongest+1,
                          gainDb=np.round(np.clip(contour,-3.5,3),3).tolist(),
                          releaseDb=release,pauseMs=0))
    rests=[]
    for plan,nxt,line in zip(plans,plans[1:],score):
        punctuation=line['lyrics'].rstrip().endswith(('.','!','?'))
        rests.append(55*(plan['section']!=nxt['section'])+30*punctuation+
                     35*(nxt['visit']>1)+25*(line.get('mood')=='tender')+
                     min(45,sum(t for _,t in line['notes'])//140))
    for i,value in enumerate(rests):
        plans[i]['pauseMs']=round(240+value-sum(rests)/len(rests))
    if rests:
        plans[-2]['pauseMs']+=240*len(rests)-sum(p['pauseMs'] for p in plans)
    expressive_choices(score,plans)
    return plans


def keep_natural(original,trial,sr,notes,liked):
    """Restore liked intervals exactly, feathering only outside their edges."""
    if not liked:
        return trial
    edges=np.rint(np.r_[0,np.cumsum([ms for _,ms in notes])]*sr/1000).astype(int)
    mask=np.zeros(len(original))
    fade=round(.022*sr)
    for j in liked:
        a,b=edges[j:j+2]
        if j==len(notes)-1:
            b=len(original)
        lo,hi=max(0,a-fade),min(len(original),b+fade)
        t=np.arange(lo,hi)
        distance=np.maximum(0,np.maximum(a-t,t-b+1))
        mask[lo:hi]=np.maximum(mask[lo:hi],np.cos(np.pi*.5*distance/fade)**2)
    return (original*mask+trial*(1-mask)).astype(original.dtype)


def liked_notes(row):
    return [m['syllable']-1 for m in row.get('textureReview',{}).get('listener',[])
            if m['issue']=='natural']


def phrase_clips(score,clips,plans,sr,strength=1.):
    result=[]
    for i,(line,plan) in enumerate(zip(score,plans)):
        x=clips[2*i]
        edges=np.r_[0,np.cumsum([ms for _,ms in line['notes']])/1000]
        centers=edges[:-1]+.43*np.diff(edges)
        gains=plan['gainDb']
        knots=np.r_[0,centers,edges[-1]]
        levels=np.r_[gains[0]-.65,gains,gains[-1]-plan['releaseDb']]
        gain=np.interp(np.arange(len(x))/sr,knots,levels)
        y=x*10**(gain*strength/20)
        y*=min(1.,.94/max(1e-8,float(np.max(np.abs(y)))))
        result.append(keep_natural(x,y.astype(np.float32),sr,line['notes'],plan.get('liked',())))
        if i<len(plans)-1:
            result.append(np.zeros(round(sr*plan['pauseMs']/1000),dtype=np.float32))
    return result


def tone_contour(line,plan):
    """Presence in dB at each vowel, independent of the volume envelope."""
    from singing_composer import feeling
    mood=line.get('mood','warm')
    sentiment=np.clip(feeling(line['lyrics']),-2,2)
    base={'tender':-1.7,'warm':-.35,'bright':1.3}[mood]+.3*sentiment
    if plan['section'] in ('turn','bridge'):
        base-=.45
    if plan['visit']>1:
        base+=np.sign(base)*min(.55,.3*(plan['visit']-1))
    n=len(line['notes'])
    arc=np.linspace(-.25,.35,n) if base>0 else np.linspace(.2,-.45,n)
    arc[plan['focusSyllable']-1]+=.75
    return np.round(np.clip(base+arc,-2.8,2.6),3).tolist()


def vowel_motion(notes,mood,plan,hz,hits):
    """100 Hz controls relative to the existing performance, never a new note."""
    curves=np.zeros((3,len(hz)))
    edges=np.r_[0,np.cumsum([ms for _,ms in notes])]/1000
    t=np.arange(len(hz))/100
    for j,(pitch,ms) in enumerate(notes):
        if j not in hits or ms<340:
            continue
        u=(t-edges[j])/(ms/1000)
        k=np.flatnonzero((u>.16)&(u<.81)&(hz>50))
        if len(k)<16:
            continue
        # Stay in one continuous voiced run around the aligned vowel.
        runs=np.split(k,np.flatnonzero(np.diff(k)>1)+1)
        k=min(runs,key=lambda r:np.min(abs(u[r]-.43)))
        if len(k)<16 or np.min(abs(u[k]-.43))>.045:
            continue
        p=np.linspace(0,1,len(k))
        gate=np.sin(np.pi*p)**2
        lift=np.clip((pitch-notes[max(0,j-1)][0])/5,-1,1)
        emphasis=1 if j+1==plan['focusSyllable'] else .76
        drive={'bright':1.,'warm':.78,'tender':.62}[mood]
        depth=emphasis*min(1.,ms/650)*(.68+.32*drive)
        phase=.67*j+1.13*(plan['visit']-1)+lift*.45
        arc=np.sin(2*np.pi*p+phase)+.32*np.sin(3.3*np.pi*p-phase)
        drift=arc-np.average(arc,weights=gate)
        curves[0,k]=np.clip(11*depth*gate*drift,-14,14)
        swell=np.cos(np.pi*(p-.18*drive))
        curves[1,k]=.14*depth*gate*(swell+.28*arc)
        curves[2,k]=depth*gate*(1.1*swell+.42*arc+.35*lift)
    return curves


def shade_vowels(x,sr,notes,contour,resonance=None):
    """Phase-preserving broad spectral tilt, gated by periodicity and note position."""
    from scipy.signal import stft,istft
    size=round(.04*sr)
    f,t,z=stft(x,fs=sr,nperseg=size,noverlap=3*size//4)
    edges=np.r_[0,np.cumsum([ms for _,ms in notes])/1000]
    idx=np.minimum(np.searchsorted(edges[1:],t,side='right'),len(notes)-1)
    phase=(t-edges[idx])/np.diff(edges)[idx]
    window=np.sin(np.pi*np.clip((phase-.12)/.73,0,1))**2
    gate=np.zeros(len(t))
    for k in np.flatnonzero(window>1e-4):
        period=round(sr/(440*2**((notes[idx[k]][0]-69)/12)))
        center=round(t[k]*sr)
        frame=x[max(0,center-size//2):center+size//2]
        if len(frame)<period*2 or np.std(frame)<.004:
            continue
        left,right=frame[:-period],frame[period:]
        corr=(left@right)/max(1e-9,np.linalg.norm(left)*np.linalg.norm(right))
        gate[k]=np.clip((corr-.45)/.4,0,1)
    if not np.any(gate):
        return x.copy()
    # Keep the fundamental and upper sibilance band stable.
    shape=np.interp(f,[0,350,700,1250,2500,3900,6200,8000],[0,0,-.28,0,1,.85,0,0])
    change=np.array(contour)[idx]*window*gaussian_filter1d(gate,1.)
    if resonance is not None:
        change+=gate*np.interp(t,np.arange(len(resonance))/100,resonance,left=0,right=0)
    delta=z*(10**(shape[:,None]*change[None,:]/20)-1)
    adjustment=istft(delta,fs=sr,nperseg=size,noverlap=3*size//4)[1][:len(x)]
    y=x+adjustment
    # Match the local energy of each vowel, preserving the planned dynamics.
    energy=np.sum(abs(z)**2,axis=0)
    shaped=np.sum(abs(z+delta)**2,axis=0)
    gain=np.sqrt((energy+1e-10)/(shaped+1e-10))
    y*=np.interp(np.arange(len(x))/sr,t,np.clip(gain,.9,1.1))
    if not np.isfinite(y).all() or np.max(abs(y))>=.99:
        return x.copy()
    return y.astype(np.float32)


def expressive_choices(score,plans):
    """Choose a single sustained vowel per phrase. Reserve catches for turning points."""
    from singing_composer import feeling
    previous=0.
    last_break=-4
    for i,(line,plan) in enumerate(zip(score,plans)):
        notes=line['notes']
        mood=line.get('mood','warm')
        energy={'bright':1.,'warm':0.,'tender':-1.}[mood]+.35*np.clip(feeling(line['lyrics']),-2,2)
        change=energy-previous
        previous=energy
        turn=plan['section'] in ('turn','bridge')
        focus=plan['focusSyllable']-1
        eligible=[j for j,(_,ms) in enumerate(notes) if ms>=360]
        if not eligible:
            continue
        j=max(eligible,key=lambda k: min(notes[k][1],850)/850+
              .55*(k==focus)+.025*(notes[k][0]-62)-.12*abs(k-focus))
        style=None
        if (i>0 and i-last_break>=4 and notes[j][1]>=520 and plan['visit']==1
                and ((turn and change<=-.9) or (energy<=-1.35 and change<=-1.6))):
            style='catch'
            last_break=i
        elif energy<=-.55 or (turn and energy<=0 and change<0):
            style='breathy'
        elif energy>=.65 and (change>.2 or plan['section'] in ('hook','chorus','refrain')):
            style='firm'
        if style:
            plan['gesture']=dict(style=style,syllable=j+1,
                                 amount=round(float(min(1.,.6+.14*abs(change)+.08*(plan['visit']-1))),3))
            if style!='catch':
                # The lyric can soften a bright line or add resolve to a tender one.
                sentiment=np.clip(feeling(line['lyrics']),-2,2)
                lift=np.clip((notes[j][0]-notes[max(0,j-1)][0])/5,-1,1)
                hold=np.clip((notes[j][1]-360)/540,0,1)
                contrast=min(abs(change),2)/2
                repeat=min(plan['visit']-1,2)
                soft=style=='breathy'
                breath=.11+.39*soft-.11*sentiment+.13*hold+.09*turn
                tension=.08+.35*(not soft)+.09*sentiment+.12*lift+.07*(j==focus)
                if soft:
                    breath+=.16*contrast+.04*repeat
                else:
                    tension+=.17*contrast+.05*repeat
                plan['gesture'].update(breathiness=round(float(np.clip(breath,0,.95)),3),
                                       tension=round(float(np.clip(tension,0,.92)),3))


def protect_catch(plan,notes,row):
    """Keep the pitch catch away from repaired or uncertain vowels."""
    gesture=plan.get('gesture')
    if not gesture or gesture['style']!='catch':
        return
    avoid=set(row.get('uncertainSyllables',[]))
    for key in ('localVowel','nasalRepair','repeatRepair','independentVowel'):
        repair=row.get(key)
        if repair and repair.get('accepted',True):
            avoid.add(repair['syllable'])
    avoid.update(r['syllable'] for r in row.get('independentVowels',[]) if r.get('accepted'))
    target=gesture['syllable']
    if target in avoid:
        candidates=[i for i,(_,ms) in enumerate(notes,1) if ms>=520 and i not in avoid]
        if candidates:
            gesture['syllable']=min(candidates,key=lambda i:abs(i-target))
        else:
            del plan['gesture']


def expressive_vowel(x,sr,notes,gesture,strength):
    """Shape only a periodic vowel center. Keep the beginning and end sample-aligned."""
    from scipy.signal import butter,sosfiltfilt
    i=gesture['syllable']-1
    midi,ms=notes[i]
    style=gesture['style']
    center=round(sr*(sum(t for _,t in notes[:i])+.46*ms)/1000)
    radius=round(sr*min(.20,.29*ms/1000))
    a,b=center-radius,center+radius
    if a<0 or b>len(x) or ms<360 or sr<16000:
        return x
    y=x[a:b].astype(float)
    period=round(sr/(440*2**((midi-69)/12)))
    t=np.arange(len(y))/sr-radius/sr
    hop=round(.01*sr)
    points=np.arange(0,len(y),hop)
    levels=[]
    for k in points:
        v=y[max(0,k-2*hop):k+2*hop]
        left,right=v[:-period],v[period:]
        corr=(left@right)/max(1e-10,np.linalg.norm(left)*np.linalg.norm(right))
        levels.append(np.clip((corr-.55)/.32,0,1) if np.std(v)>.005 else 0.)
    gate=np.interp(np.arange(len(y)),points,gaussian_filter1d(levels,1.))
    if np.mean(gate)<.55 or gate[radius]<.7:
        return x
    smooth=np.cos(np.pi*t*sr/(2*radius))**2
    weight=gate*smooth*gesture['amount']*strength
    if style=='breathy':
        # Filter aspiration through the vowel's own broad spectral envelope.
        rng=np.random.default_rng(7919*(i+1)+len(x)+midi)
        f=np.fft.rfftfreq(len(y),1/sr)
        envelope=gaussian_filter1d(abs(np.fft.rfft(y*smooth)),max(1,280*len(y)/sr))
        envelope*=np.interp(f,[0,600,1600,3500,6500,8000],[0,0,.5,1,.2,0])
        air=np.fft.irfft(np.fft.rfft(rng.standard_normal(len(y)))*envelope,n=len(y))
        air*=.085*np.std(y)/max(1e-9,np.std(air))
        changed=.93*y+air
    elif style=='firm':
        # Gentle compression adds harmonic edge without moving the fundamental.
        level=max(.01,2.4*np.std(y))
        pressed=level*np.tanh(y/level)
        edge=sosfiltfilt(butter(2,[1250,4700],fs=sr,btype='bandpass',output='sos'),pressed)
        changed=pressed+.24*edge
        changed*=1.035*np.std(y)/max(1e-9,np.std(changed))
    elif style=='catch':
        # Brief pitch deflection and a soft dip before returning to the same note.
        pulse=np.exp(-.5*(t/.022)**2)
        offset=.0019*sr*pulse*weight
        pos=np.arange(len(y))
        changed=np.interp(pos+offset,pos,y)*(1-.43*pulse)
    else:
        return x
    out=x.copy()
    out[a:b]+=weight*(changed-y)
    if not np.isfinite(out).all() or np.max(abs(out))>=.99:
        return x
    return out


def listener_examples(root,feedback,dictionary,*,library=None):
    """Rebuild preferences from current votes. Do not keep a second history."""
    marks=feedback.get('listening') if isinstance(feedback,dict) else None
    examples=[]
    if not isinstance(marks,dict):
        return examples
    for job,items in list(marks.items())[:80]:
        if not re.fullmatch(r'original-[0-9]+',job) or not isinstance(items,list):
            continue
        try:
            result=json.loads(((library or root/'exports/singing')/job/'result.json').read_text(encoding='utf-8'))
            if result.get('voiceProfile',{}).get('profileId')!='mousey-trained-v2':
                continue
            lines=compile_score(result['phraseScore'],dictionary)
            rows=result['scoreReview']
            if len(rows)!=len(lines):
                continue
            start=0
            mapped={}
            for i,((text,notes,vowels,mood),row) in enumerate(zip(lines,rows)):
                for j,((pitch,ms),vowel) in enumerate(zip(notes,vowels)):
                    for mark in items[-32:]:
                        at=mark.get('at')
                        issue=mark.get('issue')
                        if (type(at) in (int,float) and start<=at*1000<start+ms
                                and issue in ('robotic','metallic','natural')):
                            mapped[i,j]=(job,text.lower(),i,j,vowel,pitch,ms,mood,issue)
                    start+=ms
                start+=row.get('delivery',{}).get('pauseMs',240)
            examples.extend(mapped.values())
        except (ValueError,TypeError,KeyError,AttributeError,IndexError,OSError):
            continue
    return examples


def listener_targets(examples,line,index):
    text,notes,vowels,mood=line
    targets={}
    for j,((pitch,ms),vowel) in enumerate(zip(notes,vowels)):
        matches={}
        exact={}
        for job,words,i,k,sound,n,length,emotion,issue in examples:
            if sound!=vowel or abs(n-pitch)>3 or abs(length-ms)>.35*ms:
                continue
            if words==text.lower() and j==k and i==index:
                exact[job]=issue
            elif mood==emotion:
                matches.setdefault(job,set()).add(issue)
        votes=list(exact.values()) or [next(iter(v)) for v in matches.values() if len(v)==1]
        if not votes:
            continue
        winner=max(set(votes),key=votes.count)
        if votes.count(winner)>len(votes)/2 and (exact or votes.count(winner)>=2):
            targets[j]=winner
    return targets


def robotic_rigidity(cents):
    """Ignore isolated boundary jumps when scoring a sustained vowel."""
    width=len(cents)//5
    core=cents[width:-width] if width else cents
    spread=np.ptp(np.percentile(core,[10,90]))
    return 1-spread/40


def texture_review(audio,sr,notes,hits,measured=None,listener=None):
    """Screen stable vowel cores for rigid voicing or a persistent upper ring."""
    from scipy.signal import stft
    flags={}
    start=0
    for j,(pitch,ms) in enumerate(notes):
        a,b=[round(sr*(start+ms*u)/1000) for u in (.19,.76)]
        start+=ms
        if j not in hits or ms<340 or b>len(audio):
            continue
        size=round(.06*sr)
        f,_,z=stft(audio[a:b],sr,nperseg=size,noverlap=size-round(.015*sr),
                   padded=False,boundary=None)
        power=abs(z)**2
        fundamental=440*2**((pitch-69)/12)
        band=np.flatnonzero(abs(f-fundamental)<max(35,.12*fundamental))
        if not len(band) or band[0]<1 or band[-1]>=len(f)-1:
            continue
        k=band[power[band].argmax(axis=0)]
        peak=np.log(power[k[None,:]+np.arange(-1,2)[:,None],np.arange(len(k))]+1e-15)
        offset=.5*(peak[0]-peak[2])/np.minimum(-1e-8,peak[0]-2*peak[1]+peak[2])
        energy=power.sum(axis=0)
        valid=(energy>1e-5)&(np.exp(peak[1])>.035*energy)&(abs(offset)<.6)
        if valid.mean()<.85:
            continue
        cents=1200*np.log2((k[valid]+offset[valid])*f[1]/fundamental)
        if abs(np.median(cents))>65:
            continue
        upper=power[(f>=2700)&(f<4800)][:,valid]
        ratio=10*np.log10((upper.sum(axis=0)+1e-12)/energy[valid])
        spread=lambda v:float(np.ptp(np.percentile(v,[10,90])))
        rigid=min(1-spread(cents)/11,1-spread(10*np.log10(energy[valid]))/3,
                  1-spread(ratio)/6) if ms>=440 else 0.
        ring=min((np.percentile(ratio,25)+13)/9,
                 (np.median(upper.max(axis=0)/(upper.sum(axis=0)+1e-12))-.17)/.23)
        issue=(listener or {}).get(j)
        # An unstable retry must not count as a measured improvement.
        unstable=issue=='robotic' and np.max(abs(np.diff(cents)))>35
        if measured is not None and not unstable:
            measured.add(j)
        if issue=='natural':
            continue
        if issue=='robotic':
            rigid=max(rigid,robotic_rigidity(cents))
        elif issue=='metallic':
            ring=max(ring,(np.median(ratio)+32)/30)
        if max(rigid,ring)>.18:
            flags[j]=dict(syllable=j+1,rigid=round(float(max(0,rigid)),3),
                          ring=round(float(np.clip(ring,0,1)),3))
    return flags


def texture_improved(before,after,measured):
    if not before or not before.keys()<=measured or not after.keys()<=before.keys():
        return False
    gain=0.
    for j,old in before.items():
        for key in ('ring','rigid'):
            delta=old[key]-after.get(j,{}).get(key,0.)
            if delta<-.025:
                return False
            gain+=delta
    return gain>=.08


def listener_damping(notes,baseline,repair,listener):
    """Allow more headroom only within explicitly flagged metallic vowels."""
    t=np.arange(len(baseline))*10
    edges=np.r_[0,np.cumsum([ms for _,ms in notes])]
    marked=np.zeros(len(t),dtype=bool)
    for j,issue in listener.items():
        if issue=='metallic':
            marked|=(t>=edges[j])&(t<edges[j+1])
    return np.minimum(np.where(marked,.56,.4),baseline+np.where(marked,1.22,1.)*repair)


def texture_controls(notes,hz,flags,motion=None):
    """Local trial controls. Leave attacks, releases and voicing gaps alone."""
    cents,pressure,damping=np.zeros((3,len(hz)))
    t=np.arange(len(hz))/100
    start=0
    for j,(_,ms) in enumerate(notes):
        u=(t*1000-start)/ms
        start+=ms
        if j not in flags:
            continue
        gate=np.sin(np.pi*np.clip((u-.15)/.65,0,1))**2*(hz>50)*(u<.8)
        swing=np.sin(2*np.pi*(u-.12))
        # Reinforce the existing vowel contour instead of flattening it.
        if motion is not None and np.dot(gate*swing,motion[0])<0:
            swing=-swing
        cents+=gate*swing*12*flags[j]['rigid']
        pressure+=gate*swing*.12*flags[j]['rigid']
        if flags[j]['ring']>.18:
            core=np.clip(np.minimum(u-.12,.85-u)*8,0,1)
            damping+=core*(hz>50)*(.19+.21*flags[j]['ring'])
    return np.array([cents,pressure,damping])


def decoder_articulation(notes,hz,hits,mood):
    """Plan upper-band restraint and legato on the decoder's 10 ms grid."""
    high,join=np.zeros((2,len(hz)))
    edges=np.r_[0,np.cumsum([ms for _,ms in notes])]/1000
    t=np.arange(len(hz))/100
    voiced=hz>50
    safe=np.zeros_like(voiced)
    safe[1:-1]=voiced[:-2]&voiced[1:-1]&voiced[2:]
    softness={'bright':.8,'warm':.9,'tender':1.}[mood]
    for j,(_,ms) in enumerate(notes):
        if j not in hits:
            continue
        phase=(t-edges[j])*1000/ms
        core=np.clip(np.minimum(phase-.12,.88-phase)*5,0,1)
        high+=.27*softness*core*np.clip((hz-395)/195,0,1)*safe
        if not j or j-1 not in hits:
            continue
        dt=t-edges[j]
        near=abs(dt)<=.03
        if not safe[near].all() or not near.any():
            continue
        radius=min(.065,.25*min(ms,notes[j-1][1])/1000)
        if radius<.025:
            continue
        leap=abs(notes[j][0]-notes[j-1][0])
        blend=.48*softness/(1+.12*leap)
        join=np.maximum(join,blend*np.maximum(0,1-(dt/radius)**2)**2*safe)
    return np.array([high,join])


def smooth_sung_vowels(x,sr,notes,strength=1.):
    """Reduce prominent upper partials and soften continuous voiced joins."""
    from scipy.signal import stft,istft
    hop=round(.01*sr)
    size=4*hop
    if len(x)<size or sr<12000:
        return x,None
    f,t,z=stft(x,fs=sr,nperseg=size,noverlap=size-hop)
    edges=np.r_[0,np.cumsum([ms for _,ms in notes])/1000]
    idx=np.minimum(np.searchsorted(edges[1:],t,side='right'),len(notes)-1)
    hz=440*2**((np.array([n for n,_ in notes])[idx]-69)/12)
    phase=(t-edges[idx])/np.diff(edges)[idx]
    gate=np.zeros(len(t))
    for k in range(2,len(t)-2):
        frame=x[(k-2)*hop:(k+2)*hop]
        if np.std(frame)<.005:
            continue
        period=round(sr/hz[k])
        if period<3 or 2*period>=len(frame):
            continue
        corr=max((frame[:-p]@frame[p:])/max(1e-10,np.linalg.norm(frame[:-p])*np.linalg.norm(frame[p:]))
                 for p in range(period-1,period+2))
        gate[k]=np.clip((corr-.57)/.32,0,1)
    power=abs(z)**2
    low=power[(f>=150)&(f<2200)].sum(axis=0)
    high=power[(f>=2200)&(f<5500)].sum(axis=0)
    # Compare each upper harmonic with the vowel body and neighboring partials.
    levels=[]
    for h in range(2,14):
        band=abs(f[:,None]-h*hz)<np.maximum(65,.035*h*hz)
        levels.append(10*np.log10((np.sum(power*band,axis=0)+1e-12)/(low+1e-10)))
    cut=np.zeros_like(power)
    center=np.clip(np.minimum(phase-.1,.9-phase)*6,0,1)
    for h in range(3,13):
        freq=h*hz
        level=levels[h-2]
        excess=level-(levels[h-3]+levels[h-1])*.5
        amount=np.clip((level+22)/12,0,1)*np.clip((excess-3)/10,0,1)
        amount*=np.clip((hz-365)/135,0,1)*((freq>=2300)&(freq<=5100))
        depth=3*gate*center*gaussian_filter1d(amount,1.5)
        cut=np.maximum(cut,depth*np.exp(-.5*((f[:,None]-freq)/125)**2))
    # Smooth energy and brightness only across uninterrupted voiced boundaries.
    energy=10*np.log10(low+high+1e-10)
    color=10*np.log10(high+1e-10)-energy
    tilt=np.interp(f,[0,1400,2800,4800,6500],[0,0,1,1,0])
    joins=[]
    db=-cut
    for j,edge in enumerate(edges[1:-1],1):
        radius=min(.085,.32*min(np.diff(edges)[j-1:j+1]))
        k=np.flatnonzero(abs(t-edge)<radius)
        if len(k)<7 or np.min(gate[abs(t-edge)<=.025])<.45:
            continue
        # Do not average across a closure, breath or silence.
        voiced=k[gate[k]>=.45]
        k=next((r for r in np.split(voiced,np.flatnonzero(np.diff(voiced)>1)+1)
                if len(r)>=7 and t[r[0]]<edge<t[r[-1]]),None)
        if k is None:
            continue
        blend=np.sin(np.pi*np.linspace(0,1,len(k)))**2
        def ease(values,limit):
            v=values[k]
            return np.clip(gaussian_filter1d(v,2.4)-v,-limit,limit)*blend
        delta=ease(energy,1.35)+tilt[:,None]*ease(color,1.8)
        if np.max(abs(delta))>.12:
            db[:,k]+=delta
            joins.append(j)
    if np.max(abs(db))<.05:
        return x,None
    diff=z*(10**(np.clip(db,-3.5,2)*strength/20)-1)
    y=x+istft(diff,fs=sr,nperseg=size,noverlap=size-hop)[1][:len(x)]
    if not np.isfinite(y).all() or np.max(abs(y))>=.99:
        return x,None
    return y.astype(np.float32),dict(peakCutDb=round(float(cut.max()*strength),3),joinsAfter=joins)


def tone_trial(x,sr,line,plan,encoder,refs):
    from scipy.signal import resample_poly
    # Compare the same 16-bit precision that is written to the WAV.
    def signature(y):
        pcm=np.floor(y*32768)/32768
        return encoder(resample_poly(pcm,RATE,sr))
    contour=tone_contour(line,plan)
    before=signature(x)
    original=float(np.mean(refs@before))
    for strength in (1.,.5):
        curve=[v*strength for v in contour]
        shaded=shade_vowels(x,sr,line['notes'],curve)
        smoothing=None
        if not plan.get('decoderArticulation'):
            shaded,smoothing=smooth_sung_vowels(shaded,sr,line['notes'],strength)
        gesture=plan.get('gesture')
        trial=expressive_vowel(shaded,sr,line['notes'],gesture,strength) if gesture else shaded
        applied=trial is not shaded
        trial=keep_natural(x,trial,sr,line['notes'],plan.get('liked',()))
        if np.max(abs(trial-x))<1e-5:
            break
        after=signature(trial)
        similarity=float(np.mean(refs@after))
        agreement=float(before@after)
        if similarity>=max(.45,original-.01) and agreement>=.98:
            return trial,dict(presenceDb=curve,similarity=round(similarity,5),smoothing=smoothing,
                              gesture=dict(gesture,strength=strength) if applied else None,
                              originalSimilarity=round(original,5),agreement=round(agreement,5))
    return x,None


def export_delivery(path,sr,score,lines,clips,report,diction,model,encoder=None,refs=None,preferences=None):
    import io,copy,soundfile as sf
    # Compare actual encoded audio without storing alternate WAVs on disk.
    def evaluate(parts):
        stream=io.BytesIO()
        sf.write(stream,np.concatenate(parts),sr,format='WAV',subtype='PCM_16')
        stream.seek(0)
        rows=copy.deepcopy(report)
        result=review_export(stream,sr,lines,parts,rows,diction,model)
        return stream,rows,result
    stream,rows,result=evaluate(clips)
    strength=0.
    if len(lines)>=3:
        plans=delivery_plan(score,diction)
        for plan,row in zip(plans,rows):
            plan['liked']=liked_notes(row)
        for amount in (1.,.5):
            parts=phrase_clips(score,clips,plans,sr,amount)
            candidate,checks,review=evaluate(parts)
            if (review[1] and all(set(new['uncertainSyllables'])<=set(old['uncertainSyllables'])
                                  and new['matched']>=old['matched'] for old,new in zip(rows,checks))):
                stream,rows,result=candidate,checks,review
                strength=amount
                for row,plan in zip(rows,plans):
                    row['delivery']=dict(plan,strength=amount)
                break
    if encoder is not None and refs is not None and result[1]:
        plans=delivery_plan(score,diction)
        base=parts if strength else clips
        # Resolve repeated attacks before timbre changes obscure the splice.
        if sr==40000 and model is not None:
            try:
                from singing_extra_vowel import repair
                fixed,checks,review=repair(stream,rows,result,base,lines,diction,model,encoder,refs,sr)
                if fixed is not stream:
                    pcm,_=sf.read(io.BytesIO(fixed.getvalue()))
                    base=np.split(pcm,np.cumsum([len(p) for p in base])[:-1])
                    stream,rows,result=fixed,checks,review
            except Exception as exc:
                print('Extra vowel check skipped:',type(exc).__name__,flush=True)
        toned=list(base)
        changes={}
        for i,(line,plan) in enumerate(zip(score,plans)):
            if 'extraVowelRepair' in rows[i]:
                continue
            protect_catch(plan,line['notes'],rows[i])
            if 'sourceGesture' in rows[i]:
                plan.pop('gesture',None)
            plan['decoderArticulation']='decoderArticulation' in rows[i]
            plan['liked']=liked_notes(rows[i])
            try:
                y,details=tone_trial(base[2*i],sr,line,plan,encoder,refs)
            except ValueError:
                continue
            if details:
                toned[2*i]=y
                changes[i]=details
        # Restore any line that loses diction, then recheck the combined WAV.
        for _ in range(2):
            if not changes:
                break
            candidate,checks,review=evaluate(toned)
            lost=[i for i in changes if checks[i]['matched']<rows[i]['matched'] or
                  not set(checks[i]['uncertainSyllables'])<=set(rows[i]['uncertainSyllables'])]
            if not lost:
                if review[1]:
                    stream,result=candidate,review
                    for i,check in enumerate(checks):
                        if 'delivery' in rows[i]:
                            check['delivery']=rows[i]['delivery']
                        if 'extraVowelRepair' in rows[i]:
                            check['extraVowelRepair']=rows[i]['extraVowelRepair']
                        if i in changes:
                            check['tone']=changes[i]
                    rows=checks
                break
            for i in lost:
                toned[2*i]=base[2*i]
                del changes[i]
    if preferences and sr==40000 and encoder is not None and refs is not None:
        try:
            from singing_preferences import score_pass
            # Start with the exact winning export, including its pauses and tone.
            rendered,_=sf.read(io.BytesIO(stream.getvalue()))
            winning=parts if strength else clips
            segments=np.split(rendered,np.cumsum([len(p) for p in winning])[:-1])
            adjusted,edits=score_pass(segments,lines,rows,preferences,encoder,refs)
            for i,row in enumerate(rows):
                if 'extraVowelRepair' in row and i in edits:
                    adjusted[2*i]=segments[2*i]
                    del edits[i]
            if edits:
                candidate,checks,review=evaluate(adjusted)
                diction_ok=review[1] or (not result[1] and bool(result[0]) and review[0]==result[0])
                if diction_ok and all(new['matched']>=old['matched'] and
                        set(new['uncertainSyllables'])<=set(old['uncertainSyllables'])
                        for old,new in zip(rows,checks)):
                    for i,check in enumerate(checks):
                        for key in ('delivery','tone','extraVowelRepair'):
                            if key in rows[i]:
                                check[key]=rows[i][key]
                        if i in edits:
                            check['listenerTransfer']=edits[i]
                    stream,rows,result=candidate,checks,review
        except Exception as exc:
            print('Listener pass skipped:',type(exc).__name__,flush=True)
    path.write_bytes(stream.getvalue())
    report[:]=rows
    return result,strength


def render_score(job):
    import librosa,torch,soundfile as sf
    from transformers import Wav2Vec2ForCTC
    from singing_quality import Diction
    from singing_review import Encoder,PIN,score,qualified
    from trained_voice import TrainedVoice
    if job.get('voice_profile','mousey-trained-v2')!='mousey-trained-v2' or job.get('source'):
        raise ValueError('Score singing uses Mousey v2 and no source recording.')
    root=Path(job.get('data_root',Path(__file__).resolve().parents[1])).resolve()
    folder=Path(job['output']).resolve()
    from singing_ja_voice import japanese,render
    if any(isinstance(line,dict) and japanese(str(line.get('lyrics',''))) for line in job['phraseScore']):
        return render(job,root,folder)
    diction=Diction(root)
    lines=compile_score(job['phraseScore'],diction.dictionary)
    from singing_identity import identity
    from singing_story import performance_direction
    profile=identity(root,job.get('artisticFeedback'))
    reading=performance_direction(job,job['phraseScore'],profile) if 'seed' in job else None
    if reading:
        job=dict(job,phraseScore=[dict(line,_reading=direction)
                 for line,direction in zip(job['phraseScore'],reading['lines'])])
    examples=listener_examples(root,job.get('artisticFeedback'),diction.dictionary)
    seconds=sum(ms for _,notes,_,_ in lines for _,ms in notes)/1000+.24*(len(lines)-1)
    if seconds>job.get('duration',200)+.0001:
        raise ValueError('The melody exceeds this preview. Choose a longer duration or shorten the score.')
    sung_only=job.get('fullySung') is True
    seeds=[] if sung_only else [_speak('<prosody rate="slow">'+text+'</prosody>') for text,*_ in lines]
    c=TrainedVoice(root,'mousey-trained-v2')
    sr=c.sample_rate
    raw=(root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=PIN or json.loads(raw)['model']!=c.profile['modelSha256']:
        raise ValueError('Singing reference mismatch.')
    refs=np.asarray(json.loads(raw)['refs'])
    encoder=Encoder(root)
    model=Wav2Vec2ForCTC.from_pretrained(root/'data/english-phones-v1',local_files_only=True,use_safetensors=True).eval()
    if sung_only:
        from singing_chiaki import render_phrases
        with torch.inference_mode():
            result=render_phrases(root,folder,lines,c,diction,model,encoder,refs,profile,reading,
                                  uninterrupted=job.get('uninterrupted') is True)
            result['performanceReading']=reading
            return result
    def f0(x):
        return np.asarray(c.pipeline.get_f0(x,len(x)//160,'rmvpe')[1])
    clips=[]
    report=[]
    prior={}
    pending={}
    source_plans=delivery_plan(job['phraseScore'],diction)
    with torch.inference_mode():
        for seed,(text,notes,vowels,mood) in zip(seeds,lines):
            marks=syllable_anchors(recognize(model,seed),text,diction.dictionary)
            if sum(m.label in VOWELS for m in marks)!=len(notes):
                for rate in ('medium','-15%','-35%'):
                    seed=_speak('<prosody rate="'+rate+'">'+text+'</prosody>')
                    marks=syllable_anchors(recognize(model,seed),text,diction.dictionary)
                    if sum(m.label in VOWELS for m in marks)==len(notes):
                        break
            edges=np.r_[0,np.cumsum([ms for _,ms in notes])/1000]
            def prepare(emphasize,source=seed):
                fitted,hz,beats=arrange(source,marks,notes,mood,emphasize)
                voiced=f0(fitted)[:len(hz)]>50
                if len(voiced)!=len(hz):
                    raise ValueError('Could not determine the voiced parts of the lyric.')
                hz[~voiced]=0
                anchor=encoder(fitted)
                return fitted,hz,beats,anchor

            def perform(preset,prepared):
                fitted,hz,beats,anchor=prepared
                audio=c.render(fitted.copy(),12,c.settings(preset),melody=hz)
                length=round(len(fitted)*sr/RATE)
                if abs(len(audio)-length)>.04*sr:
                    return None
                audio=np.pad(audio[:length],(0,max(0,length-len(audio))))
                if not np.isfinite(audio).all() or np.std(audio)<.003:
                    return None
                return audio

            def take(preset,prepared):
                audio=perform(preset,prepared)
                if audio is not None:
                    return assess(preset,prepared,audio)

            def assess(preset,prepared,audio):
                _,hz,beats,anchor=prepared
                x=librosa.resample(audio,orig_sr=sr,target_sr=RATE)
                try:
                    metrics=score(refs,encoder(x),anchor,hz,f0(x),0)
                except ValueError:
                    return None
                heard=recognize(model,x)
                hits=vowel_hits(heard,vowels,beats,edges)
                matched=len(hits)
                print(text,preset,metrics,matched,len(vowels),flush=True)
                if qualified(metrics):
                    return (metrics['score']+.15*matched/len(vowels),preset,audio,metrics,matched,hits,heard),x

            choices=[]
            uncertain=[]
            prepared=prepare(())
            for preset in ('clear','gentle'):
                result=take(preset,prepared)
                if result:
                    candidate,x=result
                    matched=candidate[4]
                    if matched>=.5*len(vowels):
                        choices.append(candidate)
                    else:
                        uncertain.append((candidate,x))
            wordCheck=False
            if not choices and uncertain:
                # Reduced vowels and syllabic consonants may disagree with the dictionary.
                # Require a separate, exact transcription of the whole line in that case.
                for candidate,x in sorted(uncertain,key=lambda pair:pair[0][0],reverse=True):
                    if [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
                        choices.append(candidate)
                        wordCheck=True
                        break
            if not choices:
                raise ValueError('No take passed the lyric, singing voice and melody checks.')
            identity=job.get('identity',{})
            best=max(choices,key=lambda item:item[0])
            # Personal taste can only break a close tie with equally clear diction.
            eligible=[item for item in choices if item[0]>=best[0]-.012 and item[4]>=best[4]]
            def rank(item):
                return (int(item[1]==identity.get('sound'))-int(item[1]==identity.get('avoidSound')),item[0])
            _,preset,audio,metrics,matched,hits,heard=max(eligible,key=rank)
            def context(audio,hits,heard):
                def second_listen():
                    x=librosa.resample(audio,orig_sr=sr,target_sr=RATE)
                    # Shift by half a CTC frame with silence on each side.
                    padded=np.pad(x,(2080,1920))
                    with torch.random.fork_rng(devices=[]):
                        return [m._replace(frame=m.frame-6.5) for m in recognize(model,padded)]
                return vowel_context(text,diction,notes,prepared[2],edges,hits,heard,second_listen)
            decisions=context(audio,hits,heard)
            protected=protected_vowels(decisions)
            initial=matched
            targets=set(range(len(vowels)))-hits-protected
            retried=bool(targets)
            if retried:
                try:
                    # A discarded retake must not change the next line's synthesis.
                    with torch.random.fork_rng(devices=[]):
                        retry=take(preset,prepare(targets))
                except ValueError:
                    retry=None
                if retry:
                    (_,_,alternative,check,count,new_hits,new_heard),x=retry
                    if (clearer_take(metrics,check,hits,new_hits)
                            and [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower())):
                        updated=context(alternative,new_hits,new_heard)
                        if preserves_delivery(decisions,updated,new_hits):
                            audio,metrics,matched,hits,heard=alternative,check,count,new_hits,new_heard
                            decisions=updated
                            wordCheck=True
            # Keep a fresh performance unless an identical passage has a
            # strictly clearer verified take. Never reuse across songs.
            key=(text,tuple(map(tuple,notes)),mood)
            reused=None
            if retried and matched==initial and key in prior:
                number,previous,old_audio,old_metrics,old_context,old_heard,old_hits=prior[key]
                if clearer_take(metrics,old_metrics,hits,old_hits) and preserves_delivery(decisions,old_context,old_hits):
                    x=librosa.resample(old_audio,orig_sr=sr,target_sr=RATE)
                    if [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
                        preset,audio,metrics,hits=previous,old_audio.copy(),old_metrics,old_hits
                        heard=old_heard
                        matched=len(hits)
                        wordCheck=True
                        reused=number
                        decisions=old_context
            rebuilt=None
            remaining=set(range(len(vowels)))-hits-protected_vowels(decisions)
            repairs=[]
            baseline=metrics
            for attempt in range(2):
                if not remaining:
                    break
                import subprocess
                try:
                    with torch.random.fork_rng(devices=[]):
                        unit=independent_seed(seed,marks,text,diction.dictionary,remaining,decisions,
                                              lambda y:recognize(model,y),diction.stress)
                        if not unit:
                            break
                        index,corrected=unit
                        rebuilt=dict(syllable=index+1,goal=LABELS[vowels[index]],accepted=False)
                        repairs.append(rebuilt)
                        remaining.discard(index)
                        from singing_phones import aligned_splice
                        replacement=prepare((),corrected)
                        donor=perform(preset,replacement)
                        spans=[]
                        center=prepared[2][index]
                        duration=edges[index+1]-edges[index]
                        if donor is not None and duration>=.45:
                            guide_marks=recognize(model,replacement[0])
                            converted=recognize(model,librosa.resample(donor,orig_sr=sr,target_sr=RATE))
                            anchored=sustained_window(guide_marks,converted,vowels[index],center,
                                                      edges[index],edges[index+1])
                            if anchored:
                                spans.append(anchored)
                                rebuilt['sustainedWindowMs']=[v*10 for v in anchored]
                        for fraction in (.14,.30,.37) if donor is not None else ():
                            start=max(edges[index]+.032,center-fraction*duration)
                            end=min(edges[index+1]-.032,center+min(fraction,.27)*duration)
                            if end-start>=.05:
                                spans.append([round(100*start),round(100*end)])
                        # Compare all blends against the original pitch and voicing mask.
                        for span in spans:
                            # Small inward shifts can find a phase-compatible
                            # join without crossing either note boundary.
                            trial=None
                            for da,db in ((0,0),(0,-1),(1,0),(1,-1),(0,-2),(2,0),(2,-2),(3,0),(4,0),(5,0),(5,-2)):
                                window=[span[0]+da,span[1]+db]
                                if window[1]-window[0]<5:
                                    continue
                                trial=aligned_splice(audio,donor,sr,window,True)
                                if trial is not None:
                                    break
                            if trial is None:
                                continue
                            result=assess(preset,prepared,trial)
                            if result:
                                (_,_,alternative,check,count,new_hits,new_heard),x=result
                                confirmed=[m for m in new_heard if m.label in VOWELS and m.confidence>=.35
                                           and edges[index]<=m.frame/50<edges[index+1]]
                                if (index in new_hits and len(confirmed)==1 and confirmed[0].confidence>=.75
                                        and clearer_take(metrics,check,hits,new_hits)
                                        and clearer_take(baseline,check,hits,new_hits)
                                        and [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower())):
                                    updated=context(alternative,new_hits,new_heard)
                                    if preserves_delivery(decisions,updated,new_hits):
                                        audio,metrics,matched,hits,heard=alternative,check,count,new_hits,new_heard
                                        decisions=updated
                                        wordCheck=True
                                        remaining.difference_update(hits|protected_vowels(updated))
                                        rebuilt['accepted']=True
                                        reused=None
                                        rebuilt['spanMs']=[v*10 for v in window]
                                        break
                except (OSError,ValueError,subprocess.SubprocessError):
                    break  # Keep the already verified performance if synthesis is unavailable.
            local_repair=None
            phones=[p for w in re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
                    for p in pronunciation(w,diction.dictionary)]
            r_release=[phones[k+1:k+2]==['R'] for k,p in enumerate(phones) if IDS.get(p) in VOWELS]
            # A vowel followed by R may be decoded as two peaks. Check both
            # and keep the release instead of deleting it to match a count.
            for i in sorted(set(range(len(vowels)))-hits-protected_vowels(decisions)):
                if not r_release[i] or vowels[i] in (IDS['ER'],IDS['AH']) or notes[i][1]<420:
                    continue
                centers=[m for m in heard if edges[i]<=m.frame/50<edges[i+1]
                         and m.label in VOWELS and m.confidence>=.45]
                if len(centers)!=2 or centers[-1].label!=IDS['ER']:
                    continue
                center=centers[0].frame/50
                if not edges[i]+.13<center<edges[i+1]-.13:
                    continue
                references=[(j,m) for j in sorted(hits) if vowels[j]==vowels[i]
                            and abs(notes[i][0]-notes[j][0])<=2 for m in heard
                            if m.label==vowels[i] and (m.confidence>=.9 or
                                (m.confidence>=.8 and len(choices)>=2 and all(
                                    any(q.label==m.label and q.confidence>=.8 and abs(q.frame-m.frame)<=2
                                        for q in choice[6]) for choice in choices)))
                            and edges[j]+.12<m.frame/50<edges[j+1]-.12]
                if not references:
                    continue
                j,m=references[0]
                blend=local_vowel(audio,sr,(m.frame+1)/50,center,notes[i][0]-notes[j][0])
                if blend is None:
                    continue
                with torch.random.fork_rng(devices=[]):
                    result=assess(preset,prepared,blend)
                    if result:
                        (_,_,_,check,count,new_hits,reheard),x=result
                        if (i in new_hits and clearer_take(metrics,check,hits,new_hits)
                                and clearer_take(baseline,check,hits,new_hits)
                                and rhotic_evidence(reheard,vowels[i],center)):
                            shifted=[m._replace(frame=m.frame-6.5) for m in recognize(model,np.pad(x,(2080,1920)))]
                            updated=context(blend,new_hits,reheard)
                            if (rhotic_evidence(shifted,vowels[i],center)
                                    and preserves_delivery(decisions,updated,new_hits)
                                    and [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower())):
                                audio,metrics,matched,hits,heard=blend,check,count,new_hits,reheard
                                decisions=updated
                                wordCheck=True
                                local_repair=dict(syllable=i+1,sourceSyllable=j+1)
                break
            nasal_repair=None
            tails=[IDS.get(phones[k+1]) if k+1<len(phones) else None
                   for k,p in enumerate(phones) if IDS.get(p) in VOWELS]
            for i in sorted(set(range(len(vowels)))-hits-protected_vowels(decisions)):
                tail=tails[i]
                if tail not in (IDS['M'],IDS['N'],IDS['NG']):
                    continue
                start,end=edges[i:i+2]
                releases=[m for m in heard if start<=m.frame/50<end and m.label==tail and m.confidence>=.65]
                if len(releases)!=1:
                    continue
                with torch.random.fork_rng(devices=[]):
                    for share in (.41,.375,.34):
                        blend=sustain_nasal(audio,sr,start,end,notes[i][0],releases[0].frame/50,share)
                        if blend is None:
                            continue
                        result=assess(preset,prepared,blend)
                        if not result:
                            continue
                        (_,_,_,check,count,new_hits,reheard),x=result
                        if (i not in new_hits or not nasal_anchor(reheard,vowels[i],tail,start,end)
                                or not clearer_take(metrics,check,hits,new_hits)
                                or not clearer_take(baseline,check,hits,new_hits)):
                            continue
                        updated=context(blend,new_hits,reheard)
                        if (preserves_delivery(decisions,updated,new_hits)
                                and [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower())):
                            audio,metrics,matched,hits,heard=blend,check,count,new_hits,reheard
                            decisions=updated
                            wordCheck=True
                            nasal_repair=dict(syllable=i+1,tail=LABELS[tail],vowelShare=share)
                            break
                break
            if key not in prior or len(hits)>len(prior[key][-1]):
                prior[key]=(len(report)+1,preset,audio.copy(),metrics,decisions,heard,hits)
            def finish(audio):
                audio=audio.copy()
                audio*=min(.94/np.max(abs(audio)),.13/np.std(audio))
                fade=np.sin(np.linspace(0,np.pi/2,round(.018*sr)))**2
                audio[:len(fade)]*=fade
                audio[-len(fade):]*=fade[::-1]
                return audio

            # A later chorus can supply a clearer syllable to an earlier take.
            # Identical lyrics, notes and delivery keep the timing comparable.
            if key in pending:
                from singing_phones import aligned_splice
                line_id,old_audio,old_prepared,old_hits,old_context=pending.pop(key)
                old=report[line_id]
                gained=hits-old_hits-protected_vowels(old_context)-set(liked_notes(old))
                joins=((10,14),(10,13),(10,8),(10,6),(3,14),(4,7),(4,13),(8,13))
                for i,onset,inset in [(j,a,b) for j in sorted(gained)[:2] for a,b in joins]:
                    start,end=edges[i:i+2]
                    if end-start<.24:
                        continue
                    span=(round(100*start)+onset,round(100*end)-inset)
                    if span[1]-span[0]<9:
                        continue
                    blend=aligned_splice(old_audio,audio,sr,span,True)
                    if blend is None:
                        continue
                    with torch.random.fork_rng(devices=[]):
                        result=assess(old['selected'],old_prepared,blend)
                        if result is None:
                            continue
                        (_,_,_,check,count,new_hits,heard),x=result
                        evidence=[m for m in heard if m.label in VOWELS and m.confidence>=.35
                                  and start<=m.frame/50<end]
                        if (i not in new_hits or len(evidence)!=1 or evidence[0].confidence<.75 or
                                not clearer_take(old['metrics'],check,old_hits,new_hits)):
                            continue
                        updated=context(blend,new_hits,heard)
                        if not preserves_delivery(old_context,updated,new_hits):
                            continue
                        if [w for _,w in diction.transcribe(x)]!=re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
                            break
                        clips[line_id*2]=keep_natural(clips[line_id*2],finish(blend),sr,notes,liked_notes(old))
                        old.update(metrics=check,matched=count,exactLineCheck=True,
                                   repeatRepair=dict(sourceLine=len(report)+1,syllable=i+1,
                                                     spanMs=[v*10 for v in span]),
                                   vowelContext=[dict(syllable=j+1,**d) for j,d in updated.items()],
                                   uncertainSyllables=[j+1 for j in range(len(vowels))
                                                       if j not in new_hits|protected_vowels(updated)])
                        break
            if (set(range(len(vowels)))-hits-protected_vowels(decisions)
                    and any((t,tuple(map(tuple,n)),m)==key for t,n,_,m in lines[len(report)+1:])):
                pending[key]=(len(report),audio,prepared,hits,decisions)
            plan=source_plans[len(report)]
            protect_catch(plan,notes,dict(localVowel=local_repair,nasalRepair=nasal_repair,
                          independentVowels=repairs,uncertainSyllables=[j+1 for j in range(len(vowels)) if j not in hits]))
            gesture=plan.get('gesture')
            retained=None
            motion_scale=0.
            if gesture and gesture['syllable']-1 not in hits:
                gesture=None
            motion=vowel_motion(notes,mood,plan,prepared[1],hits)
            listener=listener_targets(examples,lines[len(report)],len(report))
            liked=[j for j,v in listener.items() if v=='natural']
            before_texture=audio
            if gesture and gesture['syllable']-1 in liked:
                gesture=None
            flags=texture_review(audio,sr,notes,hits,listener=listener)
            review=dict(before=list(flags.values()),accepted=False,
                        listener=[dict(syllable=j+1,issue=v) for j,v in listener.items()])
            repair=texture_controls(notes,prepared[1],flags,motion)
            controls=decoder_articulation(notes,prepared[1],hits,mood)
            active=bool(controls.any())
            articulation=None
            moving=bool(np.any(motion))
            targets=hits-set(liked)
            formation=arrange(seed,marks,notes,mood,articulate=targets) if targets else None
            formed=False
            if gesture or moving or active or flags or formation is not None:
                guide,hz,beats,_=prepared
                style=gesture['style'] if gesture else 'neutral'
                window=None
                if gesture:
                    j=gesture['syllable']-1
                    width=.055 if style=='catch' else min(.22,notes[j][1]*.00029)
                    window=(beats[j],width,gesture['amount'])
                trials=[(1.,False),(.6,False)] if gesture or moving or active else []
                if flags:
                    trials.insert(0,(1.,True))
                attempts=[(scale,correct,False) for scale,correct in trials]
                if formation is not None:
                    attempts.insert(0,(1.,bool(flags),True))
                for scale,correct,reshape in attempts:
                    cents,pressure,resonance=motion*scale
                    trial_controls=controls*scale
                    if correct:
                        cents=np.clip(cents+repair[0],-14,14)
                        pressure=np.clip(pressure+repair[1],-.2,.2)
                        trial_controls[0]=listener_damping(notes,trial_controls[0],repair[2],listener)
                    texture=None if style in ('catch','neutral') else tuple(round(gesture[k]*scale,3)
                                                              for k in ('breathiness','tension'))
                    with torch.random.fork_rng(devices=[]):
                        trial_guide=guide
                        trial_hz=hz
                        if reshape:
                            trial_guide,trial_hz,_=formation
                            voiced=f0(trial_guide)[:len(trial_hz)]
                            if len(voiced)!=len(trial_hz):
                                continue
                            trial_hz=np.where(voiced>50,trial_hz,0.)
                        if reshape and not (gesture or pressure.any() or trial_controls.any()):
                            candidate=c.render(trial_guide.copy(),12,c.settings(preset),melody=trial_hz)
                        else:
                            candidate=c.expressive_render(trial_guide,trial_hz*2**(cents/1200),'airy' if style=='breathy' else style,
                            window=window,preset=preset,shift=12,texture=texture,pressure_curve=pressure if pressure.any() else None,
                            articulation=trial_controls if trial_controls.any() else None)
                        if (candidate is not None and abs(len(candidate)-len(audio))<=.04*sr
                                and np.isfinite(candidate).all() and np.std(candidate)>.003):
                            candidate=np.pad(candidate[:len(audio)],(0,max(0,len(audio)-len(candidate))))
                            if moving:
                                candidate=shade_vowels(candidate,sr,notes,np.zeros(len(notes)),resonance)
                            candidate=keep_natural(audio,candidate,sr,notes,liked)
                            measured=set()
                            remaining=texture_review(candidate,sr,notes,hits,measured,listener)
                            if correct and not texture_improved(flags,remaining,measured):
                                continue
                            if remaining.keys()-flags.keys() or not flags.keys()<=measured:
                                continue
                            if any(remaining[j][k]>flags[j][k]+.025 for j in remaining for k in ('rigid','ring')):
                                continue
                            result=assess(preset,prepared,candidate)
                            if result:
                                (_,_,_,check,count,new_hits,new_heard),x=result
                                updated=context(candidate,new_hits,new_heard)
                                if (hits<=new_hits and preserves_delivery(decisions,updated,new_hits)
                                        and check['similarity']>=metrics['similarity']-.01
                                        and check['score']>=metrics['score']-.01
                                        and check['medianCents']<=metrics['medianCents']+3
                                        and check['offNote']<=metrics['offNote']+.01
                                        and check['missing']<=metrics['missing']+.01
                                        and float(encoder(x)@encoder(librosa.resample(audio,orig_sr=sr,target_sr=RATE)))>=.98
                                        and [w for _,w in diction.transcribe(x)]==re.findall("[a-z]+(?:'[a-z]+)?",text.lower())):
                                    audio,metrics,matched,hits,heard=candidate,check,count,new_hits,new_heard
                                    decisions,wordCheck,retained=updated,True,gesture
                                    review.update(accepted=correct,after=list(remaining.values()))
                                    formed=reshape
                                    motion_scale=scale if moving else 0.
                                    if trial_controls.any():
                                        articulation=dict(scale=scale,highFrames=int(np.count_nonzero(trial_controls[0])),
                                                          joinFrames=int(np.count_nonzero(trial_controls[1])))
                                    if texture is not None:
                                        retained=dict(gesture,breathiness=texture[0],tension=texture[1],scale=scale)
                                    break
            audio=keep_natural(finish(before_texture),finish(audio),sr,notes,liked) if liked else finish(audio)
            if clips:
                clips.append(np.zeros(round(.24*sr),dtype=np.float32))
            clips.append(audio)
            report.append(dict(lyrics=text,selected=preset,metrics=metrics,matched=matched,syllables=len(vowels),
                               vowelFormation=formed,textureReview=review,decoderArticulation=articulation,vowelMotionScale=motion_scale,sourceGesture=retained,initialMatched=initial,vowelRetry=retried,retakeAccepted=matched>initial and reused is None,
                               reusedLine=reused,independentVowel=next((r for r in repairs if r["accepted"]),rebuilt),
                               independentVowels=repairs,localVowel=local_repair,nasalRepair=nasal_repair,
                               vowelContext=[dict(syllable=i+1,**d) for i,d in decisions.items()],
                               uncertainSyllables=[i+1 for i in range(len(vowels)) if i not in hits|protected_vowels(decisions)],
                               exactLineCheck=wordCheck,identityTieBreak=reused is None and preset!=best[1]))
    folder.mkdir(parents=True,exist_ok=True)
    path=folder/'Mana-score.wav'
    preferences=[]
    try:
        from singing_preferences import preferences as load_preferences
        preferences=load_preferences(root,job.get('artisticFeedback'))
    except Exception as exc:
        print('Listener examples unavailable:',type(exc).__name__,flush=True)
    with torch.inference_mode():
        (transcript,words_ok,unresolved),strength=export_delivery(
            path,sr,job['phraseScore'],lines,clips,report,diction,model,encoder,refs,preferences)
        try:
            from singing_chiaki import audition
            (transcript,words_ok,unresolved),guide_status=audition(
                root,path,job['phraseScore'],lines,report,c,diction,model,encoder,refs,
                (transcript,words_ok,unresolved))
        except Exception as exc:
            print('CHiAKi unavailable:',str(exc),flush=True)
            guide_status='original retained ('+type(exc).__name__+')'
    status='words matched' if words_ok else 'review lyric transcription'
    status+=f' · {unresolved} uncertain syllable'+('' if unresolved==1 else 's')
    count=sum(len(row.get('listenerTransfer',[])) for row in report)
    if count:
        status+=f' · Listening feedback applied to {count} note'+('' if count==1 else 's')
    return dict(vocal=str(path),mix='',seconds=sum(map(len,clips))/sr,deliveryStrength=strength,voiceProfile=c.profile,scoreReview=report,
                transcript=transcript,wordsMatched=words_ok,exportVerified=words_ok and not unresolved,wholeSong=True,extractor='lyrics-and-notes',
                performanceReading=reading,singingReview='Mousey v2 · Independent score preview · '+status+' · '+guide_status)
