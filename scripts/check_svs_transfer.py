"""Offline regression using the existing full-conversion pilot artifacts."""
import numpy as np
import soundfile as sf
from svs_envelope import protect_vowels
from raindrops_check import out, allocate, expected, weights

g,s=sf.read(out/'story-art4-0.wav')
a,r=sf.read(out/'story-art4-0-gentle.wav')
gold,_=sf.read(out/'story-full.wav')
timing=list(zip(expected,allocate(weights,round(len(g)/512))))
y=protect_vowels(g,s,a,r,timing)
assert np.max(abs(y-gold))<=1/32768
try:
    protect_vowels(g,s,a,r,timing[:-1])
except ValueError:
    pass
else:
    raise AssertionError('Accepted truncated alignment')
print('Raindrops matches the reference within one PCM step. Invalid alignment rejected.')
