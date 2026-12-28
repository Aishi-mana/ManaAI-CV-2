"""Second-pass Japanese recognition in the existing offline speech environment."""
import json
import os
from pathlib import Path
import sys
from functools import lru_cache


@lru_cache(maxsize=1)
def lexicon(root):
    # Use the same installed reading table as the initial kana pass.
    sys.path.insert(0,str(root/'data/ja-cover-packages'))
    try:
        from pykakasi.kanji import Kanwa
        return frozenset((reading,word[-1] if word[-1]==reading[-1] else '') for group in Kanwa()._jisyo_table.values()
                         for word,values in group.items() if word
                         for reading,_ in values if 3<=len(reading)<=10)
    finally:
        sys.path.pop(0)


def phonetic_options(kana,words):
    # Only substitute one mora within a word bounded by particles or a line edge.
    edges='をでにがはとへもての'
    changes={}
    for start in range(len(kana)):
        if start and kana[start-1] not in edges:
            continue
        for end in range(start+3,min(start+10,len(kana))+1):
            word=kana[start:end]
            if end<len(kana) and kana[end] not in edges:
                continue
            if len(word)>=5:
                for pos,c in enumerate(word):
                    for pair in ('かが','きぎ','くぐ','けげ','こご','さざ','しじ','すず','せぜ','そぞ','ただ','てで','とど',
                                 'はば','ひび','ふぶ','へべ','ほぼ','ぱば','ぴび','ぷぶ','ぺべ','ぽぼ'):
                        if c==pair[0]:
                            option=word[:pos]+pair[1]+word[pos+1:]
                            if (option,'') in words or (option,option[-1]) in words:
                                changes.setdefault(start+pos,set()).add(pair[1])
            # A nasal onset and a rounded glide can blur together after a connective.
            if (end==len(kana) and start and kana[start-1] in 'てで' and
                    word[-1] in 'うくぐすつぬぶむる' and word[0] in 'まみむめも'):
                if ('わ'+word[1:],word[-1]) in words:
                    changes.setdefault(start,set()).add('わ')
    return {i:next(iter(v)) for i,v in changes.items() if len(v)==1}


