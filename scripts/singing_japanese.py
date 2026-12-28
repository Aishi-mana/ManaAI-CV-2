"""Local Japanese sung-line review. Run the worker in the installed speech environment."""
from difflib import SequenceMatcher
from pathlib import Path
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
import numpy as np

RATE=16000
RUNTIME=Path.home()/'miniconda3/envs/GPTSoVits/python.exe'


def japanese_text(text):
    # Keep a single short borrowed name in an otherwise English lyric on the
    # ordinary name path unless the recording itself identifies as Japanese.
    kana=len(re.findall(r'[ぁ-ゖァ-ヺー]',text))
    han=len(re.findall(r'[一-鿿]',text))
    return (kana+han>=2 and (han>0 or kana>=2) and
            (kana+han>=6 or len(re.findall('[a-zA-Z]+',text))<2))


def morae(kana):
    result=[]
    for c in unicodedata.normalize('NFKC',kana):
        if 'ぁ'<=c<='ゖ':
            c=chr(ord(c)+96)
        if c in 'ャュョァィゥェォヮ' and result and result[-1] not in ('ー','ッ','ン'):
            result[-1]+=c
        elif 'ァ'<=c<='ヺ' or c=='ー':
            result.append(c)
    return result


def difference(expected,heard):
    if len(expected)<6 or len(set(expected))<3 or len(heard)<3:
        return None
    return round(1-SequenceMatcher(None,expected,heard,autojunk=False).ratio(),4)


def written(plan,start,end):
    lines=[]
    partial=False
    for part in plan or ():
        if not isinstance(part,dict):
            continue
        a,b,text=part.get('start'),part.get('end'),part.get('pronunciationText')
        if not isinstance(text,str) or not isinstance(a,(float,int)) or not isinstance(b,(float,int)):
            continue
        if min(b,end)<=max(a,start):
            continue
        partial |= a<start-.15 or b>end+.15
        lines.append(text[:300])
    text=' '.join(lines)
    # A Japanese-only decode cannot certify the English side of a mixed line.
    return bool(japanese_text(text)),'' if partial or re.search('[A-Za-z]',text) else text


def timing_grid(tokens,words,active):
    """Estimate mora intervals inside shared lexical boundaries, in 10 ms frames."""
    clean=lambda s: re.sub(r'[^ぁ-ヺ一-鿿ー]','',unicodedata.normalize('NFKC',s))
    text=''
    times={0:0}
    starts={}
    for word,start,end in words:
        if not clean(word):
            continue
        starts[len(text)]=round(start*100)
        text+=clean(word)
        times[len(text)]=round(end*100)
    if not text or text!=''.join(clean(s) for s,_ in tokens):
        return []
    grid=[]
    offset=left=0
    pending=[]
    for surface,pron in tokens:
        if not clean(surface):
            continue
        pending.extend(morae(pron))
        offset+=len(clean(surface))
        if offset not in times:
            continue
        a,b=starts[left],times[offset]
        left=offset
        peaks=np.flatnonzero(active[a:b])
        if len(peaks) and pending:
            lo,hi=a+int(peaks[0]),a+int(peaks[-1])+1
            if hi-lo>=len(pending)*3:
                edges=np.linspace(lo,hi,len(pending)+1).round().astype(int)
                grid.extend([[p,int(i),int(j)] for p,i,j in zip(pending,edges,edges[1:])])
        pending=[]
    return grid


