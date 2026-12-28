"""Transfer broad articulation envelopes without copying guide samples or phases."""
import numpy as np
from scipy.signal import stft, istft, resample_poly
from scipy.ndimage import gaussian_filter

def shape(g, sr, y, rate, strength, cutoff=0):
    guide = resample_poly(g,rate,sr)[:len(y)]
    if len(guide)!=len(y):
        raise ValueError('Unaligned guide')
    opts=dict(fs=rate,nperseg=1600,noverlap=1400)
    def envelope(spec):
        return np.sqrt(1e-9+gaussian_filter(abs(spec)**2,(5,1.5)))
    original = stft(y,**opts)[2]
    ratio = envelope(stft(guide,**opts)[2])/envelope(original)
    gain = np.exp(np.clip(strength*np.log(ratio),-2,2))
    if cutoff:
        freq = np.arange(len(gain))[:,None]*rate/1600
        gain **= np.clip((freq-cutoff)/500,0,1)
    result = istft(original*gain,**opts)[1][:len(y)]
    return result*min(.94/max(abs(result)),.1/np.std(result))


def protect_vowels(g, sr, y, rate, timing, strength=1.1, cutoff=3000):
    """Preserve Mousey vowel centers and adjust consonant energy on the converted signal."""
    from singing_phones import IDS, VOWELS
    from scipy.ndimage import gaussian_filter1d
    if rate!=40000 or sr!=44100 or len(y)!=round(len(g)*rate/sr):
        raise ValueError('Expected aligned 44.1 kHz guide and 40 kHz conversion')
    edges=np.cumsum([0]+[n for _,n in timing])*512/sr
    if abs(edges[-1]-len(g)/sr)>512/sr or np.any(np.diff(edges)<=0):
        raise ValueError('Invalid phone alignment')
    b=shape(g,sr,y,rate,strength,cutoff)
    t=np.arange(len(y))/rate
    mask=np.zeros(len(t))
    for j,(phone,_) in enumerate(timing):
        if IDS.get(phone.split('/')[-1].upper()) in VOWELS:
            mask[(t>edges[j]+.025)&(t<edges[j+1]-.025)]=1
    w=np.interp(t,t[::40],gaussian_filter1d(mask[::40],14))
    result=b+(y*np.std(b)/np.std(y)-b)*w
    if not np.isfinite(result).all() or np.std(result)<.001:
        raise ValueError('Invalid conversion')
    return result*min(1,.94/max(abs(result)))
