"""Independent English phone targets and same-take sound repairs."""
import re
from difflib import SequenceMatcher
from typing import NamedTuple
import numpy as np

# Output indices for vitouphy/wav2vec2-xls-r-300m-timit-phoneme, revision efb7ae9.
LABELS = '_ AA AE AH AW AY B CH D DH DX EH ER EY F G _ HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z'.split()
IDS = {label:i for i,label in enumerate(LABELS) if label != '_'}
IDS.update(AO=1, ZH=31)
VOWELS = {1,2,3,4,5,11,12,13,18,19,26,27,34,35}
FRICATIVES = {14,30,31,33}
VOICED = VOWELS | {IDS[p] for p in ('L','M','N','NG','R','V','W','Y','Z','DH')}
RATE = 16000


class Sound(NamedTuple):
    label: int
    frame: int
    confidence: float


def recognize(model, x):
    import torch
    with torch.inference_mode():
        audio = torch.from_numpy(np.asarray(x, dtype=np.float32))
        audio = (audio-audio.mean()) / audio.std().clamp_min(1e-5)
        scores = model(audio[None]).logits[0].softmax(-1).cpu().numpy()
    result = []
    labels = scores.argmax(axis=1)
    for a,b in zip(np.r_[0,np.flatnonzero(np.diff(labels))+1],
                   np.r_[np.flatnonzero(np.diff(labels))+1,len(labels)]):
        k = int(labels[a])
        if k in IDS.values():
            frame = int(a+np.argmax(scores[a:b,k]))
            result.append(Sound(k,frame,float(scores[frame,k])))
    return result


def predict_spelling(word,weights):
    """Greedy English G2P from the local g2p_en 2.1.0 GRU checkpoint."""
    import torch
    if not re.fullmatch('[a-z]{2,30}',word):
        return ()
    symbols = ['_']*4
    for token in 'AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split():
        symbols.extend([token]*(4 if token=='UW' else 3 if token[0] in 'AEIOU' else 1))
    def step(prefix,token,state):
        x = weights[prefix+'_emb'][token]
        def gates(kind,v):
            a = weights[prefix+'_w_'+kind]@v+weights[prefix+'_b_'+kind]
            return a.chunk(3)
        r,z,n = gates('ih',x)
        u,v,w = gates('hh',state)
        proposal = torch.tanh(n+torch.sigmoid(r+u)*w)
        return torch.lerp(proposal,state,torch.sigmoid(z+v))
    with torch.inference_mode():
        state = torch.zeros(weights['enc_w_hh'].shape[1])
        for token in [ord(c)-97+3 for c in word]+[2]:
            state = step('enc',token,state)
        phones = []
        token = 2
        for _ in range(20):
            state = step('dec',token,state)
            token = int((weights['fc_w']@state+weights['fc_b']).argmax())
            if token==3:
                return tuple(phones)
            if token<4 or token>=len(symbols):
                break
            phones.append(symbols[token])
    return ()


def spelling_weights(folder):
    import torch
    with np.load(folder/'spelling-v1.npz',allow_pickle=False) as data:
        return {k:torch.from_numpy(data[k]).float() for k in data.files}


def kana_reading(word):
    """Map kana to approximate English phones. The recording supplies duration."""
    import unicodedata
    kana = ''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c
                   for c in unicodedata.normalize('NFKC',word))
    rows = ('あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの',
            'はひふへほ','まみむめも','らりるれろ','がぎぐげご','ざじずぜぞ',
            'だぢづでど','ばびぶべぼ','ぱぴぷぺぽ','や ゆ よ','わ   を')
    table = {ch:((onset,vowel) if onset else (vowel,))
             for row,onset in zip(rows,['']+'K S T N HH M R G Z D B P Y W'.split())
             for ch,vowel in zip(row,('AA','IY','UW','EH','OW')) if ch!=' '}
    table.update(し=('SH','IY'),ち=('CH','IY'),つ=('T','S','UW'),ふ=('F','UW'),
                 じ=('JH','IY'),ぢ=('JH','IY'),づ=('Z','UW'),ん=('N',),を=('OW',))
    result = []
    for i,ch in enumerate(kana):
        if ch=='ー' and i and kana[i-1] in table and kana[i-1]!='ん':
            continue
        if ch in 'ゃゅょ' and i and kana[i-1] in 'きしちにひみりぎじびぴ':
            result.pop()
            if result[-1] not in ('SH','CH','JH'):
                result.append('Y')
            result.append(dict(ゃ='AA',ゅ='UW',ょ='OW')[ch])
        elif ch in table:
            result.extend(table[ch])
        else:
            return ()
    return tuple(result)


def resolve_spelling(word,dictionary,names,predict):
    """Require a lexical source and corroboration for inferred variants."""
    if not word.isascii():
        reading = kana_reading(word)
        if reading:
            return reading,'kana'
    if not re.fullmatch('[a-z]{2,30}',word):
        return (), 'unresolved'
    forms = names.get(word)
    if isinstance(forms,list) and len(forms)==1 and isinstance(forms[0],list):
        phones = tuple(str(p).rstrip('012') for p in forms[0])
        if len(phones)>=2 and all(p in IDS for p in phones):
            return phones,'name'
    if len(word)<5:
        return (),'unresolved'
    guess = predict(word)
    if len(guess)<3 or not all(p in IDS for p in guess):
        return (),'unresolved'
    # A near spelling must sound identical to the model, even when the
    # dictionary records a pronunciation the predictor cannot infer directly.
    variants = set()
    for i in range(len(word)+1):
        head,tail = word[:i],word[i:]
        if tail:
            variants.add(head+tail[1:])
        for letter in 'abcdefghijklmnopqrstuvwxyz':
            variants.add(head+letter+tail)
            if tail:
                variants.add(head+letter+tail[1:])
    nearby = sorted(v for v in variants if v!=word and v in dictionary)
    if len(nearby)>20:
        return (),'unresolved'
    supported = set()
    for neighbor in nearby:
        phones = tuple(dictionary[neighbor])
        if phones!=guess and predict(neighbor)!=guess:
            continue
        if neighbor+'(2)' in dictionary:
            return (),'unresolved'
        if len(phones)>=2 and all(p in IDS for p in phones):
            supported.add(phones)
    if len(supported)==1:
        return supported.pop(),'variant'
    return (),'unresolved'


def name_resolver(folder,dictionary):
    import json
    from functools import lru_cache
    try:
        names = json.loads((folder/'names-v1.json').read_text(encoding='utf8'))
        if not isinstance(names,dict):
            names = {}
    except (OSError,ValueError):
        names = {}
    @lru_cache(maxsize=1)
    def weights():
        try:
            return spelling_weights(folder)
        except (OSError,ValueError,RuntimeError):
            return {}
    @lru_cache(maxsize=512)
    def predict(word):
        try:
            return predict_spelling(word,weights()) if weights() else ()
        except (KeyError,RuntimeError,IndexError,ValueError):
            return ()
    @lru_cache(maxsize=256)
    def resolve(word):
        return resolve_spelling(word,dictionary,names,predict)
    return resolve


def targets(rows, dictionary, plan, resolve=None, evidence=None):
    """Use the original lyric spelling only where the transcript anchors it."""
    words = [word for _,word in rows]
    written = []
    for part in plan or []:
        if not isinstance(part,dict):
            continue
        for w in re.findall(r"[^\W\d_]+(?:['’][^\W\d_]+)?",str(part.get('pronunciationText','')).lower()):
            written.append((w.replace('’',"'"),part.get('start'),part.get('end')))
    text = [w for w,_,_ in written]
    anchored = {}
    for tag,a,b,c,d in SequenceMatcher(None,words,text,autojunk=False).get_opcodes():
        if tag=='equal':
            matches = [(i,i+1,c+i-a) for i in range(a,b)]
        elif tag=='replace' and d-c==1 and 1<=b-a<=3:
            before = a>0 and c>0 and words[a-1]==text[c-1]
            after = b<len(words) and d<len(text) and words[b]==text[d]
            at_start = a==c==0 and len(words)-b>=2 and words[b:b+2]==text[d:d+2]
            at_end = b==len(words) and d==len(text) and min(a,c)>=2 and words[a-2:a]==text[c-2:c]
            if not ((before and after) or at_start or at_end):
                continue
            matches = [(a,b,c)]
        else:
            continue
        for i,end,k in matches:
            word,start,stop = written[k]
            mid = (rows[i][0]+rows[end-1][0])/2
            if (isinstance(start,(int,float)) and isinstance(stop,(int,float))
                    and not start-.5<=mid<=stop+.5):
                continue
            if rows[end-1][0]-rows[i][0]>1.6:
                continue
            anchored[i] = (end,word,mid)
    result = []
    i = 0
    while i<len(rows):
        time,heard = rows[i]
        end,word,time = anchored.get(i,(i+1,heard,time))
        phones = dictionary.get(word,())
        if not phones and resolve and i in anchored:
            phones,source = resolve(word)
            if evidence is not None:
                evidence.append(dict(time=round(time,3),source=source))
        ambiguous = word+'(2)' in dictionary
        for p in phones or ['_']:
            result.append((IDS.get(p,-1),time,ambiguous or len(phones)<2))
        i = end
    return result


def alignment(wanted,heard):
    # Minimum edit alignment keeps repeated choruses in chronological order.
    n,m = len(wanted),len(heard)
    cost = [list(range(m+1))]
    for i,a in enumerate(wanted,1):
        row = [i]
        for j,b in enumerate(heard,1):
            row.append(min(cost[-1][j]+1,row[-1]+1,cost[-1][j-1]+(a!=b)))
        cost.append(row)
    pairs = []
    while n and m:
        if cost[n][m]==cost[n-1][m-1]+(wanted[n-1]!=heard[m-1]):
            pairs.append((n-1,m-1))
            n,m = n-1,m-1
        elif cost[n][m]==cost[n-1][m]+1:
            n -= 1
        else:
            m -= 1
    return pairs[::-1]


def candidates(expected, sounds, offset):
    wanted = [p for p,_,_ in expected]
    heard = [s.label for s in sounds]
    pairs = set(alignment(wanted,heard))
    for a,c in sorted(pairs):
        b,d = a+1,c+1
        if wanted[a]==heard[c] or (a-1,c-1) not in pairs or (b,d) not in pairs:
            continue
        goal,time,ambiguous = expected[a]
        sound = sounds[c]
        if (ambiguous or goal<0 or sound.confidence<.85 or abs(time-offset-sound.frame*.02)>1.2
                or wanted[a-1]!=heard[c-1] or wanted[b]!=heard[d]
                or min(sounds[c-1].confidence,sounds[d].confidence)<.55):
            continue
        # Common reduced vowels and dialectal substitutions are not proof of error.
        if {goal,sound.label} <= {3,18,35,34} or {goal,sound.label} <= {1,2,3}:
            continue
        if any(goal in group and sound.label in group for group in (VOWELS,FRICATIVES)):
            yield c,goal


