"""Score-aligned English word repair for current 40 kHz Mousey v2 vocal stems."""
import argparse
from difflib import SequenceMatcher
import json
from pathlib import Path
import re
import shutil

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

from svs_pilot import ROOT, RATE, bank, english_groups, sing

SR = 40000


def guard(path):
    if shutil.disk_usage(path).free < 20*1024**3 + 32*1024**2:
        raise RuntimeError('Keep 20 GiB free for Windows')


def spans(target, heard):
    """Return nonoverlapping target word ranges. Anchor insertions to a neighbor."""
    ranges = []
    for op, start, end, _, _ in SequenceMatcher(None, target, heard, autojunk=False).get_opcodes():
        if op == 'equal':
            continue
        if start == end:
            start = max(0,start-1)
            end = max(end,1)
        if ranges and start <= ranges[-1][1]:
            start = ranges.pop()[0]
        ranges.append((start,end))
    return ranges


def improves(target, previous, proposed):
    # Reject fixes that trade one mistake for a new mistake in a clear word.
    def affected(words):
        return {i for a,b in spans(target,words) for i in range(a,b)}
    return (distance(target,proposed)<distance(target,previous)
            and affected(proposed)<=affected(previous))


def layout(line, dictionary):
    from singing_score import compile_score, pronunciation
    text,notes,_,_ = compile_score([line],dictionary)[0]
    words = re.findall("[a-z]+(?:'[a-z]+)?",text.lower())
    lengths = [len(list(english_groups(pronunciation(w,dictionary),False))) for w in words]
    edges = np.cumsum([0]+[ms*40 for _,ms in notes])
    if sum(lengths)!=len(notes):
        raise ValueError('Expected one score note per syllable')
    return words,edges[np.cumsum([0]+lengths)]


