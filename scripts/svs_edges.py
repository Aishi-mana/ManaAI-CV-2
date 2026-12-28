from pathlib import Path
import json
import numpy as np
import soundfile as sf

def restore_edges(out, indices):
    """Keep earlier Mousey articulation around selected converted vowel cores."""
    a,r = sf.read(out.parent/'story/Mana-score.wav')
    b,s = sf.read(out/'story-gentle.wav')
    if r != s or len(a)<len(b):
        raise ValueError('Expected aligned takes')
    a = a[:len(b)]
    a *= .1/np.std(a)
    timing = json.loads((out/'story-en.json').read_text())
    edges = np.cumsum([0]+[n for _,n in timing])*512/44100
    t = np.arange(len(b))/r
    w = np.zeros_like(t)
    for i in indices:
        lo,hi = edges[i:i+2]
        fade = min(.045,(hi-lo)/3)
        w = np.maximum(w,np.sin(np.clip(np.minimum(t-lo,hi-t)/fade,0,1)*np.pi/2)**2)
    y = a*(1-w)+b*w
    return y*min(1,.94/max(abs(y))),s