def stop_closures(source,grid):
    """Locate a stop geminate from a quiet run with a clear release, not silence alone."""
    level=source[:len(source)//160*160].reshape(-1,160).std(axis=1)
    candidates=[]
    for i,j in np.flatnonzero(np.diff(np.r_[False,level<.006,False])).reshape(-1,2):
        if not 6<=j-i<=25 or i<10 or j+10>len(level):
            continue
        if min(np.median(level[i-9:i-2]),np.max(level[j:j+5]))<.018:
            continue
        if np.median(level[i:j])>.002 or np.median(level[j+1:j+6])<.012:
            continue
        candidates.append((int(i),int(j)))
    matches=[]
    for k,(p,a,b) in enumerate(grid[:-1]):
        if p!='ッ' or not k or grid[k+1][0][:1] not in set('カキクケコタテトパピプペポ'):
            continue
        # Reject a nearby rest between words or a competing consonant.
        if a-grid[k-1][2]>3 or grid[k+1][1]-b>3:
            continue
        hits=[(i,j) for i,j in candidates if abs(i+j-a-b)<=30 and abs(j-b)<=18]
        if len(hits)==1:
            matches.append(hits[0])
    return [span for span in matches if matches.count(span)==1]


def restore_closures(source,take,sr,grid):
    """Fade a vowel overrun back to the guide's closure without moving its release."""
    hop=sr//100
    levels=take[:len(take)//hop*hop].reshape(-1,hop).std(axis=1)
    result=take
    repaired=[]
    for i,j in stop_closures(source,grid):
        if j+6>len(levels):
            continue
        flank=min(np.median(levels[i-9:i-2]),np.max(levels[j:j+5]))
        if flank<.008 or np.max(levels[j:j+3])<.01:
            continue
        loud=levels[i:j]>max(.006,.22*flank)
        # A residual quiet tail confirms the same closure in the take.
        indices=np.flatnonzero(loud)
        if (len(indices)<4 or indices[0]>1 or indices[-1]>=j-i-2
                or np.max(np.diff(indices))>1 or np.max(levels[j-2:j])>.12*flank):
            continue
        lo,hi=i*hop,j*hop
        block=take[lo:hi]
        if np.max(abs(block))>.99:
            continue
        # Only attenuate periodic spill. Protect noisy consonants and breaths.
        step=max(1,sr//10000)
        voiced=block[indices[0]*hop:(indices[-1]+1)*hop:step]
        voiced=voiced-voiced.mean()
        corr=np.correlate(voiced,voiced,'full')[len(voiced)-1:]
        if np.max(corr[sr//(step*1000):sr//(step*90)])<.45*corr[0]:
            continue
        gain=np.full(len(block),.015)
        fade=np.sin(np.linspace(0,np.pi/2,hop))**2
        gain[:hop]+=.985*fade[::-1]
        gain[-hop:]+=.985*fade
        if result is take:
            result=take.copy()
        result[lo:hi]=block*gain
        repaired.append((i,j,int(len(indices))))
    return result,repaired


def timing_faults(source,take,sr,grid):
    """Detect a premature loss of energy, never treating a closure as a vowel."""
    def levels(x,hop):
        return np.std(x[:len(x)//hop*hop].reshape(-1,hop),axis=1)
    g,v=levels(source,160),levels(take,sr//100)
    n=min(len(g),len(v))
    g,v=g[:n],v[:n]
    active=(g>.01)&(v>.005)
    if active.sum()<40:
        return []
    ratio=v/np.maximum(.001,g*np.median(v[active]/g[active]))
    quiet=(ratio<.12)&(g>.009)
    faults=[]
    for a,b in np.flatnonzero(np.diff(np.r_[False,quiet,False])).reshape(-1,2):
        if not 5<=b-a<=32 or a<14 or b>n-14:
            continue
        if min(np.median(ratio[a-5:a]),np.median(ratio[b:b+5]))<.35:
            continue
        hits=[(min(b,j)-max(a,i),p,i,j) for p,i,j in grid if i<b and j>a]
        if not hits or any(p=='ッ' for _,p,_,_ in hits):
            continue
        overlap,p,i,j=max(hits)
        if overlap>=.5*(b-a):
            faults.append((int(a),int(b),p))
    return faults


def recover_level(audio,sr,faults):
    """Restore an attenuated periodic signal only when its cycles still survive."""
    result=audio.copy()
    hop=sr//100
    for i,j,_ in faults:
        a,b=i*hop,j*hop
        x=audio[a:b]
        level=np.std(x)
        if level<.0003:
            return None
        flank=np.std(np.r_[audio[a-3*hop:a],audio[b:b+3*hop]])
        gain=flank/level
        if not 3<gain<=128 or np.max(abs(x))*gain>.98:
            return None
        r=np.correlate(x,x,'full')[len(x)-1:]
        if np.max(r[sr//1100:sr//75])<.55*r[0]:
            return None
        result[a:b]=x*gain
        for edge in (a,b):
            if abs(result[edge]-result[edge-1])>max(.02,5*np.std(np.diff(result[edge-hop:edge+hop]))):
                return None
    return result


def accent_pairs(labels,grid):
    """Index phrase onsets and internal accent drops from Open JTalk labels."""
    units=[]
    for label in labels:
        match=re.search(r'-(a|i|u|e|o|A|I|U|E|O|N|cl)\+[^/]+/A:(-?\d+)\+(\d+)\+(\d+)',label)
        if match:
            units.append((match[1],int(match[2]),int(match[3]),int(match[4])))
    if len(units)!=len(grid):
        return []
    pairs=[]
    for k,(sound,offset,pos,left) in enumerate(units[:-1]):
        following,_,next_pos,_=units[k+1]
        if left<2 or next_pos!=pos+1 or sound not in 'aiueo' or following not in 'aiueo':
            continue
        if offset==0 or pos==1:
            pairs.append([k,'drop' if offset==0 else 'onset'])
    return pairs


def accent_errors(grid,pairs,guide,take,shift):
    """Measure relative pitch against the singer, even when melody reverses speech accent."""
    result={}
    for k,kind in pairs:
        (_,a,b),(_,c,d)=grid[k:k+2]
        if c-b>2 or min(b-a,d-c)<7 or d-a>65 or a<4 or d+4>min(len(guide),len(take)):
            continue
        offsets=[]
        for i,j in ((a,b),(c,d)):
            region=slice(i+(j-i)//3,j-1)
            g,v=guide[region],take[region]
            valid=(g>50)&(v>50)&np.isfinite(g+v)
            if valid.mean()<.8:
                break
            delta=1200*np.log2(v[valid]/g[valid])-100*shift
            if np.median(abs(delta-np.median(delta)))>35:
                break
            offsets.append(float(np.median(delta)))
        if len(offsets)==2:
            result[k]=(abs(offsets[1]-offsets[0]),max(map(abs,offsets)),*offsets)
    return result


def worker():
    import pyopenjtalk
    from faster_whisper import WhisperModel
    # The conversion job sets its own HF cache for other models.
    cache=Path.home()/'.cache/huggingface/hub'
    model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,
                       download_root=str(cache),local_files_only=True)
    def read(text):
        return morae(pyopenjtalk.g2p(text,kana=True)) if text.strip() else []
    def decode(audio,words=None):
        segments,_=model.transcribe(audio,language='ja',beam_size=3,
                                     condition_on_previous_text=False,temperature=0,
                                     word_timestamps=words is not None)
        parts=[s for s in segments if s.avg_logprob>=-1 and s.no_speech_prob<.8]
        if words is not None:
            words.extend((w.word,w.start,w.end) for s in parts for w in s.words or [])
        return read(''.join(s.text for s in parts))
    data=json.load(sys.stdin)
    guide=np.load('guide.npy',mmap_mode='r')
    take=np.load('take.npy',mmap_mode='r')
    results=[]
    for a,b,hint,text,reference in data:
        source=np.array(guide[a:b])
        if reference:
            results.append(dict(error=difference(reference,decode(np.array(take[a:b])))))
            continue
        if len(source)<2*RATE or np.std(source)<.001:
            results.append(None)
            continue
        lang,prob,_=model.detect_language(audio=source)
        if not hint and (lang!='ja' or prob<.6):
            results.append(None)
            continue
        words=[]
        lead=decode(source,words)
        heard=decode(np.array(take[a:b]))
        expected=read(text) if hint and text else []
        agreement=difference(expected,lead)
        error=difference(lead,heard)
        grid=[]
        if agreement==0 and lang=='ja' and prob>=.6:
            tokens=[(n['string'],n['pron']) for n in pyopenjtalk.run_frontend(text)]
            active=np.std(source[:len(source)//160*160].reshape(-1,160),axis=1)>.008
            grid=timing_grid(tokens,words,active)
            if [item[0] for item in grid]!=expected:
                grid=[]
        accents=accent_pairs(pyopenjtalk.extract_fullcontext(text),grid) if grid else []
        results.append(dict(language='ja',grid=grid,accents=accents,wordTimes=words if grid else [],
                            confidence=round(float(prob),3) if lang=='ja' else 0.,
                            reference=lead,moraCount=len(lead),error=error,writtenError=agreement,
                            confirmed=lang=='ja' and prob>=.6 and agreement is not None
                                      and agreement<=.15 and len(lead)>=8))
    print(json.dumps(results,ensure_ascii=True))


def run(guide,take,requests):
    with tempfile.TemporaryDirectory(prefix='mana-ja-') as temp:
        np.save(Path(temp)/'guide.npy',np.asarray(guide,dtype=np.float32))
        np.save(Path(temp)/'take.npy',np.asarray(take,dtype=np.float32))
        p=subprocess.run([str(RUNTIME),'-B',str(Path(__file__).resolve()),'--worker'],
                         cwd=temp,input=json.dumps(requests).encode('ascii'),stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE,check=True,timeout=60+30*len(requests),
                         env=dict(os.environ,HF_HUB_OFFLINE='1',PYTHONUTF8='1'),
                         creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        result=json.loads(p.stdout.decode('utf8').strip().splitlines()[-1])
        if len(result)!=len(requests):
            raise ValueError('Japanese review incomplete')
        return result


def passages(guide,take,windows,plan,enabled):
    requests=[(int(a),int(b),*written(plan,a/RATE,b/RATE),None) for a,b in windows]
    guarded={a:dict(language='ja',error=None,confirmed=False,reference=[])
             for a,b,hint,text,_ in requests if hint}
    if not enabled or not RUNTIME.is_file():
        return guarded
    try:
        result=run(guide,take,requests)
    except (OSError,ValueError,IndexError,subprocess.SubprocessError):
        print('Japanese audio review unavailable. Protecting marked Japanese lyrics.',flush=True)
        return guarded
    guarded.update({req[0]:row for req,row in zip(requests,result) if row})
    return guarded


if __name__=='__main__' and '--worker' in sys.argv:
    worker()
