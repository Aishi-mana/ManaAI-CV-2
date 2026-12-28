"""Local CHiAKi v1.8.3 DiffSinger score synthesis."""
import hashlib,json,re,shutil,sys,zipfile
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
DIGEST='2fe632a2b28c7151422da4b1c9d706477717b1d86bbd69615d5c3c33ad6540b3'
CREDIT='Guide Vocal: CHiAKi (DiffSinger) v1.8.3 — https://chiaki.ch/en/character/chiaki'
RATE=44100

def allocate(weights,total):
    weights=np.maximum(.01,np.asarray(weights,float))
    if total<len(weights) or not np.isfinite(weights).all():
        raise ValueError('Invalid phone timing')
    raw=weights/weights.sum()*(total-len(weights))
    counts=np.floor(raw).astype(int)+1
    counts[np.argsort(-(raw%1))[:total-counts.sum()]]+=1
    return counts

def bank(root=ROOT):
    path=root/'data/svs-pilot/Chiaki.zip'
    if shutil.disk_usage(root).free<20*1024**3:
        raise RuntimeError('Keep 20 GiB free for Windows')
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1048576),b''):
            h.update(chunk)
    if h.hexdigest()!=DIGEST:
        raise ValueError('Unexpected voicebank archive')
    return zipfile.ZipFile(path)

def english_groups(phones, merge=True):
    """Split at English syllable onsets before predicting durations."""
    from singing_phones import IDS,VOWELS
    phones=list(phones)
    nuclei=[i for i,p in enumerate(phones) if IDS.get(p) in VOWELS]
    if not nuclei:
        raise ValueError('No vowel in pronunciation')
    starts=[0]
    for a,b in zip(nuclei,nuclei[1:]):
        start=max(a+1,b-1)
        if b-a>=3 and ''.join(phones[b-2:b]) in ('TR','DR','BR','GR','PR','KR','PL','BL','KL','FL','FR','SK','ST','SP'):
            start=b-2
        starts.append(start)
    for a,b in zip(starts,starts[1:]+[len(phones)]):
        group=phones[a:b]
        if merge and group[:2] in (['T','R'],['D','R']):
            group=[''.join(group[:2])]+group[2:]
        yield ['hh' if p=='HH' else 'en/'+p.lower() for p in group]


def japanese_attacks(phones,counts,speed,breath,tension):
    """Shape closures and airflow in Chiaki before acoustic decoding."""
    pos=0
    for phone,size in zip(phones,counts):
        sound=phone.removeprefix('ja/')
        stop=sound in ('k','t','p','g','d','b')
        if phone.startswith('ja/') and (stop or sound in ('s','sh','h','f','z','ch','ts','j')):
            t=(np.arange(size)+.5)/size
            release=np.sin(np.pi*t)**2
            if stop:
                release*=2*t
            voiced=sound in ('g','d','b','z','j')
            span=slice(pos,pos+size)
            speed[0,span]+=(.22 if stop else -.12)*release
            breath[0,span]+=(-.15 if voiced else .05 if stop else .2)*release
            tension[0,span]+=(.18 if stop else .08)*release
        pos+=size


def vowel_controls(phones,counts,strength):
    """Taper acoustic conditioning into the voiced core of each English vowel."""
    gender=np.zeros((1,sum(counts)),np.float32)
    speed=np.ones_like(gender)
    pos=0
    for phone,size in zip(phones,counts):
        symbol=phone.removeprefix('en/')
        if symbol in ('ih','eh','ah','ax','uw','iy','er','ay','ae','aw','ow','oy','ey','ao','aa','uh'):
            amount=strength.get(symbol,0.) if isinstance(strength,dict) else strength
            if not np.isfinite(amount) or abs(amount)>1:
                raise ValueError('Invalid vowel control')
            t=(np.arange(size)+.5)/size
            w=np.sin(np.pi/2*np.minimum(1,np.minimum(t,1-t)*min(5,size/4)))**2
            gender[0,pos:pos+size]=amount*w
            speed[0,pos:pos+size]+=.12*abs(amount)*w
        pos+=size
    return gender,speed


