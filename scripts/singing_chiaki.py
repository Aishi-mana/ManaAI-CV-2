"""Audition local DiffSinger performances against the current Mousey v2 export."""
import copy
import io
import tempfile
from pathlib import Path
import shutil

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from svs_pilot import bank, sing, RATE, CREDIT


def guard(root):
    if shutil.disk_usage(root).free < 20*1024**3+16*1024**2:
        raise RuntimeError('Keep 20 GiB free for Windows')


def contour(original, sung, amount):
    """Keep English unvoiced consonants and bound changes to two semitones."""
    result=original.copy()
    voiced=(original>50)&(sung>50)
    delta=np.clip(12*np.log2(sung[voiced]/original[voiced]),-2,2)
    result[voiced]*=2**(amount*delta/12)
    return result


def safe(old,new):
    return (new['matched']>=old['matched'] and
            set(new['uncertainSyllables'])<=set(old['uncertainSyllables']))


def variants(voice,x,g):
    yield 'sung',voice.render(g.copy(),0,voice.settings('gentle'))
    def pitch(a):
        return np.asarray(voice.pipeline.get_f0(a,len(a)//160,'rmvpe')[1],dtype=float)
    original,sung=pitch(x),pitch(g)
    for amount in (1.,.55):
        yield 'english-'+str(amount),voice.render(x.copy(),0,voice.settings('gentle'),
                                                  melody=contour(original,sung,amount))


def audition(root,path,score,lines,rows,voice,diction,model,encoder,refs,baseline):
    from singing_score import review_export,keep_natural,liked_notes,recognize,texture_review
    from singing_extra_vowel import detect
    import torch
    sr=voice.sample_rate
    if sr!=40000 or not baseline[1]:
        return baseline,'skipped for score review'
    if not (root/'data/svs-pilot/Chiaki.zip').is_file():
        return baseline,'voicebank unavailable'
    def pcm(parts):
        stream=io.BytesIO()
        sf.write(stream,np.concatenate(parts),sr,format='WAV',subtype='PCM_16')
        stream.seek(0)
        return stream
    def down(y):
        return resample_poly(y,2,5).astype('float32')
    audio,_=sf.read(path)
    parts=[]
    start=0
    for row,(_,notes,_,_) in zip(rows,lines):
        end=start+sum(ms for _,ms in notes)*40
        parts.append(audio[start:end])
        start=end+40*row.get('delivery',{}).get('pauseMs',240)
        if end<len(audio):
            parts.append(audio[end:start])
    if end!=len(audio):
        raise ValueError('Score timing mismatch')
    checks=copy.deepcopy(rows)
    chosen=0
    with bank(root) as z,torch.random.fork_rng(devices=[]):
        for i,(line,row) in enumerate(zip(lines,checks)):
            guard(root)
            text,notes,_,_=line
            protected=set(liked_notes(row))
            if row.get('extraVowelRepair'):
                protected.update(range(row['extraVowelRepair']['syllable']-1,
                                       min(len(notes),row['extraVowelRepair']['syllable']+1)))
            row['chiaki']={'mode':'original','reason':'protected'}
            if len(protected)==len(notes):
                continue
            try:
                guide=sing(z,score[i],diction.dictionary,english=True,merge=False,compact=True)
                guide*=min(.9/max(abs(guide)),.1/np.std(guide))
                original=parts[2*i]
                x=down(original)
                g=resample_poly(guide,16000,RATE).astype('float32')[:len(x)]
                g=np.pad(g,(0,len(x)-len(g)))
                source=encoder(g)
                old=float(np.mean(refs@encoder(x)))
                marks={m['syllable']-1:m['issue'] for m in row.get('textureReview',{}).get('listener',[])}
                prior=texture_review(original,sr,notes,range(len(notes)),listener=marks)
                reasons=[]
                def candidates():
                    if not protected:
                        for seed,shift,scale in list(phrase_trials(line))[:1]:
                            guard(root)
                            try:
                                sung,reference=sing_phrase(z,line,diction.dictionary,voice,seed,shift,scale)
                                yield 'sung-phrase',sung,encoder(reference),(seed,shift,scale)
                            except ValueError as exc:
                                print('Phrase unavailable:',str(exc),flush=True)
                    for mode,y in variants(voice,x,g):
                        yield mode,y,source,None
                for mode,y,anchor,settings in candidates():
                    if abs(len(y)-len(original))>.04*sr or not np.isfinite(y).all() or np.std(y)<.003:
                        reasons.append('invalid conversion')
                        continue
                    y=np.pad(y[:len(original)],(0,max(0,len(original)-len(y))))
                    y*=min(.94/max(abs(y)),np.std(original)/np.std(y))
                    after=texture_review(y,sr,notes,range(len(notes)),listener=marks)
                    preserve=protected|{j for j,flags in after.items()
                        if any(flags[k]>prior.get(j,{}).get(k,0)+.025 for k in ('ring','rigid'))}
                    if len(preserve)==len(notes) or (settings and preserve):
                        reasons.append('texture')
                        continue
                    y=keep_natural(original,y,sr,notes,preserve)
                    test=copy.deepcopy(row)
                    stream=pcm([y])
                    _,exact,_=review_export(stream,sr,[line],[y],[test],diction,model)
                    if exact and settings:
                        y=sf.read(io.BytesIO(stream.getvalue()))[0]
                        y,test=retry_vowels(root,z,line,y,test,settings,voice,diction,model,encoder,refs,rhotic_motion(lines,i))
                        stream=pcm([y])
                    if exact and not settings and not safe(row,test):
                        # Restore only newly ambiguous syllables, feathering the joins.
                        lost=set(test['uncertainSyllables'])-set(row['uncertainSyllables'])
                        preserve.update(j-1 for j in lost)
                        if lost and len(preserve)<len(notes):
                            y=keep_natural(original,y,sr,notes,[j-1 for j in lost])
                            stream=pcm([y])
                            test=copy.deepcopy(row)
                            _,exact,_=review_export(stream,sr,[line],[y],[test],diction,model)
                    if not exact or not safe(row,test) or len(preserve)==len(notes):
                        reasons.append('words' if not exact else 'syllables')
                        continue
                    y=sf.read(io.BytesIO(stream.getvalue()))[0]
                    a=down(y)
                    embedding=encoder(a)
                    sim=float(np.mean(refs@embedding))
                    if not sim>=max(.60,old-.01,float(anchor@embedding)+.05):
                        reasons.append('identity')
                        continue
                    heard=recognize(model,a)
                    if list(detect(line,test,diction.dictionary,heard,heard)):
                        reasons.append('possible extra vowel')
                        continue
                    row['chiaki']=dict(mode=mode,similarity=round(sim,4),protected=sorted(j+1 for j in preserve))
                    if settings:
                        row['chiaki'].update(seed=settings[0],registerShift=settings[1],consonantScale=settings[2])
                        if 'expressiveSyllables' in test['chiaki']:
                            row['chiaki']['expressiveSyllables']=test['chiaki']['expressiveSyllables']
                        if 'lineDynamics' in test['chiaki']:
                            row['chiaki']['lineDynamics']=test['chiaki']['lineDynamics']
                        if 'vowelRetryDetails' in test:
                            row['vowelRetryDetails']=test['vowelRetryDetails']
                    parts[2*i]=y
                    chosen+=1
                    break
                else:
                    row['chiaki']['reason']=', '.join(reasons)
            except Exception as exc:
                row['chiaki']['reason']=type(exc).__name__
                print('CHiAKi phrase',i+1,str(exc),flush=True)
            print('CHiAKi',i+1,row['chiaki'],flush=True)
        try:
            trial=list(parts)
            trial_rows=copy.deepcopy(checks)
            chosen+=sung_clusters(root,z,lines,trial_rows,trial,voice,diction,model,encoder,refs)
            parts,checks=trial,trial_rows
        except Exception as exc:
            print('CHiAKi cluster retry skipped:',str(exc),flush=True)
    if not chosen:
        rows[:]=checks
        return baseline,'no qualifying phrases'
    guard(root)
    stream=pcm(parts)
    result=review_export(stream,sr,lines,parts,checks,diction,model)
    if not result[1] or not all(safe(a,b) for a,b in zip(rows,checks)):
        return baseline,'whole-song check retained original'
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        temp=Path(f.name)
    try:
        temp.write_bytes(stream.getvalue())
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)
    rows[:]=checks
    return result,f'{CREDIT} · {chosen}/{len(lines)} phrases'

def cluster_windows(lines,rows,dictionary):
    """Find a liquid/nasal into a stop, plus a following release context."""
    import re
    from singing_score import pronunciation,liked_notes
    from singing_phones import IDS,VOWELS
    for i,((text,notes,_,_),row) in enumerate(zip(lines,rows)):
        if row.get('chiaki',{}).get('mode')!='original' or row.get('extraVowelRepair'):
            continue
        words=re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
        phones=[pronunciation(w,dictionary) for w in words]
        counts=[sum(IDS.get(p) in VOWELS for p in word) for word in phones]
        edges=np.cumsum([0]+counts).tolist()
        for j,(left,right) in enumerate(zip(phones,phones[1:])):
            if j+2>=len(words) or not left or not right or left[-1] not in ('L','N','M'):
                continue
            if right[0] not in ('K','P','T') or counts[j+1:j+3]!=[1,1] or len(right)<3:
                continue
            a,b=edges[j],edges[j+2]
            if set(range(a,b))&set(liked_notes(row)) or b-a>4:
                continue
            if not 700<=sum(t for _,t in notes[a:b])<=3000:
                continue
            yield i,a,b,words[j:j+3],notes[a:b+1]
            break


def context_score(windows,dictionary,shift):
    """Sing a disposable pickup and release. All retained notes keep score timing."""
    from singing_score import pronunciation
    from singing_phones import IDS,VOWELS
    from svs_pilot import english_groups
    words=['a']
    notes=[[max(50,windows[0][4][0][0]-2-shift),320]]
    spans=[]
    ms=320
    for i,a,b,chunk,group in windows:
        words.extend(chunk)
        length=sum(t for _,t in group[:-1])
        spans.append((i,a,b,ms,length))
        notes.extend([[n-shift,t] for n,t in group[:-1]])
        tail=290 if len(spans)==len(windows) else 230
        notes.append([group[-1][0]-shift,tail])
        ms+=length+tail
    groups=[g for w in words for g in english_groups(pronunciation(w,dictionary),False)]
    phones=[];counts=[];over={}
    frames=np.diff(np.rint(np.cumsum([0]+[t for _,t in notes])*RATE/512000)).astype(int)
    frames[0]-=1
    # Let the consonant-heavy syllable use the pickup's spare frame.
    frames[max(range(1,len(groups)),key=lambda k:len(groups[k]))]+=1
    short=set()
    cursor=1
    for _,a,b,_,_ in spans:
        if b-a==2:
            short.update(range(cursor,cursor+2))
            if frames[cursor]>frames[cursor+1]:
                frames[cursor],frames[cursor+1]=frames[cursor+1],frames[cursor]
        cursor+=b-a+1
    for idx,(group,total) in enumerate(zip(groups,frames)):
        seq=[p.split('/')[-1] for p in group]
        v=next(k for k,p in enumerate(seq) if IDS.get(p.upper()) in VOWELS)
        # Reserve closure and release before assigning the vowel sustain.
        sizes=[min(8 if p not in ('l','r') else 6, max(2,round(total*.25))) for p in seq]
        if len(seq)==3 and total>=38:
            sizes[0],sizes[2]=(9,9) if seq[0]=='w' else (10,11)
        if len(seq)>=4:
            sizes[-2:]=[6,10]
        if total<=22 and len(seq)==3:
            sizes[0]=sizes[2]=6
        if len(seq)==2 and v==0:
            sizes[1]=min(7,total//2)
        if idx==len(groups)-1 and len(seq)==3:
            sizes[0],sizes[2]=5,8
        sizes[v]=int(total)-sum(sizes)+sizes[v]
        if sizes[v]<3:
            raise ValueError('Insufficient space for sung cluster')
        if seq[v]=='ah' and idx in short:
            over[len(phones)+v]=('ah','ax')
            seq[v]='ax'
        phones.extend(seq);counts.extend(sizes)
    return dict(lyrics=' '.join(words),notes=notes,mood='tender'),spans,(phones,counts),over


def sung_clusters(root,z,lines,rows,parts,voice,diction,model,encoder,refs):
    import torch
    from singing_score import review_export,recognize
    from singing_extra_vowel import detect
    windows=list(cluster_windows(lines,rows,diction.dictionary))[:2]
    if not windows:
        return 0
    sr=voice.sample_rate
    guard(root)
    shift=min(4,min(n for *_,group in windows for n,_ in group)-52)
    if shift<0:
        return 0
    line,spans,timing,over=context_score(windows,diction.dictionary,shift)
    chosen=0
    for seed in (52,47,42,43,46,45):
        delta=0. if seed%2==0 else -.45
        guard(root)
        symbols,counts=timing
        if not delta:
            symbols=[over[k][0] if k in over else p for k,p in enumerate(symbols)]
        audio=sing(z,line,diction.dictionary,english=True,merge=False,
                   articulation=(symbols,counts),phone_overrides=over if delta else None,seed=seed)
        audio*=min(.92/max(abs(audio)),.1/np.std(audio))
        g=resample_poly(audio,16000,RATE).astype('float32')
        torch.manual_seed(42)
        rendered=voice.render(np.pad(g,(3200,3200)),shift+delta,voice.settings('gentle'))[8000:]
        for i,a,b,ms,length in spans:
            row=rows[i]
            if row['chiaki']['mode']!='original':
                continue
            original=parts[2*i]
            offset=sum(t for _,t in lines[i][1][:a])*40
            end=offset+length*40
            piece=rendered[ms*40:(ms+length)*40].copy()
            if len(piece)!=end-offset or not np.isfinite(piece).all() or np.std(piece)<.003:
                continue
            piece*=min(.91/max(abs(piece)),np.std(original[offset:end])/np.std(piece))
            if a==0:
                # Cut carrier leakage only inside the quiet onset closure.
                energy=np.std(piece[:2000].reshape(5,400),axis=1)
                if energy[3]<.04:
                    piece[:1600]=0
            # After a stop closure keep the burst, not the next carrier vowel.
            from singing_score import pronunciation
            target=next(words for index,_,_,words,_ in windows if index==i)
            if pronunciation(target[1],diction.dictionary)[-1] in ('P','T','K'):
                energy=np.std(piece[-6000:].reshape(15,400),axis=1)
                for f in range(3,12):
                    if max(energy[f-3:f])<.012 and energy[f]>.015:
                        cut=len(piece)-6000+(f+1)*400
                        piece[cut:cut+600]*=np.cos(np.linspace(0,np.pi/2,600))**2
                        piece[cut+600:]=0
                        break
            fade=np.sin(np.linspace(0,np.pi/2,360))**2
            piece[:360]*=fade
            piece[-360:]*=fade[::-1]
            y=original.copy()
            y[offset:end]=piece
            stream=io.BytesIO()
            sf.write(stream,y,sr,format='WAV',subtype='PCM_16')
            stream.seek(0)
            test=copy.deepcopy(row)
            words,ok,_=review_export(stream,sr,[lines[i]],[y],[test],diction,model)
            unclear=set(test['uncertainSyllables'])
            if not ok or not safe(row,test) or all(j in unclear for j in range(a+1,b+1)):
                print('Cluster review',i+1,seed,words,test['uncertainSyllables'],flush=True)
                continue
            x=resample_poly(y,2,5).astype('float32')
            embedding=encoder(x)
            sim=float(np.mean(refs@embedding))
            old=float(np.mean(refs@encoder(resample_poly(original,2,5).astype('float32'))))
            if not sim>=max(.60,old-.01,float(embedding@encoder(g))+.05):
                continue
            heard=recognize(model,x)
            if list(detect(lines[i],test,diction.dictionary,heard,heard)):
                continue
            row['chiaki']=dict(mode='sung-cluster',syllables=list(range(a+1,b+1)),
                               similarity=round(sim,4),pitchAdjustment=delta,seed=seed)
            parts[2*i]=y
            chosen+=1
            print('CHiAKi sung cluster',i+1,row['chiaki'],flush=True)
        if chosen==len(spans):
            break
    return chosen

def phrase_trials(line):
    low=min(n for n,_ in line[1])
    for seed,shift,scale in ((52,4,1.),(47,7,1.15),(42,2,.85)):
        yield seed,max(0,min(shift,low-52)),scale


def glide_dictionary(line,dictionary):
    """Keep the rounded offglide when AW runs into another vowel."""
    import re
    from singing_score import pronunciation
    from singing_phones import IDS,VOWELS
    words=re.findall("[a-z]+(?:'[a-z]+)?",line[0].lower())
    changed={}
    for word,following in zip(words,words[1:]):
        phones=pronunciation(word,dictionary)
        onset=pronunciation(following,dictionary)
        if (phones and phones[-1]=='AW' and onset and IDS.get(onset[0]) in VOWELS
                and words.count(word)==1):
            changed[word]=(*phones,'W')
    return {**dictionary,**changed} if changed else None


def phrase_plan(line,dictionary,shift,scale=1.,*,linked=False):
    """Place consonants around sustained nuclei, retaining exact note boundaries."""
    import re
    from singing_score import pronunciation
    from singing_phones import IDS,VOWELS
    from svs_pilot import english_groups,allocate
    text,notes,_,mood=line
    words=re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
    room=12000-sum(t for _,t in notes)
    pickup=room>=320 and pronunciation(words[0],dictionary)[0] in ('K','T','P','G','D','B')
    release=room-320*pickup>=260 and pronunciation(words[-1],dictionary)[-1] in ('P','T','K')
    offset=320 if pickup else 0
    padded=([[max(50+shift,notes[0][0]-2),offset]] if pickup else [])+notes+([[notes[-1][0],260]] if release else [])
    lyrics=('a ' if pickup else '')+text+(' a' if release else '')
    seq=[group for w in re.findall("[a-z]+(?:'[a-z]+)?",lyrics.lower())
         for group in english_groups(pronunciation(w,dictionary),False)]
    frames=np.diff(np.rint(np.cumsum([0]+[t for _,t in padded])*RATE/512000)).astype(int)
    phones=[];counts=[]
    for group,total in zip(seq,frames):
        symbols=[s.split('/')[-1] for s in group]
        v=next(j for j,p in enumerate(symbols) if IDS.get(p.upper()) in VOWELS)
        sizes=[round(scale*(10 if p in ('s','sh','ch','f','z') else
                           8 if p in ('m','n','ng','w','r','k','p') else 6)) for p in symbols]
        sizes[v]=0
        if linked:
            # Reserve the glide, rhotic tail and consonant releases before the sustain.
            onset={'n':7,'w':10,'s':11,'t':5}
            coda={'w':12,'r':13,'n':10,'z':8,'d':4,'s':7}
            for j,p in enumerate(symbols):
                if j<v:
                    sizes[j]=onset.get(p,sizes[j])
                elif j>v:
                    sizes[j]=coda.get(p,sizes[j])
                    if p=='t':
                        sizes[j]=4 if j+1<len(symbols) else min(8,round(total*.27))
                    if p=='r' and j+1<len(symbols):
                        sizes[j]=10
        if sum(sizes)>total*.64:
            budget=int(total*.60)
            if len(symbols)>1:
                short=allocate([s for j,s in enumerate(sizes) if j!=v],budget).tolist()
                sizes=short[:v]+[0]+short[v:]
        sizes[v]=int(total)-sum(sizes)
        phones.extend(symbols)
        counts.extend(sizes)
    return dict(lyrics=lyrics,notes=[[n-shift,t] for n,t in padded],mood=mood),offset,(phones,counts)


def vowel_pitch_hook(notes,targets,offset,ratio):
    """Adjust the encoder's register cue only. Decoder F0 is unchanged."""
    import torch
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    def hook(net,args,result):
        p=args[0]
        # One second of RVC padding plus the 200 ms score lead-in.
        t=(torch.arange(p.size(1),device=p.device)*160-19200)/16000-offset/1000
        weight=torch.zeros_like(t)
        for j in targets:
            depth=torch.minimum(t-edges[j]-.070,edges[j+1]-.065-t)
            weight=torch.maximum(weight,(depth/.065).clamp(0,1))
        adjusted=net.forward(torch.where(p>1,(p*ratio).round().clamp(1,255).long(),p))
        return torch.lerp(result,adjusted,weight[None,:,None].to(result))
    return hook


def central_overrides(timing,notes,offset,targets,symbol):
    """Locate the intended AH by time, accounting for the optional pickup."""
    phones,counts=timing
    centers=(np.cumsum(counts)-np.asarray(counts)/2)*512000/RATE-offset
    indices=np.searchsorted(np.cumsum([0]+[ms for _,ms in notes]),centers,side='right')-1
    return {i:('ah',symbol) for i,(p,j) in enumerate(zip(phones,indices))
            if p=='ah' and j in targets and 0<=j<len(notes)}


def extend_release(score,timing):
    """Sing through a final /ts/ into a throwaway vowel, retaining note duration."""
    from singing_phones import IDS,VOWELS
    phones,counts=timing
    total=sum(ms for _,ms in score['notes'])
    if total>11720 or phones[-2:]!=['t','s']:
        return False
    v=next((i for i in reversed(range(len(phones))) if IDS.get(phones[i].upper()) in VOWELS),None)
    if v is None or counts[v]<10:
        return False
    counts[v]-=3
    counts[-2]+=1
    counts[-1]+=2
    phones.append('ah')
    counts.append(round((total+280)*RATE/512000)-sum(counts))
    score['lyrics']+=' a'
    score['notes'].append([score['notes'][-1][0],280])
    return True


def separate_word_timing(score,timing,dictionary):
    """Borrow up to four vowel frames for each internal word boundary."""
    import re
    from singing_score import pronunciation
    from singing_phones import IDS,VOWELS
    phones,counts=map(list,timing)
    cursor=0
    for word in re.findall("[a-z]+(?:'[a-z]+)?",score['lyrics'].lower())[:-1]:
        sounds=pronunciation(word,dictionary)
        vowel=next(i for i,p in enumerate(sounds) if IDS.get(p) in VOWELS)
        size=min(4,counts[cursor+vowel]-3)
        if size<1:
            raise ValueError('Too little space for a word boundary')
        counts[cursor+vowel]-=size
        cursor+=len(sounds)
        phones.insert(cursor,'SP')
        counts.insert(cursor,size)
        cursor+=1
    return phones,counts


def refrain_words(text):
    import re
    return tuple(re.findall("[a-z]+(?:'[a-z]+)?",text.casefold()))


def reprise_plan(lines,index,profile=None):
    """Choose a melodic accent for a returning lyric, including changed melodies."""
    text,notes,_,mood=lines[index]
    from singing_composer import feeling
    from singing_identity import IMAGES
    words=refrain_words(text)
    previous=[i for i,row in enumerate(lines[:index]) if refrain_words(row[0])==words]
    visits=len(previous)
    if not visits or len(notes)<2:
        return
    profile=profile or {}
    # Interpret the intervening verse relative to the returning lyric.
    context=lines[previous[-1]+1:index]
    def cues(tokens,terms):
        return any(w in terms and (i==0 or tokens[i-1] not in ('not','never','no'))
                   for i,w in enumerate(tokens))
    change=0.
    cycle=False
    for distance,row in enumerate(reversed(context)):
        tokens=refrain_words(row[0])
        loss=cues(tokens,{'ends','ending','ended','gone','leave','left','apart','goodbye'})
        renewal=cues(tokens,{'starts','start','begins','again','return','back','found','stay'})
        cycle=cycle or (loss and renewal)
        change+=(np.clip(feeling(row[0]),-2,2)+renewal-loss)*.65**distance
    shared=cues(words,{'we','our','us','together','both'})
    if text.rstrip().endswith('?'):
        intent='question'
    elif change<0 or feeling(text)<0:
        intent='reassurance' if shared else 'longing'
    elif change>0 or feeling(text)>0:
        intent='relief'
    elif context and shared:
        intent='reunion' if cycle and index==len(lines)-1 else 'reassurance'
    else:
        intent='return'
    gentle=profile.get('sound')=='gentle' or profile.get('avoidSound')=='clear'
    clear=profile.get('sound')=='clear' or profile.get('avoidSound')=='gentle'
    taste=int(clear)-int(gentle)
    familiar=bool(set(words).intersection(IMAGES.get(profile.get('imagery'),'').split()))
    pitch,ms=np.array(notes,float).T
    centers=(np.cumsum(ms)-ms/2)/ms.sum()
    bright=mood in ('bright','joyful','excited','bold')
    aim=(.52 if bright else .64)+.08*(1-visits%2)
    aim+=dict(question=.19,reassurance=.08,longing=.11,relief=-.12,reunion=-.06).get(intent,0.)
    aim+=.045*(profile.get('rhythm')=='lilting')-.03*taste
    weight=ms*np.exp2((pitch-pitch.max())/5)*np.exp(-((centers-aim)/.24)**2)
    peak=float(np.clip(centers[weight.argmax()],.25,.75))
    energy=dict(question=.02,reassurance=-.17,longing=-.22,relief=.08,reunion=-.08).get(intent,0.)
    strength=np.clip((.85 if bright else .6)+energy+.09*taste+.03*familiar,.32,1.)
    release=dict(question=.65,reassurance=-.45,longing=-.7,relief=.25,reunion=-.32).get(intent,0.)
    return dict(visit=visits+1,peak=round(peak,2),strength=round(float(strength),2),
                mood=mood,intent=intent,release=release,preference=taste,
                familiarImage=familiar,contextLines=len(context))


def directed_delivery(lines,index,diction,profile,reading):
    plan=reprise_plan(lines,index,profile)
    if not reading:
        return plan
    from singing_story import DELIVERY,focus_position
    text,notes,_,mood=lines[index]
    direction=reading['lines'][index]
    intensity,release=DELIVERY[direction['emotion']]
    j=focus_position(text,direction,diction)
    durations=[ms for _,ms in notes]
    center=(sum(durations[:j])+.5*durations[j])/sum(durations)
    if plan is None:
        taste={'gentle':-1,'clear':1}.get((profile or {}).get('sound'),0)
        plan=dict(visit=1,peak=.5,strength=.65+.09*taste,preference=taste,mood=mood)
    return dict(plan,intent=direction['emotion'],focus=direction['focus'],
                peak=round(.8*center+.2*plan['peak'],3),release=release,
                strength=round(float(np.clip(plan['strength']+intensity,.32,1)),2))


def vary_reprise(root,z,lines,index,y,row,settings,voice,diction,model,encoder,refs,profile=None,reading=None):
    plan=directed_delivery(lines,index,diction,profile,reading)
    if not plan or row.get('uncertainSyllables'):
        return y,row
    line=lines[index]
    protected,eligible=reprise_notes(line,row)
    if len(eligible)<2:
        return y,row
    best=None
    for strength in (plan['strength'],round(plan['strength']*.53,2)):
        guard(root)
        delivery=dict(plan,strength=strength,continuousVoice=True)
        linked=row['chiaki'].get('linkedGlide',False)
        dictionary=glide_dictionary(line,diction.dictionary) if linked else diction.dictionary
        alt,guide=sing_phrase(z,line,dictionary,voice,*settings,linked=linked,
                              expression=1.,continuous=1.,reprise=delivery)
        take=continuous_take(line,y,row,alt,guide,delivery,diction,model,encoder,refs)
        if not take and best is None:
            take=reprise_take(line,y,row,alt,guide,delivery,diction,model,encoder,refs)
        if take:
            rank=(take[1]['chiaki']['reprise'].get('coverage',0),
                  take[1]['chiaki']['similarity']-.012*abs(strength-plan['strength']))
            if best is None or rank>best[0]:
                best=rank,take
    return best[1] if best else (y,row)


def reprise_notes(line,row):
    from singing_score import liked_notes
    notes=line[1]
    protected=set(liked_notes(row))|{j-1 for j in row['chiaki'].get('restoredCenters',[])}
    protected.update(j-1 for j in row.get('linkedVowels',[]))
    protected.update(j-1 for j in row['chiaki'].get('lineDynamics',{}).get('protected',[]))
    for key in ('nasalTransition','extraVowelRepair'):
        if key in row:
            protected.add(row[key]['syllable']-1)
    eligible={j for j,(_,ms) in enumerate(notes) if ms>=380 and j not in protected}
    return protected,eligible


def continuous_take(line,y,row,alt,guide,plan,diction,model,encoder,refs):
    """Keep the continuous take across note boundaries, restoring verified diction locally."""
    from singing_score import keep_natural,liked_notes
    protected,_=reprise_notes(line,row)
    notes=line[1]
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    liked=set(liked_notes(row))
    if not np.isfinite(alt).all() or np.max(abs(alt))>=.99:
        return
    options=[(liked,0.)]
    if protected-liked:
        options.extend([(protected,.075),(protected,0.)])
    if row['chiaki'].get('linkedGlide'):
        options.extend([(protected|{0},0.),(protected|{len(notes)-1},0.)])
        for margin in (.05,.11,.15):
            options.extend([(protected|{0},margin),(protected|{0,len(notes)-1},margin)])
    for preserve,margin in options:
        trial=alt.astype(float)
        duration=0.
        for j in sorted(preserve-liked):
            a,b=edges[j:j+2]
            trim=min(margin,(b-a)*.2)
            if trim:
                trial=linked_core(trial,y,40000,a,b,trim,trim)
                duration+=b-a-2*trim
        exact=liked if margin else preserve
        trial=keep_natural(y,trial,40000,notes,exact)
        duration+=sum(notes[j][1]/1000 for j in exact)
        if duration>=.7*edges[-1]:
            continue
        accepted=audition_centers(line,y,row,trial,set(),[guide],diction,model,encoder,refs)
        if accepted:
            trial,check=accepted
            check['chiaki']['reprise']=dict(plan,stage='continuous',coverage=round(1-duration/edges[-1],3),
                protected=sorted(j+1 for j in preserve),margin=margin)
            return trial,check


def reprise_take(line,y,row,alt,guide,plan,diction,model,encoder,refs):
    edges=np.cumsum([0]+[ms for _,ms in line[1]])/1000
    protected,eligible=reprise_notes(line,row)
    if len(eligible)<2:
        return
    t=np.arange(len(y))/40000
    u=t/edges[-1]
    db=plan['strength']*(2.3*np.exp(-((u-plan['peak'])/.205)**2)-.55-.75*u+plan.get('release',0)*u)
    for j in protected:
        a,b=edges[j:j+2]
        db*=np.sin(np.pi*.5*np.clip(np.maximum(a-t,t-b)/.08,0,1))**2
    options=[(.12,.12,eligible),(.15,.09,eligible),(.17,.14,eligible)]
    if row['chiaki'].get('linkedGlide') and len(eligible)>2:
        # Audition the phrase without replacing the opening glide or final cluster.
        options.extend((.14,.14,eligible-{skip}) for skip in (min(eligible),max(eligible)))
        options.append((.18,.18,eligible))
    for lead,tail,centers in options:
        trial=y.copy()
        for j in sorted(centers):
            trial=linked_core(trial,alt,40000,*edges[j:j+2],lead,tail)
        trial*=10**(db/20)
        if not np.isfinite(trial).all() or np.max(abs(trial))>=.99:
            continue
        accepted=audition_centers(line,y,row,trial,set(),[guide],diction,model,encoder,refs)
        if accepted:
            trial,check=accepted
            check['chiaki']['reprise']=dict(plan,lead=lead,tail=tail,
                sungCenters=sorted(j+1 for j in centers),protected=sorted(j+1 for j in protected))
            return trial,check


def rhotic_motion(lines,index):
    """Let a returning line settle later, guided by mood, note length and descent."""
    text,notes,_,mood=lines[index]
    visits=sum(prev[0].casefold()==text.casefold() for prev in lines[:index])
    descent=notes[-2][0]-notes[-1][0] if len(notes)>1 else 0
    energy={'bright':1,'warm':0,'tender':-1}.get(mood,0)
    length=np.clip((notes[-1][1]-800)/200,-1,1)
    shift=.010*np.tanh(visits*2)-.006*energy+.002*length
    center=.36+shift+.001*min(6,max(-6,descent))
    duration=.14-.016*min(1,visits)-.006*energy+.004*length
    return dict(onset=round(float(center-duration/2),3),duration=round(float(duration),3),
                ease=.25 if visits else .35,visit=visits+1)


def rhotic_features(x,kernel,cap=6,motion=None):
    """Shape hidden channels before Mousey projects them to audio."""
    from scipy.signal import stft,istft
    from scipy.ndimage import gaussian_filter1d
    width,amp,onset,delay=120,.95,.30,.12
    f,t,h=stft(x,40000,nperseg=1600,noverlap=1400)
    f=f[:,None]
    weights=np.fft.rfft(kernel[:,::-1],1600)
    energy=abs(np.einsum('cf,cft->ft',weights,h))
    from svs_pilot import rhotic_curve
    remaining=rhotic_curve(t,motion)
    def peak(center,w):
        return np.exp(-.5*((f-center)/w)**2)
    envelope=gaussian_filter1d(energy,5,axis=0)
    target=(peak(730+130*remaining,170)+.32*peak(1750+240*remaining,120)
            +amp*peak(2150+900*remaining,width)+.2*peak(3600,220)+.025)
    ratio=target*envelope[:40].max(axis=0)/(envelope+1e-6)
    fade=np.clip(np.minimum(t-.07,x.shape[-1]/40000-.027-t)/.065,0,1)
    weight=fade*np.clip((3500-f)/500,0,1)
    gain=np.clip(ratio,.08,cap)**(weight*1.15)
    gain*=np.sqrt((energy**2).sum(axis=0)/(((energy*gain)**2).sum(axis=0)+1e-10))
    result=istft(h*gain.astype('float32'),40000,nperseg=1600,noverlap=1400)[1][:,:x.shape[-1]]
    seconds=np.arange(x.shape[-1])/40000
    end=min(onset+delay+.14,x.shape[-1]/40000-.06)
    blend=np.sin(np.pi/2*np.clip(np.minimum(seconds-(onset-.09),end-seconds)/.065,0,1))**2
    return (x+blend*(result-x)).astype('float32')


def rhotic_hook(start,size,cap,motion=None):
    def control(module,args):
        import torch
        x=args[0]
        if x.shape[0]!=1 or start<0 or start+size>x.shape[-1]:
            raise ValueError('Unexpected decoder timing')
        region=slice(start,start+size)
        adjusted=rhotic_features(x[0,:,region].detach().cpu().numpy(),
                                 module.weight[0].detach().cpu().numpy(),cap,motion)
        result=x.clone()
        result[0,:,region]=torch.as_tensor(adjusted,device=x.device,dtype=x.dtype)
        return (result,)+args[1:]
    return control


def delivery_hook(start,notes,plan):
    """Carry the breath arc through the decoder, leaving attacks and releases clear."""
    def control(module,args):
        import torch
        import torch.nn.functional as F
        x=args[0]
        size=sum(ms for _,ms in notes)*40
        if start<0 or start+size>x.shape[-1]:
            raise ValueError('Unexpected phrase timing')
        region=x[...,start:start+size]
        u=torch.arange(size,device=x.device,dtype=x.dtype)/size
        crest=torch.exp(-((u-plan['peak'])/.23)**2)
        window=torch.sin(torch.pi/2*torch.clamp(torch.minimum(u,1-u)*18,0,1))**2
        drive=plan['strength']*window*(crest-.45+plan['release']*u)
        softness=window*(.18-.09*plan['release'])-.09*drive
        edges=np.cumsum([0]+[ms for _,ms in notes])*40
        for a,b in zip(edges,edges[1:]):
            t=torch.arange(b-a,device=x.device,dtype=x.dtype)
            softness[a:b]*=torch.clamp(torch.minimum(t-1600,b-a-t-800)/1800,0,1)
        smooth=F.avg_pool1d(region,7,1,3)
        out=x.clone()
        out[...,start:start+size]=(region+softness*(smooth-region))*(1+.15*drive)
        return (out,)+args[1:]
    return control


def sing_phrase(z,line,dictionary,voice,seed,shift,scale,strength=0.,pitch_targets=(),
                central_targets=(),symbol='ax',pitch_ratio=.90,expression=0.,continuous=0.,linked=False,
                release=False,separate=False,rhotic_cap=None,rhotic_motion=None,reprise=None):
    import torch
    score,offset,timing=phrase_plan(line,dictionary,shift,scale,linked=linked)
    if release and not extend_release(score,timing):
        raise ValueError('No room for release')
    if separate:
        timing=separate_word_timing(score,timing,dictionary)
    overrides=central_overrides(timing,line[1],offset,central_targets,symbol) if central_targets else {}
    for i,(_,phone) in overrides.items():
        timing[0][i]=phone
    start=offset+sum(ms for _,ms in line[1][:-1])
    guide=sing(z,score,dictionary,english=True,merge=False,articulation=timing,seed=seed,
               rhotic_start=start/1000 if rhotic_cap else None,rhotic_motion=rhotic_motion,reprise=reprise,
               vowel_strength=strength,phone_overrides=overrides,expression=expression,separate=separate,
               contour=(line[1],line[3],offset,continuous) if continuous else None)
    guide*=min(.92/max(abs(guide)),.1/np.std(guide))
    g=resample_poly(guide,16000,RATE).astype('float32')
    with torch.random.fork_rng(devices=[]):
        torch.manual_seed(42)
        handle=None
        resonance=None
        delivery=None
        try:
            if reprise and reprise.get('continuousVoice'):
                delivery=voice.net.dec.conv_post.register_forward_pre_hook(
                    delivery_hook(voice.pipeline.t_pad_tgt+8000+offset*40,line[1],reprise))
            if rhotic_cap:
                position=voice.pipeline.t_pad_tgt+8000+start*40
                resonance=voice.net.dec.conv_post.register_forward_pre_hook(
                    rhotic_hook(position,min(900,line[1][-1][1])*40,rhotic_cap,rhotic_motion))
            if pitch_targets:
                handle=voice.net.enc_p.emb_pitch.register_forward_hook(
                    vowel_pitch_hook(line[1],pitch_targets,offset,pitch_ratio))
            rendered=voice.render(np.pad(g,(3200,3200)),shift,voice.settings('gentle'))
        finally:
            if delivery is not None:
                delivery.remove()
            if resonance is not None:
                resonance.remove()
            if handle is not None:
                handle.remove()
    n=sum(t for _,t in line[1])
    y=rendered[8000+offset*40:8000+(offset+n)*40].copy()
    if len(y)!=n*40 or not np.isfinite(y).all() or np.std(y)<.003:
        raise ValueError('Invalid sung phrase')
    if separate:
        # Internal vowel donor only. Its boundaries are never exported.
        y*=min(.92/max(abs(y)),.12/np.std(y))
        return y,g[offset*16:(offset+n)*16]
    if offset:
        y[:1200]*=np.linspace(0,1,1200)**3
    fade=np.sin(np.linspace(0,np.pi/2,480))**2
    y[:480]*=fade
    y[-480:]*=fade[::-1]
    y*=min(.92/max(abs(y)),.12/np.std(y))
    return y,g[offset*16:(offset+n)*16]


def resonance_map(root,y,line,model,*,extended=False):
    """Fit a smooth, bounded EQ to this performance only. Never change model weights."""
    import torch
    import torch.nn.functional as F
    edges=np.cumsum([0]+[ms for _,ms in line[1]])/1000
    if not .25<=edges[-1]<=6 or model.training:
        return []
    choices=[]
    with torch.inference_mode(False),torch.enable_grad():
        x=torch.tensor(resample_poly(y,2,5),dtype=torch.float32)
        win=torch.hann_window(640)
        h=torch.stft(x,640,80,window=win,return_complex=True)
        # One gain per 250 Hz and roughly 80 ms. No phase, pitch or timing edits.
        params=torch.zeros(1,1,25,round(len(x)/1280),requires_grad=True)
        opt=torch.optim.Adam([params],lr=.20 if extended else .13)
        limit=20 if extended else 12
        threshold=.85 if extended else .7
        mask=torch.ones_like(params)
        for step in range(limit+1):
            guard(root)
            opt.zero_grad()
            db=9*torch.tanh(params)*mask
            gain=F.interpolate(db,size=(241,h.shape[1]),mode='bilinear',align_corners=True)[0,0]
            wave=torch.istft(h*torch.exp(F.pad(gain,(0,0,0,80))*.115129),640,80,
                             window=win,length=len(x))
            logits=model(((wave-wave.mean())/wave.std().clamp_min(1e-5))[None]).logits[0]
            prob=logits.log_softmax(-1)
            costs=[]
            scores=[]
            for j,v in enumerate(line[2]):
                center=edges[j]+.43*(edges[j+1]-edges[j])
                a=round(max(edges[j],center-.16)*50)
                b=round(min(edges[j+1],center+.16)*50)
                best=prob[a:b,v].max()
                scores.append(float(best.detach().exp()))
                costs.append(torch.relu(-.16-best))
            if step==0:
                t=np.linspace(0,edges[-1],params.shape[-1])
                windows=[np.clip(np.minimum(t-a,b-t)/.08,0,1) if s<threshold else np.zeros_like(t)
                         for s,a,b in zip(scores,edges,edges[1:])]
                mask=torch.tensor(np.maximum.reduce(windows),dtype=torch.float32)
            if min(scores)>(.5 if extended else .44) or step==limit:
                if step:
                    choices.append(db.detach().numpy()[0,0])
                if min(scores)>.62 or len(choices)>=2 or step==limit:
                    break
            loss=sum(costs)+.02*db.square().mean()+.006*torch.diff(db,dim=2).square().mean()
            params.grad,=torch.autograd.grad(loss,params)
            opt.step()
    return choices


def apply_resonance(y,db):
    """Apply one continuous gain surface to the full 40 kHz line."""
    import torch
    if not np.isfinite(db).all() or np.max(abs(db))>9:
        raise ValueError('Invalid resonance controls')
    if not db.any() or not np.any(y):
        return y.copy()
    x=torch.tensor(y,dtype=torch.float32)
    win=torch.hann_window(1600)
    h=torch.stft(x,1600,200,window=win,return_complex=True)
    gain=torch.nn.functional.interpolate(torch.tensor(db)[None,None],size=(241,h.shape[1]),
                                         mode='bilinear',align_corners=True)[0,0]
    h[:241]*=torch.exp(gain*.115129)
    x=torch.istft(h,1600,200,window=win,length=len(x)).numpy()
    return x*min(.92/max(abs(x)),.12/np.std(x))


def stop_envelope(y,line,dictionary):
    """Reduce voicing just before /t ð/ transitions without moving any samples."""
    _,offset,(phones,counts)=phrase_plan(line,dictionary,0)
    boundaries=(np.cumsum(counts)*512/RATE-offset/1000)
    edges=np.cumsum([ms for _,ms in line[1]])/1000
    trial=None
    for j in range(len(phones)-1):
        if phones[j:j+2]!=['t','dh']:
            continue
        k=int(np.argmin(abs(edges-boundaries[j])))
        if abs(edges[k]-boundaries[j])>.025 or line[1][k][1]<350:
            continue
        if trial is None:
            trial=y.astype(float)
        t=np.arange(len(y))/40000-edges[k]
        trial*=1-.98*np.sin(np.pi/2*np.clip(np.minimum(t+.09,-.015-t)/.014,0,1))**2
    return trial


def uninterrupted_line(root,z,lines,i,voice,diction,model,encoder,refs,profile,reading):
    """Keep each occurrence's own direction even when its first take fails."""
    plan=directed_delivery(lines,i,diction,profile,reading)
    if not plan:
        plan=dict(peak=.5,strength=.6,release=0.,intent=lines[i][3])
    repeated=any(k!=i and refrain_words(other[0])==refrain_words(lines[i][0])
                 for k,other in enumerate(lines))
    for scale in ((1.,.53,.8) if repeated else (1.,)):
        delivery=dict(plan,strength=round(plan['strength']*scale,2))
        take=uninterrupted_take(root,z,lines,i,voice,diction,model,encoder,refs,delivery)
        if take:
            return take


def synthesize_line(root,z,lines,i,voice,diction,plan):
    from singing_phones import IDS
    line=lines[i]
    text,notes,goals,mood=line
    linked=glide_dictionary(line,diction.dictionary)
    dic=linked or diction.dictionary
    seed,shift,scale=next(iter(phrase_trials(line)))
    release=bool(linked and phrase_plan(line,dic,shift,linked=True)[2][0][-2:]==['t','s'])
    if release:
        seed=47
    rhotic=goals[-1]==IDS['ER'] and notes[-1][1]>=600
    strength=.35 if rhotic else -.18 if IDS['UW'] in goals else 0.
    motion=rhotic_motion(lines,i) if rhotic else None
    if motion:
        # Leave room for the natural release of the final sustained vowel.
        motion=dict(motion,onset=round(motion['onset']-.006,3),
                    duration=round(motion['duration']-.010,3))
    guard(root)
    y,g=sing_phrase(z,line,dic,voice,seed,shift,scale,linked=bool(linked),
                    expression=1.,continuous=1.,reprise=dict(plan,continuousVoice=True),
                    release=release,strength=strength,rhotic_cap=6 if rhotic else None,
                    rhotic_motion=motion)
    return y,g,dic,seed,shift,rhotic,motion


def uninterrupted_take(root,z,lines,i,voice,diction,model,encoder,refs,plan):
    """Audition complete performances. No source, donor samples or edited syllables."""
    from singing_score import review_export,texture_review,recognize
    from singing_extra_vowel import detect
    from singing_phones import IDS
    line=lines[i]
    text,notes,goals,mood=line
    y,g,dic,seed,shift,rhotic,motion=synthesize_line(root,z,lines,i,voice,diction,plan)
    anchor=encoder(g)
    def variants():
        yield y,0.,False
        closure=stop_envelope(y,line,dic)
        extended=plan['intent'] in ('resolve','joy') and rhotic
        for db in resonance_map(root,y,line,model,extended=extended):
            trial=apply_resonance(y,db)
            if closure is not None:
                closed=stop_envelope(trial,line,dic)
                yield closed,float(np.max(abs(db))),True
            yield trial,float(np.max(abs(db))),False
    for trial,depth,closure in variants():
        guard(root)
        if not np.isfinite(trial).all() or max(abs(trial))>=1:
            continue
        buf=io.BytesIO()
        sf.write(buf,trial,40000,format='WAV',subtype='PCM_16')
        pcm=sf.read(io.BytesIO(buf.getvalue()),dtype='float32')[0]
        x=resample_poly(pcm,2,5)
        v=encoder(x)
        sim=float(np.mean(refs@v))
        leak=float(v@anchor)
        if not sim>=max(.60,leak+.05) or texture_review(pcm,40000,notes,range(len(notes))):
            continue
        row=dict(lyrics=text,matched=0,syllables=len(notes),selected='gentle',
                 chiaki=dict(mode='uninterrupted',seed=seed,registerShift=shift,similarity=sim,
                             guideSimilarity=leak,textureFlags=[],delivery=plan,
                             resonanceDb=depth,stopClosure=closure,directionLine=i+1,
                             rhoticMotion=motion))
        buf.seek(0)
        _,ok,left=review_export(buf,40000,[line],[pcm],[row],diction,model)
        if not ok or left:
            continue
        if not list(detect(line,row,diction.dictionary,recognize(model,x),
                           recognize(model,np.pad(x,(160,0))))):
            return pcm,row


def render_phrases(root,folder,lines,voice,diction,model,encoder,refs,profile=None,reading=None,
                   uninterrupted=False):
    """Strict preview. No speech seeds, fallback takes, or imported vocal audio."""
    from singing_score import review_export,texture_review,recognize
    from singing_extra_vowel import detect
    sr=voice.sample_rate
    if sr!=40000:
        raise ValueError('Expected the 40 kHz Mousey v2 voice')
    parts=[]
    rows=[]
    def encode(parts):
        buf=io.BytesIO()
        sf.write(buf,np.concatenate(parts),sr,format='WAV',subtype='PCM_16')
        buf.seek(0)
        return buf
    with bank(root) as z:
        for i,line in enumerate(lines):
            text,notes,_,_=line
            if uninterrupted:
                take=uninterrupted_line(root,z,lines,i,voice,diction,model,encoder,refs,profile,reading)
                if take is None:
                    raise ValueError(f'Uninterrupted phrase {i+1} failed review. No vowel replacements used.')
                if parts:
                    parts.append(np.zeros(round(.24*sr)))
                parts.append(take[0])
                rows.append(take[1])
                print('Uninterrupted',i+1,take[1]['chiaki'],flush=True)
                continue
            best=None
            linked_dict=glide_dictionary(line,diction.dictionary)
            plans=list(phrase_trials(line))
            attempts=[(False,p) for p in plans]
            if linked_dict:
                attempts.insert(0,(True,plans[0]))
            for linked,(seed,shift,scale) in attempts:
                guard(root)
                if linked:
                    y,guide=sing_phrase(z,line,linked_dict,voice,seed,shift,scale,
                                        linked=True,expression=1.,continuous=1.)
                else:
                    y,guide=sing_phrase(z,line,diction.dictionary,voice,seed,shift,scale)
                buf=encode([y])
                y=sf.read(io.BytesIO(buf.getvalue()))[0]
                a=resample_poly(y,2,5).astype('float32')
                embedding=encoder(a)
                sim=float(np.mean(refs@embedding))
                leak=float(embedding@encoder(guide))
                if not sim>=max(.60,leak+.05):
                    continue
                row=dict(lyrics=text,matched=0,syllables=len(notes),selected='gentle',
                         chiaki=dict(mode='sung-phrase',seed=seed,registerShift=shift,
                                     consonantScale=scale,similarity=sim,guideSimilarity=leak))
                _,ok,uncertain=review_export(buf,sr,[line],[y],[row],diction,model)
                if not ok:
                    continue
                heard=recognize(model,a)
                if list(detect(line,row,diction.dictionary,heard,heard)):
                    continue
                flags=texture_review(y,sr,notes,range(len(notes)))
                row['chiaki']['textureFlags']=sorted(j+1 for j in flags)
                if linked:
                    row['chiaki'].update(linkedGlide=True,lineDynamics=dict(stage='synthesis',mood=line[3]))
                rank=(uncertain,len(flags),-sim)
                if best is None or rank<best[0]:
                    best=rank,y,row
                if linked and notes[-1][1]>=450 and phrase_plan(
                        line,linked_dict,shift,scale,linked=True)[2][0][-2:]==['t','s']:
                    best=audition_release(root,z,line,linked_dict,voice,diction,model,encoder,refs,best)
                if not flags and (not uncertain or linked):
                    break
            if best is None:
                raise ValueError(f'No fully sung take passed lyric and voice checks for phrase {i+1}.')
            if parts:
                parts.append(np.zeros(round(.24*sr)))
            _,y,row=best
            meta=row['chiaki']
            settings=(meta['seed'],meta['registerShift'],meta['consonantScale'])
            if meta.get('linkedGlide'):
                y,row=linked_vowels(root,z,line,y,row,settings,voice,diction,model,encoder,refs)
            else:
                y,row=retry_vowels(root,z,line,y,row,settings,voice,diction,model,encoder,refs,rhotic_motion(lines,i))
            if reading or not meta.get('linkedGlide'):
                y,row=vary_reprise(root,z,lines,i,y,row,settings,voice,diction,model,encoder,refs,profile,reading)
            parts.append(y)
            rows.append(row)
            print('Fully sung',i+1,row['chiaki'],row.get('vowelRetryDetails'),flush=True)
    guard(root)
    buf=encode(parts)
    transcript,ok,uncertain=review_export(buf,sr,lines,parts,rows,diction,model)
    if not ok or (uninterrupted and uncertain):
        raise ValueError('Combined fully sung phrases failed the lyric check.')
    folder.mkdir(parents=True,exist_ok=True)
    path=folder/'Mana-score.wav'
    with path.open('xb') as f:
        f.write(buf.getvalue())
    verified=not uncertain and not any(r['chiaki']['textureFlags'] for r in rows)
    return dict(vocal=str(path),mix='',seconds=sum(map(len,parts))/sr,voiceProfile=voice.profile,
                scoreReview=rows,transcript=transcript,wordsMatched=True,exportVerified=verified,
                wholeSong=True,extractor='lyrics-and-notes',deliveryStrength=0.,
                singingReview=f'Mousey v2 · Fully sung · {uncertain} uncertain syllables · {CREDIT}')


def audition_release(root,z,line,dictionary,voice,diction,model,encoder,refs,best):
    from singing_score import review_export,recognize,texture_review
    from singing_extra_vowel import detect
    guard(root)
    _,y,row=best
    sr=voice.sample_rate
    shift=min(6,min(n for n,_ in line[1])-52)
    if shift<0:
        return best
    try:
        alt,guide=sing_phrase(z,line,dictionary,voice,47,shift,1.,linked=True,
                              expression=1.,continuous=1.,release=True)
    except ValueError:
        return best
    n=round(.21*sr)
    w=np.sin(np.pi/2*np.clip(np.arange(n)/(.03*sr),0,1))**2
    trial=y.copy()
    trial[-n:]+=w*(alt[-n:]-trial[-n:])
    buf=io.BytesIO()
    sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
    trial=sf.read(io.BytesIO(buf.getvalue()))[0]
    x=resample_poly(trial,16000,sr).astype('float32')
    v=encoder(x)
    sim=float(np.mean(refs@v))
    leak=max(row['chiaki']['guideSimilarity'],float(v@encoder(guide)))
    if not sim>=max(.60,row['chiaki']['similarity']-.01,leak+.05):
        return best
    flags=texture_review(trial,sr,line[1],range(len(line[1])))
    if not {i+1 for i in flags}<=set(row['chiaki']['textureFlags']):
        return best
    check=copy.deepcopy(row)
    buf.seek(0)
    _,exact,uncertain=review_export(buf,sr,[line],[trial],[check],diction,model)
    if not exact or not safe(row,check):
        return best
    from singing_phones import IDS
    heard=recognize(model,x)
    if not any(m.label==IDS['S'] and m.confidence>=.35 and m.frame/50>len(y)/sr-.15 for m in heard):
        return best
    if list(detect(line,check,diction.dictionary,heard,heard)):
        return best
    check['chiaki'].update(similarity=sim,guideSimilarity=leak,releaseMs=210,
                           textureFlags=sorted(i+1 for i in flags))
    return (uncertain,len(flags),-sim),trial,check


def linked_core(y,alt,sr,start,end,lead,tail,mix=1.):
    """Keep boundary consonants and crossfade within the scored note."""
    idx=np.arange(round((start+lead)*sr),round((end-tail)*sr))
    if len(idx)<.06*sr:
        return y
    w=np.sin(np.pi/2*np.clip(np.minimum(idx-idx[0],idx[-1]-idx)/(.02*sr),0,1))**2
    trial=y.copy()
    trial[idx]+=mix*w*(alt[idx]-trial[idx])
    return trial


def repeat_vowel(y,sr,notes,edges,j,k):
    """Match the pitch of a short repeated vowel without moving either attack."""
    delta=notes[j][0]-notes[k][0]
    if abs(delta)>2 or not 220<=notes[j][1]<=420:
        return y
    rate=2**(delta/12)
    if (notes[j][1]-80)*rate+20>notes[k][1]-30:
        return y
    samples=np.arange(len(y))
    pos=(samples-round(edges[j]*sr))*rate+round((edges[k]+.02)*sr)
    return linked_core(y,np.interp(pos,samples,y),sr,edges[j],edges[j+1],.02,.08)


def linked_vowels(root,z,line,y,row,settings,voice,diction,model,encoder,refs):
    from singing_score import recognize,vowel_hits,texture_review,review_export,liked_notes
    from singing_phones import IDS
    from singing_extra_vowel import detect
    _,notes,goals,_=line
    sr=voice.sample_rate
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    pending={j-1 for j in row['uncertainSyllables']}-set(liked_notes(row))
    targets=[j for j in sorted(pending) if goals[j]==IDS['EH'] and notes[j][1]>=380]
    if not targets:
        return y,row
    guard(root)
    try:
        alt,guide=sing_phrase(z,line,diction.dictionary,voice,*settings,
                              separate=True,expression=1.,continuous=1.)
    except ValueError:
        return y,row
    alt=np.floor(alt.astype(float)*32768)/32768
    anchor=encoder(guide)
    def accept(j,trial):
        guard(root)
        if trial is y or not np.isfinite(trial).all() or max(abs(trial))>=.99:
            return y,row
        buf=io.BytesIO()
        sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
        trial=sf.read(io.BytesIO(buf.getvalue()))[0]
        before,x=[resample_poly(a,16000,sr).astype('float32') for a in (y,trial)]
        heard=recognize(model,x)
        required=vowel_hits(recognize(model,before),goals,beats,edges)|{j}
        if not required<=vowel_hits(heard,goals,beats,edges):
            return y,row
        from singing_phones import VOWELS
        nuclei=[m.label for m in heard if edges[j]<=m.frame/50<edges[j+1]
                and m.confidence>=.35 and m.label in VOWELS]
        if nuclei!=[goals[j]]:
            return y,row
        v=encoder(x)
        sim=float(np.mean(refs@v))
        leak=max(row['chiaki']['guideSimilarity'],float(v@anchor))
        if not (sim>=max(.60,row['chiaki']['similarity']-.01,leak+.05) and float(v@encoder(before))>=.98):
            return y,row
        flags=texture_review(trial,sr,notes,range(len(notes)))
        if not {k+1 for k in flags}<=set(row['chiaki']['textureFlags']):
            return y,row
        buf.seek(0)
        check=copy.deepcopy(row)
        _,exact,_=review_export(buf,sr,[line],[trial],[check],diction,model)
        if not exact or not safe(row,check) or j+1 in check['uncertainSyllables']:
            return y,row
        if list(detect(line,check,diction.dictionary,heard,heard)):
            return y,row
        check['chiaki'].update(similarity=sim,guideSimilarity=leak,textureFlags=sorted(k+1 for k in flags))
        check.setdefault('linkedVowels',[]).append(j+1)
        return trial,check
    for j in targets:
        y,row=accept(j,linked_core(y,alt,sr,edges[j],edges[j+1],.07,.22))
    import re
    from singing_score import pronunciation
    from svs_pilot import english_groups
    groups=[g for word in re.findall("[a-z]+(?:'[a-z]+)?",line[0].lower())
            for g in english_groups(pronunciation(word,diction.dictionary),False)]
    if len(groups)==len(notes):
        for j in sorted(pending):
            if goals[j]!=IDS['IH'] or j+1 not in row['uncertainSyllables']:
                continue
            for k in sorted(range(len(notes)),key=lambda i:abs(notes[j][0]-notes[i][0])):
                if groups[k]!=groups[j] or k+1 in row['uncertainSyllables']:
                    continue
                y,row=accept(j,repeat_vowel(y,sr,notes,edges,j,k))
                break
    return y,row


def vowel_core(original,alternate,edges,index,sr,*,central=False,attack=.14):
    """Retain both note boundaries and ease into the alternate voiced center."""
    out=original.copy()
    start,stop=edges[index:index+2]
    lead,tail,mix=(.08,.10,.70) if central else (attack,.15,1.)
    t=np.arange(round((start+lead)*sr),round((stop-tail)*sr))
    if len(t)<round(.08*sr):
        return out
    weight=np.sin(np.pi/2*np.clip(np.minimum(t-t[0],t[-1]-t)/(.0275*sr),0,1))**2
    out[t]+=mix*weight*(alternate[t]-out[t])
    return out


def lip_closure(heard,start,end):
    from singing_phones import IDS
    sounds=[m for m in heard if start<=m.frame/50<end and m.confidence>=.35]
    if any(m.label in (IDS['NG'],IDS['N']) for m in sounds):
        return None
    return next((m for m in sounds if m.label==IDS['M'] and m.confidence>=.90
                 and start+.28<=m.frame/50 and .015<=end-m.frame/50<=.15),None)


def soften_closure(y,sr,center):
    """Ease upper harmonics down into a recorded M, preserving its fundamental."""
    from scipy.signal import butter,sosfiltfilt
    t=np.arange(len(y))/sr-center
    w=np.sin(np.pi/2*np.clip(np.minimum((t+.17)/.125,(.045-t)/.08),0,1))**2
    low=sosfiltfilt(butter(4,520,fs=sr,output='sos'),y)
    trial=y+.75*w*(low*1.22-y)
    def drop(x):
        block=round(sr*.01)
        a=round(center*sr)-20*block
        levels=np.std(x[a:a+21*block].reshape(-1,block),axis=1)
        return float(max(-np.diff(levels)))
    if max(abs(trial))>=1 or drop(y)<.025 or drop(trial)>.75*drop(y):
        return y
    return trial


def central_nucleus(y,sr,start,closure):
    """Rebalance an open AH before the existing 170 ms lip transition."""
    from scipy.signal import butter,sosfiltfilt
    t=np.arange(len(y))/sr
    left=start+.032
    right=closure-.17
    if right-left<.16:
        return y
    w=np.sin(np.pi/2*np.clip(np.minimum((t-left)/.075,(right-t)/.04),0,1))**2
    def band(a,b):
        return sosfiltfilt(butter(4,[a,b],fs=sr,btype='bandpass',output='sos'),y)
    # Reduce the open vowel's strong middle resonances. Keep harmonic phases.
    alt=y+.35*band(565,860)-1.08*band(1240,1550)-.65*band(905,1190)+.55*band(1610,1990)
    energy=np.linalg.norm(alt*w)
    if energy<1e-6:
        return y
    alt*=np.linalg.norm(y*w)/energy
    trial=y+w*(alt-y)
    if not np.isfinite(trial).all() or np.max(abs(trial))>=.99:
        return y
    active=w>0
    trial[active]=np.floor(trial[active]*32768)/32768
    return trial


def check_nucleus(sounds,start,end):
    from singing_phones import IDS,VOWELS
    m=lip_closure(sounds,start,end)
    if m is None:
        return False
    vowels=[s.label for s in sounds if start<=s.frame/50<end and s.confidence>=.35
            and s.label in VOWELS]
    return vowels==[IDS['AH']] and any(s.label==IDS['AH'] and s.confidence>=.35
        and start<=s.frame/50<m.frame/50 for s in sounds)


def nasal_retry(root,line,y,row,voice,diction,model,encoder,refs):
    import re
    from singing_score import (pronunciation,liked_notes,recognize,review_export,
                               texture_review,vowel_hits)
    from singing_extra_vowel import detect
    from svs_pilot import english_groups
    text,notes,goals,_=line
    groups=[]
    for word in re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
        phones=pronunciation(word,diction.dictionary)
        if not phones:
            return y,row
        groups.extend(english_groups(phones,False))
    if len(groups)!=len(notes):
        return y,row
    sr=voice.sample_rate
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    for j in sorted({i-1 for i in row['uncertainSyllables']}-set(liked_notes(row))):
        if groups[j][-2:]!=['en/ah','en/m'] or notes[j][1]<400:
            continue
        guard(root)
        start,end=edges[j:j+2]
        before=resample_poly(y,16000,sr).astype('float32')
        heard=recognize(model,before)
        m=lip_closure(heard,start,end)
        if m is None or end-m.frame/50<.045:
            continue
        trial=soften_closure(y,sr,m.frame/50)
        if trial is y:
            continue
        buf=io.BytesIO()
        sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
        trial=sf.read(io.BytesIO(buf.getvalue()))[0]
        x=resample_poly(trial,16000,sr).astype('float32')
        sounds=recognize(model,x)
        final=lip_closure(sounds,start,end)
        if final is None or final.confidence<m.confidence-.02:
            continue
        if not vowel_hits(heard,goals,beats,edges)<=vowel_hits(sounds,goals,beats,edges):
            continue
        check=copy.deepcopy(row)
        buf.seek(0)
        _,exact,_=review_export(buf,sr,[line],[trial],[check],diction,model)
        if not exact or not safe(row,check) or list(detect(line,check,diction.dictionary,sounds,sounds)):
            continue
        prior,flags=[texture_review(a,sr,notes,range(len(notes))) for a in (y,trial)]
        if any(v[k]>prior.get(i,{}).get(k,0)+.025 for i,v in flags.items() for k in ('ring','rigid')):
            continue
        old,new=encoder(before),encoder(x)
        sim=float(np.mean(refs@new))
        if not (sim>=max(.60,float(np.mean(refs@old))-.01) and float(old@new)>=.98):
            continue
        check.setdefault('chiaki',{}).update(similarity=sim,textureFlags=sorted(i+1 for i in flags))
        check['nasalTransition']=dict(syllable=j+1,closure='M',confidence=float(final.confidence))
        from singing_phones import IDS
        if j+1 not in check['uncertainSyllables'] or not any(
                s.label==IDS['AA'] and s.confidence>=.35 and start<=s.frame/50<end for s in sounds):
            return trial,check
        guard(root)
        corrected=central_nucleus(trial,sr,start,m.frame/50)
        if corrected is trial:
            return trial,check
        audio=resample_poly(corrected,16000,sr).astype('float32')
        first=recognize(model,audio)
        if not check_nucleus(first,start,end):
            return trial,check
        second=recognize(model,np.pad(audio,(160,0)))
        if not check_nucleus(second,start+.01,end+.01):
            return trial,check
        if not vowel_hits(sounds,goals,beats,edges)<=vowel_hits(first,goals,beats,edges):
            return trial,check
        embedding=encoder(audio)
        similarity=float(np.mean(refs@embedding))
        if not (similarity>=max(.60,sim-.01) and float(new@embedding)>=.98):
            return trial,check
        texture=texture_review(corrected,sr,notes,range(len(notes)))
        if any(v[k]>flags.get(i,{}).get(k,0)+.025 for i,v in texture.items() for k in ('ring','rigid')):
            return trial,check
        buf=io.BytesIO()
        sf.write(buf,corrected,sr,format='WAV',subtype='PCM_16')
        buf.seek(0)
        updated=copy.deepcopy(check)
        _,exact,_=review_export(buf,sr,[line],[corrected],[updated],diction,model)
        if (exact and safe(check,updated) and j+1 not in updated['uncertainSyllables']
                and not list(detect(line,updated,diction.dictionary,first,first))):
            updated['chiaki'].update(similarity=similarity,textureFlags=sorted(i+1 for i in texture))
            updated['nasalTransition'].update(vowel='AH',confidence=float(lip_closure(first,start,end).confidence))
            return corrected,updated
        return trial,check
    return y,row


def soften_ring(y,sr,edges,targets,depth):
    """Taper upper harmonics and pressure within flagged vowel cores."""
    from scipy.signal import butter,sosfiltfilt
    band=sosfiltfilt(butter(3,[2700,4800],fs=sr,btype='bandpass',output='sos'),y)
    trial=y.copy()
    for j in targets:
        start,end=edges[j:j+2]
        i=np.arange(round(sr*start),round(sr*end))
        u=(i/sr-start)/(end-start)
        w=np.sin(np.pi/2*np.clip(np.minimum((u-.13)/.12,(.8-u)/.12),0,1))**2
        trial[i]=(y[i]-w*depth*band[i])*(1+.08*w*np.sin(2*np.pi*(u-.12)))
    return trial


def ring_retry(root,line,y,row,voice,diction,model,encoder,refs):
    from singing_score import (texture_review,texture_improved,liked_notes,review_export,
                               recognize,vowel_hits)
    from singing_extra_vowel import detect
    _,notes,goals,_=line
    protected=set(liked_notes(row))
    nasal=row.get('nasalTransition',{})
    protected.add(nasal.get('syllable',0)-1)
    if all(i in protected for i in range(len(notes))):
        return y,row
    sr=voice.sample_rate
    before=texture_review(y,sr,notes,range(len(notes)))
    targets={j for j,v in before.items() if v['ring']>.18}-protected
    if not targets:
        return y,row
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    original=resample_poly(y,16000,sr).astype('float32')
    hits=vowel_hits(recognize(model,original),goals,beats,edges)
    old=encoder(original)
    for depth in (.35,.25):
        guard(root)
        trial=soften_ring(y,sr,edges,targets,depth)
        if not np.isfinite(trial).all() or max(abs(trial))>=.99:
            continue
        buf=io.BytesIO()
        sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
        trial=sf.read(io.BytesIO(buf.getvalue()))[0]
        measured=set()
        flags=texture_review(trial,sr,notes,range(len(notes)),measured)
        if not texture_improved(before,flags,measured):
            continue
        x=resample_poly(trial,16000,sr).astype('float32')
        first=recognize(model,x)
        if not hits<=vowel_hits(first,goals,beats,edges):
            continue
        second=recognize(model,np.pad(x,(160,0)))
        if nasal.get('vowel')=='AH':
            j=nasal['syllable']-1
            a,b=edges[j:j+2]
            if not check_nucleus(first,a,b) or not check_nucleus(second,a+.01,b+.01):
                continue
        v=encoder(x)
        sim=float(np.mean(refs@v))
        if not (sim>=max(.60,float(np.mean(refs@old))-.01) and float(old@v)>=.98):
            continue
        check=copy.deepcopy(row)
        buf.seek(0)
        _,exact,_=review_export(buf,sr,[line],[trial],[check],diction,model)
        if not exact or not safe(row,check) or list(detect(line,check,diction.dictionary,first,second)):
            continue
        check.setdefault('chiaki',{}).update(similarity=sim,textureFlags=sorted(i+1 for i in flags))
        check['ringRepair']=dict(syllables=sorted(i+1 for i in targets),depth=depth)
        return trial,check
    return y,row


def expressive_notes(notes,row):
    from singing_score import liked_notes
    blocked=set(liked_notes(row))
    for key in ('nasalTransition','extraVowelRepair'):
        blocked.add(row.get(key,{}).get('syllable',0)-1)
    for key in ('vowelRetryDetails','priorVowelRetry'):
        blocked.update(i-1 for i in row.get(key,{}).get('syllables',[]))
    blocked.update(i-1 for i in row.get('uncertainSyllables',[]))
    eligible={i for i,(_,ms) in enumerate(notes) if ms>=440}-blocked
    # Limit the extra take to a pair of accents, prioritizing previously rigid notes.
    focus={i-1 for i in row.get('ringRepair',{}).get('syllables',[])}
    focus.update(m['syllable']-1 for m in row.get('textureReview',{}).get('listener',[])
                 if m['issue']=='robotic')
    return sorted(focus&eligible)[:2] or sorted(eligible,key=lambda i:-notes[i][1])[:2]


def expressive_retry(root,z,line,y,row,settings,voice,diction,model,encoder,refs):
    """Audition newly synthesized accents against the already verified take."""
    from singing_score import recognize,vowel_hits,texture_review,review_export
    from singing_extra_vowel import detect
    _,notes,goals,_=line
    targets=expressive_notes(notes,row)
    if not targets:
        return y,row
    guard(root)
    sr=voice.sample_rate
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    try:
        alt,guide=sing_phrase(z,line,diction.dictionary,voice,*settings,expression=1.)
    except ValueError:
        return y,row
    repair=row.get('ringRepair',{})
    damp=[j for j in targets if j+1 in repair.get('syllables',[])]
    trial=y
    for j in targets:
        trial=vowel_core(trial,alt,edges,j,sr,attack=.12 if j in damp else .14)
    if damp:
        trial=soften_ring(trial,sr,edges,damp,repair['depth'])
    if not np.isfinite(trial).all() or np.max(abs(trial))>=.99:
        return y,row
    buf=io.BytesIO()
    sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
    trial=sf.read(io.BytesIO(buf.getvalue()))[0]
    measured=set()
    marks={m['syllable']-1:m['issue'] for m in row.get('textureReview',{}).get('listener',[])}
    for j in damp:
        marks.setdefault(j,'robotic')
    flags=texture_review(trial,sr,notes,range(len(notes)),measured,listener=marks)
    if any(i in flags or (i in marks and i not in measured) for i in targets):
        return y,row
    before,x=[resample_poly(a,16000,sr).astype('float32') for a in (y,trial)]
    first=recognize(model,x)
    beats=edges[:-1]+.43*np.diff(edges)
    if not vowel_hits(recognize(model,before),goals,beats,edges)<=vowel_hits(first,goals,beats,edges):
        return y,row
    second=recognize(model,np.pad(x,(160,0)))
    nasal=row.get('nasalTransition',{})
    if nasal.get('vowel')=='AH':
        j=nasal['syllable']-1
        a,b=edges[j:j+2]
        if not check_nucleus(first,a,b) or not check_nucleus(second,a+.01,b+.01):
            return y,row
    old,new=encoder(before),encoder(x)
    sim=float(np.mean(refs@new))
    leak=float(new@encoder(guide))
    if not (sim>=max(.60,float(np.mean(refs@old))-.01,leak+.05) and float(old@new)>=.98):
        return y,row
    check=copy.deepcopy(row)
    buf.seek(0)
    _,exact,_=review_export(buf,sr,[line],[trial],[check],diction,model)
    if not exact or not safe(row,check) or list(detect(line,check,diction.dictionary,first,second)):
        return y,row
    check.setdefault('chiaki',{}).update(similarity=sim,guideSimilarity=leak,
        textureFlags=sorted(i+1 for i in flags),expressiveSyllables=[j+1 for j in targets])
    return trial,check


def line_dynamics(notes,mood,t):
    """One continuous dB contour. Place its crest near a sustained melodic accent."""
    pitches,durations=np.asarray(notes,dtype=float).T
    centers=(durations.cumsum()-.55*durations)/durations.sum()
    bright=mood in ('bright','joyful','excited','bold')
    weight=(durations/durations.max())*np.exp2((pitches-pitches.max())/5)
    aim=.49 if bright else .64
    weight*=np.exp(-((centers-aim)/.24)**2)
    peak=np.clip(np.average(centers,weights=weight),.32,.76)
    u=np.where(t<peak,t/peak,(1-t)/(1-peak))
    rise=np.sin(np.pi*.5*np.clip(u,0,1))**2
    span=4.2 if bright else 3.2
    return span*(rise-.47)-(.7 if bright else 1.2)*np.maximum(0,2*t-1)**2


def shape_line(y,sr,notes,mood,protected,amount):
    from scipy.signal import butter,sosfiltfilt
    t=np.arange(len(y))/sr
    db=line_dynamics(notes,mood,t/(len(y)/sr))*amount
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    for j in protected:
        a,b=edges[j:j+2]
        distance=np.maximum(a-t,t-b)
        db*=np.sin(np.pi*.5*np.clip(distance/.11,0,1))**2
    # A little more presence at the crest, less as the voice relaxes.
    presence=sosfiltfilt(butter(2,[1200,3600],fs=sr,btype='bandpass',output='sos'),y)
    return (y+.024*db*presence)*10**(db/20)


def sung_centers(y,alternate,sr,edges,protected,repair):
    """Keep verified attacks and releases around the new continuous performance."""
    trial=y.copy()
    changed=[]
    for j,(start,end) in enumerate(zip(edges,edges[1:])):
        if j in protected or end-start<.32:
            continue
        idx=np.arange(round((start+.12)*sr),round((end-.12)*sr))
        weight=np.sin(np.pi/2*np.clip(np.minimum(idx-idx[0],idx[-1]-idx)/(.0275*sr),0,1))**2
        trial[idx]+=weight*(alternate[idx]-trial[idx])
        changed.append(j)
    damp=[j for j in changed if j+1 in repair.get('syllables',[])]
    if damp:
        trial=soften_ring(trial,sr,edges,damp,repair['depth'])
    return trial,changed


def phrase_dynamics(root,line,y,row,voice,diction,model,encoder,refs,*,bank_file=None,settings=None):
    """Audition the whole line together, retaining the unshaped take on failure."""
    from singing_score import liked_notes,recognize,vowel_hits,review_export,texture_review
    from singing_extra_vowel import detect
    _,notes,goals,mood=line
    protected=set(liked_notes(row))
    for key in ('vowelRetryDetails','priorVowelRetry'):
        protected.update(i-1 for i in row.get(key,{}).get('syllables',[]))
    for key in ('nasalTransition','extraVowelRepair'):
        if key in row:
            protected.add(row[key]['syllable']-1)
    if len(notes)-len(protected)<2:
        return y,row
    guard(root)
    sr=voice.sample_rate
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    marks={m['syllable']-1:m['issue'] for m in row.get('textureReview',{}).get('listener',[])}
    for i in row.get('ringRepair',{}).get('syllables',[]):
        marks.setdefault(i-1,'robotic')
    measured=set()
    prior=texture_review(y,sr,notes,range(len(notes)),measured,listener=marks)
    original=resample_poly(y,16000,sr).astype('float32')
    hits=vowel_hits(recognize(model,original),goals,beats,edges)
    old=encoder(original)
    nasal=row.get('nasalTransition',{})
    def candidates():
        if bank_file is not None and settings and sum(
                ms>=320 and j not in protected for j,(_,ms) in enumerate(notes))>=2:
            try:
                alt,guide=sing_phrase(bank_file,line,diction.dictionary,voice,*settings,
                                      expression=1.,continuous=1.)
            except ValueError:
                pass
            else:
                trial,changed=sung_centers(y,alt,sr,edges,protected,row.get('ringRepair',{}))
                if len(changed)>=2:
                    yield trial,1.,changed,encoder(guide)
        for amount in (1.,.6,.35):
            yield shape_line(y,sr,notes,mood,protected,amount),amount,[],None
    for trial,amount,changed,guide_embedding in candidates():
        guard(root)
        if not np.isfinite(trial).all() or np.max(abs(trial))>=.99:
            continue
        buf=io.BytesIO()
        sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
        trial=sf.read(io.BytesIO(buf.getvalue()))[0]
        coverage=set()
        flags=texture_review(trial,sr,notes,range(len(notes)),coverage,listener=marks)
        if not measured<=coverage or any(v[k]>prior.get(i,{}).get(k,0)+.025
                for i,v in flags.items() for k in ('ring','rigid')):
            continue
        x=resample_poly(trial,16000,sr).astype('float32')
        first=recognize(model,x)
        if not hits<=vowel_hits(first,goals,beats,edges):
            continue
        second=recognize(model,np.pad(x,(160,0)))
        if nasal.get('vowel')=='AH':
            j=nasal['syllable']-1
            a,b=edges[j:j+2]
            if not check_nucleus(first,a,b) or not check_nucleus(second,a+.01,b+.01):
                continue
        v=encoder(x)
        sim=float(np.mean(refs@v))
        if changed and sim<float(guide_embedding@v)+.05:
            continue
        if not (sim>=max(.60,float(np.mean(refs@old))-.01) and float(old@v)>=.98):
            continue
        check=copy.deepcopy(row)
        buf.seek(0)
        _,exact,_=review_export(buf,sr,[line],[trial],[check],diction,model)
        if not exact or not safe(row,check) or list(detect(line,check,diction.dictionary,first,second)):
            continue
        check.setdefault('chiaki',{}).update(similarity=sim,textureFlags=sorted(i+1 for i in flags),
            lineDynamics=dict(amount=amount,mood=mood,protected=sorted(i+1 for i in protected),
                              stage='synthesis' if changed else 'mix',sungCenters=[i+1 for i in changed]))
        if changed:
            check['chiaki']['guideSimilarity']=float(guide_embedding@v)
        return trial,check
    return y,row


def audition_centers(line,y,row,trial,targets,guides,diction,model,encoder,refs):
    """Require actual phoneme gains in the exported PCM and preserve existing hits."""
    from singing_score import recognize,vowel_hits,review_export,texture_review
    from singing_extra_vowel import detect
    _,notes,goals,_=line
    sr=40000
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    buf=io.BytesIO()
    sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
    trial=sf.read(io.BytesIO(buf.getvalue()),dtype='float32')[0]
    x=resample_poly(trial,2,5)
    first=recognize(model,x)
    hits=vowel_hits(first,goals,beats,edges)
    if not targets<=hits:
        return
    original=resample_poly(y.astype('float32'),2,5)
    if not vowel_hits(recognize(model,original),goals,beats,edges)<=hits:
        return
    flags=texture_review(trial,sr,notes,range(len(notes)))
    if not {j+1 for j in flags}<=set(row['chiaki']['textureFlags']):
        return
    v=encoder(x)
    old=encoder(original)
    sim=float(np.mean(refs@v))
    leak=max([row['chiaki']['guideSimilarity']]+[float(encoder(g)@v) for g in guides])
    if not (sim>=max(.60,leak+.05,float(np.mean(refs@old))-.01) and float(old@v)>=.98):
        return
    check=copy.deepcopy(row)
    buf.seek(0)
    _,ok,_=review_export(buf,sr,[line],[trial],[check],diction,model)
    if not ok or not safe(row,check) or any(j+1 in check['uncertainSyllables'] for j in targets):
        return
    second=recognize(model,np.pad(x,(160,0)))
    if list(detect(line,check,diction.dictionary,first,second)):
        return
    check['chiaki'].update(similarity=sim,guideSimilarity=leak,textureFlags=sorted(i+1 for i in flags),
                           restoredCenters=sorted(set(row['chiaki'].get('restoredCenters',[])) |
                                                  {j+1 for j in targets}))
    return trial.astype(float),check


def sustained_retry(root,z,line,y,row,settings,voice,diction,model,encoder,refs):
    from singing_score import liked_notes
    from singing_phones import IDS
    _,notes,goals,_=line
    pending={j-1 for j in row['uncertainSyllables']}-set(liked_notes(row))
    targets={j for j in pending if goals[j] in (IDS['EH'],IDS['ER']) and notes[j][1]>=450}
    shift=min(12,min(n for n,_ in notes)-50)
    if not targets or shift<=settings[1]:
        return y,row
    guard(root)
    alt,guide=sing_phrase(z,line,diction.dictionary,voice,settings[0],shift,settings[2])
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    for j in sorted(targets):
        for lead in (.07,.095,.12):
            trial=linked_core(y,alt,40000,*edges[j:j+2],lead,.03)
            accepted=audition_centers(line,y,row,trial,{j},[guide],diction,model,encoder,refs)
            if accepted:
                y,row=accepted
                row['chiaki']['centerRegisterShift']=shift
                break
    return y,row


def rhotic_release(y,sr,onset=.30,delay=.12,depth=1.15,*,soft=True):
    """Bring F3 toward F2 through the sustain, preserving phase and frame energy."""
    from scipy.signal import stft,istft
    from scipy.ndimage import gaussian_filter1d
    window=round(.04*sr)
    overlap=window-round(.005*sr)
    f,t,h=stft(y,sr,nperseg=window,noverlap=overlap)
    f=f[:,None]
    remaining=1-np.clip((t-onset)/delay,0,1)
    def peak(center,width):
        return np.exp(-.5*((f-center)/width)**2)
    envelope=gaussian_filter1d(abs(h),5,axis=0)
    # Limit gain in spectral valleys without widening the moving resonance.
    ceiling=6 if soft else 15
    target=(peak(730+130*remaining,170)+.32*peak(1750+240*remaining,120)
            +.95*peak(2150+900*remaining,120)+.2*peak(3600,220)+.025)
    ratio=target*envelope[:40].max(axis=0)/(envelope+1e-6)
    fade=np.clip(np.minimum(t-.07,len(y)/sr-.027-t)/.065,0,1)
    weight=fade*np.clip((3500-f)/500,0,1)
    shaped=h*np.clip(ratio,.08,ceiling)**(weight*depth)
    shaped*=np.sqrt((abs(h)**2).sum(axis=0)/((abs(shaped)**2).sum(axis=0)+1e-10))
    result=istft(shaped,sr,nperseg=window,noverlap=overlap)[1][:len(y)]
    # Keep the consonant, early vowel and natural decay from the same note.
    seconds=np.arange(len(y))/sr
    end=min(onset+delay+.14,len(y)/sr-.06)
    blend=np.sin(np.pi/2*np.clip(np.minimum(seconds-(onset-.09),end-seconds)/.065,0,1))**2
    return y+blend*(result-y)


def rhotic_retry(line,y,row,diction,model,encoder,refs):
    from singing_score import liked_notes
    from singing_phones import IDS
    _,notes,goals,_=line
    j=len(notes)-1
    if (j<0 or goals[j]!=IDS['ER'] or j+1 not in row['uncertainSyllables']
            or j in liked_notes(row) or notes[j][1]<600):
        return y,row
    size=notes[j][1]*40
    for onset,depth,soft in ((.30,1.15,True),(.30,1.15,False),(.30,1.,False),(.26,1.1,False)):
        trial=y.copy()
        trial[-size:]=rhotic_release(y[-size:],40000,onset,.12,depth,soft=soft)
        if not np.isfinite(trial).all() or np.max(abs(trial))>=1:
            continue
        accepted=audition_centers(line,y,row,trial,{j},[],diction,model,encoder,refs)
        if accepted:
            trial,check=accepted
            check['chiaki']['rhoticRelease']=dict(syllable=j+1,onset=onset,depth=depth,soft=soft)
            return trial,check
    return y,row


def reprise_options(motion):
    yield motion,6
    if motion and motion.get('visit',1)>1:
        for advance,stretch,cap in ((.012,0,5),(.006,-.01,6),(.018,.006,6)):
            yield dict(motion,onset=round(motion['onset']-advance,3),
                       duration=round(motion['duration']+stretch,3)),cap


def sung_rhotic(root,z,line,y,row,settings,voice,diction,model,encoder,refs,motion=None):
    from singing_score import liked_notes
    from singing_phones import IDS
    _,notes,goals,_=line
    j=len(notes)-1
    if (j<0 or goals[j]!=IDS['ER'] or j+1 not in row['uncertainSyllables']
            or j in liked_notes(row) or notes[j][1]<600):
        return y,row
    start=sum(ms for _,ms in notes[:-1])/1000
    end=start+notes[j][1]/1000
    best=None
    for movement,cap in reprise_options(motion):
        guard(root)
        alt,guide=sing_phrase(z,line,diction.dictionary,voice,*settings,
                              expression=1.,continuous=1.,rhotic_cap=cap,rhotic_motion=movement)
        take=grade_rhotic(line,y,row,alt,guide,start,end,diction,model,encoder,refs,movement,cap)
        if take and (best is None or take[0]>best[0]):
            best=take
        if best and best[0]>=.60:
            break
    return best[1:] if best else (y,row)


def grade_rhotic(line,y,row,alt,guide,start,end,diction,model,encoder,refs,motion,cap):
    from singing_score import recognize
    j=len(line[1])-1
    for lead,tail in ((.17,.20),(.12,.12),(.19,.18)):
        trial=linked_core(y,alt,40000,start,min(end,start+.90),lead,tail)
        if np.max(abs(trial))>=1 or not np.isfinite(trial).all():
            continue
        accepted=audition_centers(line,y,row,trial,{j},[guide],diction,model,encoder,refs)
        if accepted:
            trial,check=accepted
            x=resample_poly(trial.astype('float32'),2,5)
            def confidence(pad):
                heard=recognize(model,np.pad(x,(pad,0)))
                beat=start+.43*(end-start)
                return max((float(m.confidence) for m in heard if m.label==line[2][j]
                            and abs(m.frame/50-pad/16000-beat)<.18),default=0.)
            scores=[confidence(0),confidence(160)]
            check['chiaki']['rhoticRelease']=dict(syllable=j+1,stage='synthesis',
                guide='mel',decoder='conv_post_input',lead=lead,tail=tail,motion=motion,
                gainLimit=cap,confidence=scores)
            return min(scores),trial,check


def retry_vowels(root,z,line,y,row,settings,voice,diction,model,encoder,refs,motion=None):
    from singing_phones import IDS
    args=(settings,voice,diction,model,encoder,refs)
    y,row=_retry_pass(root,z,line,y,row,*args)
    if any(line[2][i-1]==IDS['AH'] and line[1][i-1][1]>=400 for i in row['uncertainSyllables']):
        y,row=_retry_pass(root,z,line,y,row,*args,central=True)
        y,row=nasal_retry(root,line,y,row,voice,diction,model,encoder,refs)
    y,row=ring_retry(root,line,y,row,voice,diction,model,encoder,refs)
    y,row=expressive_retry(root,z,line,y,row,*args)
    y,row=phrase_dynamics(root,line,y,row,voice,diction,model,encoder,refs,bank_file=z,settings=settings)
    y,row=sustained_retry(root,z,line,y,row,*args)
    y,row=sung_rhotic(root,z,line,y,row,*args,motion=motion)
    # Preserve the previous synthesis option if expressive movement loses clarity.
    if motion is not None and len(line[1]) in row['uncertainSyllables'] and line[2][-1]==IDS['ER']:
        y,row=sung_rhotic(root,z,line,y,row,*args)
    return rhotic_retry(line,y,row,diction,model,encoder,refs)


def _retry_pass(root,z,line,y,row,settings,voice,diction,model,encoder,refs,central=False):
    """Re-sing the phrase with adjusted vowel resonance. Only keep verified gains."""
    from singing_score import (review_export,keep_natural,liked_notes,recognize,
                               texture_review,vowel_hits)
    from singing_phones import IDS
    from singing_extra_vowel import detect
    _,notes,goals,_=line
    pending={j-1 for j in row['uncertainSyllables']}-set(liked_notes(row))
    pending={j for j in pending if notes[j][1]>=300}
    if not pending:
        return y,row
    sr=voice.sample_rate
    edges=np.cumsum([0]+[ms for _,ms in notes])/1000
    beats=edges[:-1]+.43*np.diff(edges)
    primary=-.35 if any(goals[j]==IDS['IH'] for j in pending) else .35
    def down(x):
        return resample_poly(x,16000,sr).astype('float32')
    if central:
        heard=recognize(model,down(y))
        pending={j for j in pending if goals[j]==IDS['AH'] and notes[j][1]>=400
                 and any(m.label==IDS['AA'] and m.confidence>=.35 and
                         edges[j]<=m.frame/50<edges[j+1] for m in heard)}
        if not pending:
            return y,row
    before=encoder(down(y))
    prior=texture_review(y,sr,notes,range(len(notes)))
    def options():
        if central:
            yield 'central-resonance',0.,settings,pending,sorted(pending)
            return
        seed,shift,scale=settings
        long={j for j in pending if notes[j][1]>=400}
        low=min(8,min(n for n,_ in notes)-52)
        if low>shift and any(goals[j]==IDS['UW'] for j in long):
            yield 'lower-guide',-.18,(seed,low,scale),(),[j for j in sorted(long) if goals[j]==IDS['UW']]
        if any(goals[j]==IDS['IH'] for j in long):
            cores=[j for j in sorted(long) if goals[j]==IDS['IH']]
            targets={k for j in cores for k in (j,j+1) if k in long}
            yield 'pitch-embedding',0.,settings,targets,cores
        for strength in (primary,-primary):
            yield 'resonance',strength,settings,(),[]
    for method,strength,plan,targets,cores in options():
        guard(root)
        # Counter the open vowel bias only when the converted vowel is independently verified.
        cue=dict(central_targets=targets,symbol='ae',pitch_ratio=1.2) if central else {}
        alt,guide=sing_phrase(z,line,diction.dictionary,voice,*plan,strength=strength,pitch_targets=targets,**cue)
        # Compare the PCM the listener would actually hear.
        alt=np.asarray(alt,dtype=float)
        if not central:
            alt=np.floor(alt*32768)/32768
        if cores:
            trial=y
            for j in cores:
                candidate=vowel_core(trial,alt,edges,j,sr,central=central)
                if j in vowel_hits(recognize(model,down(candidate)),goals,beats,edges):
                    trial=candidate
            recovered=set(cores)&vowel_hits(recognize(model,down(trial)),goals,beats,edges)
        else:
            recovered=pending & vowel_hits(recognize(model,down(alt)),goals,beats,edges)
        if not recovered:
            continue
        # Require consonants and lyrics to survive in the mixed phrase too.
        if not cores:
            trial=keep_natural(alt,y,sr,notes,sorted(recovered))
        buf=io.BytesIO()
        sf.write(buf,trial,sr,format='WAV',subtype='PCM_16')
        buf.seek(0)
        trial=sf.read(io.BytesIO(buf.getvalue()))[0]
        check=copy.deepcopy(row)
        _,exact,_=review_export(buf,sr,[line],[trial],[check],diction,model)
        if not exact or not safe(row,check) or len(check['uncertainSyllables'])>=len(row['uncertainSyllables']):
            continue
        flags=texture_review(trial,sr,notes,range(len(notes)))
        if any(values[k]>prior.get(j,{}).get(k,0)+.025 for j,values in flags.items()
               for k in ('ring','rigid')):
            continue
        x=down(trial)
        heard=recognize(model,x)
        if central:
            hits=vowel_hits(heard,goals,beats,edges)
            if not recovered<=hits or any(j+1 in check['uncertainSyllables'] for j in recovered):
                continue
        if list(detect(line,check,diction.dictionary,heard,heard)):
            continue
        v=encoder(x)
        sim=float(np.mean(refs@v))
        leak=float(v@encoder(guide))
        if not (sim>=max(.60,float(np.mean(refs@before))-.01,leak+.05) and float(before@v)>=.98):
            continue
        if central and 'vowelRetryDetails' in row:
            check['priorVowelRetry']=row['vowelRetryDetails']
        check['vowelRetryDetails']=dict(method=method,registerShift=plan[1],strength=strength,syllables=sorted(j+1 for j in recovered),
                                         previous=row['uncertainSyllables'])
        check.setdefault('chiaki',{}).update(similarity=sim,guideSimilarity=leak,textureFlags=sorted(j+1 for j in flags))
        return trial,check
    return y,row

