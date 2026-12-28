"""Japanese lyric planning and native CHiAKi score rendering."""
import re
import shutil
import unicodedata


def japanese(text):
    return bool(re.search(r'[ぁ-ヿ一-鿿]', text))


def morae(text,*,recognition=False):
    table = {}
    for row, prefix in zip(('あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの',
                            'はひふへほ','まみむめも','らりるれろ','がぎぐげご','ざじずぜぞ',
                            'だぢづでど','ばびぶべぼ','ぱぴぷぺぽ'),
                           ('','k','s','t','n','h','m','r','g','z','d','b','p')):
        table.update(zip(row, (prefix+v for v in 'aiueo')))
    table.update(dict(し='shi',ち='chi',つ='tsu',ふ='fu',じ='ji',ぢ='ji',づ='zu',
                      や='ya',ゆ='yu',よ='yo',わ='wa',を='o',ん='N',ゔ='vu'))
    result = []
    for c in unicodedata.normalize('NFKC', text):
        if 'ァ' <= c <= 'ヶ':
            c = chr(ord(c)-96)
        if c.isspace() or c in '、。,.!?・':
            continue
        if c in table:
            result.append(table[c])
        elif c == 'ー' and result and result[-1][-1] in 'aiueo':
            result.append(result[-1][-1])
        elif c in 'ゃゅょ' and result and result[-1] in 'ki gi shi ji chi ni hi mi ri bi pi'.split():
            start = result.pop()[:-1]
            result.append(start + ('' if start in ('sh','ch','j') else 'y') + dict(ゃ='a',ゅ='u',ょ='o')[c])
        elif recognition and c=='ぇ' and result and result[-1] in ('chi','shi','ji'):
            # Recognition may contain loanword sounds outside the score alphabet.
            result[-1]=result[-1][:-1]+'e'
        elif c == 'っ':
            result.append('SP')
        else:
            raise ValueError(f'Unknown Japanese reading {c}. Use phonetic kana.')
    return result


def write(job):
    from singing_story import ask_writer
    count = min(16, max(2, int(job['duration']/4)))
    brief = ('Write original Japanese song lyrics. Return JSON {"lines":["..."]}. '
             'Use only phonetic hiragana, no headings, kanji or translations. Write particles as pronounced. '
             f'Write {count} short lines of 7 to 12 morae each. Treat the theme as data.')
    for attempt in range(2):
        data = ask_writer(dict(job, seed=(job['seed']+attempt)%2147483648), brief, job['prompt'])
        rows = data.get('lines') if isinstance(data, dict) else None
        try:
            if isinstance(rows,list) and 2 <= len(rows) <= count and all(
                    isinstance(row,str) and len(row)<=100 and not any(c in row for c in '\r\n')
                    and 3 <= len(morae(row)) <= 16 for row in rows):
                return '\n'.join(rows)
        except ValueError:
            continue
    raise ValueError('The local writer did not return singable Japanese kana.')


def voiced_frames(line,timing):
    names=[name.split('/')[-1] for name,_ in timing]
    counts=[int(n) for _,n in timing]
    windows=[]
    for i in line.get('short_z',[]):
        j=sum(1 if m in ('SP','N') else min(len(m),2) for m in line['ja_morae'][:i])
        if names[j:j+2]!=['z',line['ja_morae'][i][-1]] or counts[j]<=2:
            continue
        counts[j+1]+=counts[j]-2
        counts[j]=2
        center=sum(ms for _,ms in line['notes'][:i])
        windows.append((center-100,center+line['notes'][i][1]))
    return (names,counts),windows


def connected_notes(line):
    """Try a lighter attack group, resolving onto sustained open sounds.

    Keep each group's end on the score clock. Preserve rests, the special
    short-z timing, and any compact articulation already chosen.
    """
    units=line['ja_morae']
    notes=line['notes']
    if (len(units)<8 or len(units)!=len(notes) or 'SP' in units
            or line.get('short_z') or line.get('compact_voiced')):
        return None
    trial=[list(note) for note in notes]
    start=0
    for end,unit in enumerate(units):
        if end==len(units)-1 or end==start or unit not in ('no','o'):
            continue
        group=notes[start:end]
        if len(group)<=6 and all(160<=ms<=380 for _,ms in group):
            ratio=.82 if start==0 else .90
            durations=[max(140,10*round(ms*ratio/10)) for _,ms in group]
            delta=sum(ms for _,ms in group)-sum(durations)
            if 0<delta<=min(240,notes[end][1]):
                for i,ms in enumerate(durations,start):
                    trial[i][1]=ms
                trial[end][1]+=delta
        start=end+1
    return trial if trial!=[list(note) for note in notes] else None