def phrasing(phones,counts,mood,amount):
    """Frame-aligned scoops and pressure arcs, confined to sustained vowels."""
    from singing_phones import IDS,VOWELS
    if not 0<=amount<=1:
        raise ValueError('Invalid expression amount')
    pitch,pressure=np.zeros((2,sum(counts)),np.float32)
    bright=mood in ('bright','joyful','excited','bold')
    centers=np.cumsum(counts)-np.asarray(counts)/2
    for phone,size,center in zip(phones,counts,centers):
        if size<19 or IDS.get(phone.removeprefix('en/').upper()) not in VOWELS:
            continue
        pos=int(center-size/2)
        u=np.linspace(0,1,size)
        gate=np.sin(np.pi*u)**2
        strength=amount*min(1,size/36)*(.75+.25*np.sin(np.pi*center/len(pitch)))
        arc=np.sin(2*np.pi*(u-(.03 if bright else .13)))
        pitch[pos:pos+size]=strength*gate*(.14*arc-.09*np.cos(np.pi*u))
        pressure[pos:pos+size]=strength*gate*((.14 if bright else .065)+.11*arc)
    return pitch[None],pressure[None]


def line_controls(notes,mood,n,offset,amount):
    """Continuous pitch, breathiness and tension offsets on the acoustic frame clock."""
    if not 0<=amount<=1:
        raise ValueError('Invalid line strength')
    pitches,ms=np.asarray(notes,float).T
    center=(ms.cumsum()-.55*ms)/ms.sum()
    bright=mood in ('bright','joyful','excited','bold')
    aim=.49 if bright else .64
    weights=ms*np.exp2((pitches-pitches.max())/5)*np.exp(-((center-aim)/.24)**2)
    peak=np.clip(np.average(center,weights=weights),.32,.76)
    t=((np.arange(n)+.5)*512000/RATE-offset)/ms.sum()
    u=np.clip(np.minimum(t/peak,(1-t)/(1-peak)),0,1)
    crest=np.sin(np.pi*.5*u)**2
    gate=amount*np.sin(np.pi*.5*np.clip(np.minimum(t,1-t)*14,0,1))**2
    pitch=gate*(.13*crest-.045-.095*t**3)
    breath=gate*((.10 if bright else .16)*(1-crest)+.06*t**3-.035)
    tension=gate*((.19 if bright else .14)*crest-.06-.04*t**3)
    return tuple(x[None].astype(np.float32) for x in (pitch,breath,tension))


def reprise_controls(notes,n,offset,plan):
    """Build a single breath arc around the selected melodic accent."""
    t=((np.arange(n)+.5)*512000/RATE-offset)/sum(ms for _,ms in notes)
    peak=plan['peak']
    gate=np.sin(np.pi*np.clip(t,0,1))**2
    crest=np.exp(-((t-peak)/.23)**2)
    arc=plan['strength']*(crest-.42*gate-.35*t)
    window=np.clip(np.minimum(t,1-t)*14,0,1)
    inflection=plan.get('release',0)*t**2+.12*plan.get('preference',0)
    pressure=window*(arc+.55*inflection)
    air=window*(plan['strength']*(.3+.45*t)-arc-.45*inflection)
    # Differentiate breath onset, emphasis and release even at the same loudness.
    intent=plan.get('intent')
    onset=window*(1-t)**2
    tail=window*t**2
    accent=window*crest
    amount=plan['strength']
    if intent in ('intimacy','longing','grief'):
        air+=amount*(.65*onset+.4*tail)
        pressure-=amount*(.32*onset+.22*tail)
    elif intent in ('resolve','joy'):
        pressure+=amount*(.32*onset+.38*accent)
        air-=amount*.28*accent
    elif intent in ('reassurance','relief'):
        pressure+=amount*(.18*onset-.4*tail)
        air+=amount*(.12*accent+.52*tail)
    elif intent=='uncertainty':
        air+=amount*.45*onset
        pressure+=amount*.24*tail
    return tuple(a[None].astype(np.float32) for a in
                 (.22*pressure,.20*air,.32*pressure,.15*pressure-.07*air))