def voiced_timing(notes,checks):
    """Share excess duration with a short, newly voiced sibilant and its lead-in."""
    adjusted=[list(note) for note in notes]
    for check in checks:
        i=check['index']
        if (not check['accepted'] or check['candidate'] not in 'ざずぜぞ'
                or not 2<=i<len(notes) or adjusted[i][1]>170 or adjusted[i-1][1]>200):
            continue
        spare=adjusted[i-2][1]-220
        add=min(spare//2,200-adjusted[i][1],240-adjusted[i-1][1])
        if add>=20:
            adjusted[i-2][1]-=2*add
            adjusted[i-1][1]+=add
            adjusted[i][1]+=add
    return adjusted


def envelope(x):
    import numpy as np
    frames=np.lib.stride_tricks.sliding_window_view(np.pad(x,240),480)[::160]
    bands=abs(np.fft.rfft(frames*np.hanning(480)))[:,:240].reshape(len(frames),40,6).sum(2)
    bands=np.log(bands+max(1.e-8,bands.max()*.001))
    bands-=bands.mean(1,keepdims=True)
    return bands/np.maximum(.01,np.linalg.norm(bands,axis=1,keepdims=True))


def local_distance(source,guide,center):
    import numpy as np
    t=np.arange(center-7,center+12)
    shifts=np.arange(-25,26)
    shifts=shifts[(shifts+t[0]>=0)&(shifts+t[-1]<len(source))]
    if not len(shifts) or t[0]<0 or t[-1]>=len(guide):
        return 1.
    return float(np.min(1-(source[shifts[:,None]+t]*guide[t]).sum(2).mean(1)))


def check_phones(root,bank,line,lead,seed):
    from singing_ja_voice import morae
    from svs_pilot import sing,RATE
    from scipy.signal import resample_poly
    kana=line['lyrics']
    if len(kana)!=len(line['notes']) or len(kana)<12:
        return kana,[]
    options=phonetic_options(kana,lexicon(root))
    if not options or len(options)>3 or any(abs(i-j)<4 for i in options for j in options if i!=j):
        return kana,[]
    def guide(text):
        sample=dict(line,lyrics=text,ja_morae=morae(text))
        y=sing(bank,sample,{},seed=seed,contour=(line['notes'],line['mood'],0,.6))
        return envelope(resample_poly(y,16000,RATE))
    source=envelope(lead)
    base=guide(kana)
    trial=guide(''.join(options.get(i,c) for i,c in enumerate(kana)))
    result=list(kana)
    checks=[]
    for i,c in options.items():
        center=sum(ms for _,ms in line['notes'][:i])//10
        old,new=[local_distance(source,g,center) for g in (base,trial)]
        accept=new<.38 and old-new>.02 and new<.9*old
        checks.append(dict(index=i,original=kana[i],candidate=c,before=old,after=new,accepted=accept))
        if accept:
            result[i]=c
    return ''.join(result),checks

def decode(model,audio,raw=False):
    import pyopenjtalk
    parts,_=model.transcribe(audio,language='ja',beam_size=4,temperature=0,
                             condition_on_previous_text=False)
    rows=[p for p in parts if p.no_speech_prob<.8 and p.avg_logprob>=-1]
    text=''.join(p.text.strip() for p in rows)
    if raw:
        return ''.join(text.split())
    return pyopenjtalk.g2p(text,kana=True) if text else ''


def compound_tail(first,second,frontend):
    """Reconcile an attributive phrase with a broken compound imperative."""
    a,b=frontend(first),frontend(second)
    def tags(nodes):
        return [n['pos'] for n in nodes]
    if tags(b[-5:])!=['名詞','助詞','動詞','動詞','フィラー']:
        return ''
    noun,particle,left,right,end=b[-5:]
    if end['string']!='え' or right['cform']!='未然形':
        return ''
    # Check both inflections against a single dictionary entry.
    stem=left['string']
    if stem[-1] not in 'けげせてねべめれ' or right['orig'][-1] not in 'くぐすつぬぶむる':
        return ''
    stem=stem[:-1]+stem[-1].translate(str.maketrans('けげせてねべめれ','きぎしちにびみり'))
    base=stem+right['orig']
    verb=base[:-1]+base[-1].translate(str.maketrans('くぐすつぬぶむる','けげせてねべめれ'))
    if any(tags(frontend(word))!=['動詞'] for word in (base,verb)):
        return ''
    for i in range(len(a)-4):
        span=a[i:i+5]
        if (tags(span)==['副詞','動詞','助動詞','名詞','助詞'] and
                [n['string'] for n in span[-2:]]==[noun['string'],particle['string']]):
            return ''.join(n['string'] for n in span)+verb
    return ''


def fast_views(model,x,whole=False):
    import numpy as np
    import pyopenjtalk as jt
    import subprocess
    e=x[:len(x)//160*160].reshape(-1,160).std(1)
    active=np.flatnonzero(e>max(.0005,np.percentile(e,95)*.055))
    if len(active)<100:
        return []
    audio=(x if whole else x[active[0]*160:active[-1]*160]).astype('<f4').tobytes()
    texts=[]
    for speed in ((.90,.70) if whole else (.90,.68)):
        try:
            raw=subprocess.check_output(['ffmpeg','-loglevel','error','-f','f32le','-ar','16000',
                '-ac','1','-i','pipe:0','-af',f'rubberband=tempo={speed}:pitch=1','-f','f32le','pipe:1'],
                input=audio,timeout=10,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        except (OSError,subprocess.SubprocessError):
            return []
        samples=np.frombuffer(raw,'<f4')
        texts.append(decode(model,samples if whole else np.pad(samples,3200),raw=True))
    if not all(texts):
        return []
    if whole:
        return [jt.g2p(t,kana=True) for t in texts]
    tail=compound_tail(*texts,jt.run_frontend) or compound_tail(*texts[::-1],jt.run_frontend)
    return [jt.g2p(t,kana=True) if t else '' for t in texts+[tail]]


def main(folder):
    os.environ.update(HF_HUB_OFFLINE='1',CUDA_VISIBLE_DEVICES='')
    import numpy as np
    from faster_whisper import WhisperModel
    model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=5,
                       download_root=str(Path.home()/'.cache/huggingface/hub'),local_files_only=True)
    out=[]
    for i in range(len(list(folder.glob('[0-9]*.npy')))//2):
        lead,mix=[np.load(folder/f'{2*i+j}.npy',allow_pickle=False) for j in range(2)]
        energy=np.std(lead[:len(lead)//160*160].reshape(-1,160),axis=1)
        active=np.flatnonzero(energy>max(.0005,np.percentile(energy,95)*.055))
        variants=[]
        if len(active)>45:
            for y in (lead,mix):
                variants.append(decode(model,y,raw=True) if (folder/'written').exists() else decode(model,y))
            if (folder/'compare').exists():
                pass
            elif variants[0]!=variants[1] and active[-1]-active[0]>=350:
                # Recheck the opening independent of context from the ending.
                for y in (lead,mix):
                    variants.append(decode(model,y[active[0]*160:int(active.mean()*160)]))
                if variants[2] and variants[2]==variants[3] and len(variants[2])>=10:
                    residual=folder/f'r{i}.npy'
                    variants.extend(fast_views(model,np.load(residual) if residual.exists() else lead))
                elif min(map(len,variants[:2]))>=14:
                    variants.extend(fast_views(model,lead,whole=True))
            elif variants[0] and variants[0]==variants[1]:
                # Pauses change Whisper's segmentation. This view only votes
                # for a reading already supported by a matching performance.
                trimmed=mix[active[0]*160:active[-1]*160]
                variants.append(decode(model,np.pad(trimmed,12800)))
        out.append(variants)
        (folder/'out.json').write_text(json.dumps(out),encoding='utf8')


if __name__=='__main__':
    main(Path(sys.argv[1]))

def clean(value,*,recognition=False):
    import unicodedata
    from singing_ja_voice import morae
    value=''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c
                  for c in unicodedata.normalize('NFKC',value) if not c.isspace() and c not in '、。！？.,!?')
    try:
        return value if 2<=len(morae(value,recognition=recognition))<=60 else ''
    except ValueError:
        return ''


def heard_morae(value):
    from singing_ja_voice import morae
    return morae(clean(value,recognition=True),recognition=True)


def _phone_votes(target,readings):
    """Align morae before comparing consonants and vowels across two decodes."""
    def split(unit):
        return (unit[:-1],unit[-1]) if unit[-1] in 'aiueo' else (unit,'')
    def errors(heard):
        # A shared vowel or onset costs less than a whole-mora replacement.
        prev=[(2*j,()) for j in range(len(heard)+1)]
        for i,want in enumerate(target):
            row=[(2*(i+1),prev[0][1]+((i,'missing',''),))]
            for j,got in enumerate(heard):
                changed=tuple((i,part,b) for part,a,b in zip(
                    ('onset','vowel'),split(want),split(got)) if a!=b)
                row.append(min((prev[j][0]+len(changed),prev[j][1]+changed),
                               (prev[j+1][0]+2,prev[j+1][1]+((i,'missing',''),)),
                               (row[j][0]+2,row[j][1]),key=lambda pair:pair[0]))
            prev=row
        return set(prev[-1][1])
    heard=[heard_morae(s) for s in readings]
    if len(heard)!=2 or not all(heard):
        return []
    return [errors(h) for h in heard]


def shared_phone_errors(target,readings):
    votes=_phone_votes(target,readings)
    if not votes:
        return []
    a,b=({(i,part) for i,part,_ in view} for view in votes)
    return sorted(a & b)


def sung_contrasts(target,readings):
    """Only compare a specific alternate phone heard in both decodes."""
    from singing_ja_voice import morae
    votes=_phone_votes(target,readings)
    if not votes:
        return {}
    allowed=set(morae('あいうえおかきくけこがぎぐげごさしすせそざじずぜぞたちつてとだでど'
                      'なにぬねのはひふへほばびぶべぼぱぴぷぺぽまみむめもやゆよらりるれろわ'))
    changes={}
    for i,part,other in sorted(votes[0] & votes[1]):
        unit=target[i]
        if unit not in allowed or part=='missing' or i in changes or i-1 in changes:
            continue
        alt=other+unit[-1] if part=='onset' else unit[:-1]+other
        if alt in allowed and alt!=unit and other:
            changes[i]=(part,alt)
    return changes


def acoustic_vote(features,start,end):
    """Compare short sections on the note clock with a shared, bounded lag."""
    import numpy as np
    x,want,other=features
    if start<0 or end>min(map(len,features)) or end-start<5:
        return 'uncertain'
    a,b=want[start:end],other[start:end]
    separation=1-(a*b).sum(1).mean()
    if separation<.06:
        return 'uncertain'
    pairs=[]
    for lag in range(-2,3):
        if start+lag<0 or end+lag>len(x):
            continue
        y=x[start+lag:end+lag]
        pairs.append([float(1-(y*z).sum(1).mean()) for z in (a,b)])
    d,e=min(pairs,key=min)
    if not np.isfinite([d,e]).all() or min(d,e)>.42 or abs(d-e)<max(.035,.25*separation):
        return 'uncertain'
    return 'target' if d<e else 'alternate'


def tap_vote(features,start,length):
    """Compare the brief closure and vowel release in matched converted audio."""
    import numpy as np
    x,a,b=features
    if length<16 or start<0 or start+15>min(map(len,features)):
        return 'uncertain'
    votes=[]
    for offset in (4,7):
        lo=start+offset
        hi=lo+7
        if 1-(a[lo:hi]*b[lo:hi]).sum(1).mean()<.06:
            return 'uncertain'
        scores=np.array([[(x[lo+j:hi+j]*ref[lo:hi]).sum(1).mean()
                          for ref in (a,b)] for j in (-1,0,1)])
        if not np.isfinite(scores).all() or np.max(np.median(scores,axis=0))<.65:
            return 'uncertain'
        votes.append(np.median(scores[:,0]-scores[:,1]))
    if min(votes)>.035:
        return 'target'
    if max(votes)<-.035:
        return 'alternate'
    return 'uncertain'


def sung_phone_review(bank,line,seed,vocal,readings,guard,*,reference_cache=None,voice=None):
    """Contrast sung phonemes without sending lyrics to the speech recognizer."""
    from scipy.signal import resample_poly
    from svs_pilot import sing,RATE
    units=line['ja_morae']
    changes=sung_contrasts(units,readings)
    if not changes or bank is None:
        return []
    notes=line['notes']
    mood=line.get('mood','warm')
    features=[envelope(resample_poly(vocal,2,5))]
    converted={}
    taps={i for i,(part,alt) in changes.items() if part=='onset'
          and {units[i][:-1],alt[:-1]}=={'r','n'}}
    variants=[units,[changes[i][1] if i in changes else u for i,u in enumerate(units)]]
    if taps and voice is not None and len(changes)>1:
        # A second substitution elsewhere can shift the apparent release.
        # Keep everything but the tap unchanged for this comparison.
        variants.append([changes[i][1] if i in taps else u for i,u in enumerate(units)])
    guides=[]
    for j,variant in enumerate(variants):
        guard()
        # Independent seed avoids comparing a take to its own exact guide.
        guide=sing(bank,dict(ja_morae=variant,notes=notes,mood=mood),{},
                   seed=(seed+101)%2147483648,contour=(notes,mood,0,.6))
        if j<2:
            features.append(envelope(resample_poly(guide,16000,RATE)))
        guides.append(guide)
    # Compare like voices when guide timbre makes either vowel or onset ambiguous.
    raw=compare_sung_phones(features,notes,units,changes)
    # A clear original may become ambiguous on a retry. Keep matched references
    # available for protected onsets as well as initially uncertain sounds.
    protect=reference_cache is not None and any(p['part']=='onset' and p['evidence']=='target' for p in raw)
    if voice is not None and (taps or protect or any(p['evidence']=='uncertain' for p in raw)):
        from singing_ja_voice import convert_guide
        import torch
        for j,guide in enumerate(guides):
            guard()
            with torch.random.fork_rng(devices=[]):
                sample=convert_guide(guide,voice,(seed+101)%2147483648)
            converted[j]=envelope(resample_poly(sample,2,5))
    if reference_cache is not None:
        reference_cache.update(guides=features[1:],changes=changes,converted=converted)
    return compare_sung_phones(features,notes,units,changes,converted=converted)


def compare_sung_phones(features,notes,units,changes,*,converted=None):
    result=[]
    for i,(part,alt) in changes.items():
        start=sum(t for _,t in notes[:i])//10
        length=notes[i][1]//10
        if part=='onset':
            end=start+min(13,length*2//3)
        else:
            end=start+length-1
            start+=length//2
        votes=[acoustic_vote(features,start,end),acoustic_vote(features,start+1,end-1)]
        verdict=votes[0] if votes[0]==votes[1] else 'uncertain'
        if converted:
            if part=='onset' and {units[i][:-1],alt[:-1]}=={'r','n'}:
                verdict=tap_vote([features[0],converted[0],converted.get(2,converted[1])],start,length)
            elif verdict=='uncertain':
                matched=[features[0],converted[0],converted[1]]
                pair=[acoustic_vote(matched,start+j,end-j) for j in (0,1)]
                if pair[0]==pair[1]:
                    verdict=pair[0]
        result.append(dict(index=i,part=part,target=units[i],alternative=alt,evidence=verdict))
    return result


def signature(x):
    import numpy as np
    energy=np.std(x[:len(x)//160*160].reshape(-1,160),axis=1)
    voiced=np.flatnonzero(energy>max(.0005,np.percentile(energy,95)*.055))
    if len(voiced)<45:
        return None
    start,end=int(voiced[0]),int(voiced[-1])+1
    # Local spectral envelope, independent of silence around the phrase.
    indices=np.linspace(start,end-2,96).astype(int)
    frames=x[indices[:,None]*160+np.arange(320)]
    bands=abs(np.fft.rfft(frames*np.hanning(320)))[:,1:129].reshape(96,16,8).sum(2)
    bands=np.log1p(bands/max(1.e-7,np.mean(bands)))
    bands-=bands.mean(axis=0)
    return end-start,(bands/max(1.e-7,np.linalg.norm(bands))).astype('float32')


def same(a,b):
    import numpy as np
    if a is None or b is None or abs(a[0]-b[0])>max(4,.025*a[0]):
        return False
    return float(np.sum(a[1]*b[1]))>.93


def choose(original,variants,confirmed,frames):
    from difflib import SequenceMatcher
    from singing_ja_voice import morae
    baseline=clean(original)
    candidates=[clean(v) for v in variants]
    def key(s):
        return morae(s) if s else []
    def close(s):
        n=len(key(s))
        return bool(baseline and s and 14*n<=frames<=160*n and
                    SequenceMatcher(None,key(baseline),key(s),autojunk=False).ratio()>=.78)
    lead,mix=(candidates+['',''])[:2]
    # Require an independently heard local match even for a near-identical reprise.
    if len(candidates)==3 and len(set(confirmed))==1:
        prior=confirmed[0]
        if close(prior) and key(prior)==key(candidates[2]):
            return prior,'repeat + padding'
    for prior in confirmed:
        if close(prior) and any(key(prior)==key(c) for c in candidates[:2]):
            return prior,'repeat'
    if close(lead) and key(lead)==key(mix):
        return lead,'lead + mix'
    if len(candidates)==6 and baseline and lead and mix:
        # Independent tempo views must both match the lead. Permit disagreement
        # only at the release in the mix, preserving that part of the baseline.
        a,b=key(lead),key(mix)
        shared=0
        for x,y in zip(a,b):
            if x!=y:
                break
            shared+=1
        if (key(candidates[4])==key(candidates[5])==a and shared>=12
                and max(len(a),len(b))-shared<=2 and 14*len(a)<=frames<=40*len(a)
                and a[-3:]==key(baseline)[-3:] and a[:5]==key(baseline)[:5]
                and SequenceMatcher(None,a,key(baseline),autojunk=False).ratio()>=.70
                and a!=key(baseline)):
            return lead,'tempo partial'
    if len(candidates) in (4,6,7):
        left,right=candidates[2:4]
        if len(candidates)==7 and left and left==right and mix.startswith(left):
            one,two,tail=candidates[4:]
            options=set(confirmed)
            if baseline and len(tail)>=9 and any(tail[:-4] in v for v in (one,two)):
                options.add(left+tail)
            def similar(x,y):
                return SequenceMatcher(None,key(x),key(y),autojunk=False).ratio()
            def ending(s,v):
                # Three consecutive onsets, allowing the medial vowel to drift.
                a,b=key(s)[-4:],key(v)[-6:]
                return len(a)==4 and any(b[i]==a[0] and b[i+1][:-1]==a[1][:-1]
                                         and b[i+2]==a[2] for i in range(len(b)-2))
            supported=[s for s in options if s.startswith(left) and 14*len(key(s))<=frames<=45*len(key(s))
                       and (similar(s,baseline)>=.68 or
                            (not baseline and len(options)==1 and min(similar(s,one),similar(s,two))>=.72))
                       and max(similar(s,one),similar(s,two))>=.72
                       and any(ending(s,v) for v in (one,two))]
            if len(supported)==1:
                return supported[0],'tempo + grammar' if supported[0]==left+tail else 'tempo + repeat'
        if baseline and len(left)>=6 and left==right and mix.startswith(left) and not baseline.startswith(left):
            # Require an unchanged anchor beyond the edit. Keep the original
            # ending even if both limited-context decodes truncate the line.
            anchor=mix[len(left):len(left)+3]
            pos=baseline.find(anchor,max(1,len(left)-2),len(left)+5)
            if len(anchor)==3 and pos>=0 and baseline.count(anchor)==1:
                proposed=left+baseline[pos:]
                if close(proposed) and SequenceMatcher(None,baseline[:pos],left).ratio()>=.80:
                    return proposed,'prefix only'
    return original,'uncertain' if candidates else 'single pass'


def prefer_connected(kana,readings):
    """Compare both takes at two boundaries. Abstain on missing evidence."""
    from singing_ja_voice import morae
    target=morae(kana)
    def errors(text):
        units=morae(clean(text))
        if not units:
            return None
        row=list(range(len(target)+1))
        for i,u in enumerate(units,1):
            nxt=[i]
            for j,t in enumerate(target):
                nxt.append(min(row[j+1]+1,nxt[-1]+1,row[j]+(u!=t)))
            row=nxt
        return row[-1]
    scores=[]
    for key in range(2):
        pair=readings.get(key,[])
        if len(pair)<2:
            return False
        before,after=map(errors,pair[:2])
        if before is None or after is None or after>before:
            return False
        scores.append((before,after))
    return (sum(a-b for a,b in scores)>=3 and
            max(b for _,b in scores)<=len(target)*.25)


def review_window(root,temp,inputs,*,compare=False,written=False):
    import subprocess
    import tempfile
    import numpy as np
    exe=Path.home()/'miniconda3/envs/GPTSoVits/python.exe'
    if not inputs or not exe.is_file():
        return {}
    try:
        with tempfile.TemporaryDirectory(dir=temp) as folder:
            if written:
                (Path(folder)/'written').touch()
            if compare or written:
                (Path(folder)/'compare').touch()
            for i,(x,mix,*extra) in enumerate(inputs.values()):
                if extra:
                    np.save(Path(folder)/f'r{i}.npy',extra[0])
                for j,signal in enumerate((x,mix)):
                    np.save(Path(folder)/f'{2*i+j}.npy',signal)
            subprocess.run([str(exe),'-B',str(Path(__file__)),folder],check=True,
                           timeout=90*len(inputs),stdout=subprocess.DEVNULL,
                           creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            return dict(zip(inputs,json.loads((Path(folder)/'out.json').read_text(encoding='utf8'))))
    except (OSError,ValueError,subprocess.SubprocessError) as exc:
        print('Japanese second pass unavailable:',type(exc).__name__,flush=True)
        return {}