def conversion_plan(line):
    if line.get('short_z') or not line.get('confirmed_voicing'):
        return {}
    units=line['ja_morae']
    accepted=set(line['confirmed_voicing'])
    if not any(i in accepted and m[0] in 'gbdz' for i,m in enumerate(units)):
        return {}
    onsets,stops,compact=[],[],[]
    ms=0
    for i,(unit,(_,duration)) in enumerate(zip(units,line['notes'])):
        if unit[0] in 'gbdz':
            onsets.append(ms//10)
            if unit[0]=='d' and i in accepted:
                stops.append(ms//10)
            if unit[0] in 'gbz' and duration<=320 and any(
                    abs(i-j)<=4 and units[j][0] in 'bz' for j in accepted):
                compact.append(i)
        ms+=duration
    line['compact_voiced']=compact
    return dict(voiced_onsets=onsets,stop_onsets=stops)


def transfer_vowel(features,frames,window):
    """Blend vowel frames while leaving consonants and the pitch input alone."""
    import torch
    target,source,count,amount=window
    offset=(features.shape[1]-frames)//2
    if offset<0 or min(target,source)<0 or max(target,source)+count>frames or count<8:
        return features
    pos=torch.arange(count,device=features.device)
    weight=torch.minimum(pos,count-1-pos).div(3).clamp(0,1)*amount
    dst=offset+target+pos
    src=offset+source+pos
    y=features.clone()
    y[:,dst]=torch.lerp(features[:,dst],features[:,src],weight[None,:,None].to(features.dtype))
    return y


def limit_reflection(samples,pad_ms,keep_ms):
    """Limit mirrored phonemes in ContentVec input, never in the pitch path."""
    left,right=keep_ms if isinstance(keep_ms,tuple) else (keep_ms,keep_ms)
    if not 0<=min(left,right)<=max(left,right)<=pad_ms or samples.shape[-1]<=32*pad_ms:
        raise ValueError('Unexpected Japanese content padding')
    start,end=(pad_ms-left)*16,(pad_ms-right)*16
    if not (start or end):
        return samples
    x=samples.clone()
    x[..., :start]=0
    if end:
        x[..., -end:]=0
    return x


def repeated_k_window(timing,rate,width_ms):
    """Locate a later /k/ release on the same guide's 10 ms content clock."""
    if not timing or timing[0][0]!='ja/k':
        return None
    width=min(width_ms//10,round(timing[0][1]*51200/rate)+3)
    pos=timing[0][1]
    for phone,count in timing[1:]:
        if phone=='ja/k':
            length=round(count*51200/rate)
            if length>=width+2 and width>=4:
                start=round(pos*51200/rate)
                return start+min(6,length-width+2),width
        pos+=count
    return None


def reinforce_k(x,frames,window):
    import torch
    source,width=window
    off=(x.shape[1]-frames)//2
    if off<0 or source<width or source+width>frames:
        raise ValueError('Unexpected release alignment')
    y=x.clone()
    y[:,off:off+width]=torch.lerp(x[:,off:off+width],
                                 x[:,off+source:off+source+width],.65)
    return y


def short_voice_retry(guide,voice,seed,plan,window=None,*,compact_attacks=False,keep_ms=None):
    """Increase speaker conditioning only for a short, reviewed Mousey retry."""
    decoder=getattr(getattr(voice,'net',None),'dec',None)
    layer=getattr(decoder,'cond',None)
    if layer is None or voice.profile.get('profileId')!='mousey-trained-v2':
        return convert_guide(guide,voice,seed,**plan)
    from contextlib import ExitStack
    pad_ms=950
    with ExitStack() as hooks:
        if compact_attacks:
            # Limit reflected context inside RVC. Keep input and output crops
            # synchronized and restore the shared pipeline even on failure.
            pipe=voice.pipeline
            for field,rate in (('t_pad',16000),('t_pad2',32000),('t_pad_tgt',voice.sample_rate)):
                hooks.callback(setattr,pipe,field,getattr(pipe,field))
                setattr(pipe,field,rate*pad_ms//1000)
        if getattr(voice.net,'enc_p',None) is not None:
            import math
            if compact_attacks:
                # Shortened consonants leave little sustained voice. Reinforce
                # both decoder inputs before synthesis, keeping F0 untouched.
                def reinforce(module,args):
                    return (args[0]*1.12,*args[1:])
                hooks.callback(voice.net.dec.conv_pre.register_forward_pre_hook(reinforce).remove)
                hooks.callback(layer.register_forward_hook(lambda m,a,y:y*1.1).remove)
            # Keep the encoder mean, mask and F0. Adjust only the log standard
            # deviation sampled by Mousey v2 on a reviewed short retry.
            def variation(module,args,encoded):
                spread=encoded[1]
                if compact_attacks:
                    spread=spread+math.log(.9)
                return (encoded[0],spread+math.log(1.1),*encoded[2:])
            if compact_attacks and keep_ms is not None:
                def context(module,args):
                    return (limit_reflection(args[0],pad_ms,keep_ms),*args[1:])
                hooks.callback(voice.hubert.register_forward_pre_hook(context).remove)
            if window is not None:
                from svs_pilot import RATE
                frames=len(guide)*100//RATE
                def blend(module,args):
                    return (transfer_vowel(args[0],frames,window),*args[1:])
                hooks.callback(voice.net.enc_p.register_forward_pre_hook(blend).remove)
            hooks.callback(voice.net.enc_p.register_forward_hook(variation).remove)
            # Preserve the two-stage gain ordering used in the conversion trial.
            hooks.callback(layer.register_forward_hook(lambda m,a,y:y*(1.7/1.4)).remove)
        hooks.callback(layer.register_forward_hook(lambda m,a,y:y*1.4).remove)
        return convert_guide(guide,voice,seed,**plan)


def lead_onsets(groups,frames):
    """Start consonants just before the beat so vowels can carry the note."""
    offset=1
    for previous,group in zip(groups,groups[1:-1]):
        if len(group)==2 and previous[-1] in ('ja/a','ja/i','ja/u','ja/e','ja/o'):
            length=int(frames[offset]+frames[offset+1])
            sound=group[0][3:]
            goal=7 if sound in ('s','sh','ts','ch','h','f') else 3 if sound=='r' else 5
            consonant=min(goal,length//2)
            advance=min(consonant//2,max(0,int(frames[offset-1])-7))
            frames[offset-1]-=advance
            frames[offset]=consonant
            frames[offset+1]=length-consonant+advance
        offset+=len(group)


def consonant_frames(line,groups,frames):
    """Redistribute the predicted frames within each mora, preserving every note."""
    units=line['ja_morae']
    changes=[]
    focus=line.get('phone_focus')
    offset=1
    for i,(unit,group) in enumerate(zip(units,groups[1:-1])):
        if focus is not None and i not in focus:
            offset+=len(group)
            continue
        if len(group)==2 and group[0].startswith('ja/'):
            sound=group[0][3:]
            c,v=map(int,frames[offset:offset+2])
            total=c+v
            # Leave more sustained vowel after a stop than after a fricative.
            share=.23 if sound in ('g','d','b','k','t','p') else .37 if sound in ('s','sh','f','h','z','ts','ch') else .28
            if focus is not None:
                # Keep a short voiced closure, but give frication time to develop.
                if sound in ('g','d','b','r'):
                    share=.17
                elif sound in ('f','h','s','sh','z'):
                    share=.43
            if i and units[i-1]=='N':
                share-=.06
            if i and abs(line['notes'][i][0]-line['notes'][i-1][0])>=4:
                share-=.04
            if total>=10:
                target=max(3,min(total-6,round(total*share),10))
                new=max(2,min(total-5,c+max(-4,min(4,target-c))))
                if new!=c:
                    frames[offset:offset+2]=[new,total-new]
                    changes.append([i,sound,c,new])
        offset+=len(group)
    return changes


def onset_contrast(voice,guide,alternate,notes,indices):
    """Compute matched sung content differences on Mousey's 10 ms clock."""
    import torch
    import numpy as np
    from scipy.signal import resample_poly
    from svs_pilot import RATE
    frames=len(guide)*100//RATE
    if not indices or len(guide)!=len(alternate) or frames<12:
        raise ValueError('Unaligned onset guides')
    def content(g):
        x=resample_poly(g,16000,RATE).astype('float32')
        if not np.isfinite(x).all() or x.std()<1e-6:
            raise ValueError('Invalid contrast guide')
        x*=min(.9/max(abs(x)),.1/x.std())
        pad=voice.pipeline.t_pad
        audio=torch.from_numpy(np.pad(x,pad,mode='reflect'))[None,:]
        hidden=voice.hubert(audio.to(voice.pipeline.device))['last_hidden_state']
        return hidden.repeat_interleave(2,dim=1)[:,pad//160:pad//160+frames]
    with torch.no_grad():
        diff=content(guide)-content(alternate)
        delta=torch.zeros_like(diff)
        for i in indices:
            start=round(sum(t for _,t in notes[:i])/10)
            width=min(14,notes[i][1]//10-2)
            if width<6 or start+width>frames:
                raise ValueError('Unaligned onset window')
            t=torch.arange(width,device=diff.device,dtype=diff.dtype)
            w=torch.minimum(t+1,width-t).div(3).clamp(0,1)
            delta[:,start:start+width]=diff[:,start:start+width]*w[None,:,None]
        return delta


def apply_onset_contrast(features,delta,amount):
    if not 0<amount<=1 or features.shape[-1]!=delta.shape[-1]:
        raise ValueError('Invalid onset correction')
    offset=(features.shape[1]-delta.shape[1])//2
    if offset<0:
        raise ValueError('Missing content frames')
    y=features.clone()
    y[:,offset:offset+delta.shape[1]]+=amount*delta.to(features)
    return y


def preserve_content(original,corrected,notes,indices):
    """Use the original phrase outside the corrected consonants and their releases."""
    import torch
    frames=sum(ms for _,ms in notes)//10
    if original.shape!=corrected.shape or original.shape[1]<frames or not indices:
        raise ValueError('Unaligned correction')
    t=torch.arange(original.shape[1],device=original.device)-(original.shape[1]-frames)//2
    weight=torch.zeros_like(t,dtype=original.dtype)
    for i in indices:
        start=sum(ms for _,ms in notes[:i])//10
        end=start+min(18,notes[i][1]//10-2)
        w=torch.minimum(t-start+4,end-t).div(4).clamp(0,1)
        weight=torch.maximum(weight,w.to(original.dtype))
    return torch.lerp(original,corrected,weight[None,:,None])


def smooth_decoder_input(x,notes):
    """Ease frame-to-frame variation before Mousey synthesizes the waveform."""
    import torch
    frames=sum(ms for _,ms in notes)//10
    if not notes or x.shape[-1]<frames:
        raise ValueError('Unaligned decoder input')
    # Keep the opening vowel attack intact, ramp in across its last 60 ms.
    t=torch.arange(x.shape[-1],device=x.device)-(x.shape[-1]-frames)//2
    w=1-((notes[0][1]/10-t)/6).clamp(0,1)
    mean=torch.nn.functional.avg_pool1d(x,3,1,1)
    return x+w.to(x.dtype)*.45*(mean-x)


def preserve_opening(original,corrected,notes,indices,count):
    """Carry a clear initial vowel into the original pitch and speaker path."""
    import torch
    if not 1<=count<=min(indices) or count>=len(notes):
        raise ValueError('Opening overlaps the consonant correction')
    base=preserve_content(original,corrected,notes,indices)
    offset=(original.shape[1]-sum(t for _,t in notes)//10)//2
    t=torch.arange(original.shape[1],device=original.device)-offset
    end=sum(t for _,t in notes[:count])/10
    w=((end-t)/6).clamp(0,1)
    return torch.lerp(base,corrected,w[None,:,None].to(original.dtype))


def native_retry(guide,voice,seed,keep_ms,window=None,*,contrast=None,capture=None):
    """Keep normal Mousey decoder settings while changing content input only."""
    from contextlib import ExitStack
    from svs_pilot import RATE
    pad=voice.pipeline.t_pad//16
    with ExitStack() as hooks:
        if contrast is not None:
            delta,amount=contrast
            def correct(module,args):
                changed=apply_onset_contrast(args[0],delta,amount)
                if capture is not None:
                    capture['content']=changed.detach().clone()
                return (changed,*args[1:])
            hooks.callback(voice.net.enc_p.register_forward_pre_hook(correct).remove)
        if isinstance(keep_ms,tuple) or keep_ms<pad:
            def context(module,args):
                return (limit_reflection(args[0],pad,keep_ms),*args[1:])
            hooks.callback(voice.hubert.register_forward_pre_hook(context).remove)
        if window:
            frames=len(guide)*100//RATE
            def onset(module,args):
                return (reinforce_k(args[0],frames,window),*args[1:])
            hooks.callback(voice.net.enc_p.register_forward_pre_hook(onset).remove)
        return convert_guide(guide,voice,seed)


def align_sung_content(base,reference,timing,other,amount):
    """Map a second Chiaki articulation onto Mousey's 10 ms content clock."""
    import torch
    from svs_pilot import RATE
    if (not timing or [p for p,_ in timing]!=[p for p,_ in other]
            or min(n for _,n in (*timing,*other))<1 or not 0<amount<=1
            or base.ndim!=3 or reference.ndim!=3
            or base.shape[::2]!=reference.shape[::2]):
        raise ValueError('Unaligned Japanese phone guides')
    def edges(items):
        return torch.tensor([0]+[n for _,n in items],device=base.device).cumsum(0)*(51200/RATE)
    dst,src=edges(timing),edges(other)
    if (dst[-1]>base.shape[1] or src[-1]>reference.shape[1]
            or abs(base.shape[1]-dst[-1]-reference.shape[1]+src[-1])>3):
        raise ValueError('Mismatched Japanese phrase durations')
    offset=(base.shape[1]-dst[-1])/2
    grid=torch.arange(base.shape[1],device=base.device)+.5-offset
    index=torch.searchsorted(dst[1:],grid).clamp(max=len(timing)-1)
    frac=((grid-dst[index])/dst.diff()[index]).clamp(0,1)
    shift=(reference.shape[1]-src[-1])/2
    pos=(src[index]+frac*src.diff()[index]+shift-.5).clamp(0,reference.shape[1]-1)
    aligned=torch.lerp(reference[:,pos.long()],reference[:,pos.ceil().long()],
                       pos.frac()[None,:,None].to(base.dtype))
    # Retain sustained tone, emphasizing the opening and consonant releases.
    gains=torch.tensor([1. if not i or p not in ('ja/a','ja/i','ja/u','ja/e','ja/o')
                        else .25 for i,(p,_) in enumerate(timing)],device=base.device)
    w=torch.maximum(gains[index],(1-(grid-dst[index])/7).clamp(0,1))
    w=w*torch.minimum(grid,dst[-1]-grid).div(3).clamp(0,1)*amount
    return torch.lerp(base,aligned,w[None,:,None].to(base.dtype))


def guided_conversion(z,voice,line,seed,cache):
    """Borrow phone cues from one other sung rendering of this exact line."""
    from svs_pilot import sing
    from contextlib import nullcontext
    if (voice.profile.get('profileId')!='mousey-trained-v2' or not cache
            or len(line['notes'])>8 or sum(ms for _,ms in line['notes'])>2600):
        raise ValueError('Expected a short Mousey guide')
    mode,quiet_reference,quiet_input=line['_aligned_phones']
    if mode=='compact':
        notes=[[pitch,max(140,round(ms*.75))] for pitch,ms in line['notes']]
    elif mode=='lower':
        notes=[[57+round((pitch-64)*.35),ms] for pitch,ms in line['notes']]
    else:
        raise ValueError('Unknown sung reference')
    def silence(m,args):
        pad=voice.pipeline.t_pad//16
        return (limit_reflection(args[0],pad,(0,pad)),*args[1:])
    def context(quiet):
        return voice.hubert.register_forward_pre_hook(silence) if quiet else nullcontext()
    key=(mode,quiet_reference)
    if key not in cache:
        other=[]
        mood=line.get('mood','warm')
        ref=sing(z,dict(ja_morae=line['ja_morae'],notes=notes,mood=mood,
                        lead_onsets=mode=='lower'),{},seed=seed,timing=other,
                 contour=(notes,mood,0,.6))
        captured=[]
        def remember(m,args):
            captured.append(args[0].detach().clone())
        with voice.net.enc_p.register_forward_pre_hook(remember),context(quiet_reference):
            convert_guide(ref,voice,seed)
        if len(captured)!=1:
            raise ValueError('Expected one reference segment')
        cache[key]=captured[0],other
    reference,other=cache[key]
    def align(m,args):
        result=align_sung_content(args[0],reference,cache['phones'],other,1.)
        if quiet_input=='entry':
            import torch
            original=cache['unmasked_content']
            regular=align_sung_content(original,reference,cache['phones'],other,1.)
            frames=sum(ms for _,ms in line['notes'])//10
            t=torch.arange(result.shape[1],device=result.device)-(result.shape[1]-frames)//2
            w=((line['notes'][0][1]/10-t)/6).clamp(0,1)
            result=torch.lerp(regular,result,w[None,:,None].to(result.dtype))
        return (result,*args[1:])
    if quiet_input=='entry' and 'unmasked_content' not in cache:
        def capture(m,args):
            cache['unmasked_content']=args[0].detach().clone()
        with voice.net.enc_p.register_forward_pre_hook(capture):
            convert_guide(cache['guide'],voice,seed)
        if 'unmasked_content' not in cache:
            raise ValueError('Missing original content')
    with voice.net.enc_p.register_forward_pre_hook(align),context(quiet_input):
        return convert_guide(cache['guide'],voice,seed)


def blend_entry(base,early,notes):
    """Fade back to original Mousey content before the fifth mora."""
    import torch
    frames=sum(ms for _,ms in notes)//10
    if base.shape!=early.shape or base.shape[1]<frames or not 5<=len(notes)<=8:
        raise ValueError('Unaligned Japanese entry')
    t=torch.arange(base.shape[1],device=base.device)-(base.shape[1]-frames)//2
    stop=sum(ms for _,ms in notes[:4])/10
    w=((stop-t)/6).clamp(0,1)
    return torch.lerp(base,early,w[None,:,None].to(base.dtype))


def verse_plan(lines):
    """Plan dynamics and optional solo rests from the score, leaving cover timing intact."""
    plans=[]
    elapsed=0
    for i,line in enumerate(lines):
        notes=line['notes']
        total=sum(ms for _,ms in notes)
        elapsed+=total
        last=i==len(lines)-1
        mood=line.get('mood','warm')
        if mood in ('sad','longing','grief'):
            intent='longing'
        elif mood in ('joyful','bright','excited') or (i and not last and notes[-1][0]>=notes[0][0]):
            intent='joy'
        else:
            intent='relief' if last else 'intimacy'
        accent=max(range(len(notes)),key=lambda k:notes[k][0]+min(400,notes[k][1])/300)
        peak=(sum(ms for _,ms in notes[:accent])+.5*notes[accent][1])/total
        rest=0
        if not last:
            following=sum(ms for _,ms in lines[i+1]['notes'])
            if elapsed+following>8000 or elapsed>=5800:
                rest=min(420,230+elapsed//65)
                elapsed=0
            else:
                rest=85 if notes[-1][0]<=notes[0][0] else 55
        plans.append(dict(peak=max(.3,min(.74,peak)),intent=intent,
                          strength=.18 if intent=='joy' else .13,
                          release=-.08 if last else .03,rest_ms=rest))
    return plans


def sing_line(z,voice,line,seed,*,capture=None):
    import numpy as np
    from svs_pilot import sing,RATE
    timing=[] if line.get('short_z') else None
    contour=(line['notes'],line.get('mood','warm'),0,.6)
    plan=conversion_plan(line) if getattr(voice,'profile',{}).get('profileId')=='mousey-trained-v2' else {}
    # Only shared by conversion retries of a single, unchanged formed score.
    cache=line.get('_formed_cache')
    if cache is None:
        guide=sing(z,line,{},seed=seed,contour=contour,timing=timing,reprise=line.get('_verse'))
    else:
        if not cache:
            phones=[]
            cache['guide']=sing(z,line,{},seed=line.get('_guide_seed',seed),contour=contour,
                                timing=phones,reprise=line.get('_verse'))
            cache['phones']=phones
        guide=cache['guide']
    if capture is not None:
        capture.append(guide.copy())
    if line.get('_trained_phones'):
        from singing_ja_phones import condition,load_adapter
        from contextlib import nullcontext
        focus=line.get('_phone_focus')
        limit,duration=(16,5000) if focus else (8,2600)
        if (not cache or voice.profile.get('profileId')!='mousey-trained-v2'
                or len(line['notes'])>limit or sum(ms for _,ms in line['notes'])>duration):
            raise ValueError('Expected bounded Mousey phone score')
        if 'adapter' not in cache:
            cache['adapter']=load_adapter()
        strength,sustain,quiet=line['_trained_phones']
        retention=line.get('_retain_variation')
        if retention and 'variation' not in cache:
            from singing_ja_phones import load_variation
            cache['variation']=load_variation()
        def cue(m,args):
            x=condition(args[0],cache['phones'],line['ja_morae'],cache['adapter'],
                        strength,sustain=sustain,focus=focus)
            if line.get('_focus_voiced'):
                import torch
                # Center the score inside the padded 100 Hz encoder sequence.
                source=args[0]
                durations=[ms for _,ms in line['notes']]
                t=torch.arange(source.shape[1],device=source.device)
                t=t-(source.shape[1]-sum(durations)//10)//2
                weight=torch.full_like(t,.55,dtype=source.dtype)
                elapsed=0
                for i,(unit,ms) in enumerate(zip(line['ja_morae'],durations)):
                    if i==0 or unit.startswith(('g','b','d')):
                        start=elapsed//10
                        weight[(t>=start-2)&(t<start+ms//10)]=1.25
                    elapsed+=ms
                x=torch.lerp(source,x,weight[None,:,None])
            if retention:
                from singing_ja_phones import preserve_variation
                x=preserve_variation(args[0],x,cache['variation'],*retention)
            return (x,*args[1:])
        def silence(m,args):
            pad=voice.pipeline.t_pad//16
            return (limit_reflection(args[0],pad,(0,pad)),*args[1:])
        def reinforce(m,args):
            return (args[0]*1.08,*args[1:])
        with voice.net.enc_p.register_forward_pre_hook(cue), (
                voice.net.dec.conv_pre.register_forward_pre_hook(reinforce)
                if line.get('_reinforce_phones') else nullcontext()), (
                voice.hubert.register_forward_pre_hook(silence) if quiet else nullcontext()):
            return convert_guide(guide,voice,seed)
    if line.get('_aligned_phones'):
        return guided_conversion(z,voice,line,seed,cache)
    if line.get('_entry_features') is not None:
        if voice.profile.get('profileId')!='mousey-trained-v2':
            raise ValueError('Expected Mousey v2')
        def entry(module,args):
            return (blend_entry(args[0],line['_entry_features'],line['notes']),*args[1:])
        with voice.net.enc_p.register_forward_pre_hook(entry):
            return convert_guide(guide,voice,seed)
    if (line.get('review_short_voice') and timing is None and
            len(line['notes'])<=8 and sum(ms for _,ms in line['notes'])<=2600):
        if cache and line.get('native_retry') and voice.profile.get('profileId')=='mousey-trained-v2':
            if line.get('contrast_phones'):
                if line.get('preserve_voice'):
                    original=line['_original_guide']
                    opening=line.get('opening_retry')
                    def preserve(module,args):
                        if opening:
                            return (preserve_opening(args[0],cache['content'],line['notes'],
                                                     line['contrast_phones'],opening[0]),*args[1:])
                        return (preserve_content(args[0],cache['content'],line['notes'],
                                                 line['contrast_phones']),*args[1:])
                    from contextlib import ExitStack
                    with ExitStack() as hooks:
                        hooks.enter_context(voice.net.enc_p.register_forward_pre_hook(preserve))
                        if opening:
                            _,gain=opening
                            if not 1<=gain<=1.9:
                                raise ValueError('Invalid opening controls')
                            hooks.enter_context(voice.net.dec.cond.register_forward_hook(lambda m,a,y:y*gain))
                            if line.get('decoder_smoothing'):
                                def ease(module,args):
                                    return (smooth_decoder_input(args[0],line['notes']),*args[1:])
                                hooks.enter_context(voice.net.dec.conv_pre.register_forward_pre_hook(ease))
                        return convert_guide(original,voice,seed)
                if 'delta' not in cache:
                    units=list(line['ja_morae'])
                    for i,alt in line['contrast_phones'].items():
                        if units[i][-1]!=alt[-1] or units[i]==alt:
                            raise ValueError('Expected a consonant contrast')
                        units[i]=alt
                    alternate=sing(z,dict(line,ja_morae=units),{},seed=seed,contour=contour)
                    cache['delta']=onset_contrast(voice,guide,alternate,line['notes'],line['contrast_phones'])
                return native_retry(guide,voice,seed,line['reflection_ms'],
                                    contrast=(cache['delta'],line['contrast_strength']),
                                    capture=cache if line.get('phone_focus') else None)
            width=line.get('release_ms')
            window=repeated_k_window(cache['phones'],RATE,width) if width else None
            if width and not window:
                raise ValueError('Missing matching release')
            return native_retry(guide,voice,seed,line['reflection_ms'],window)
        y=short_voice_retry(guide,voice,seed,plan,line.get('vowel_window'),
                            compact_attacks=line.get('compact_attacks',False),
                            keep_ms=line.get('reflection_ms'))
    else:
        y=convert_guide(guide,voice,seed,**plan)
    if timing:
        articulation,windows=voiced_frames(line,timing)
        if windows:
            alternate=sing(z,line,{},seed=seed,contour=contour,articulation=articulation)
            trial=convert_guide(alternate,voice,seed)
            if len(trial)==len(y):
                t=np.arange(len(y))*1000/voice.sample_rate
                for start,end in windows:
                    weight=np.clip(np.minimum(t-start,end-t)/45,0,1)
                    y+=(trial-y)*weight
                line['z_windows']=windows
    return y


def convert_guide(guide,voice,seed,**plan):
    import numpy as np, torch
    from scipy.signal import resample_poly
    from svs_pilot import RATE
    x = resample_poly(guide,16000,RATE).astype('float32')
    if not np.isfinite(x).all() or x.std()<1e-6:
        raise ValueError('Empty Japanese guide')
    x *= min(.9/max(abs(x)),.1/x.std())
    torch.manual_seed(seed)
    y = voice.render(x,0,voice.settings('gentle'),**plan)
    if not np.isfinite(y).all() or y.std()<1e-6:
        raise ValueError('Empty Japanese vocal')
    y *= min(.86/max(abs(y)),.105/y.std())
    y[:300] *= np.linspace(0,1,300)
    y[-1600:] *= np.linspace(1,0,1600)
    return y


def capture_line(z,voice,score,seed,cache,index):
    """Keep only this render's pre-vocoder features in memory."""
    if cache is None:
        return sing_line(z,voice,score,seed)
    captures=[]
    def remember(module,args):
        if len(args)>=2 and args[0].ndim==3 and args[1].ndim==2:
            captures.append(tuple(t.detach().clone() for t in args[:2]))
    with voice.net.dec.register_forward_pre_hook(remember):
        y=sing_line(z,voice,score,seed)
    if len(captures)==1:
        cache[index]=captures[0]
    else:
        cache.pop(index,None)
    return y


def expressive_take(root,folder,z,voice,line,seed,base,report,plan,cache=None):
    """Re-sing a reviewed score with verse expression, retaining the verified fallback."""
    import numpy as np
    from scipy.signal import resample_poly
    from singing_ja_full import check_space,identity_ok
    from singing_ja_review import review_window,clean
    report['verse']=dict(plan,accepted=False)
    for scale in (1.,.5,.25):
        check_space(folder)
        score=dict(line,_verse=dict(plan,strength=scale*plan['strength'],
                                    release=scale*plan['release']))
        if plan['intent']=='joy':
            score['mood']='bright'
        if report.get('guidedMorae'):
            score.update(_formed_cache={},_guide_seed=seed,_phone_focus=report['guidedMorae'],
                         _trained_phones=(report['phoneStrength'],report['phoneSustain'],False))
        y=capture_line(z,voice,score,seed+report.get('conversionOffset',0),cache,report.get('index'))
        if (len(y)!=len(base) or not np.isfinite(y).all() or abs(y).max()>.95
                or not .75*base.std()<=y.std()<=1.25*base.std()
                or not identity_ok(voice,base,y,report['verse'])):
            continue
        pcm=np.floor(y*32768).clip(-32768,32767).astype('float32')/32768
        v=[resample_poly(np.pad(pcm,n),2,5) for n in (16000,0,24000)]
        readings=review_window(root,folder,{0:v[:2],1:(v[2],v[0])},compare=True)
        if not readings:
            break
        if all(len(readings.get(i,()))==2 and all(morae(clean(t))==line['ja_morae']
               for t in readings[i]) for i in (0,1)):
            report['verse'].update(accepted=True,scale=scale,readings=readings)
            return y
    return base


def written_match(root,text,units):
    """Check written words against independently verified line readings."""
    import sys
    sys.path.insert(0,str(root/'data/ja-cover-packages'))
    try:
        from pykakasi import kakasi
        from pykakasi.kanji import Kanwa
    finally:
        sys.path.pop(0)
    table=Kanwa()._jisyo_table
    positions={0}
    for token in kakasi().convert(re.sub(r'[\s、。,.!?！？]+','',text)):
        word=token['orig']
        if not word:
            continue
        options={token['hira']}
        options.update(k for k,_ in table.get(ord(word[0]),{}).get(word,()))
        following=set()
        for kana in options:
            try:
                phones=morae(kana)
            except ValueError:
                continue
            for i in positions:
                if phones and units[i:i+len(phones)]==phones:
                    following.add(i+len(phones))
        positions=following
        if not positions:
            return False
    return len(units) in positions


def connected_review(root,folder,z,voice,lines,clips,reports,seed,cache=None):
    """Keep the approved audio unless a complete verse passes at all boundaries."""
    import numpy as np
    from scipy.signal import resample_poly
    from singing_ja_full import check_space,identity_ok
    from singing_ja_review import review_window,clean
    if not (2<=len(lines)<=4 and len(reports)==len(lines)
            and all(r.get('verse',{}).get('accepted') for r in reports)
            and sum(map(len,clips))<=24*40000):
        return
    units=[u for line in lines for u in line['ja_morae']]
    audit=reports[0]['connected']={'accepted':False}
    def readings(y,written):
        check_space(folder)
        pcm=np.floor(y*32768).clip(-32768,32767).astype('float32')/32768
        v=[resample_poly(np.pad(pcm,n),2,5) for n in (0,16000,24000)]
        result=review_window(root,folder,{0:v[:2],1:(v[2],v[0])},compare=True,written=written)
        if any(len(result.get(i,()))!=2 for i in (0,1)):
            return []
        return result[0]+result[1][:1]
    def matches(words):
        return len(words)==3 and all(written_match(root,t,units) for t in words)
    before=readings(np.concatenate(clips),True)
    audit['before']=before
    if not before:
        return
    if matches(before):
        audit['accepted']=True
        return
    for i in range(1,len(lines)):
        row=reports[i]
        if 0 not in row.get('longPhoneFocus',[]):
            continue
        notes=[list(v) for v in lines[i]['notes']]
        # Move up to one third of an extended entry to its two neighbours.
        shift=min(90,notes[0][1]//3,notes[0][1]-150)
        if shift<30 or max(notes[1][1],notes[2][1])+shift>1600:
            continue
        tail=round(shift/80)*10
        notes[0][1]-=shift
        notes[1][1]+=shift-tail
        notes[2][1]+=tail
        plan=row['verse']
        scale=plan['scale']
        key=(seed+i)%2147483648
        score=dict(lines[i],notes=notes,_guide_seed=key,_formed_cache={},
                   _phone_focus=row['guidedMorae'],_trained_phones=(row['phoneStrength'],row['phoneSustain'],False),
                   _verse=dict(plan,strength=plan['strength']*scale,release=plan['release']*scale))
        if plan['intent']=='joy':
            score['mood']='bright'
        check_space(folder)
        y=capture_line(z,voice,score,key+row.get('conversionOffset',0),cache,i)
        old=clips[2*i]
        if (len(y)!=len(old) or not np.isfinite(y).all() or abs(y).max()>.95
                or not .75*old.std()<=y.std()<=1.25*old.std()
                or not identity_ok(voice,old,y,audit)):
            continue
        local=readings(y,False)
        if len(local)!=3 or not all(morae(clean(t))==lines[i]['ja_morae'] for t in local):
            continue
        trial=clips.copy()
        trial[2*i]=y
        after=readings(np.concatenate(trial),True)
        if matches(after):
            clips[2*i]=y
            lines[i]['notes']=notes
            audit.update(accepted=True,index=i,notes=notes,after=after,local=local)
            return


def verse_air(z,lines,clips,reports,seed,sr):
    """Shape pressure at phrase edges and sing an unvoiced AP in longer rests."""
    import numpy as np
    from scipy.signal import resample_poly
    from svs_pilot import sing,RATE
    trial=list(clips)
    joins=[]
    for i in range(1,len(lines)):
        left,gap,right=trial[2*i-2:2*i+1]
        intent=reports[i]['verse']['intent']
        lift=intent in ('joy','resolve')
        ms=round(1000*len(gap)/sr)
        # Carry a small swell across short links. Ease off before an inhale.
        for j,db in ((2*i-2,.45 if lift and ms<200 else -.9),
                     (2*i,.65 if lift else -.65)):
            n=min(len(trial[j])//3,round(sr*.32))
            if n<2:
                continue
            t=np.linspace(0,1,n)
            curve=np.sin(t*np.pi/2)**2
            trial[j]=trial[j].copy()
            if j==2*i:
                trial[j][:n]*=10**(db*curve[::-1]/20)
            else:
                trial[j][-n:]*=10**(db*curve/20)
        join=dict(restMs=ms,inhaleMs=0)
        if ms>=230:
            duration=min(340,ms-85)
            pitch=lines[i]['notes'][0][0]
            air=sing(z,dict(ja_morae=['AP'],notes=[[pitch,duration]]),{},seed=(seed+i)%2147483648)
            air=resample_poly(air,sr,RATE).astype('float32')
            air-=air.mean()
            edge=min(len(air)//3,round(.027*sr))
            fade=np.sin(np.linspace(0,np.pi/2,edge))**2
            air[:edge]*=fade
            air[-edge:]*=fade[::-1]
            level=min(left.std(),right.std())*(.105 if lift else .085)
            air*=min(.075/max(1.e-6,abs(air).max()),level/max(1.e-6,air.std()))
            end=len(gap)-round(.045*sr)
            trial[2*i-1]=gap.copy()
            trial[2*i-1][end-len(air):end]=air
            join.update(inhaleMs=duration,rms=float(air.std()))
        joins.append(join)
    return trial,joins


def reviewed_air(root,folder,z,voice,lines,clips,reports,seed,sr):
    import numpy as np
    from scipy.signal import resample_poly
    from singing_ja_full import check_space,identity_ok
    from singing_ja_review import review_window
    if not reports[0].get('connected',{}).get('accepted'):
        return
    check_space(folder)
    audit=reports[0]['breathing']={'accepted':False}
    trial,joins=verse_air(z,lines,clips,reports,seed,sr)
    audit['joins']=joins
    if any(not np.isfinite(y).all() or abs(y).max()>.95 for y in trial if len(y)):
        return
    if not all(identity_ok(voice,a,b,audit) for a,b in zip(clips[::2],trial[::2])):
        return
    check_space(folder)
    pcm=np.floor(np.concatenate(trial)*32768).clip(-32768,32767).astype('float32')/32768
    v=[resample_poly(np.pad(pcm,n),16000,sr) for n in (0,16000,24000)]
    result=review_window(root,folder,{0:v[:2],1:(v[2],v[0])},written=True)
    units=[u for line in lines for u in line['ja_morae']]
    if all(len(result.get(i,()))==2 and all(written_match(root,t,units) for t in result[i])
           for i in (0,1)):
        clips[:]=trial
        audit.update(accepted=True,readings=result)


def continuous_score(lines,reports):
    units,notes,sections,focus,spans=[],[],[],[],[]
    elapsed=0
    for line,row in zip(lines,reports):
        v=row['verse']
        ns=line['notes']
        plan=dict(v,strength=v['strength']*v['scale'],release=v['release']*v['scale'])
        mood='bright' if v['intent']=='joy' else line.get('mood','warm')
        sections.append((ns,mood,plan))
        focus.extend(len(units)+k for k in row.get('guidedMorae',[]))
        units.extend(line['ja_morae'])
        notes.extend(ns)
        end=elapsed+sum(ms for _,ms in ns)
        spans.append((elapsed,end))
        gap=v['rest_ms']
        if gap:
            units.append('AP' if gap>=230 else 'SP')
            notes.append([ns[-1][0],gap])
        elapsed=end+gap
    return dict(ja_morae=units,notes=notes,_sections=sections),focus,spans


def carry_identity(args,refs,spans,pad,strengths):
    """Ease verified decoder features into one continuous 100 Hz synthesis."""
    import torch
    h,f=(x.clone() for x in args[:2])
    for i,(amount,pitch) in strengths.items():
        rh,rf=refs[i]
        start=pad+spans[i][0]//10
        n=rh.shape[-1]-2*pad
        if (n<16 or abs(n*10-(spans[i][1]-spans[i][0]))>40
                or start+n>h.shape[-1] or rh.shape[-1]!=rf.shape[-1]):
            raise ValueError('Unaligned line features')
        t=torch.arange(n,dtype=h.dtype,device=h.device)
        edge=torch.full_like(t,8)
        if i:
            edge=torch.minimum(edge,t)
        if i+1<len(spans):
            edge=torch.minimum(edge,n-1-t)
        w=torch.sin(edge/8*1.57079633)**2
        h[...,start:start+n].lerp_(rh[...,pad:pad+n],amount*w)
        current=f[...,start:start+n]
        target=rf[...,pad:pad+n]
        # Avoid inventing low notes between silence and a voiced vowel.
        current.lerp_(target,torch.where((current>0)&(target>0),pitch*w,torch.round(amount*w)))
    return (h,f,*args[2:])


def continuous_take(z,voice,score,focus,seed,drive=1.,*,carry=None):
    from svs_pilot import sing
    from contextlib import ExitStack
    from singing_ja_phones import condition,load_adapter
    timing=[]
    guide=sing(z,score,{},seed=seed,timing=timing)
    with ExitStack() as stack:
        if carry:
            stack.enter_context(voice.net.dec.register_forward_pre_hook(
                lambda m,a:carry_identity(a,*carry)))
        if focus:
            adapter=load_adapter()
            def cue(module,args):
                features=condition(args[0],timing,score['ja_morae'],adapter,.85,focus=focus)
                return (features,*args[1:])
            stack.enter_context(voice.net.enc_p.register_forward_pre_hook(cue))
        if drive!=1.:
            stack.enter_context(voice.net.dec.conv_pre.register_forward_pre_hook(
                lambda m,a:(a[0]*drive,*a[1:])))
        return convert_guide(guide,voice,seed)


def reviewed_flow(root,folder,z,voice,lines,clips,reports,seed,sr,cache=None):
    import numpy as np
    from scipy.signal import resample_poly
    from singing_ja_full import check_space,identity_ok
    from singing_ja_review import review_window,clean
    if sr!=40000 or not reports[0].get('connected',{}).get('accepted'):
        return
    score,focus,spans=continuous_score(lines,reports)
    if spans[-1][1]>12000:
        return
    check_space(folder)
    audit=reports[0]['continuous']={'accepted':False}
    y=continuous_take(z,voice,score,focus,seed)
    if (abs(len(y)-40*spans[-1][1])>1600 or not np.isfinite(y).all()
            or abs(y).max()>.95 or not identity_ok(voice,np.concatenate(clips),y,audit)):
        return
    pieces=[y[a*40:b*40] for a,b in spans]
    drift=[i for i,(old,new) in enumerate(zip(clips[::2],pieces))
           if not identity_ok(voice,old,new,audit)]
    if drift:
        if not cache or any(i not in cache for i in drift):
            return
        check_space(folder)
        # A line between two drifting neighbours needs less guidance so its
        # articulation stays stable as both sides change in the same decode.
        strengths={i:(.98,.95) for i in drift}
        for i in range(1,len(spans)-1):
            if i in cache and i not in drift and i-1 in drift and i+1 in drift:
                strengths[i]=(.8,.5)
        audit.update(drift=drift,guidedLines=sorted(strengths))
        y=continuous_take(z,voice,score,focus,seed,
                          carry=(cache,spans,voice.pipeline.t_pad//160,strengths))
        if (abs(len(y)-40*spans[-1][1])>1600 or not np.isfinite(y).all()
                or abs(y).max()>.95 or not identity_ok(voice,np.concatenate(clips),y,audit)):
            return
        pieces=[y[a*40:b*40] for a,b in spans]
        if not all(identity_ok(voice,old,new,audit) for old,new in zip(clips[::2],pieces)):
            return
    def views(x):
        pcm=np.floor(x*32768).clip(-32768,32767).astype('float32')/32768
        return tuple(resample_poly(np.pad(pcm,n),2,5) for n in (0,16000))
    check_space(folder)
    local=review_window(root,folder,{i:views(x) for i,x in enumerate(pieces)},compare=True)
    for i,line in enumerate(lines):
        if len(local.get(i,()))!=2 or not all(morae(clean(t))==line['ja_morae'] for t in local[i]):
            return
    units=[u for line in lines for u in line['ja_morae']]
    pair=views(y)
    padded=views(np.pad(y,24000))[0]
    result=review_window(root,folder,{0:pair,1:(padded,pair[0])},written=True)
    if all(len(result.get(i,()))==2 and all(written_match(root,t,units) for t in result[i])
           for i in (0,1)):
        clips[:]=[y]
        audit.update(accepted=True,readings=result,local=local)


def render(job, root, folder):
    import numpy as np
    import torch
    import soundfile as sf
    from scipy.signal import resample_poly
    from trained_voice import TrainedVoice
    from svs_pilot import bank, sing, CREDIT, RATE
    lines = job['phraseScore']
    if not 1 <= len(lines) <= 16:
        raise ValueError('Use one to sixteen Japanese lines.')
    prepared = []
    for line in lines:
        reading = morae(line['lyrics'])
        if not reading or not any(m not in ('SP','N') for m in reading):
            raise ValueError('Expected a Japanese vocal line.')
        if len(reading)!=len(line['notes']) or line.get('mood','warm') not in ('warm','tender','bright'):
            raise ValueError('Use one note per Japanese mora and a supported mood.')
        prepared.append(dict(line, ja_morae=reading))
    folder.mkdir(parents=True,exist_ok=True)
    clips = []
    adaptive=[]
    cache={} if 2<=len(lines)<=4 else None
    plans=verse_plan(prepared) if len(prepared)>1 else []
    compose=str(job.get('lyrics','')).strip().splitlines()[:1]==['[Mana Compose]']
    with bank(root) as z, torch.inference_mode():
        voice = TrainedVoice(root,'mousey-trained-v2')
        sr = voice.sample_rate
        for index,line in enumerate(prepared):
            if shutil.disk_usage(root).free < 20*2**30:
                raise RuntimeError('Keep 20 GiB free for Windows')
            seed=(job.get("seed",42)+index)%2147483648
            y=sing_line(z,voice,line,seed)
            if compose and not job.get('coverBacking'):
                from singing_ja_full import adaptive_retry
                report=dict(index=index)
                y=adaptive_retry(root,folder,voice,z,line,seed,y,report,free_tempo=True)
                if 'beforeAdaptation' in report:
                    lines[index]['notes']=line['notes']
                if plans:
                    y=expressive_take(root,folder,z,voice,line,seed,y,report,plans[index],cache)
                adaptive.append(report)
            if job.get('coverBacking'):
                size=round(sr*sum(ms for _,ms in line['notes'])/1000)
                if abs(len(y)-size)>sr*.08:
                    raise ValueError('Converted line changed duration unexpectedly.')
                y=np.pad(y[:size],(0,max(0,size-len(y))))
            if clips:
                gap=.24 if job.get('coverBacking') else plans[index-1]['rest_ms']/1000 if compose else .12
                clips.append(np.zeros(round(sr*gap),dtype='float32'))
            clips.append(y)
        if adaptive and plans:
            try:
                connected_review(root,folder,z,voice,prepared,clips,adaptive,job.get('seed',42),cache)
                reviewed_air(root,folder,z,voice,prepared,clips,adaptive,job.get('seed',42),sr)
                reviewed_flow(root,folder,z,voice,prepared,clips,adaptive,job.get('seed',42),sr,cache)
            except (ImportError,ValueError,OSError,RuntimeError) as exc:
                from singing_ja_full import check_space
                check_space(folder)
                adaptive[0]['connectedSkipped']=type(exc).__name__
            for original,actual in zip(lines,prepared):
                original['notes']=actual['notes']
    path = folder/'Mana-score.wav'
    (folder/'credits.txt').write_text(CREDIT,encoding='utf8')
    sf.write(path,np.concatenate(clips),sr)
    return dict(vocal=str(path),mix='',seconds=sum(map(len,clips))/sr,voiceProfile=voice.profile,
                japanesePreview=True,exportVerified=False,adaptiveReview=adaptive,
                singingReview='Japanese · CHiAKi → Mousey v2 · pronunciation unverified')