def verse_controls(sections,n,pad):
    """Carry pressure through short links and release it before an inhale."""
    clock=(np.arange(n)+.5-pad)*512000/RATE
    controls=np.zeros((4,1,n),np.float32)
    times=[0.]
    levels=[0.]
    start=0
    for notes,mood,plan in sections:
        offset=pad*512000/RATE+start
        controls[:3]+=np.asarray(line_controls(notes,mood,n,offset,.6))
        controls+=np.asarray(reprise_controls(notes,n,offset,plan))
        length=sum(ms for _,ms in notes)
        times.append(start+length*plan['peak'])
        levels.append(.14 if plan['intent']=='joy' else .035)
        start+=length
        gap=plan['rest_ms']
        times.append(start)
        levels.append(.055 if 0<gap<230 else -.085)
        if gap:
            start+=gap
            times.append(start)
            levels.append(.07 if gap<230 else -.025)
    idx=np.clip(np.searchsorted(times,clock)-1,0,len(times)-2)
    t=np.asarray(times)
    v=np.asarray(levels)
    u=np.clip((clock-t[idx])/(t[idx+1]-t[idx]),0,1)
    pressure=v[idx]+(v[idx+1]-v[idx])*u*u*(3-2*u)
    controls+=np.asarray([.24,-.55,1.,.12])[:,None,None]*pressure
    return controls


def rhotic_curve(t,motion):
    if motion is None:
        return 1-np.clip((t-.30)/.12,0,1)
    u=np.clip((t-motion['onset'])/motion['duration'],0,1)
    smooth=u*u*(3-2*u)
    return 1-(u+motion['ease']*(smooth-u))


def rhotic_mel(mel,pad,start,motion=None):
    """Move a broad resonance down across the final ER before vocoding."""
    f=np.linspace(0,1,mel.shape[-1])[None,None,:]
    t=(np.arange(mel.shape[1])-pad)[None,:,None]*512/RATE-start
    w=np.sin(np.pi/2*np.clip(np.minimum(t-.21,.56-t)/.065,0,1))**2
    center=.50+.10*rhotic_curve(t,motion)
    return (mel+.08*w*(np.exp(-.5*((f-center)/.034)**2)-.5*np.exp(-.5*((f-.62)/.05)**2))).astype('float32')


