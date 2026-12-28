"""Keep original RVC pitch and dynamics while encoding lower-register phone cues."""
import json
import re
import sys

import numpy as np
import soundfile as sf
import torch
from scipy.signal import resample_poly
from svs_auto import guard, out, check


def align(hidden, timing, counts, pad, size=None):
    """Map ContentVec frame centers back to the source phone boundaries."""
    if len(counts) != len(timing) or min(counts) <= 0:
        raise ValueError('Missing reference phones')
    ends = np.cumsum([0]+[n for _, n in timing])
    other = np.cumsum([0]+counts)
    if np.any(np.diff(ends) <= 0):
        raise ValueError('Invalid reference alignment')
    frames = np.arange(hidden.size(1) if size is None else size)
    pos = (frames*320+200-pad)*44100/16000/512
    delta = np.interp(pos, ends, other)-pos
    delta[pos<0]=0
    delta[pos>ends[-1]]=other[-1]-ends[-1]
    grid = delta*512*16000/44100/320+frames
    grid = torch.as_tensor(grid, device=hidden.device, dtype=hidden.dtype).clamp(0, hidden.size(1)-1)
    return torch.lerp(hidden[:, grid.long()], hidden[:, grid.ceil().long()], grid.frac()[None,:,None])


def hook(counts, timing, reference, second=None, boundary=0):
    def content(model, args, output):
        x = args[0]
        pad = 16000 if counts else (x.size(1)-len(reference))//2
        if pad != 16000 or (not counts and x.size(1) != len(reference)+2*pad):
            raise ValueError('Expected one short phrase with symmetric RVC padding')
        x2 = torch.from_numpy(np.pad(reference, pad, mode='reflect')).to(x)[None]
        # Direct forward avoids invoking this hook recursively.
        h = model.forward(x2)['last_hidden_state']
        if counts:
            h = align(h, timing, counts, pad, output['last_hidden_state'].size(1))
        if second is not None:
            x3 = torch.from_numpy(np.pad(second, pad, mode='reflect')).to(x)[None]
            other = model.forward(x3)['last_hidden_state']
            t = (torch.arange(h.size(1), device=x.device)*320+200-pad)/16000
            w = ((t-boundary)/.06+.5).clamp(0,1)
            h = torch.lerp(h, other, w[None,:,None])
        if h.shape != output['last_hidden_state'].shape:
            raise ValueError('ContentVec frame mismatch')
        output['last_hidden_state'] = h
        return output
    return content


def render(tags, *, phrases=None, directory=out, check_space=guard, converter=None):
    from trained_voice import TrainedVoice
    c=converter or TrainedVoice(check.root,'mousey-trained-v2')
    out=directory
    for tag in tags:
        for name in phrases or names:
            check_space()
            g,s=sf.read(out/f'{name}-auto.wav',dtype='float32')
            def load_ref(src):
                alt,sr=sf.read(out/f'{name}-{src}.wav',dtype='float32')
                return resample_poly(alt,16000,sr)
            src='cap7' if tag.startswith('mix') else tag
            counts=json.loads((out/f'{name}-{src}.json').read_text()) if src.startswith(('cap','ext','dic','sep')) else None
            timing=json.loads((out/f'{name}-auto.json').read_text())['timing']
            second=None
            boundary=0
            if tag.startswith('mix'):
                second=load_ref('low7')
                if int(tag[3:])>=len(timing):
                    raise ValueError("Boundary beyond phrase")
                boundary=sum(n for p,n in timing[:int(tag[3:])])*512/44100
            h=c.hubert.register_forward_hook(hook(counts,timing,load_ref(src),second,boundary))
            try:
                with torch.inference_mode():
                    torch.manual_seed(42)
                    y=c.render(resample_poly(g,16000,s),0,c.settings('gentle'))
            finally:
                h.remove()
            n=round(len(g)*c.sample_rate/s)
            y=np.pad(y[:n],(0,max(0,n-len(y))))
            if not np.isfinite(y).all() or np.std(y)<.001:
                raise ValueError("Invalid conversion")
            y*=min(.94/max(abs(y)),.1/np.std(y))
            sf.write(out/f'{name}-cv{tag}.wav',y,c.sample_rate)
            print(name,tag)

if __name__=='__main__':
    guard()
    stage,name,*tags=sys.argv[1:]
    if not re.fullmatch(r'[a-z_]+-[0-9]+',name) or not tags:
        raise ValueError('Supply a prepared score phrase and reference settings')
    if any(not re.fullmatch(r'(low|cap)([1-9]|1[0-2])|mix[1-9][0-9]?',t) for t in tags):
        raise ValueError('Expected low or cap semitones, or mix phone boundary')
    names=[name]
    if stage=='lower':
        if any(t.startswith('mix') for t in tags):
            raise ValueError('Prepare cap7 and low7 before mixing')
        from svs_pilot import bank,sing,RATE
        from singing_quality import Diction
        d=Diction(check.root)
        with bank() as z:
            for name in names:
                line=json.loads((out.parent/name.rsplit('-',1)[0]/'report.json').read_text())['phraseScore'][int(name.rsplit('-',1)[1])]
                timing=json.loads((out/f'{name}-auto.json').read_text())['timing']
                art=([p.split('/')[-1] for p,n in timing],[n for p,n in timing])
                for tag in tags:
                    guard()
                    score=dict(line,notes=[[n-int(tag[3:]),ms] for n,ms in line['notes']])
                    if tag.startswith('cap'):
                        times=[]
                        a=sing(z,score,d.dictionary,english=True,merge=False,compact=True,timing=times)
                        assert [p for p,n in timing]==[p for p,n in times]
                        (out/f'{name}-{tag}.json').write_text(json.dumps([n for p,n in times]))
                    else:
                        a=sing(z,score,d.dictionary,english=True,merge=False,articulation=art)
                    a*=min(.9/max(abs(a)),.1/np.std(a))
                    sf.write(out/f'{name}-{tag}.wav',a,RATE)
                    print(name,tag)
    elif stage=='render':
        render(tags)
    else:
        check.names=names
        check.review(['cv'+tag for tag in tags])