def interval(sounds,i):
    center = sounds[i].frame
    return (max(center-5,(sounds[i-1].frame+center+1)//2),
            min(center+6,(sounds[i+1].frame+center+1)//2))


def audible(sounds,audio,sr):
    # CTC can infer a vowel from surrounding letters even across digital silence.
    # Exclude predictions centered in a dropout before aligning to the dictionary.
    hop = sr//50
    blocks = audio[:len(audio)//hop*hop].reshape(-1,hop)
    quiet = np.sqrt(np.mean(blocks**2,axis=1))<.0005
    result = []
    for sound in sounds:
        i = sound.frame
        if sound.label in VOICED and 0<=i<len(quiet):
            if any(quiet[a:a+3].all() for a in range(max(0,i-2),min(i+1,len(quiet)-2))):
                continue
        result.append(sound)
    return result


def omissions(expected, sounds, offset, audio, sr):
    """Require one dictionary deletion between reliable sounds and a quiet slot."""
    labels = [p for p,_,_ in expected]
    pairs = alignment(labels,[s.label for s in sounds])
    hop = sr//50
    blocks = audio[:len(audio)//hop*hop].reshape(-1,hop)
    levels = np.sqrt(np.mean(blocks**2,axis=1))
    for (a,i),(b,j) in zip(pairs,pairs[1:]):
        if b!=a+2 or j!=i+1:
            continue
        goal,time,ambiguous = expected[a+1]
        left,right = sounds[i],sounds[j]
        if (ambiguous or goal not in (FRICATIVES | VOICED) or goal in (left.label,right.label)
                or left.label!=labels[a] or right.label!=labels[b]
                or min(left.confidence,right.confidence)<.85
                or not 7<=right.frame-left.frame<=22 or right.frame>=len(levels)
                or abs(time-offset-(left.frame+right.frame)/100)>.85):
            continue
        # Do not fill long pauses or overwrite a weak but audible consonant.
        floor = min(levels[max(0,left.frame-1):left.frame+1].max(),
                    levels[right.frame:right.frame+2].max())
        if floor<(.002 if goal in VOICED else .005):
            continue
        quiet = np.flatnonzero(levels[left.frame+2:right.frame-1]<floor*.12)+left.frame+2
        if 3<=len(quiet)<=10 and quiet[-1]-quiet[0]+1==len(quiet):
            yield j,goal,(int(quiet[0]),int(quiet[-1])+1)


def crowded(expected,sounds,offset,audio,sr):
    """Find isolated deletions with two well-anchored vowel tails."""
    labels = [p for p,_,_ in expected]
    pairs = alignment(labels,[s.label for s in sounds])
    hop = sr//50
    for (a,i),(b,j) in zip(pairs,pairs[1:]):
        if b!=a+2 or j!=i+1 or not i or j+1>=len(sounds):
            continue
        goal,time,ambiguous = expected[a+1]
        left,right = sounds[i],sounds[j]
        if (ambiguous or goal not in VOICED | FRICATIVES or goal in (left.label,right.label)
                or left.label!=labels[a] or right.label!=labels[b]
                or {left.label,right.label}-VOWELS or min(left.confidence,right.confidence)<.92):
            continue
        gap = right.frame-left.frame
        center = (left.frame+right.frame+1)//2
        if not 14<=gap<=25 or abs(time-offset-center/50)>.55:
            continue
        half = 2 if gap>=18 else 1.5
        start = int(center-half)
        end = start+int(2*half)
        region = audio[left.frame*hop:right.frame*hop]
        if len(region)!=gap*hop or np.min(np.std(region.reshape(-1,hop),axis=1))<.003:
            continue
        yield j,goal,(start,end),(left.frame,right.frame)


def make_room(audio,sr,bounds,span,f0):
    """Shorten vowel tails at similar waveform phases. Preserve both anchors."""
    hop = sr//50
    out = audio.copy()
    for reverse in (False,True):
        view = out[::-1] if reverse else out
        lo,hi = (bounds[1],span[1]) if reverse else (bounds[0],span[0])
        notes = f0[2*min(lo,hi):2*max(lo,hi)]
        if not len(notes) or np.min(notes)<75 or np.ptp(1200*np.log2(notes))>210:
            return None
        start,end = (len(out)-lo*hop,len(out)-hi*hop) if reverse else (lo*hop,hi*hop)
        shift = (span[1]-span[0])*hop//2
        width = round(.020*sr)
        radius = min(shift//2,round(2.5*sr/np.median(notes)))
        choices = []
        # Search several crossfade positions to avoid consonant attacks.
        for first in range(start+hop//2,end-width-hop//4,hop//4):
            x = view[first:first+width].astype(float)
            samples = view[first+shift-radius:first+shift+width].astype(float)
            energies = np.convolve(samples*samples,np.ones(width),'valid')
            similarity = np.correlate(samples,x,'valid')/np.sqrt(energies*(x@x)+1e-16)
            choices.append((float(similarity.max()),first,shift-radius+int(similarity.argmax())))
        if not choices or max(choices)[0]<.55:
            return None
        _,first,step = max(choices)
        x = view[first:first+width].astype(float)
        moved = view[first+step:end+step].copy()
        w = np.sin(np.linspace(0,np.pi/2,width))**2
        moved[:width] = x*(1-w)+moved[:width]*w
        view[first:end] = moved
    # Fade the shortened tails into the forthcoming sound.
    a,b = (i*hop for i in span)
    out[a:b] = 0
    width = round(.006*sr)
    out[a-width:a] *= np.linspace(1,0,width)
    out[b:b+width] *= np.linspace(0,1,width)
    return out


def note_target(guide_pitch, take_pitch, span, shift):
    """Prefer sung notes. Only interpolate a silent guide across a steady note."""
    a,b = (2*i for i in span)
    notes = guide_pitch[a:b]*2**(shift/12)
    valid = np.flatnonzero(notes>50)
    if len(valid)>=max(4,.6*(b-a)):
        target = np.interp(np.arange(b-a),valid,notes[valid])
    else:
        edges = []
        for region in (take_pitch[max(0,a-10):a],take_pitch[b:b+10]):
            voiced = region[region>50]
            if len(voiced)<4:
                return None
            edges.append(np.median(voiced))
        if abs(1200*np.log2(edges[0]/edges[1]))>85:
            return None
        target = np.linspace(*edges,b-a)
    if not np.isfinite(target).all() or target.min()<75 or target.max()>1100:
        return None
    return target


def voiced_patch(audio,sr,span,donor,f0,target):
    """Overlap pitch-synchronous grains without resampling the vocal tract."""
    from singing_words import splice
    a,b,c,d = [round(frame*sr/50) for frame in (*span,*donor)]
    if target is None or max(b,d)>len(audio) or not (d<=a or c>=b):
        return None
    notes = f0[donor[0]*2:donor[1]*2]
    good = np.flatnonzero(notes>50)
    if len(good)<5 or len(good)<.65*len(notes):
        return None
    run = max(np.split(good,np.flatnonzero(np.diff(good)>1)+1),key=len)
    start = c+round(run[0]*sr/100)
    end = c+round((run[-1]+1)*sr/100)
    source = audio[start:min(end,d)]
    if not .55 <= len(source)/(b-a) <= 1.9:
        return None
    if abs(1200*np.log2(np.median(notes[run])/np.median(target)))>350:
        return None
    def cycles(hz,n):
        phase = np.cumsum(np.interp(np.arange(n)*100/sr,np.arange(len(hz)),hz))/sr
        return np.flatnonzero(np.diff(np.floor(phase)))
    marks = cycles(notes[run],len(source))
    if len(marks)<4:
        return None
    wave = np.zeros(b-a)
    weight = np.zeros_like(wave)
    for pos in np.r_[0,cycles(target,len(wave)),len(wave)-1]:
        k = int(np.clip(round(pos*(len(marks)-1)/len(wave)),1,len(marks)-2))
        radius = max(marks[k+1]-marks[k],marks[k]-marks[k-1])
        shifts = np.arange(max(-radius,-pos,-marks[k]),min(radius+1,len(wave)-pos,len(source)-marks[k]))
        window = .5+.5*np.cos(np.pi*shifts/radius)
        wave[pos+shifts] += source[marks[k]+shifts]*window
        weight[pos+shifts] += window
    if weight.min()<.05:
        return None
    wave /= weight
    level = np.sqrt(np.mean(wave**2))
    if level<.003 or not np.isfinite(wave).all():
        return None
    flank = np.r_[audio[max(0,a-sr//10):a],audio[b:b+sr//10]]
    gain = np.clip(np.sqrt(np.mean(flank**2))/level,.65,1.35)
    replacement = audio.copy()
    replacement[a:b] = wave*min(gain,.97/np.max(abs(wave)))
    return splice(audio,replacement,a,b,sr)


def natural_patch(audio,sr,span,donor,f0,target):
    """Use an intact matching note when the neighboring phones also match."""
    from singing_words import splice
    if target is None:
        return None
    width = span[1]-span[0]
    start = (sum(donor)-width)//2
    if abs(width-(donor[1]-donor[0]))>2 or start<0:
        return None
    source = f0[start*2:(start+width)*2]
    if len(source)!=len(target) or np.mean(source>50)<.75:
        return None
    cents = abs(1200*np.log2(np.maximum(source,1)/target))
    if np.median(cents)>50 or np.mean(cents>100)>.25:
        return None
    a,b,c = [round(frame*sr/50) for frame in (*span,start)]
    if not (c+b-a<=a or c>=b) or c+b-a>len(audio):
        return None
    replacement = audio.copy()
    replacement[a:b] = audio[c:c+b-a]
    return splice(audio,replacement,a,b,sr)


def patch_sound(audio, sr, span, donor, missing=False):
    from scipy.signal import resample
    from singing_words import splice
    a,b,c,d = [round(frame*sr/50) for frame in (*span,*donor)]
    if missing:
        # Phone timestamps can include the beginning of the next vowel.
        # Keep only contiguous noisy frames and center them without stretching.
        hop = sr//50
        frames = audio[c:d]
        power = abs(np.fft.rfft(frames[:len(frames)//hop*hop].reshape(-1,hop)))**2
        noisy = np.flatnonzero(power[:,30:].sum(1)>.65*power.sum(1))
        if len(noisy)<3:
            return None
        run = max(np.split(noisy,np.flatnonzero(np.diff(noisy)>1)+1),key=len)
        size = min(b-a,len(run)*hop)
        if size<.6*(b-a):
            return None
        c += int(run[0])*hop+(len(run)*hop-size)//2
        d = c+size
        a += (b-a-size)//2
        b = a+size
    if min(b-a,d-c)<.055*sr or not .85 <= (b-a)/(d-c) <= 1.18 or max(b,d)>len(audio):
        return None
    segment = resample(audio[c:d],b-a)
    if missing:
        # A silent destination has no useful loudness reference.
        if np.sqrt(np.mean(segment**2))<.002:
            return None
        gain = 1.
    else:
        gain = np.linalg.norm(audio[a:b])/max(1e-8,np.linalg.norm(segment))
    if not .4 <= gain <= 2.5 or np.max(abs(segment))*gain>.98:
        return None
    replacement = audio.copy()
    replacement[a:b] = segment*gain
    return splice(audio,replacement,a,b,sr)


def verified(before, after, index, goal):
    # CTC can change its decoding of distant, sample-identical audio. Check
    # the two adjacent sounds on either side using their timestamps.
    matches = [i for i,s in enumerate(after) if abs(s.frame-before[index].frame)<=3
               and s.label==goal and s.confidence>=.8]
    if len(matches)!=1:
        return False
    for k in (-2,-1,1,2):
        if 0<=index+k<len(before):
            j = matches[0]+k
            if not 0<=j<len(after) or before[index+k].label!=after[j].label or abs(before[index+k].frame-after[j].frame)>2:
                return False
    return True


# IPA tokens for the pinned English phone recognizer. No lyric text is sent
# to the synthesizer. The process receives only these fixed pronunciations.
IPA = '_ ɑ æ ə aʊ aɪ b tʃ d ð ɾ ɛ ɝ eɪ f ɡ _ h ɪ i dʒ k l m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z'.split()


def speech_seed(pattern,*,strong_ah=False):
    if not 3<=len(pattern)<=6 or any(p not in IDS.values() for p in pattern):
        return None
    ipa = ''.join('ʌ' if strong_ah and i==1 and p==IDS['AH'] else IPA[p]
                  for i,p in enumerate(pattern))
    unit = '<phoneme alphabet="ipa" ph="'+ipa+'">ah</phoneme>'
    return _speak(''.join('<prosody rate="'+rate+'">ah, '+unit+' mah.</prosody>'
                          for rate in ('medium','fast','slow')))


def _speak(body):
    import os,subprocess,tempfile
    from pathlib import Path
    import librosa
    # A fixed command reads the SSML via stdin. Never interpolate shell arguments.
    script = """
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
[Console]::InputEncoding=[Text.Encoding]::UTF8
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Male,[System.Speech.Synthesis.VoiceAge]::Adult,0,[Globalization.CultureInfo]::GetCultureInfo('en-US'))
  $s.SetOutputToWaveFile([IO.Path]::Combine([Environment]::CurrentDirectory,'seed.wav'))
  $s.SpeakSsml([Console]::In.ReadToEnd())
} finally { $s.Dispose() }
"""
    ssml = ('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">'
            + body+'</speak>')
    exe = Path(os.environ['SystemRoot'])/'System32/WindowsPowerShell/v1.0/powershell.exe'
    with tempfile.TemporaryDirectory(prefix='mana-phones-') as folder:
        subprocess.run([str(exe),'-NoProfile','-NonInteractive','-Command',script],
                       cwd=folder,input=ssml.encode('utf8'),timeout=25,check=True,
                       stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,
                       creationflags=subprocess.CREATE_NO_WINDOW)
        return librosa.load(Path(folder)/'seed.wav',sr=RATE)[0]


def generate_units(review,pattern,listen,down):
    import subprocess,torch
    c = review.converter
    if getattr(c,'profile',{}).get('profileId')!='mousey-trained-v2':
        return []
    try:
        seed = speech_seed(pattern)
        if seed is None:
            return []
        with torch.random.fork_rng(devices=[]):
            torch.random.default_generator.manual_seed(42)
            voice = c.render(seed.copy(),12,c.settings('clear'))
        if not np.isfinite(voice).all():
            return []
        heard = listen(down(voice))
        units = []
        for i in range(len(heard)-len(pattern)+1):
            block = heard[i:i+len(pattern)]
            if ([q.label for q in block[1:-1]]==list(pattern[1:-1])
                    and min(q.confidence for q in block[1:-1])>=.8
                    and block[-1].frame-block[0].frame<=30
                    and all(q.frame<r.frame for q,r in zip(block,block[1:]))):
                units.append((voice,block))
        return units
    except (OSError,ValueError,KeyError,RuntimeError,subprocess.SubprocessError):
        return []


def attach_unit(audio,sr,voice,block):
    # Frame-aligned scratch space lets the existing splicers use a generated
    # donor. Only the original song-length prefix may leave this module.
    hop = sr//50
    shift = len(audio)//hop+2
    extended = np.concatenate((np.pad(audio,(0,shift*hop-len(audio))),voice))
    return extended,[q._replace(frame=q.frame+shift) for q in block]


def fast_groups(expected,sounds,offset,allow_new=False):
    """Find shortened consonant sequences bounded by two aligned vowels."""
    labels = [p for p,_,_ in expected]
    heard = [q.label for q in sounds]
    anchors = [(a,i) for a,i in alignment(labels,heard)
               if labels[a] in VOWELS and labels[a]==heard[i] and sounds[i].confidence>=.85]
    for (a,i),(b,j) in zip(anchors,anchors[1:]):
        group = labels[a+1:b]
        actual = heard[i+1:j]
        if (not 1<=len(group)<=4 or len(actual)>=len(group) or
                any(p<0 or p in VOWELS or ambiguous for p,_,ambiguous in expected[a+1:b])):
            continue
        # Preserve order and never reinterpret a different consonant as a deletion.
        remaining = iter(group)
        if not all(p in remaining for p in actual):
            continue
        start,end = sounds[i].frame,sounds[j].frame
        if not 4+2*len(group)<=end-start<=min(20,8+3*len(group)):
            continue
        if any(abs(t-offset-(start+end)/100)>.55 for _,t,_ in expected[a+1:b]):
            continue
        pattern = labels[a:b+1]
        donors = []
        for k in range(len(heard)-len(pattern)+1):
            stop = k+len(pattern)-1
            if not (stop<i or k>j) or heard[k:stop+1]!=pattern:
                continue
            block = sounds[k:stop+1]
            duration = block[-1].frame-block[0].frame
            if (min(q.confidence for q in block)<.82 or
                    not end-start<=duration<=1.35*(end-start)):
                continue
            donors.append((duration,k,stop))
        if donors or allow_new:
            yield i,j,group,sorted(donors)


def fit_group(audio,sr,span,block,trim=False):
    """Shorten sustained parts of the repeat while retaining the stop releases."""
    from singing_words import splice
    hop = sr//50
    a,b = (v*hop for v in span)
    c,d = block[0].frame*hop,block[-1].frame*hop
    if min(a,c)<0 or max(b,d)>len(audio) or not (d<=a or b<=c):
        return None
    piece = audio[c:d].copy()
    # Remove one 10 ms slice per iteration, away from plosive centers.
    step = hop//2
    remove = len(piece)-(b-a)
    if remove<0 or remove>.27*len(piece) or remove%step:
        return None
    if trim and remove:
        # Spend the timing difference on vowel edges, preserving articulation.
        left = (block[1].frame-block[0].frame)*hop-hop
        right = (block[-1].frame-block[-2].frame)*hop-hop
        if min(left,right)<0 or left+right<remove:
            return None
        cut = max(remove-right,min(left,remove//2))
        piece = piece[cut:cut+b-a].copy()
        remove = 0
    protected = np.zeros(len(piece),bool)
    for q in block[1:-1]:
        if q.label in (6,7,8,15,20,21,28,32):
            center = q.frame*hop-c
            protected[max(0,center-hop):center+hop] = True
    for _ in range(remove//step):
        choices = []
        for pos in range(hop,len(piece)-hop-2*step+1,step//4):
            if protected[pos:pos+2*step].any():
                continue
            left,right = piece[pos:pos+step],piece[pos+step:pos+2*step]
            # Prefer similar waveforms or quiet closures over transitions.
            choices.append((float(np.mean((left-right)**2)),pos))
        if not choices:
            return None
        _,pos = min(choices)
        weight = np.sin(np.linspace(0,np.pi/2,step))**2
        piece[pos:pos+step] += weight*(piece[pos+step:pos+2*step]-piece[pos:pos+step])
        piece = np.r_[piece[:pos+step],piece[pos+2*step:]]
        protected = np.r_[protected[:pos+step],protected[pos+2*step:]]
        protected[pos:pos+step] = True
    edges = np.r_[audio[a:a+hop],audio[b-hop:b]]
    reference = np.r_[piece[:hop],piece[-hop:]]
    gain = np.linalg.norm(edges)/max(1e-8,np.linalg.norm(reference))
    if not .55<=gain<=1.8 or np.max(abs(piece))*gain>.98:
        return None
    copy = audio.copy()
    copy[a:b] = piece*gain
    return splice(audio,copy,a,b,sr)


def insert_release(audio,sr,anchors,block):
    """Restore the attack inside an otherwise intact group."""
    from singing_words import splice
    labels = [q.label for q in block]
    heard = [q.label for q in anchors]
    gaps = [i for i in range(1,len(block)-1) if labels[:i]+labels[i+1:]==heard]
    if len(gaps)!=1:
        return None
    i = gaps[0]
    hop = sr//50
    left,right = anchors[i-1].frame,anchors[i].frame
    if right-left<4:
        return None
    center = (left+right)*hop//2
    radius = min(3*hop,(right-left)*hop//2)
    source = block[i].frame*hop
    if source<radius or source+radius>len(audio) or abs(source-center)<2*radius:
        return None
    replacement = audio.copy()
    replacement[center-radius:center+radius] = audio[source-radius:source+radius]
    return splice(audio,replacement,center-radius,center+radius,sr)


def inner_group(audio,sr,anchors,block):
    """Keep the original vowel edges and splice inside the surviving consonants."""
    from singing_words import splice
    hop = sr//50
    a,b = anchors[0].frame,anchors[-1].frame
    c,d = block[0].frame,block[-1].frame
    # Transfer the consonant sequence in one piece. Protect the transitions
    # into both vowels by retaining at least 20 ms at either boundary.
    center = (a+b)*hop//2
    source = (c+d)*hop//2
    half = min((b-a-2)*hop//2,max(source-block[1].frame*hop,
                                   block[-2].frame*hop-source)+hop)
    if half<2*hop or abs(center-source)<2*half:
        return None
    replacement = audio.copy()
    replacement[center-half:center+half] = audio[source-half:source+half]
    return splice(audio,replacement,center-half,center+half,sr)


def group_verified(before,after,i,j,group):
    # Require the complete cluster and keep both vowel onsets on the beat.
    left,right = before[i],before[j]
    labels = [left.label,*group,right.label]
    for k in range(len(after)-len(labels)+1):
        block = after[k:k+len(labels)]
        if ([q.label for q in block]!=labels or min(q.confidence for q in block)<.75
                or abs(block[0].frame-left.frame)>1 or abs(block[-1].frame-right.frame)>1):
            continue
        if all(0<=v<len(after) and before[u].label==after[v].label and
               abs(before[u].frame-after[v].frame)<=2
               for u,v in [(i-1,k-1),(j+1,k+len(labels))] if 0<=u<len(before)):
            return True
    return False


def repair_groups(review,guide,audio,expected,offset,listen,down,sounds,events,generate=None):
    from singing_review import score
    from singing_quality import drift
    current = audio
    sr = review.converter.sample_rate
    for i,j,group,donors in fast_groups(expected,sounds,offset,generate is not None):
        a,b = sounds[i].frame,sounds[j].frame
        start,end = offset+a/50,offset+b/50
        if any(e['start']<end and e['end']>start for e in events):
            continue
        event = dict(start=start,end=end,status='review',fastGroup=True,
                     heard=' '.join(LABELS[q.label] for q in sounds[i+1:j]) or 'missing',
                     target=' '.join(LABELS[p] for p in group))
        events.append(event)
        baseline = None
        options = [(d,k,s,method) for method in ('release','edges','middle','compress')
                   for d,k,s in donors[:2] if method!='compress' or d!=b-a]
        def sources():
            for duration,k,stop,method in options:
                yield current,sounds[k:stop+1],duration,method,False
            if generate is None:
                return
            pattern = (sounds[i].label,*group,sounds[j].label)
            for voice,unit in generate(pattern):
                if [q.label for q in unit]!=list(pattern):
                    continue
                duration = unit[-1].frame-unit[0].frame
                if not b-a<=duration<=1.38*(b-a):
                    continue
                extended,block = attach_unit(current,sr,voice,unit)
                for method in ('release','edges','middle'):
                    yield extended,block,duration,method,True
        for source,block,duration,method,generated in sources():
            if method=='release':
                trial = insert_release(source,sr,sounds[i:j+1],block)
            elif method=='middle':
                trial = inner_group(source,sr,sounds[i:j+1],block)
            else:
                trial = fit_group(source,sr,(a,b),block,method=='edges')
            if trial is None:
                continue
            trial = trial[:len(current)].copy()
            y = down(trial)
            if not group_verified(sounds,audible(listen(y),trial,sr),i,j,group):
                continue
            if baseline is None:
                x = down(current)
                pitch,f = review.f0(guide),review.f0(x)
                anchor = review.encoder(guide)
                try:
                    baseline = score(review.refs,review.encoder(x),anchor,pitch,f,review.shift)
                except ValueError:
                    break
                if drift(baseline):
                    break
            g = review.f0(y)
            if min(len(f),len(g))<=2*b:
                continue
            edges = np.array([a*2,b*2])
            if (min(f[edges].min(),g[edges].min())<50 or
                    np.max(abs(1200*np.log2(g[edges]/f[edges])))>70):
                continue
            old = baseline
            try:
                new = score(review.refs,review.encoder(y),anchor,pitch,g,review.shift)
            except ValueError:
                continue
            if (drift(new) or new['similarity']<old['similarity']-.002
                    or new['score']<old['score']-.002 or new['offNote']>old['offNote']+.01
                    or new['guideSimilarity']>old['guideSimilarity']+.005):
                continue
            event.update(status='repaired',generated=generated,method=method,shortenedMs=20*(duration-b+a) if method in ('edges','compress') else 0)
            current = trial
            break
    return current


def lyric_names(plan,dictionary,resolve):
    """Return timed name candidates independently of the word transcript."""
    for part in plan or ():
        if not isinstance(part,dict):
            continue
        a,b = part.get('start'),part.get('end')
        if not all(isinstance(t,(int,float)) for t in (a,b)) or not 0<b-a<=12:
            continue
        words = re.findall(r"[^\W\d_]+(?:['’][^\W\d_]+)?",str(part.get('pronunciationText','')))
        for i,token in enumerate(words):
            word = token.lower()
            if word in dictionary:
                if not i or not token.istitle() or word+'(2)' in dictionary:
                    continue
                phones,kind = dictionary[word],'dictionary'
            else:
                phones,kind = resolve(word)
            if not 4<=len(phones)<=16 or any(p not in IDS for p in phones):
                continue
            left = dictionary.get(words[i-1].lower(),()) if i else ()
            right = dictionary.get(words[i+1].lower(),()) if i+1<len(words) else ()
            if not left and not right:
                continue
            yield a,b,[IDS[p] for p in phones],IDS.get(left[-1]) if left else None,IDS.get(right[0]) if right else None,kind


def locate_name(name,marks,offset):
    """Match a unique sung word using its sounds and an adjacent lyric sound."""
    a,b,phones,left,right,kind = name
    hits = []
    for i,q in enumerate(marks):
        start = offset+q.frame/50
        if not a<=start<b or q.confidence<.5:
            continue
        if q.label!=phones[0] and not (q.label in FRICATIVES and phones[0] in FRICATIVES):
            continue
        # Allow a small number of missing or split phone peaks in a held note.
        for length in range(max(3,len(phones)-2),len(phones)+3):
            block = marks[i:i+length]
            if len(block)!=length or offset+block[-1].frame/50>b+.1 or block[-1].frame-q.frame>180:
                continue
            prior = marks[i-1] if i else None
            following = marks[i+length] if i+length<len(marks) else None
            if not ((prior and prior.label==left and q.frame-prior.frame<25 and prior.confidence>=.6)
                    or (following and following.label==right and following.frame-block[-1].frame<25
                        and following.confidence>=.6)):
                continue
            # Missing and extra vowel peaks must not displace a matching
            # consonant. Prefer contiguous exact runs before substitutions.
            equal = SequenceMatcher(None,phones[1:],[m.label for m in block[1:]],autojunk=False)
            pairs = [(0,0)]
            for tag,p1,p2,k1,k2 in equal.get_opcodes():
                if tag=='equal' or (tag=='replace' and p2-p1==k2-k1==1):
                    pairs.extend((p+1,k+1) for p,k in zip(range(p1,p2),range(k1,k2)))
            matches = [(p,k) for p,k in pairs if phones[p]==block[k].label and block[k].confidence>=.45]
            if len(matches)<max(3,.55*len(phones)) or not any(phones[p] in VOWELS for p,k in matches):
                continue
            if matches[-1][0]<len(phones)-2:
                continue
            hits.append((len(matches),i,block,pairs))
    if not hits or len({i for _,i,_,_ in hits})!=1:
        return None
    _,i,block,pairs = max(hits,key=lambda h:h[0])
    changes = []
    for p,k in pairs:
        mark = block[k]
        if mark.label==phones[p] or phones[p] not in FRICATIVES or mark.label not in FRICATIVES:
            continue
        if mark.confidence<.85 or not any(abs(other-p)==1 and phones[other]==block[n].label
                                         and block[n].confidence>=.8 for other,n in pairs):
            continue
        changes.append((mark,phones[p]))
    return dict(time=round(offset+block[0].frame/50,3),source=kind),changes


def confirmed_name_jobs(changes,sounds):
    """A mispronunciation must be present in both the guide and Mana's take."""
    for mark,goal in changes:
        hits = [i for i,q in enumerate(sounds) if 0<i<len(sounds)-1 and
                abs(q.frame-mark.frame)<=2 and q.label==mark.label and q.confidence>=.85]
        if len(hits)!=1:
            continue
        i = hits[0]
        a,b = interval(sounds,i)
        if b-a>=3:
            yield i,goal,(max(a,sounds[i].frame-2),b),False


def syllable_matches(name,marks,offset):
    """Identify a single substituted CV in an otherwise recognizable name."""
    a,b,phones,left,right,kind = name
    hits = {}
    for k in range(len(phones)-1):
        goal = tuple(phones[k:k+2])
        if goal[0] in VOWELS or goal[1] not in VOWELS:
            continue
        # One preceding weak vowel may disappear into a sustained consonant.
        for skip in (0,1):
            if skip and (not k or phones[k-1] not in VOWELS):
                continue
            prefix,suffix = phones[:k-skip],phones[k+2:]
            n = len(prefix)+2+len(suffix)
            if n<6:
                continue
            for i in range(len(marks)-n+1):
                block = marks[i:i+n]
                if offset+block[0].frame/50<a or offset+block[-1].frame/50>b:
                    continue
                if block[-1].frame-block[0].frame>180:
                    continue
                j = i+len(prefix)
                if not 0<j<len(marks)-2:
                    continue
                if not ((i and marks[i-1].label==left and marks[i-1].confidence>=.6
                         and block[0].frame-marks[i-1].frame<25) or
                        (i+n<len(marks) and marks[i+n].label==right and marks[i+n].confidence>=.6
                         and marks[i+n].frame-block[-1].frame<25)):
                    continue
                context = marks[i:j]+marks[j+2:i+n]
                if [q.label for q in context]!=prefix+suffix or min(q.confidence for q in context)<.45:
                    continue
                if sum(q.confidence>=.75 for q in context)<3:
                    continue
                hits[i,j,goal] = (marks[j],marks[j+1],goal)
    if len({i for i,j,goal in hits})!=1:
        return
    changes = [(p,q,goal) for p,q,goal in hits.values()
               if p.label not in VOWELS and q.label in VOWELS and
               p.label!=goal[0] and q.label!=goal[1] and min(p.confidence,q.confidence)>=.8]
    if len(changes)==1:
        yield changes[0]


def repeated_context(audio,sr,lo,hi,d):
    """Check that both sides of a donor are the same performance."""
    width = round(.3*sr)
    if min(lo,d)<width or max(hi,d+hi-lo)+width>len(audio):
        return False
    for start in (lo-width,hi):
        x = audio[start:start+width].astype(float)
        y = audio[start+d-lo:start+d-lo+width].astype(float)
        scale = np.linalg.norm(x)*np.linalg.norm(y)
        if not scale>width*.003**2 or np.dot(x,y)<.95*scale:
            return False
    return True


def sing_units(review,pattern,target,listen):
    """Convert a spoken articulation on the melody, never returning seed audio."""
    import librosa, subprocess, torch
    c = review.converter
    if getattr(c,'profile',{}).get('profileId')!='mousey-trained-v2':
        return
    width = len(target)//2
    goal=pattern[1:-1]
    size_phones=len(goal)
    contexts=[pattern,(IDS['AA'],*goal,IDS['AA'])]
    if size_phones>2:
        contexts.append((IDS['IY'],*goal,IDS['IY']))
    for context in dict.fromkeys(contexts):
        try:
            seed = speech_seed(context)
            if seed is None:
                continue
            marks = listen(seed)
            for i in reversed(range(1,len(marks)-size_phones)):
                block=marks[i:i+size_phones]
                left,p,q,right=marks[i-1],block[0],block[-1],marks[i+size_phones]
                if tuple(m.label for m in block)!=goal or any(
                        m.confidence<(.5 if size_phones>2 and m.label not in VOWELS else .85) for m in block):
                    continue
                a,b = max(left.frame+1,p.frame-2),min(right.frame-2,q.frame+4)
                if a<12 or (b+12)*320>len(seed) or not 4<=b-a<=30 or not .32<=(b-a)/width<=2:
                    continue
                clip = seed[(a-12)*320:(b+12)*320]
                fitted = librosa.effects.time_stretch(clip,rate=(b-a)/width)
                start = round(12*width/(b-a)*320)
                melody = np.interp(np.arange(len(fitted)//160)-start/160,np.arange(len(target)),target)
                for k,m in enumerate(block):
                    if m.label in VOICED:
                        continue
                    if size_phones==2:
                        if k==0:
                            melody[:round(start/160+(q.frame-a)*width/(b-a))]=0
                        continue
                    scale=2*width/(b-a)
                    lo=round(start/160+((block[k-1].frame+m.frame)/2-a)*scale) if k else 0
                    hi=round(start/160+((block[k+1].frame+m.frame)/2-a)*scale) if k+1<len(block) else len(melody)
                    melody[max(0,lo):hi]=0
                with torch.random.fork_rng(devices=[]):
                    torch.random.default_generator.manual_seed(42)
                    voice = c.render(fitted.copy(),12,c.settings('clear'),melody=melody)
                pos = round(start*c.sample_rate/RATE)
                size = round(width*c.sample_rate/50)
                unit = voice[pos:pos+size]
                if len(unit)==size and np.isfinite(unit).all() and np.std(unit)>.003:
                    yield unit
        except (OSError,ValueError,KeyError,RuntimeError,subprocess.SubprocessError):
            continue


def join_syllable(current,unit,lo,sr,voiced):
    """Blend inside the repair, keeping the central articulation on the beat."""
    trial = current.copy()
    n = len(unit)
    trial[lo:lo+n] = unit
    for reverse,is_voiced in ((False,voiced),(True,True)):
        old = current[lo:lo+n]
        new = unit
        dest = trial[lo:lo+n]
        if reverse:
            old,new,dest = old[::-1],new[::-1],dest[::-1]
        # Use short fades for a stop or fricative to preserve its attack.
        reach = min(n//2,round(.11*sr))
        width = min(reach//2,round((.018 if is_voiced else .005)*sr))
        if width<2:
            return None
        shift,gain,corr = 0,1.,0.
        if is_voiced:
            # Search inward only. Limit the pitch change while returning to
            # the original sample position after the crossfade.
            margin = min(round(.005*sr),int(.03*(reach-width)))
            ref = old[:width].astype(float)
            buf = new[:width+margin].astype(float)
            energy = np.convolve(buf*buf,np.ones(width),'valid')
            scores = np.correlate(buf,ref,'valid')/np.sqrt(energy*(ref@ref)+1e-16)
            best = int(scores.argmax())
            if scores[best]>.4 and scores[best]>scores[0]+.08:
                shift = best
            corr = np.clip(scores[shift],0,1)
            edge = min(width,round(.008*sr))
            before = np.std(old[:edge])
            after = np.std(new[shift:shift+edge])
            if min(before,after)>.003 and corr>.35:
                gain = np.clip(before/after,.65,2.)
        pos = np.arange(reach)
        taper = np.clip((reach-1-pos)/(reach-width),0.,1.)
        samples = np.interp(pos+shift*taper,pos,new[:reach])
        samples *= 1+(gain-1)*np.sin(taper*np.pi/2)**2
        w = np.sin(np.linspace(0,np.pi/2,width))**2
        # Preserve power for unrelated signals and avoid boosting coherent ones.
        samples[:width] = ((1-w)*old[:width]+w*samples[:width])/np.sqrt(
            1-2*w*(1-w)*(1-corr))
        dest[:reach] = samples
    if not np.all(np.isfinite(trial[lo:lo+n])) or np.max(abs(trial[lo:lo+n]))>=1:
        return None
    return trial


def vowel_color(samples,sr):
    """Broad spectral balance in dB, independent of the note's volume."""
    spectrum = abs(np.fft.rfft(samples*np.hanning(len(samples))))**2
    hz = np.fft.rfftfreq(len(samples),1/sr)
    bands = np.histogram(hz,[150,750,1500,2500,4000,6000,9000],weights=spectrum)[0]
    return 10*np.log10(np.maximum(bands,0)/max(spectrum.sum(),1e-12)+1e-8)


def phrase_texture(audio,sr,f0,ranges):
    """Level, periodicity and 2.5–9 kHz energy of voiced frames outside the edit."""
    features = []
    hop = sr//100
    for start,end in ranges:
        for k in range(max(0,start),min(end,len(f0),len(audio)//hop)-3,4):
            hz = np.median(f0[k:k+4])
            if not 75<=hz<=1100:
                continue
            part = audio[k*hop:(k+4)*hop].astype(float)
            level = np.std(part)
            if level<.003:
                continue
            part -= part.mean()
            period = round(sr/hz)
            left,right = part[:-period],part[period:]
            periodicity = (left@right)/max(1e-12,np.linalg.norm(left)*np.linalg.norm(right))
            spectrum = abs(np.fft.rfft(part*np.hanning(len(part))))**2
            presence = 10*np.log10(max(1e-7,spectrum[100:360].sum()/max(1e-9,spectrum.sum())))
            features.append((20*np.log10(level),periodicity,presence))
    return np.median(features,axis=0) if len(features)>=2 else None


def delivery_at(plan,time):
    if not isinstance(plan,(list,tuple)):
        return {}
    for part in plan:
        if not isinstance(part,dict):
            continue
        a,b = part.get('start'),part.get('end')
        if isinstance(a,(int,float)) and isinstance(b,(int,float)) and a<=time<b:
            return part
    return {}


def match_vowel(unit,current,sr,heard,goal,span,center,f0,target,plan=None,offset=0,details=None):
    """Transfer only broad vowel color from nearby matching sounds in this take."""
    a,b = span
    hop = sr//50
    mid = center-a
    if sr<20000 or mid<4 or b-center<4:
        return None
    def window(frame):
        return slice((frame-2)*hop,(frame+3)*hop)
    sample = unit[window(mid)]
    if np.std(sample)<.003:
        return None
    intent = delivery_at(plan,offset+center/50)
    references = []
    context = phrase_texture(current,sr,f0,[(2*a-32,2*a),(2*b,2*b+32)])
    for mark in sorted(heard,key=lambda m:abs(m.frame-center)):
        t = mark.frame
        if (mark.label!=goal or mark.confidence<.8 or abs(t-center)>200
                or t<2 or (t+3)*hop>len(current) or not (t+3<=a or t-2>=b)
                or any(abs(t-k)<5 for _,k,_ in references)):
            continue
        notes = f0[2*t-4:2*t+6]
        if (len(notes)!=10 or np.count_nonzero(notes>50)<9 or
                abs(1200*np.log2(np.median(notes)/target[2*mid]))>600):
            continue
        if np.std(current[window(t)])<=.003:
            continue
        source = delivery_at(plan,offset+t/50)
        mood,other = intent.get('mood'),source.get('mood')
        if mood and other and mood!=other and 'neutral' not in (mood,other):
            continue
        cost = abs(1200*np.log2(np.median(notes)/target[2*mid]))/600
        cost += abs(center-t)/400
        if intent and source is not intent:
            cost += .4
            if intent.get('gesture')!=source.get('gesture'):
                cost += .4
        # Do not use the original vowel being repaired, even for overlapping
        # windows. Periodicity is a proxy for noisy versus clear voicing.
        ranges = [(2*t-30,2*t-6),(2*t+6,2*t+30)]
        texture = phrase_texture(current,sr,f0,[(l,min(r,2*a)) for l,r in ranges]+
                                 [(max(l,2*b),r) for l,r in ranges])
        tilt = 0.
        if context is not None and texture is not None:
            db,noise,brightness = abs(context-texture)
            cost += db/12+noise/.45+brightness/16
            tilt = np.clip(context[2]-texture[2],-6,6)
        references.append((cost,t,tilt))
    if not references:
        return None
    selected = sorted(references)[:3]
    colors = [vowel_color(current[window(t)],sr)+tilt*np.array([-.2,-.1,0,.3,.4,.4])
              for _,t,tilt in selected]
    ref = np.average(colors,axis=0,weights=[np.exp(-cost) for cost,_,_ in selected])
    original = vowel_color(sample,sr)
    delta = np.where(np.minimum(ref,original)>-42,ref-original,0.)
    if np.max(abs(delta))<1.5:
        return None
    # A symmetric response preserves harmonic frequencies and phase. Fade
    # the EQ in after the onset and out before the next syllable.
    strength = np.clip(1.2-.2*selected[0][0],.35,1.)
    # Broad brightness changes are more transferable than individual
    # formant peaks across different registers and vocal gestures.
    slope = np.linspace(-1,1,len(delta))
    broad = slope*(slope@delta)/(slope@slope)
    correction = broad if np.linalg.norm(broad)>.5*np.linalg.norm(delta) else .65*delta+.35*broad
    gain = np.where(np.minimum(ref,original)>-42,np.clip(.5*strength*correction,-3,3),0.)
    start,end = (mid-4)*hop,len(unit)
    region = unit[start:end]
    pad = hop
    padded = np.pad(region,pad,mode='reflect')
    hz = np.fft.rfftfreq(len(padded),1/sr)
    curve = np.interp(hz,[0,450,1100,2000,3200,5000,7500,9900],np.r_[0,gain,0])
    shaped = np.fft.irfft(np.fft.rfft(padded)*10**(curve/20),n=len(padded))[pad:-pad]
    shaped *= np.std(region)/max(np.std(shaped),1e-9)
    fade = np.sin(np.linspace(0,np.pi/2,2*hop))**2
    w = np.ones(len(region))
    w[:len(fade)],w[-len(fade):] = fade,fade[::-1]
    result = unit.copy()
    result[start:end] += w*(shaped-region)
    if (np.max(abs(result))>=1 or not np.isfinite(result).all() or
            np.linalg.norm(vowel_color(result[window(mid)],sr)-ref)>=np.linalg.norm(original-ref)):
        return None
    if details is not None:
        details.update(referenceSeconds=[round(offset+t/50,3) for _,t,_ in selected],
                       strength=round(float(strength),3))
    return result


def nucleus_joins(current,unit,lo,sr,center,left,right):
    """Keep the existing consonants and fit a generated vowel to the sung envelope."""
    from scipy.ndimage import gaussian_filter1d
    hop=round(sr*.002)
    old=current[lo:lo+len(unit)]
    if lo<0 or len(old)!=len(unit) or len(unit)<round(.16*sr) or not np.isfinite(unit).all():
        return
    def envelope(audio):
        frames=audio[:len(audio)//hop*hop].reshape(-1,hop)
        return np.sqrt(gaussian_filter1d((frames**2).mean(1),7)+1e-6)
    ref,generated=envelope(old),envelope(unit)
    gain=np.interp(np.arange(len(unit)),np.arange(len(ref))*hop+hop/2,ref/generated)
    fitted=unit*np.clip(gain,.25,5)
    for onset,release in ((4,3),(3,4),(4,4),(3,3)):
        a,b=center-onset,center+release
        if a<left or b>right:
            continue
        start,end=round(a*sr/50),round(b*sr/50)
        if start<0 or end>len(unit):
            continue
        region=slice(start//hop,end//hop)
        if np.min(generated[region])<.003 or np.min(ref[region])<.003:
            continue
        trial=join_syllable(current,fitted[start:end],lo+start,sr,True)
        if trial is not None:
            yield trial,(a,b)


def generated_syllable(review,guide,current,heard,i,goal,span,listen,down,generate,event=None,offset=0):
    from singing_review import score
    from singing_quality import drift
    a,b = span
    sr = review.converter.sample_rate
    lo,hi = (round(t*sr/50) for t in span)
    if lo<0 or hi>len(current):
        return None
    x = down(current)
    pitch,f = review.f0(guide),review.f0(x)
    target = note_target(pitch,f,span,review.shift)
    if target is None:
        return None
    from singing_pitch import syllable_melody
    softened = syllable_melody(target,pitch[2*a:2*b],f[2*a:2*b])
    pattern = (heard[i-1].label,*goal,heard[i+len(goal)].label)
    nucleus=next((k for k,p in enumerate(goal) if p in VOWELS),1)
    def articulations():
        if not np.array_equal(softened,target):
            # Try one softened articulation before the original melody.
            for unit in generate(review,pattern,softened,listen):
                yield unit,softened
                break
        for unit in generate(review,pattern,target,listen):
            yield unit,target

    details = {}
    listening = {}
    if event is not None:
        event['listening'] = listening
    def candidates():
        from singing_words import splice
        from singing_listener import audition
        for unit,melody in articulations():
            listening['rendered']=listening.get('rendered',0)+1
            level = np.std(unit)
            if len(unit)!=hi-lo or not level>.003 or not np.all(np.isfinite(unit)):
                continue
            unit = unit*(np.std(current[lo:hi])/level)
            if np.max(abs(unit))>=1:
                continue
            matched = match_vowel(unit,current,sr,heard,goal[nucleus],span,heard[i+nucleus].frame,f,melody,
                                  getattr(review.converter,'delivery',None),offset,details)
            options = []
            for sound in (matched,unit):
                if sound is None:
                    continue
                aligned = join_syllable(current,sound,lo,sr,goal[0] in VOICED)
                replacement = current.copy()
                replacement[lo:hi] = sound
                fixed = splice(current,replacement,lo,hi,sr)
                for trial in (aligned,fixed):
                    if trial is not None:
                        options.append((down(trial),(trial,melody,sound is matched,None)))
            if len(goal)>2 and 0<nucleus<len(goal)-1:
                left,right=interval(heard,i+nucleus)
                for trial,bounds in nucleus_joins(current,unit,lo,sr,heard[i+nucleus].frame-a,left-a,right-a):
                    options.append((down(trial),(trial,melody,False,bounds)))
            passage = delivery_at(getattr(review.converter,'delivery',None),
                                  offset+heard[i+nucleus].frame/50)
            yield from audition(x,guide,options,a*320,b*320,listening,passage.get('listener'))

    for y,(trial,melody,matched,bounds),choice in candidates():
        if event and event.get('insideWord') and not bounds:
            continue
        if len(goal)>2:
            from singing_listener import preference_cost,tone_profile
            passage=delivery_at(getattr(review.converter,'delivery',None),offset+heard[i+nucleus].frame/50)
            prior=preference_cost(tone_profile(x[a*320:b*320]),passage.get('listener'))
            if event and event.get('styleOnly') and choice['listenerAdjustment']>=prior-.001:
                continue
            if (listening.get('originalRisk') is None or choice['risk']>listening['originalRisk']+.02
                    or choice['listenerAdjustment']>prior+.001):
                continue
        after = audible(listen(y),trial,sr)
        after = [s for s in after if not (heard[i-1].frame<s.frame<a and
                                          s.label in VOWELS and s.confidence<.6)]
        if not group_verified(heard,after,i-1,i+len(goal),goal):
            continue
        g = review.f0(y)
        notes = g[2*a:2*b]
        if len(notes)!=len(target) or np.mean(notes>50)<.6:
            continue
        valid = notes>50
        cents = abs(1200*np.log2(notes[valid]/melody[valid]))
        if np.median(cents)>50 or np.mean(cents>100)>.25:
            continue
        try:
            anchor = review.encoder(guide)
            old,new = [score(review.refs,review.encoder(v),anchor,pitch,h,review.shift)
                       for v,h in [(x,f),(y,g)]]
        except ValueError:
            continue
        if (drift(old) or drift(new) or new['similarity']<old['similarity']-.002
                or new['score']<old['score']-.002 or new['offNote']>old['offNote']+.01
                or new['guideSimilarity']>new['similarity']-.1):
            continue
        if len(goal)>2 and not (new['similarity']>old['similarity']+.001
                               or choice['listenerAdjustment']<prior-.001
                               or choice['risk']<listening['originalRisk']-.03):
            continue
        if matched and event is not None:
            event['vowelMatched'] = True
            event['toneContext'] = details
        listening['selected'] = choice
        if bounds:
            listening['vowelBlend']=[offset+(a+t)/50 for t in bounds]
        return trial
    return None


def repair_syllables(review,guide,current,offset,listen,down,jobs,events,generate=None):
    """Prefer a matching repetition, then check a new sung syllable."""
    from singing_review import score
    from singing_quality import drift
    from singing_words import splice
    sr = review.converter.sample_rate
    for p,q,goal in jobs:
        x = down(current)
        heard = audible(listen(x),current,sr)
        indices = [i for i in range(1,len(heard)-2)
                   if all(t.label==s.label and abs(t.frame-s.frame)<=2 and t.confidence>=.8
                          for t,s in zip(heard[i:i+2],(p,q)))]
        if len(indices)!=1:
            continue
        i = indices[0]
        # A weak vowel peak outside the edit can split a sustained lead-in.
        if (generate and i>=2 and heard[i-1].label in VOWELS and heard[i-1].confidence<.6
                and heard[i-1].frame<heard[i].frame-4):
            heard = heard[:i-1]+heard[i:]
            i -= 1
        left,right = heard[i-1],heard[i+2]
        if min(left.confidence,right.confidence)<.75:
            continue
        a = max(left.frame+2,heard[i].frame-4)
        b = min(right.frame-3,heard[i+1].frame+14)
        if not 7<=b-a<=30 or b<=heard[i+1].frame+1:
            continue
        start,end = offset+a/50,offset+b/50
        if any(e['start']<end and e['end']>start for e in events):
            continue
        event = dict(start=start,end=end,status='review',syllable=True,
                     heard=LABELS[p.label]+' '+LABELS[q.label],
                     target=' '.join(LABELS[t] for t in goal))
        events.append(event)
        for j in range(1,len(heard)-2):
            block = heard[j-1:j+3]
            if j>=2 and block[0].confidence<.4 and block[0].label in VOWELS:
                block = [heard[j-2],*block[1:]]
            if [s.label for s in block if s.confidence>=.8]!=[left.label,*goal,right.label]:
                continue
            shift = block[-1].frame-right.frame
            if (abs(shift)<=b-a or a+shift<0 or abs(block[0].frame-left.frame-shift)>2
                    or abs(block[1].frame-heard[i].frame-shift)>3
                    or abs(block[2].frame-heard[i+1].frame-shift)>3):
                continue
            lo,hi,d = [round(t*sr/50) for t in (a,b,a+shift)]
            donor = current[d:d+hi-lo]
            if len(donor)!=hi-lo or not .6*np.std(current[lo:hi])<np.std(donor)<1.6*np.std(current[lo:hi]):
                continue
            replacement = current.copy()
            replacement[lo:hi] = donor
            trial = splice(current,replacement,lo,hi,sr)
            pitch,f = review.f0(guide),review.f0(x)
            direct = trial
            tuned = False
            if goal[0] in VOICED:
                donor_span = (a+shift,b+shift)
                target = note_target(pitch,f,(a,b),review.shift)
                sung = f[2*donor_span[0]:2*donor_span[1]]
                if target is not None and len(sung)==len(target) and np.all(sung>50):
                    delta = abs(1200*np.log2(sung/target))
                    if np.median(delta)>50 or np.mean(delta>100)>.25:
                        # Retain the consonant attack and tune the voiced transition.
                        onset = block[1].frame-shift+2
                        if not a<onset<b-3:
                            continue
                        adjusted = voiced_patch(trial,sr,(onset,b),(onset+shift,b+shift),
                                                f,target[2*(onset-a):])
                        if adjusted is not None:
                            trial,tuned = adjusted,True
            y = down(trial)
            after = audible(listen(y),trial,sr)
            # CTC can split a weak vowel in unchanged audio before the edit.
            after = [s for s in after if not (left.frame<s.frame<a and
                                              s.label in VOWELS and s.confidence<.4)]
            if not group_verified(heard,after,i-1,i+2,goal):
                continue
            g = review.f0(y)
            region = slice(2*a,2*b)
            ref = pitch[region]*2**(review.shift/12)
            notes = g[region]
            if len(notes)!=len(ref) or not np.all(np.isfinite(notes)):
                continue
            valid = (notes>50)&(ref>50)
            if valid.sum()<max(6,.4*len(notes)):
                continue
            cents = abs(1200*np.log2(notes[valid]/ref[valid]))
            if np.median(cents)>50 or np.mean(cents>100)>.25:
                continue
            try:
                anchor = review.encoder(guide)
                old,new = [score(review.refs,review.encoder(v),anchor,pitch,h,review.shift)
                           for v,h in [(x,f),(y,g)]]
            except ValueError:
                continue
            if (drift(old) or drift(new) or new['offNote']>old['offNote']+.01
                    or new['guideSimilarity']>new['similarity']-.1):
                continue
            if new['similarity']<old['similarity']-.002 or new['score']<old['score']-.002:
                # A change of vowel can bias the speaker embedding. Only for a
                # repeated recording, compare tuning against the identical lyric.
                if (not tuned or new['similarity']<max(.6,old['similarity']-.015)
                        or new['similarity']-new['guideSimilarity']<.25
                        or not repeated_context(current,sr,lo,hi,d)):
                    continue
                raw = down(direct)
                try:
                    reference = score(review.refs,review.encoder(raw),anchor,pitch,review.f0(raw),review.shift)
                except ValueError:
                    continue
                if (drift(reference) or new['similarity']<reference['similarity']
                        or new['score']<=reference['score']
                        or new['offNote']>=reference['offNote']
                        or new['guideSimilarity']>reference['guideSimilarity']+.005):
                    continue
                event['matchedRepetition'] = True
            event.update(status='repaired',method='same-take',generated=False,retuned=tuned)
            current = trial
            break
        if generate and event['status']=='review':
            trial = generated_syllable(review,guide,current,heard,i,goal,(a,b),listen,down,generate,event,offset)
            if trial is not None:
                current = trial
                event.update(status='repaired',method='melody',generated=True)
    return current


def brighten_s(audio,sr,span):
    # Keep Mana's own unvoiced noise and envelope. A weak high band would
    # require excessive amplification and can introduce a whistle.
    from scipy.signal import butter,sosfiltfilt
    from singing_words import splice
    i,j = [round(t*sr/50) for t in span]
    if sr<16000 or i<0 or j>len(audio) or not .06*sr<=j-i<=.18*sr:
        return None
    part = audio[i:j]
    high = sosfiltfilt(butter(5,6500,fs=sr,btype='highpass',output='sos'),part)
    level,energy = np.std(part),np.std(high)
    if not 0<level<=4*energy:
        return None
    high *= level/energy
    if np.max(abs(high))>=1:
        return None
    trial = audio.copy()
    trial[i:j] = high
    return splice(audio,trial,i,j,sr)


def vowel_glide(audio,sr,span,center,notes):
    """Open the start of an over-closed EY while keeping the sung IY tail."""
    from scipy.signal import butter,sosfiltfilt
    from scipy.ndimage import gaussian_filter1d
    a,b=span
    f=notes[2*a:2*b]
    if (sr<16000 or b-a<8 or len(f)!=2*(b-a) or not np.all((f>150)&(f<440))
            or np.ptp(1200*np.log2(f))>140 or not a+2<center<b-2):
        return
    hop=sr//100
    region=slice(2*a*hop,2*b*hop)
    x=audio[region].astype(float)
    if len(x)!=2*(b-a)*hop or np.std(x)<.005:
        return
    def band(lo,hi):
        return sosfiltfilt(butter(2,[lo,hi],btype='bandpass',fs=sr,output='sos'),x)
    def energy(w):
        return gaussian_filter1d(np.mean(w.reshape(-1,hop)**2,axis=1),1)
    low,mid,front,high=band(235,420),band(510,880),band(1650,2250),band(2600,3600)
    env=np.interp(np.arange(len(x))/(2*hop),[0,2,center-a-1,b-a],[0,1,1,0])
    env[-1]=0
    for db in (4,7):
        change=mid*(10**(db/20)-1)+low*(10**(-db/35)-1)
        change+=front*(10**(db/30)-1)+high*(10**(-db/40)-1)
        y=x+env*change
        ratio=np.sqrt((energy(x)+1e-6)/(energy(y)+1e-6))
        gain=np.interp(np.arange(len(x))/hop,np.arange(len(ratio))+.5,ratio)
        y*=1+np.minimum(1,env*6)*(gain-1)
        if np.max(abs(y))>.98 or abs(20*np.log10(y.std()/x.std()))>1:
            continue
        trial=audio.copy()
        trial[region]=y
        yield trial


def sung_vowel_evidence(guide,lead,marks,sounds,index,goal,listen):
    """Compare anchored vowels in the passage and shorter contexts, at 16 kHz."""
    left,mid,right=sounds[index-1:index+2]
    center=mid.frame
    def vote(seq,shift):
        hits=[i for i,m in enumerate(seq) if abs(m.frame+shift-center)<=3 and m.label in VOWELS]
        if len(hits)!=1 or not 0<hits[0]<len(seq)-1:
            return None
        i=hits[0]
        a,v,b=seq[i-1:i+2]
        if (v.confidence<.6 or min(a.confidence,b.confidence)<.55 or
                a.label!=left.label or b.label!=right.label or
                abs(a.frame+shift-left.frame)>3 or abs(b.frame+shift-right.frame)>3):
            return None
        return v.label
    votes=[(vote(marks,0),vote(sounds,0))]
    for radius in (40,100):
        start,end=center-radius,center+radius
        # Center crops on the middle of the 20 ms prediction frame.
        hop=RATE//50
        lo,hi=start*hop+hop//2,end*hop+hop//2
        if lo<0 or hi>min(len(guide),len(lead)):
            continue
        def local(track):
            clip=track[lo:hi]
            return vote(audible(listen(clip),clip,RATE),lo/hop)
        votes.append((local(guide),local(lead)))
    shared=(mid.label,mid.label)
    mismatch=(goal,mid.label)
    valid=[pair for pair in votes if None not in pair]
    if len(valid)>=2 and all(pair==votes[0] for pair in valid):
        if votes[0]==shared:
            return 'shared delivery'
        if votes[0]==mismatch:
            return 'guide supports correction'
    return 'uncertain vowel'


def repair(review, guide, audio, expected, offset, listen, down, generate=None, name_changes=(), guide_marks=None):
    from singing_review import score
    from singing_quality import drift
    sr = review.converter.sample_rate
    current = audio
    sounds = audible(listen(down(current)),current,sr)
    events = []
    labels = [p for p,_,_ in expected]
    aligned = sum(labels[i]==sounds[j].label for i,j in alignment(labels,[s.label for s in sounds]))
    name_jobs = list(confirmed_name_jobs(name_changes,sounds))
    if aligned < max(5,.45*len(labels)):
        if not name_jobs:
            return current,0,events
        expected = []
        aligned = 0
    claimed = {job[0] for job in name_jobs}
    jobs = name_jobs+[(i,p,interval(sounds,i),False) for i,p in candidates(expected,sounds,offset)
                      if i not in claimed]
    # Insert from right to left so earlier indices remain valid.
    timing = {(i,p,span):bounds for i,p,span,bounds in crowded(expected,sounds,offset,audio,sr)}
    gaps = list(omissions(expected,sounds,offset,audio,sr))
    quiet = {i for i,_,_ in gaps}
    gaps += [key for key in timing if key[0] not in quiet]
    jobs += [(i,p,span,True) for i,p,span in sorted(gaps,reverse=True)]
    for index,goal,span,missing in jobs:
        previous = sounds
        if missing:
            sounds = sounds[:index]+[Sound(0,sum(span)//2,0.)]+sounds[index:]
        reshape = (not missing and index in claimed and goal==IDS['S']
                   and sounds[index].label==IDS['SH'])
        if reshape:
            end = min(sounds[index+1].frame-1,sounds[index].frame+4)
            if end>span[1] and not np.any(review.f0(down(current))[2*span[0]:2*end]>50):
                span = span[0],end
        event = dict(start=offset+span[0]/50,end=offset+span[1]/50,
                     heard='missing' if missing else LABELS[sounds[index].label],target=LABELS[goal],status='review')
        events.append(event)
        if (guide_marks is not None and not missing and index not in claimed
                and goal in VOWELS and sounds[index].label in VOWELS and span[1]-span[0]>=8):
            evidence=sung_vowel_evidence(guide,down(current),guide_marks,sounds,index,goal,listen)
            event['vowelEvidence']=evidence
            if evidence!='guide supports correction':
                continue
        donors = []
        for i,s in enumerate(sounds[1:-1],1):
            if s.label!=goal or s.confidence<.9 or abs(index-i)<=1:
                continue
            donor = interval(sounds,i)
            context = sum(sounds[i+j].label!=sounds[index+j].label for j in (-1,1))
            donors.append((context,abs(donor[1]-donor[0]-span[1]+span[0]),donor))
        bounds = timing.get((index,goal,span)) if missing and index not in quiet else None
        base = current
        if bounds:
            event.update(timingMs=20*(span[1]-span[0]),start=offset+bounds[0]/50,end=offset+bounds[1]/50)
            f = review.f0(down(current))
            base = make_room(current,sr,bounds,span,f)
            if base is None:
                sounds = previous
                continue
        pitched = missing and goal in VOICED
        if pitched:
            f = review.f0(down(current))
            pitch = review.f0(guide)
            target = note_target(pitch,f,span,review.shift)
        def attempts():
            if reshape:
                yield brighten_s(base,sr,span)
            if not missing and goal==IDS['EY'] and sounds[index].label==IDS['IY']:
                yield from vowel_glide(base,sr,span,sounds[index].frame,review.f0(down(base)))
            for context,_,donor in sorted(donors)[:3 if pitched else 2]:
                if pitched:
                    if context==0:
                        yield natural_patch(base,sr,span,donor,f,target)
                    yield voiced_patch(base,sr,span,donor,f,target)
                else:
                    yield patch_sound(base,sr,span,donor,missing)
        def fallback():
            if generate is None or (pitched and target is None):
                return
            if not missing and goal not in FRICATIVES:
                return
            pattern = (sounds[index-1].label,goal,sounds[index+1].label)
            units = generate(pattern)
            if not units and goal in FRICATIVES and index in claimed:
                # Isolate a difficult consonant between vowels when synthesis
                # merges it into a neighboring stop. Only its noise is spliced.
                units = generate((IDS['AY'],goal,IDS['AA']))
            for voice,unit in units:
                source,block = attach_unit(base,sr,voice,unit)
                donor = interval(block,1)
                if pitched:
                    donor_pitch = review.f0(down(voice))
                    shift = 2*(block[0].frame-unit[0].frame)
                    track = np.pad(donor_pitch,(shift,0))
                    yield voiced_patch(source,sr,span,donor,track,target)
                else:
                    # A generated fricative can dominate a soft lyric. Recheck a
                    # 6 dB quieter articulation if the initial splice fails.
                    first = patch_sound(source,sr,span,donor,True)
                    if first is not None:
                        yield first
                        quiet = first[:len(base)].copy()
                        a,b = [round(t*sr/50) for t in span]
                        quiet[a:b] = .5*(quiet[a:b]+base[a:b])
                        yield quiet
        def trials():
            for trial in attempts():
                yield False,trial
            for trial in fallback():
                yield True,trial
        for generated,trial in trials():
            if trial is None:
                continue
            trial = trial[:len(current)].copy()
            x,y = down(current),down(trial)
            updated = audible(listen(y),trial,sr)
            if not verified(sounds,updated,index,goal):
                continue
            pitch = review.f0(guide)
            anchor = review.encoder(guide)
            f,g = review.f0(x),review.f0(y)
            try:
                old,new = [score(review.refs,review.encoder(v),anchor,pitch,h,review.shift)
                           for v,h in [(x,f),(y,g)]]
            except ValueError:
                continue
            if (drift(old) or drift(new) or new['similarity']<old['similarity']-.002
                    or new['score']<old['score']-.002 or new['guideSimilarity']-new['similarity'] >
                    max(-.1,old['guideSimilarity']-old['similarity']+.005)):
                continue
            sl = slice(span[0]*2,span[1]*2)
            if bounds:
                nearby = np.r_[bounds[0]*2:sl.start-2,sl.stop+2:bounds[1]*2]
                if (len(nearby)==0 or np.any(g[nearby]<50) or
                        np.percentile(abs(1200*np.log2(g[nearby]/f[nearby])),90)>80):
                    continue
            if pitched:
                restored = g[sl]
                if len(restored)!=len(target) or np.mean(restored>50)<.75:
                    continue
                cents = abs(1200*np.log2(np.maximum(restored,1)/target))
                if np.median(cents)>50 or np.mean(cents>100)>.25:
                    continue
            elif goal in VOWELS:
                from singing_words import safe
                if not safe(old,new,pitch[sl]*2**(review.shift/12),f[sl],g[sl]):
                    continue
            elif bounds:
                if np.mean(g[sl]>50)>.5:
                    continue
            else:
                voiced = f[sl]>50
                if voiced.mean()>.35 or np.count_nonzero(voiced!=(g[sl]>50))>1:
                    continue
                if voiced.any() and np.any(abs(1200*np.log2(np.maximum(g[sl][voiced],1)/f[sl][voiced]))>60):
                    continue
            event.update(status='repaired',generated=generated)
            current = trial
            sounds = sounds.copy()
            sounds[index] = Sound(goal,sounds[index].frame,.8)
            break
        else:
            sounds = previous
    current = repair_groups(review,guide,current,expected,offset,listen,down,sounds,events,generate)
    return current,aligned+len(events),events



def sung_alignment(expected,guide_sounds,offset):
    """Monotone dictionary-to-guide matching. Duration varies with the melody."""
    n,m = len(expected),len(guide_sounds)
    scores = np.zeros((n+1,m+1))
    links = {}
    for i,(label,time,_) in enumerate(expected,1):
        for j,q in enumerate(guide_sounds,1):
            value = max(scores[i-1,j],scores[i,j-1])
            delta = abs(time-offset-q.frame/50)
            if q.label==label and q.confidence>=.55 and delta<=1.25:
                match = scores[i-1,j-1]+q.confidence-.35*delta
                if match>value:
                    links[i,j] = True
                    value = match
            scores[i,j] = value
    aligned = list(expected)
    matched = 0
    while n and m:
        if (n,m) in links:
            q = guide_sounds[m-1]
            aligned[n-1] = (q.label,offset+q.frame/50,expected[n-1][2])
            n,m,matched = n-1,m-1,matched+1
        elif scores[n-1,m]>=scores[n,m-1]:
            n -= 1
        else:
            m -= 1
    return aligned,matched


def sung_gaps(guide,audio,sr):
    """Locate deep losses on the shared song clock in 10 ms blocks."""
    def levels(x,hop):
        return np.sqrt(np.mean(x[:len(x)//hop*hop].reshape(-1,hop)**2,axis=1))
    g,v = levels(guide,RATE//100),levels(audio,sr//100)
    n = min(len(g),len(v))
    if n<50:
        return []
    g,v = g[:n],v[:n]
    active = (g>.004)&(v>.002)
    if active.sum()<30:
        return []
    scale = np.clip(np.median(v[active]/g[active]),.2,5.)
    lost = (v<np.minimum(.0015,g*scale*.035)) & (g>.002)
    edges = np.flatnonzero(np.diff(np.r_[False,lost,False]))
    return [(int(a),int(b)) for a,b in edges.reshape(-1,2)
            if 5<=b-a<=40 and a>=15 and b<=n-15 and np.median(g[a:b])>.007
            and max(v[a-10:a])>.006 and max(v[b:b+10])>.006
            and (np.max(v[a:b])<1e-5 or min(v[a-1],v[b])>10*np.max(v[a:b]))]


def aligned_splice(audio,render,sr,span,voiced):
    """Match waveform phase at each end of a held note without shifting the song."""
    a,b = [i*(sr//100) for i in span]
    width = round(sr*(.018 if voiced else .005))
    margin = round(.006*sr) if voiced else 0
    shifts = []
    for start in (a-width,b):
        ref = audio[start:start+width].astype(float)
        window = render[start-margin:start+width+margin].astype(float)
        energy = np.convolve(window*window,np.ones(width),'valid')
        corr = np.correlate(window,ref,'valid')/np.sqrt(energy*(ref@ref)+1e-16)
        if voiced and corr.max()<.42:
            return None
        shifts.append(int(corr.argmax())-margin)
    if abs(shifts[1]-shifts[0])>.03*(b-a):
        return None
    pos = np.arange(a-width,b+width)
    sample = np.interp(pos+np.linspace(*shifts,len(pos)),pos[0]-margin+
                       np.arange(len(pos)+2*margin),render[a-width-margin:b+width+margin])
    if voiced:
        flank = np.r_[audio[a-width:a],audio[b:b+width]]
        gain = np.linalg.norm(flank)/max(1e-8,np.linalg.norm(np.r_[sample[:width],sample[-width:]]))
        sample *= np.clip(gain,.8,1.25)
    if not np.isfinite(sample).all() or max(abs(sample))>.98:
        return None
    w = np.ones(len(pos))
    w[:width] = np.sin(np.linspace(0,np.pi/2,width))**2
    w[-width:] = w[:width][::-1]
    trial = audio.copy()
    trial[pos] += (sample-audio[pos])*w
    return trial


def sibilant(x):
    power = abs(np.fft.rfft(x*np.hanning(len(x))))**2
    bands = np.fft.rfftfreq(len(x),1/RATE)
    return power[bands>4000].sum()>.70*power.sum()


def continuous_vowel(y,a,b):
    """Compare spectral envelopes across both joins of a sustained note at 16 kHz."""
    def envelope(z):
        power = abs(np.fft.rfft(z*np.hanning(len(z)),2048))**2
        bands = np.sqrt(power[:960].reshape(30,32).sum(axis=1))
        return bands/max(np.linalg.norm(bands),1e-8)
    width = min(960,(b-a)//2)
    left,right = y[a-width:a],y[b:b+width]
    inside = [y[i:i+width] for i in np.linspace(a,b-width,4,dtype=int)]
    levels = np.array([np.std(x) for x in [left,*inside,right]])
    if min(levels)<.005 or max(levels)>2*min(levels):
        return False
    edges = [envelope(left),envelope(right)]
    return all(envelope(x)@edge>.88 for edge in edges for x in inside)


def restore_sung(review,source,audio,offset,gaps,marks,listen,down,render):
    from singing_review import score,keeps_voice
    from singing_quality import drift
    sr = review.converter.sample_rate
    current,events = audio,[]
    pitch = review.f0(source)
    anchor = review.encoder(source)
    alternatives = {}
    for a,b in gaps:
        labels = [q for q in marks if a-1<=2*q.frame<b+1 and q.confidence>=.8]
        notes = pitch[a:b]*2**(review.shift/12)
        held = np.mean(notes>50)>.8
        if not labels and held:
            # A held vowel may have only one recognition peak at its onset.
            prior = [q for q in marks if 0<a-2*q.frame<=40]
            if prior and prior[-1].label in VOWELS and prior[-1].confidence>=.85:
                q = prior[-1]
                if np.all(pitch[q.frame*2:b]>50):
                    labels = [q]
        event = dict(start=offset+a/100,end=offset+b/100,heard='dropout',
                     target=' '.join(LABELS[q.label] for q in labels) or 'uncertain',
                     status='review',aligned=True)
        events.append(event)
        if not labels:
            continue
        segment = slice(a*160,b*160)
        old_audio = down(current)
        try:
            old = score(review.refs,review.encoder(old_audio),anchor,pitch,review.f0(old_audio),review.shift)
        except ValueError:
            continue
        for preset in ('clear','gentle'):
            if preset not in alternatives:
                alternatives[preset] = render(preset)
            candidate = alternatives[preset]
            if candidate is None:
                continue
            trial = aligned_splice(current,candidate,sr,(a,b),held)
            if trial is None:
                continue
            y = down(trial)
            if np.std(y[segment])<.002:
                continue
            heard = listen(y)
            def matches(q):
                if any(h.label==q.label and h.confidence>=.7 and abs(h.frame-q.frame)<=2 for h in heard):
                    return True
                # Require independent high-frequency evidence for S versus SH.
                return (q.label==IDS['S'] and sibilant(source[segment]) and sibilant(y[segment])
                        and any(h.label==IDS['S'] and h.confidence>=.5 and
                                abs(h.frame-q.frame)<=2 for h in heard))
            if not all(matches(q) for q in labels):
                continue
            f = review.f0(y)
            if held:
                good = notes>50
                cents = abs(1200*np.log2(np.maximum(f[a:b][good],1)/notes[good]))
                if np.median(cents)>45 or np.mean(cents>90)>.15:
                    continue
            try:
                new = score(review.refs,review.encoder(y),anchor,pitch,f,review.shift)
            except ValueError:
                continue
            if (drift(new) or new['guideSimilarity']-new['similarity']>
                    max(.035,old['guideSimilarity']-old['similarity']+.005)):
                continue
            # Silence biases the passage embedding. For a held vowel require
            # independent checks on the intact flanks and restored voicing.
            if not keeps_voice(old,new):
                if not (held and all(q.label in VOWELS for q in labels)
                        and new['missing']<old['missing'] and new['offNote']<=old['offNote']+.005
                        and new['medianCents']<=old['medianCents']+2
                        and new['similarity']>=max(.60,old['similarity']-.02)
                        and continuous_vowel(y,a*160,b*160)):
                    continue
            current = trial
            event.update(status='repaired',preset=preset,before=old,after=new)
            break
    return current,events


def confirmed_voiced_phone(event,offset,guide,lead):
    """Only clear an omission when both recordings contain the same anchored phone."""
    goal=IDS.get(event.get('target'))
    if goal not in VOICED or event.get('heard')!='missing' or event.get('status')!='review':
        return False
    center=((event['start']+event['end'])/2-offset)*50
    def neighbors(marks):
        indices=[i for i,m in enumerate(marks) if m.label==goal and abs(m.frame-center)<=3]
        if len(indices)!=1 or not 0<indices[0]<len(marks)-1:
            return []
        i=indices[0]
        block=marks[i-1:i+2]
        if min(m.confidence for m in block)<.85 or marks[i].confidence<.9:
            return []
        return block
    a,b=neighbors(guide),neighbors(lead)
    return bool(a and b and all(x.label==y.label and abs(x.frame-y.frame)<=2 for x,y in zip(a,b)))


def articulation_preserved(event,marks,offset):
    for i,m in enumerate(marks[:-1]):
        if (m.label==IDS[event['vowel']] and marks[i+1].label==IDS[event['release']]
                and min(m.confidence,marks[i+1].confidence)>=.65
                and abs(offset+m.frame/50-event['center'])<=.061
                and abs(offset+marks[i+1].frame/50-event['releaseAt'])<=.061):
            return True
    return False


def final_phone_checks(root,guide,before,take,sr,scan,articulations=(),shaped=()):
    """Check the dry lead before mixing, where accompaniment cannot mask a phone."""
    pending=[e for e in scan.get('phoneEvents',[]) if e.get('status')=='review'
             and e.get('heard')=='missing' and IDS.get(e.get('target')) in VOICED]
    vowels=[e for e in scan.get('phoneEvents',[]) if e.get('status')=='repaired'
            and (e.get('lyricTrial',{}).get('accepted') or (e.get('heard')=='IY' and e.get('target')=='EY'))]
    if not pending and not vowels and not articulations and not shaped:
        return True
    from transformers import Wav2Vec2ForCTC
    import librosa
    model=Wav2Vec2ForCTC.from_pretrained(root/'data/english-phones-v1',local_files_only=True,
                                        use_safetensors=True).eval()
    confirmed=[]
    for row in scan['windows']:
        a,b=row['start'],row['end']
        events=[e for e in pending if a<=e['start']<e['end']<=b and row.get('status')=='ok']
        repairs=[e for e in vowels if a<=e['start']<e['end']<=b]
        timing=[e for e in articulations if a<=e['center']<b]
        anchors=[u for u in shaped if a<=u['center']<b]
        if not events and not repairs and not timing and not anchors:
            continue
        source=guide[round(a*RATE):round(b*RATE)]
        audio=take[round(a*sr):round(b*sr)]
        heard=audible(recognize(model,librosa.resample(audio,orig_sr=sr,target_sr=RATE)),audio,sr)
        for u in anchors:
            if sum(m.label==IDS[u['vowel']] and m.confidence>=.65 and
                   abs(a+m.frame/50-u['center'])<=.061 for m in heard)!=1:
                return False
        if any(not articulation_preserved(e,heard,a) for e in timing):
            return False
        if repairs:
            old=before[round(a*sr):round(b*sr)]
            prior=audible(recognize(model,librosa.resample(old,orig_sr=sr,target_sr=RATE)),old,sr)
            for e in repairs:
                if e.get('lyricTrial',{}).get('accepted'):
                    goal=tuple(IDS[k] for k in e['lyricTrial']['phones'])
                    hits=[i for i in range(1,len(prior)-len(goal))
                          if tuple(m.label for m in prior[i:i+len(goal)])==goal
                          and e['start']<=a+prior[i].frame/50
                          and a+prior[i+len(goal)-1].frame/50<=e['end']]
                    if len(hits)!=1 or not group_verified(prior,heard,hits[0]-1,hits[0]+len(goal),goal):
                        return False
                    continue
                center=((e['start']+e['end'])/2-a)*50
                indices=[i for i,m in enumerate(prior) if m.label==IDS['EY'] and abs(m.frame-center)<=3]
                if len(indices)!=1 or not verified(prior,heard,indices[0],IDS['EY']):
                    return False
        if not events:
            continue
        marks=audible(recognize(model,source),source,RATE)
        for event in events:
            if confirmed_voiced_phone(event,a,marks,heard):
                confirmed.append(event)
    for event in confirmed:
        if scan['pending']>0:
            event['status']='confirmed'
            scan['pending']-=1
    return True


def word_cues(rows,dictionary,stress,plan,marks,offset,changes):
    """Anchor written words to Mana's own phones. Never infer stress from the guide."""
    labels=[m.label for m in marks]
    used=set()
    for time,word in rows:
        line=next((p for p in plan if isinstance(p,dict) and isinstance(p.get('pronunciationText'),str)
                   and isinstance(p.get('start'),(float,int)) and isinstance(p.get('end'),(float,int))
                   and p['start']<=time<p['end']),None)
        if not line or word+'(2)' in dictionary:
            continue
        words=re.findall("[a-z]+(?:'[a-z]+)?",line['pronunciationText'].lower())
        pattern=[IDS.get(k,-1) for k in dictionary.get(word,())]
        if word not in words or len(pattern)<2 or len(stress.get(word,()))!=1:
            continue
        nucleus=stress[word][0]
        if pattern[nucleus] not in VOWELS:
            continue
        hits=[j for j in range(len(labels)-len(pattern)+1) if labels[j:j+len(pattern)]==pattern
              and abs(offset+marks[j+nucleus].frame/50-time)<.48]
        if len(hits)!=1:
            continue
        j=hits[0]
        k=j+nucleus
        if not 0<k<len(marks)-1 or min(m.confidence for m in marks[j:j+len(pattern)])<.75:
            continue
        a,b=interval(marks,k)
        start,end=offset+a/50,offset+b/50
        if (b-a<5 or k in used or start<line['start'] or end>line['end']
                or any(e['start']<end+.08 and e['end']>start-.08 for e in changes)):
            continue
        used.add(k)
        cue=dict(start=start,end=end,word=word,vowel=LABELS[pattern[nucleus]],
                 ending=words[-1]==word and words.count(word)==1,
                 clustered=nucleus>=2 or len(pattern)-nucleus>2)
        # Only borrow time from a continuous sound inside the same word.
        syllables=[]
        for n,label in enumerate(pattern[:-1]):
            h=j+n
            if label not in VOWELS or h==0 or h+2>=len(marks):
                continue
            release=LABELS[pattern[n+1]]
            if release not in ('S','Z','SH','F','V','M','N','L','R'):
                continue
            center=offset+marks[h].frame/50
            at=offset+marks[h+1].frame/50
            if (marks[h].frame-marks[h-1].frame<4 or marks[h+2].frame-marks[h+1].frame<5
                    or not .099<=at-center<=.32 or center-.04<line['start'] or at+.04>line['end']
                    or any(e['start']<at+.08 and e['end']>center-.08 for e in changes)):
                continue
            syllables.append(dict(center=center,releaseAt=at,vowel=LABELS[label],release=release,
                                  stressed=n==nucleus))
        if syllables:
            cue['syllables']=syllables
        yield cue


def phrase_groups(plan,marks,offset,dictionary,stress,changes):
    """Group adjacent written words only if every vowel has a local acoustic anchor."""
    for line in plan:
        if not isinstance(line,dict) or not isinstance(line.get('pronunciationText'),str):
            continue
        start,end=line.get('start'),line.get('end')
        if not all(isinstance(t,(int,float)) for t in (start,end)):
            continue
        local=[m for m in marks if start<=offset+m.frame/50<end]
        if len(local)<4:
            continue
        words=re.findall("[a-z]+(?:'[a-z]+)?",line['pronunciationText'].lower())
        if len(words)>100:
            continue
        patterns=[[IDS.get(s,-1) for s in dictionary.get(w,())] or [-1] for w in words]
        labels=[m.label for m in local]
        pairs=dict(alignment([k for seq in patterns for k in seq],labels))
        pos=0
        group=[]
        for word,pattern in zip(words,patterns):
            hits=[pairs.get(pos+k,-1) for k in range(len(pattern))]
            # A weak repeated vowel can move the alignment off an intact word.
            starts=[i for i in range(len(local)-len(pattern)+1) if labels[i:i+len(pattern)]==pattern]
            if len(starts)==1 and len(pattern)>=4 and hits[0]==starts[0]:
                hits=list(range(starts[0],starts[0]+len(pattern)))
            pos+=len(pattern)
            exact=[i>=0 and labels[i]==p and local[i].confidence>=.65 for i,p in zip(hits,pattern)]
            vowels=[]
            for k,p in enumerate(pattern):
                if p not in VOWELS:
                    continue
                i=hits[k]
                if (not exact[k] or not 0<i<len(local)-1 or local[i].confidence<.78
                        or not any(0<=k+d<len(pattern) and exact[k+d] and hits[k+d]==i+d for d in (-1,1))):
                    vowels=[]
                    break
                a,b=interval(local,i)
                if b-a<4:
                    vowels=[]
                    break
                vowels.append(dict(center=offset+local[i].frame/50,start=offset+a/50,end=offset+b/50,
                                   vowel=LABELS[p],strong=k in stress.get(word,())))
            if (not vowels or -1 in pattern or sum(exact)<.65*len(pattern)
                    or any(e['start']<offset+local[max(hits)].frame/50+.08 and
                           e['end']>offset+local[min(h for h in hits if h>=0)].frame/50-.08 for e in changes)):
                if sum(len(w['vowels']) for w in group)>=2:
                    yield group
                group=[]
                continue
            if group and (any(e['start']<vowels[0]['start'] and e['end']>group[-1]['vowels'][-1]['end'] for e in changes)
                          or vowels[0]['center']-group[-1]['vowels'][-1]['center']>.85
                          or vowels[-1]['end']-group[0]['vowels'][0]['start']>6):
                if sum(len(w['vowels']) for w in group)>=2:
                    yield group
                group=[]
            group.append(dict(word=word,vowels=vowels))
        if sum(len(w['vowels']) for w in group)>=2:
            yield group


def lyric_syllable(event,marks,offset,rows,dictionary,plan):
    """Require a unique written word and intact consonants around the target."""
    if event.get('status')!='review' or event.get('vowelEvidence') not in ('shared delivery','style mismatch'):
        return
    mid=(event['start']+event['end'])/2
    line=delivery_at(plan,mid)
    text=line.get('pronunciationText')
    if not isinstance(text,str) or line.get('mood') not in ('tender','wistful','calm','hopeful','joyful','defiant','tense'):
        return
    written=re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
    hits=[]
    for t,word in rows:
        if abs(t-mid)>.85 or written.count(word)!=1 or word+'(2)' in dictionary:
            continue
        goal=tuple(IDS.get(v,-1) for v in dictionary.get(word,()))
        if not 3<=len(goal)<=12 or -1 in goal:
            continue
        multi=sum(p in VOWELS for p in goal)>1
        if not multi and (len(goal)>4 or abs(t-mid)>.45):
            continue
        targets=[k for k,p in enumerate(goal) if p in VOWELS and LABELS[p]==event['target']]
        if len(targets)!=1:
            continue
        k=targets[0]
        if not 0<k<len(goal)-1 or LABELS[goal[k]]!=event['target']:
            continue
        for i in range(1,len(marks)-len(goal)):
            j=i+len(goal)
            if abs(offset+marks[i+k].frame/50-mid)>.061:
                continue
            expected=(*goal[:k],IDS[event['heard']],*goal[k+1:])
            if (tuple(m.label for m in marks[i:j])!=expected or min(m.confidence for m in marks[i:j])<.85
                    or min(marks[i-1].confidence,marks[j].confidence)<.6):
                continue
            if multi:
                if goal[k-1] in VOWELS or goal[k+1] in VOWELS:
                    continue
                i,j=i+k-1,i+k+2
            a,b=interval(marks,i)[0],interval(marks,j-1)[1]
            if 9<=b-a<=36 and line['start']<=offset+a/50<offset+b/50<=line['end']:
                hits.append((word,i,goal[k-1:k+2] if multi else goal,(a,b)))
    if len(hits)==1:
        return hits[0]


def style_request(audio,offset,cues,dictionary,plan):
    """Consider only strong negative matches to saved examples, once per window."""
    from singing_listener import preference_cost,tone_profile
    for cue in cues:
        line=delivery_at(plan,cue['start'])
        if not line.get('listener'):
            continue
        a,b=[round((cue[key]-offset)*RATE) for key in ('start','end')]
        phones=dictionary[cue['word']]
        vowels=[k for k in phones if IDS.get(k) in VOWELS]
        label=cue.get('vowel') if len(vowels)>1 else LABELS[IDS[vowels[0]]] if vowels else None
        if (label and 3<=len(phones)<=(12 if len(vowels)>1 else 4) and a>=0 and b<=len(audio)
                and preference_cost(tone_profile(audio[a:b]),line['listener'])>.015):
            return dict(start=cue['start'],end=cue['end'],heard=label,target=label,
                        status='review',vowelEvidence='style mismatch')


def audition_lyrics(review,guide,current,offset,rows,dictionary,plan,events,listen,down,request=None):
    requests=([request] if request else
              [e for e in events if e.get('vowelEvidence')=='shared delivery'])
    if not requests:
        return current
    for event in requests:
        marks=audible(listen(down(current)),current,review.converter.sample_rate)
        job=lyric_syllable(event,marks,offset,rows,dictionary,plan)
        if not job:
            continue
        word,i,goal,span=job
        start,end=[offset+t/50 for t in span]
        if any(e is not event and e['start']<end and e['end']>start for e in events):
            continue
        detail=dict(word=word,start=start,end=end,phones=[LABELS[p] for p in goal],accepted=False,
                    styleOnly=event is request,insideWord=len(dictionary[word])>len(goal))
        event['lyricTrial']=detail
        trial=generated_syllable(review,guide,current,marks,i,goal,span,listen,down,sing_units,detail,offset)
        if event is request:
            event['status']='kept'
            events.append(event)
        if trial is not None:
            detail['accepted']=True
            event.update(status='repaired',generated=True,syllable=True,start=start,end=end)
            current=trial
    return current


def inspect_phones(review,guide,take,rows,dictionary,down,scan,passages=(),stress=None,lead_words=()):
    from transformers import Wav2Vec2ForCTC
    c = review.converter
    path = c.root/'data/english-phones-v1'
    if not (path/'model.safetensors').is_file():
        return take
    model = Wav2Vec2ForCTC.from_pretrained(path,local_files_only=True,use_safetensors=True).eval()
    evidence = []
    resolve = name_resolver(path,dictionary)
    plan = getattr(c,'delivery',None)
    protected = [(w['start'],w['end']) for w in scan['windows'] if w.get('language')=='ja']
    if protected:
        rows = [(time,word) for time,word in rows if not any(a<=time<b for a,b in protected)]
        plan = [part for part in plan or () if isinstance(part,dict)
                and isinstance(part.get('start'),(int,float)) and isinstance(part.get('end'),(int,float))
                and not any(part['start']<b and part['end']>a for a,b in protected)]
    names = list(lyric_names(plan,dictionary,resolve))
    expected = targets(rows,dictionary,plan,resolve,evidence)
    if evidence:
        scan['pronunciationSources'] = evidence
        scan['pending'] += sum(item['source']=='unresolved' for item in evidence)
    out = take.copy()
    events = []
    count = 0
    from functools import lru_cache
    def listen(x):
        return recognize(model,x)
    @lru_cache(maxsize=8)
    def generate(pattern):
        return generate_units(review,pattern,listen,down)
    for window in scan['windows']:
        if window['status']=='sparse' or window.get('language')=='ja':
            continue
        start,end = window['start'],window['end']
        phones = [p for p in expected if start<=p[1]<end]
        a,b = round(start*c.sample_rate),round(end*c.sample_rate)
        lo,hi = round(start*RATE),round(end*RATE)
        source = guide[lo:hi]
        gaps = sung_gaps(source,take[a:b],c.sample_rate)
        local_names = [name for name in names if name[0]<end and name[1]>start]
        if len(phones)<5 and not gaps and not local_names:
            continue
        marks = listen(source)
        changes_by_frame = {}
        syllables = {}
        for name in local_names:
            for p,q,goal in syllable_matches(name,marks,start):
                syllables.setdefault((p,q),set()).add(goal)
            found = locate_name(name,marks,start)
            if found is None:
                continue
            info,edits = found
            scan.setdefault('sungNames',[]).append(info)
            for mark,goal in edits:
                changes_by_frame.setdefault(mark,set()).add(goal)
        name_changes = [(m,next(iter(goals))) for m,goals in changes_by_frame.items() if len(goals)==1]
        phones,matched = sung_alignment(phones,marks,start)
        window.update(guideSounds=len(marks),alignedSounds=matched)
        if gaps:
            from singing_quality import alternate
            def render(name):
                return alternate(review,guide,take[a:b],lo,hi,name,passages)
            fixed,changes = restore_sung(review,source,take[a:b],start,gaps,marks,listen,down,render)
            # Avoid a second independent edit to the same fragile passage.
            n = 0
        else:
            fixed,n,changes = repair(review,source,take[a:b],phones,start,
                                     listen,down,generate,name_changes,audible(marks,source,RATE))
            jobs = [(p,q,next(iter(goals))) for (p,q),goals in syllables.items() if len(goals)==1]
            prior = len(changes)
            if jobs:
                fixed = repair_syllables(review,source,fixed,start,listen,down,jobs,changes,sing_units)
                n += len(changes)-prior
            if window['status']=='ok' and plan and getattr(c,'profile',{}).get('profileId')=='mousey-trained-v2':
                fixed=audition_lyrics(review,source,fixed,start,rows,dictionary,plan,changes,listen,down)
        out[a:b] = fixed
        if stress and plan and lead_words and window['status']=='ok' and not gaps:
            lead=audible(listen(down(fixed)),fixed,c.sample_rate)
            cues=word_cues([(t,w) for t,w in lead_words if start<=t<end],dictionary,stress,plan,lead,start,changes)
            cues=list(cues)
            if getattr(c,'profile',{}).get('profileId')=='mousey-trained-v2':
                request=style_request(down(fixed),start,cues,dictionary,plan)
                if request:
                    fixed=audition_lyrics(review,source,fixed,start,lead_words,dictionary,plan,changes,listen,down,request)
                    if request.get('generated'):
                        cues=[cue for cue in cues if cue['end']<=request['start'] or cue['start']>=request['end']]
                        out[a:b]=fixed
            scan.setdefault('wordCues',[]).extend(cues)
            if getattr(c,'profile',{}).get('profileId')=='mousey-trained-v2':
                scan.setdefault('phraseGroups',[]).extend(phrase_groups(plan,lead,start,dictionary,stress,changes))
        count += n
        events.extend(changes)
    scan.update(phonesChecked=count,phoneEvents=events)
    scan['repairs'] += sum(e['status']=='repaired' for e in events)
    scan['pending'] += sum(e['status']=='review' for e in events)
    return out