def sing(z,line,dictionary,*,english=False,timing=None,merge=True,articulation=None,phone_overrides=None,compact=False,separate=False,seed=None,vowel_strength=0.,expression=0.,contour=None,rhotic_start=None,rhotic_motion=None,reprise=None):
    from singing_score import pronunciation,compile_score
    from singing_phones import VOWELS,IDS
    packages=str(Path(z.filename).resolve().parents[1]/'transcription-packages')
    sys.path.insert(0,packages)
    try:
        import onnxruntime as ort
    finally:
        sys.path.remove(packages)
    if seed is not None:
        ort.set_seed(seed)
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=4
    def read(name):
        return z.read('Chiaki/'+name)
    def run(name,**inputs):
        path=name if '/' in name else 'files/'+name
        model=ort.InferenceSession(read(path+'.onnx'),opts,providers=['CPUExecutionProvider'])
        return model.run(None,inputs)
    def speaker(part,n):
        emb=np.frombuffer(read(part+'embeds/chiaki.emb'),'<f4')
        return np.tile(emb,(1,n,1))
    japanese=line.get('ja_morae')
    if japanese is not None:
        notes=line['notes']
        if not notes or len(notes)!=len(japanese) or any(not 50<=p<=79 or not (50 if m=='SP' and line.get('_sections') else 140)<=ms<=1600 for (p,ms),m in zip(notes,japanese)) or sum(ms for _,ms in notes)>12000:
            raise ValueError('Expected one note per Japanese mora within the phrase limits')
        text=''
    else:
        text,notes,_,_=compile_score([line],dictionary)[0]
    groups=[['SP']]
    lengths=[1]
    if japanese is not None:
        for mora in japanese:
            if mora=='SP' or (mora=='AP' and (japanese==['AP'] or line.get('_sections'))):
                groups.append([mora])
                lengths.append(1)
                continue
            if not re.fullmatch(r'(?:[a-z]{0,2}[aiueo]|N)',mora):
                raise ValueError('Invalid Japanese mora')
            groups.append(['ja/'+p for p in (mora[:-1],mora[-1]) if p])
            lengths.append(1)
    for word in re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
        phones=pronunciation(word,dictionary)
        if english:
            if separate and len(groups)>1:
                groups[-1].append("SP")
            for group in english_groups(phones,merge):
                groups.append(group)
                lengths.append(1)
            continue
        lengths.append(sum(IDS.get(p) in VOWELS for p in phones))
        groups.append(['hh' if p=='HH' else 'en/'+p.lower() for p in phones])
    groups.append(['SP'])
    lengths.append(1)
    phones=sum(groups,[])
    if phone_overrides:
        for i,(old,new) in phone_overrides.items():
            if phones[i+1]!='en/'+old:
                raise ValueError('Unexpected source phone')
            phones[i+1]='en/'+new
    def ids(name):
        table=json.loads(read('files/phonemes'+name+'.json'))
        return np.array([[table[p] for p in phones]],np.int64)
    tokens=ids('-variance')
    languages=np.array([[7 if p.startswith('ja/') else 3 if p.startswith('en/') else 0 for p in phones]],np.int64)
    pad=24
    durations=np.diff(np.rint(np.r_[0,np.cumsum([ms for _,ms in notes])]*RATE/512000)).astype(np.int64)
    dur=np.r_[pad,durations,pad][None,:]
    midi=np.array([[notes[0][0],*[n for n,_ in notes],notes[-1][0]]],np.float32)
    div=np.array([[len(g) for g in groups]],np.int64)
    words=np.add.reduceat(dur[0],np.cumsum([0]+lengths[:-1]))[None,:]
    enc,mask=run('linguistic-dur',tokens=tokens,languages=languages,word_div=div,word_dur=words)
    ph=[]
    for g,k in zip(groups,np.cumsum([0]+lengths[:-1])):
        count=-1
        for p in g:
            if IDS.get(p.split('/')[-1].upper()) in VOWELS:
                count+=1
            ph.append(midi[0,k+max(0,count)])
    pred=run('dur',encoder_out=enc,x_masks=mask,ph_midi=np.array([ph],np.int64),spk_embed=speaker('dsdur/',len(ph)))[0]
    chunks=np.split(pred.reshape(-1),np.cumsum(div[0])[:-1])
    frames=np.concatenate([allocate(w,int(t)) for w,t in zip(chunks,words[0])])[None,:]
    if japanese and line.get('compact_voiced'):
        for i in line['compact_voiced']:
            group=groups[i+1]
            if len(group)==2 and group[0] in ('ja/g','ja/b','ja/z'):
                j=int(div[0,:i+1].sum())
                extra=max(0,int(frames[0,j])-4)
                frames[0,j]-=extra
                frames[0,j+1]+=extra
    if compact:
        start=0
        for group in groups:
            segment=frames[0,start:start+len(group)]
            start+=len(group)
            vowels=[j for j,p in enumerate(group) if IDS.get(p.split('/')[-1].upper()) in VOWELS]
            if len(vowels)!=1:
                continue
            for j,phone in enumerate(group):
                if j!=vowels[0]:
                    cap=10 if phone in ('en/s','en/sh','en/ch','en/f') else 7
                    extra=max(0,int(segment[j])-cap)
                    segment[j]-=extra
                    segment[vowels[0]]+=extra
    if japanese and line.get('adapt_consonants') and articulation is None:
        from singing_ja_voice import consonant_frames
        line['consonantFrames']=consonant_frames(line,groups,frames[0])
    if japanese and line.get('lead_onsets') and articulation is None:
        from singing_ja_voice import lead_onsets
        lead_onsets(groups,frames[0])
    if articulation is not None:
        expected, counts = articulation
        if expected != [p.split('/')[-1] for p in phones[1:-1]] or len(counts)!=len(expected):
            raise ValueError('Unexpected articulation phones')
        if sum(counts)!=frames[0,1:-1].sum() or min(counts)<1:
            raise ValueError('Articulation must preserve phrase duration')
        frames[0,1:-1]=counts
    if timing is not None:
        timing.extend((phone,int(count)) for phone,count in zip(phones[1:-1],frames[0,1:-1]))
    n=int(frames.sum())
    def linguistic(part):
        return run('linguistic-'+part,tokens=tokens,languages=languages,ph_dur=frames)[0]
    zero=np.zeros((1,n),np.float32)
    steps=np.array(12,np.int64)
    pitch=run('pitch',encoder_out=linguistic('pitch'),ph_dur=frames,note_midi=midi,note_dur=dur,
              pitch=zero,expr=zero+1,retake=np.ones_like(zero,bool),spk_embed=speaker('dspitch/',n),steps=steps)[0]
    if pitch.shape!=zero.shape or not 30<np.median(pitch)<100:
        raise ValueError(('Unexpected pitch response',pitch.shape,np.percentile(pitch,[5,50,95])))
    if expression:
        movement,pressure=phrasing(phones,frames[0],line.get('mood'),expression)
        pitch=pitch+movement
    sections=line.get('_sections')
    if sections:
        bend,air,effort,color=verse_controls(sections,n,pad)
        pitch=pitch+bend
    elif contour is not None:
        source,mood,offset,amount=contour
        bend,air,effort=line_controls(source,mood,n,offset+pad*512000/RATE,amount)
        pitch=pitch+bend
        if reprise:
            lift,flow,drive,color=reprise_controls(source,n,offset+pad*512000/RATE,reprise)
            pitch+=lift
            air+=flow
            effort+=drive
    breath,tension=run('variance',encoder_out=linguistic('variance'),ph_dur=frames,pitch=pitch,
                       breathiness=zero,tension=zero,retake=np.ones((1,n,2),bool),
                       spk_embed=speaker('dsvariance/',n),steps=steps)
    if expression:
        tension=tension+pressure
        breath=breath-.4*pressure
    if sections or contour is not None:
        breath=breath+air
        tension=tension+effort
    f0=(440*2**((pitch-69)/12)).astype(np.float32)
    gender,speed=vowel_controls(phones,frames[0],vowel_strength)
    if japanese and line.get('form_attacks'):
        japanese_attacks(phones,frames[0],speed,breath,tension)
    if sections or (reprise and contour is not None):
        vowels,_=vowel_controls(phones,frames[0],1.)
        gender=np.clip(gender+vowels*color,-1,1)
    mel=run('acoustic',tokens=ids(''),languages=languages,durations=frames,f0=f0,
            tension=tension,breathiness=breath,gender=gender,velocity=speed,
            spk_embed=speaker('',n),depth=np.array(.3,np.float32),steps=steps)[0]
    if rhotic_start is not None:
        mel=rhotic_mel(mel,pad,rhotic_start,rhotic_motion)
    if sections:
        f0[:,np.repeat(np.isin(phones,['SP','AP']),frames[0])]=0
    if japanese==['AP']:
        f0=np.zeros_like(f0)
    wave=run('dsvocoder/chiaki_vocoder_2026.12.2',mel=mel,f0=f0)[0].reshape(-1)
    size=round(sum(ms for _,ms in notes)*RATE/1000)
    audio=wave[pad*512:pad*512+size]
    if len(audio)!=size or not np.isfinite(audio).all() or np.std(audio)<(.00001 if japanese==['AP'] else .001):
        raise ValueError('Invalid sung guide')
    return audio

if __name__=='__main__':
    import soundfile as sf
    from singing_quality import Diction
    base=ROOT/'work/practice-e2e'
    out=base/'svs-pilot'
    out.mkdir(exist_ok=True)
    d=Diction(ROOT)
    with bank() as z:
        (out/'terms.txt').write_bytes(z.read('Chiaki/terms.txt'))
        (out/'credits.txt').write_text(CREDIT,encoding='utf8')
        for name in ('composition','story'):
            line=json.loads((base/name/'report.json').read_text())['phraseScore'][0]
            english='--english' in sys.argv
            timing=[]
            guide=sing(z,line,d.dictionary,english=english,timing=timing)
            if english:
                (out/(name+'-en.json')).write_text(json.dumps(timing))
            guide*=min(.9/max(abs(guide)),.1/np.std(guide))
            sf.write(out/(name+('-en.wav' if english else '-guide.wav')),guide,RATE)
            print(name,len(guide),np.std(guide))