def patch(x, replacement, start, end):
    src = replacement[start:end]
    rms = np.std(src)
    if not np.isfinite(rms) or rms<.001 or len(src)!=end-start:
        raise ValueError('Invalid replacement')
    gain = np.clip(np.std(x[start:end])/rms,.65,1.45)
    n = min(1400,len(src)//4)
    ramp = np.sin(np.linspace(0,np.pi/2,n))**2
    w = np.ones(len(src))
    if start:
        w[:n] = ramp
    if end<len(x):
        w[-n:] = ramp[::-1]
    y = x.copy()
    y[start:end] += w*(src*gain-y[start:end])
    return np.round(y*32768)/32768


def distance(a,b):
    row = list(range(len(b)+1))
    for i,x in enumerate(a):
        nxt = [i+1]
        for j,y in enumerate(b):
            nxt.append(min(nxt[-1]+1,row[j+1]+1,row[j]+(x!=y)))
        row = nxt
    return row[-1]


def alternatives(line, dictionary, converter, size, directory):
    import torch
    from svs_envelope import protect_vowels
    # Lower only the guide, restoring the original register in RVC.
    pitches = [p for p,_ in line['notes']]
    depth = max(0,min(12,min(pitches)-50,round(float(np.median(pitches)))-58))
    for shift,compact in [(depth,True),(0,False),(min(12,min(pitches)-50,depth+3),False)]:
        guard(directory)
        score = dict(line,notes=[[p-shift,ms] for p,ms in line['notes']])
        timing = []
        with bank() as z:
            g = sing(z,score,dictionary,english=True,merge=False,compact=compact,timing=timing)
        g *= min(.9/max(abs(g)),.1/np.std(g))
        guard(directory)
        with torch.inference_mode(),torch.random.fork_rng(devices=[]):
            torch.manual_seed(42)
            y = converter.render(resample_poly(g,16000,RATE).astype('float32'),shift,converter.settings('gentle'))
        y = np.pad(y[:size],(0,max(0,size-len(y))))
        if not np.isfinite(y).all() or np.std(y)<.001:
            continue
        y *= min(.93/max(abs(y)),.1/np.std(y))
        label = dict(shift=shift,compact=compact)
        yield label,y
        yield dict(label,protected=True),protect_vowels(g,RATE,y,SR,timing,1.2,2000)


def verify_context(audit, result, d):
    target = audit['target']
    padded = np.pad(resample_poly(result,16000,SR),3200)
    second = [w for _,w in d.transcribe(padded)]
    audit['paddedTranscript'] = second
    audit['contextDisagreements'] = [target[a:b] for a,b in spans(target,second)]
    audit['needsListening'] = second!=target or audit['final']!=target


def run(report, vocal, phrase=None, gap=240):
    import torch
    from singing_quality import Diction
    from singing_review import Encoder
    from trained_voice import TrainedVoice
    torch.set_num_threads(4)
    vocal = vocal.resolve()
    guard(vocal.parent)
    lines = json.loads(report.read_text(encoding='utf-8-sig'))['phraseScore']
    if phrase is not None:
        lines = [lines[phrase]]
    d = Diction(ROOT)
    parts = [layout(line,d.dictionary) for line in lines]
    size = sum(int(e[-1]) for _,e in parts)+gap*40*(len(parts)-1)
    info = sf.info(vocal)
    if not parts or info.samplerate!=SR or info.channels!=1 or info.frames!=size or info.subtype!='PCM_16':
        raise ValueError('Expected score-aligned 40 kHz mono PCM16 stem')
    x = sf.read(vocal)[0]
    def hear(y):
        guard(vocal.parent)
        return [w for _,w in d.transcribe(resample_poly(y,16000,SR))]
    enc = Encoder(ROOT)
    refs = np.array(json.loads((ROOT/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
    def similarity(y):
        return float(np.mean(refs@enc(resample_poly(y,16000,SR))))
    converter = None
    result = x.copy()
    target = [word for words,_ in parts for word in words]
    initial = hear(x)
    print('Initial',initial)
    current = initial
    log = []
    offset = index = 0
    for line,(words,edges) in zip(lines,parts):
        end = offset+int(edges[-1])
        local = result[offset:end].copy()
        ranges = [(max(0,a-index),min(len(words),b-index)) for a,b in spans(target,current)
                  if a<index+len(words) and b>index]
        if ranges:
            heard = current if len(parts)==1 else hear(local)
            before = similarity(local)
            # A phrase-final insertion can be a rearticulated release.
            if heard==words and ranges==[(len(words)-1,len(words))]:
                tail = min(12800,int(edges[-1]-edges[-2])//2)
                proposal = result.copy()
                proposal[end-tail:end] *= np.cos(np.linspace(0,np.pi/2,tail))**2
                proposal = np.round(proposal*32768)/32768
                full = hear(proposal)
                sim = similarity(proposal[offset:end])
                if (improves(target,current,full)
                        and sim>=max(.60,before-.03)
                        and hear(proposal[offset:end])==words):
                    log.append(dict(words=words[-1:],samples=[end-tail,end],
                                    settings=dict(release=True),before=before,after=sim))
                    result,current = proposal,full
                    offset,index = end+gap*40,index+len(words)
                    continue
            print('Suspect', [words[a:b] for a,b in ranges],before)
            if converter is None:
                guard(vocal.parent)
                converter = TrainedVoice(ROOT,'mousey-trained-v2')
            pending = list(ranges)
            for settings,alt in alternatives(line,d.dictionary,converter,len(local),vocal.parent):
                for a,b in list(pending):
                    if not any(i<index+b and j>index+a for i,j in spans(target,current)):
                        pending.remove((a,b))
                        continue
                    y = patch(local,alt,int(edges[a]),int(edges[b]))
                    if not np.isfinite(y).all() or max(abs(y))>=.98:
                        continue
                    score = similarity(y)
                    if not np.isfinite(score) or score<max(.60,before-.03):
                        continue
                    trial = hear(y)
                    print(settings,trial,round(score,4))
                    if distance(words,trial)>distance(words,heard):
                        continue
                    proposed = result.copy()
                    proposed[offset:end] = y
                    full = trial if len(parts)==1 else hear(proposed)
                    if not improves(target,current,full):
                        continue
                    if any(i<index+b and j>index+a for i,j in spans(target,full)):
                        continue
                    log.append(dict(words=words[a:b],samples=[offset+int(edges[a]),offset+int(edges[b])],
                                    settings=settings,before=before,after=score))
                    local,heard,result,current = y,trial,proposed,full
                    pending.remove((a,b))
                if not pending:
                    break
        offset,index = end+gap*40,index+len(words)
    if current==target:
        from svs_disagreement import resolve
        def listen(samples,pad):
            guard(vocal.parent)
            return [w for _,w in d.transcribe(np.pad(resample_poly(samples,16000,SR),pad))]
        result,disputed=resolve(result,SR,parts,gap,target,current,listen(result,3200),
                                listen,similarity,spans)
        log.extend(disputed)
    audit = dict(target=target,initial=initial,final=current,changes=log,
                 unresolved=[target[a:b] for a,b in spans(target,current)])
    path = vocal.with_name(vocal.stem+'-word-review.json')
    if log:
        guard(vocal.parent)
        output = vocal.with_name(vocal.stem+'-word-repair.wav')
        if output.is_symlink() or path.is_symlink():
            raise ValueError('Refusing redirected output')
        sf.write(output,result,SR,subtype='PCM_16')
        if not np.array_equal(sf.read(output)[0],result):
            raise ValueError('PCM round-trip failed')
        audit['output'] = output.name
    guard(vocal.parent)
    verify_context(audit,result,d)
    if path.is_symlink():
        raise ValueError('Refusing redirected report')
    path.write_text(json.dumps(audit,indent=2))
    print(path, current)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('report',type=Path)
    parser.add_argument('vocal',type=Path)
    parser.add_argument('--phrase',type=int)
    parser.add_argument('--gap',type=int,default=240)
    args = parser.parse_args()
    if args.gap<0 or (args.phrase is not None and args.phrase<0):
        parser.error('Negative phrase or gap')
    run(**vars(args))
