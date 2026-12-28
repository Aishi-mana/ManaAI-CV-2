"""Prepare and remix the five aligned band preview parts."""
import json
import math
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

PARTS = ('vocal', 'lead', 'accompaniment', 'bass', 'drums')


def _db(x):
    return 20*np.log10(np.maximum(1e-8,x))


def _levels(x,hop):
    frames=x[:len(x)//hop*hop].reshape(len(x)//hop,-1)
    return _db(np.sqrt(np.mean(frames**2,axis=1)))


def _ride(x,db,hop):
    """Interpolate stereo-linked control points without allocating a song-sized time axis."""
    centers=(np.arange(len(db))+.5)*hop
    for i in range(0,len(x),262144):
        block=x[i:i+262144]
        gain=10**(np.interp(i+np.arange(len(block)),centers,db)/20)
        block*=gain if x.ndim==1 else gain[:,None]


def _peak_blocks(x,sr):
    """Estimate intersample peaks at 4x with overlap at processing boundaries."""
    from scipy.signal import resample_poly
    hop=round(sr*.005)
    peaks=[]
    for i in range(0,len(x),hop*400):
        a=max(0,i-64)
        b=min(len(x),i+hop*400)
        up=resample_poly(x[a:b+64],4,1,axis=0)
        y=abs(up[(i-a)*4:(b-a)*4]).max(axis=1)
        peaks.extend(np.maximum.reduceat(y,np.arange(0,len(y),4*hop)))
    return np.asarray(peaks),hop


def finish_master(mix,sr,target=-14.):
    """Keep loud transients intact when reaching the loudness target would over-limit."""
    import pyloudnorm as pyln
    from scipy.ndimage import maximum_filter1d,gaussian_filter1d
    import warnings
    meter=pyln.Meter(sr)
    def loudness():
        with warnings.catch_warnings():
            warnings.simplefilter('ignore',RuntimeWarning)
            value=float(meter.integrated_loudness(mix))
        if not math.isfinite(value):
            raise ValueError('Unable to measure integrated loudness')
        return value
    initial=loudness()
    peaks,hop=_peak_blocks(mix,sr)
    ceiling=-1.2
    peak=float(_db(peaks.max()))
    # Cap make-up gain and allow at most 3 dB of peak reduction.
    gain=min(9.,target-initial,ceiling-peak+3.)
    reduction=np.maximum(0,_db(peaks)+gain-ceiling)
    envelope=maximum_filter1d(reduction,5)
    release=gaussian_filter1d(maximum_filter1d(envelope,13),3)
    envelope=np.maximum(envelope,release)
    _ride(mix,gain-envelope,hop)
    final_peak=float(_db(_peak_blocks(mix,sr)[0].max()))
    safety=min(0.,ceiling-final_peak)
    mix*=10**(safety/20)
    return dict(beforeLufs=round(initial,2),lufs=round(loudness(),2),targetLufs=target,
                peakDbtp=round(final_peak+safety,2),reductionDb=round(float(envelope.max()),2))


def _room(voice,sr,amount):
    """A short diffuse stereo decay with a clear gap after each consonant."""
    from scipy.signal import butter,sosfilt,oaconvolve
    rng=np.random.default_rng(42)
    t=np.arange(round(.46*sr))/sr
    for channel in range(2):
        impulse=rng.normal(size=len(t))*np.exp(-t*14)
        impulse=sosfilt(butter(2,[300,5800],fs=sr,btype='bandpass',output='sos'),impulse)
        impulse[:round(sr*(.032+.004*channel))]=0
        impulse/=max(1e-8,np.linalg.norm(impulse))
        wet=oaconvolve(voice,impulse.astype('float32'),mode='full')[:len(voice)]
        wet*=min(amount,amount*np.linalg.norm(voice)/max(1e-8,np.linalg.norm(wet)))
        yield channel,wet


def master_cover(lead,backing,sr,gain,parts=(),support=None):
    """Mix a mono lead, optional stereo supporting takes and untouched stereo instrumental."""
    from scipy.ndimage import gaussian_filter1d
    from scipy.signal import butter,sosfiltfilt
    if (sr<16000 or len(lead)<sr*4 or not 0<gain<=1 or lead.ndim!=1 or
            backing.shape!=(len(lead),2) or not np.isfinite(lead).all() or not np.isfinite(backing).all()):
        return None,None
    hop=round(.05*sr)
    voice=lead.astype('float32',copy=True)
    music=backing.astype('float32',copy=True)
    v,b=_levels(voice,hop),_levels(music,hop)
    active=v>max(-55,np.percentile(v,95)-28)
    both=active&(b>max(-65,np.percentile(b,95)-35))
    if active.sum()<40:
        return None,None
    isolated=bool(both.sum()<40 or np.percentile(b,90)<np.percentile(v,90)-32)
    if isolated:
        both[:]=False
    # Respect explicit instrumental attenuation. Assess masking before the user's fader.
    gap=float(np.median((v-b)[both])) if not isolated else 0.
    offset=0. if isolated else float(np.clip(-2.-gap,-2.,3.))
    center=np.percentile(v[active],75)
    compression=np.clip((v-center)*.4,0,3)*active
    ride=np.clip((b-v+gap)*.17,-1.25,1.25)*both
    moves=gaussian_filter1d(ride,7)+offset-gaussian_filter1d(compression,1.5)
    _ride(voice,moves,hop)
    # Carve a little space for consonants only while the lead is present.
    presence=butter(2,[1400,4300],fs=sr,btype='bandpass',output='sos').astype('float32')
    music_mid=music.mean(axis=1)
    band=sosfiltfilt(presence,music_mid)
    vocal_band=_levels(sosfiltfilt(presence,voice),hop)
    masking=_levels(band,hop)+float(_db(gain))-vocal_band
    duck=gaussian_filter1d(np.clip((masking+6)*.16,0,1.8)*both*(vocal_band>-62),2)
    cut=band.copy()
    _ride(cut,-duck,hop)
    music+=(cut-band)[:,None]
    music*=gain
    # Check the resulting balance and pull back any overshoot of the intended vocal level.
    if not isolated:
        heard=float(np.median((_levels(voice,hop)-_levels(music,hop))[both]))
        desired=-2.-float(_db(gain))
        correction=float(np.clip(desired-heard,-.75,.75))
        correction=float(np.clip(offset+correction,-2.,3.)-offset)
        voice*=10**(correction/20)
        offset+=correction
    mix=music
    mix+=voice[:,None]
    support_db=0.
    if support is not None:
        if support.shape!=mix.shape or not np.isfinite(support).all():
            return None,None
        layers=support.astype('float32',copy=True)
        delta=_levels(voice,hop)-_levels(layers,hop)-11
        attenuation=gaussian_filter1d(np.minimum(0,delta),1.5)
        _ride(layers,attenuation,hop)
        mix+=layers
        support_db=float(attenuation.min())
    # Keep dense passages clearer and avoid adding ambience in the absence of a lyric plan.
    room=0.
    if parts and not isolated:
        room=.035 if both.mean()>.65 else .055
        send=voice.copy()
        envelope=np.zeros(len(v))
        for part in parts:
            i,j=max(0,round(part['start']*sr/hop)),min(len(v),round(part['end']*sr/hop))
            if i>=j:
                continue
            gentle=part.get('mood') in ('tender','calm','wistful')
            envelope[i:j]=1. if gentle else .65
        _ride(send,_db(gaussian_filter1d(envelope,2)),hop)
        for channel,wet in _room(send,sr,room):
            mix[:,channel]+=wet
    stats=finish_master(mix,sr)
    stats.update(leadGainDb=round(offset,2),compressionDb=round(float(compression.max()),2),
                 presenceDipDb=round(float(duck.max()),2),roomPercent=round(room*100,1),
                 supportTrimDb=round(support_db,2),vocalOnly=isolated)
    return mix,stats


def limit(audio):
    return min(1., .95 / max(float(np.max(np.abs(audio))), 1e-9))


def prepare(vocal, backing, rate, source, output, backing_gain=1.):
    from scipy.signal import resample_poly
    from piano_arrangement import balance_gains

    source, output = Path(source), Path(output) / 'band-mix-parts'
    output.mkdir(exist_ok=True)
    frames = len(vocal)
    tracks = {}
    for path in sorted(source.glob('*.wav')):
        if path.stem not in ('lead', 'bass', 'drums', 'piano', 'keys', 'pad', 'acoustic-guitar'):
            continue
        mono, sr = sf.read(path, dtype='float32')
        divisor = math.gcd(rate, sr)
        mono = resample_poly(mono, rate // divisor, sr // divisor)
        mono = np.pad(mono[:frames], (0, max(0, frames-len(mono))))
        tracks[path.stem] = mono
    lead, bass, drums = (tracks.pop(name) for name in ('lead', 'bass', 'drums'))
    accompaniment = sum(tracks.values(), np.zeros(frames, dtype='float32'))
    raw = lead + accompaniment + bass + drums
    rms = lambda x: float(np.sqrt(np.mean(x*x)))
    scale = rms(backing) / max(rms(raw), 1e-9)
    voice_gain, mix_gain = balance_gains(vocal, backing, backing_gain)
    # Keep faders useful even when the initial backing was set to zero.
    parts = {'vocal': vocal * voice_gain * mix_gain}
    for name, data in zip(PARTS[1:], (lead, accompaniment, bass, drums)):
        parts[name] = data * scale * mix_gain
    manifest = []
    for name, data in parts.items():
        path = output / f'{name}.wav'
        sf.write(path, data, rate, subtype='FLOAT')
        manifest.append(dict(name=name, path=str(path), gain=1. if name=='vocal' else backing_gain, available=bool(np.any(data))))
    return manifest


def remix(paths, gains, output):
    rate = frames = None
    vocal = None
    backing = None
    for name, path, gain in zip(PARTS, paths, gains):
        info = sf.info(path)
        if not 0 < info.duration <= 361 or info.channels not in (1, 2):
            raise ValueError('Choose aligned band preview tracks.')
        data, sr = sf.read(path, always_2d=True, dtype='float32')
        if rate is None:
            rate, frames = sr, len(data)
            backing = np.zeros((frames, 2), dtype='float32')
        if rate != sr or frames != len(data) or not np.isfinite(data).all():
            raise ValueError('Band preview tracks are not aligned.')
        if name=='vocal':
            vocal = np.broadcast_to(data, backing.shape) * gain
        else:
            backing += data * gain
    mixed = vocal + backing
    scale = min(limit(mixed), limit(vocal), limit(backing))
    result = {}
    for name, data in [('mix', mixed), ('vocal', vocal), ('instrumental', backing)]:
        path = output / f'{name}.wav'
        sf.write(path, data * scale, rate, subtype='PCM_16')
        result[name] = str(path)
    return result


if __name__ == '__main__':
    request = json.load(sys.stdin)
    print(json.dumps(remix(request['paths'], request['gains'], Path(request['output']))))
