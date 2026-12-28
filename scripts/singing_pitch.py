"""Conservative, optional smoothing of a guide's F0 conditioning, not its audio."""
import numpy as np
from scipy.signal import medfilt, savgol_filter


def syllable_melody(target, guide, take):
    """Soften a brief pitch scoop at revoicing between two steady anchors."""
    result = np.asarray(target,dtype=float).copy()
    if len(guide)!=len(result) or len(take)!=len(result) or not np.all(result>0):
        return result
    cents = 1200*np.log2(result)
    quiet = (np.asarray(guide)<50)&(np.asarray(take)<50)
    edges = np.flatnonzero(np.diff(np.r_[False,quiet,False])).reshape(-1,2)
    for a,b in edges:
        if not 2<=b-a<=6 or a<5 or b+9>len(result):
            continue
        left = cents[a-5:a]
        if np.ptp(left)>55 or np.any(guide[a-5:a]<50):
            continue
        deviation = cents[b]-left[-1]
        if not 130<=abs(deviation)<=350:
            continue
        for end in range(b+2,min(b+8,len(result)-3)):
            right = cents[end:end+4]
            if (np.any(guide[b:end+4]<50) or np.ptp(right)>55
                    or abs(right[0]-left[-1])>55):
                continue
            # Require one continuous recovery, not a second note or oscillation.
            if np.any(np.sign(deviation)*np.diff(cents[b:end+1])>15):
                continue
            t = np.linspace(0,1,end-a+2)[1:-1]
            curve = left[-1]+(right[0]-left[-1])*t*t*(3-2*t)
            # Retain half the inflection in cents for the consonant transition.
            result[a:end] *= np.sqrt(2**(curve/1200)/result[a:end])
            break
    return result

def smooth_pitch(values):
    original=np.asarray(values)
    result=original.astype(float).copy()
    voiced=np.isfinite(result)&(result>1)
    # Leave silence, voicing edges and large note transitions untouched.
    edges=np.flatnonzero(np.diff(np.r_[False,voiced,False])).reshape(-1,2)
    for start,end in edges:
        cents=1200*np.log2(result[start:end])
        cuts=np.r_[0,np.flatnonzero(np.abs(np.diff(cents))>120)+1,len(cents)]
        for left,right in zip(cuts[:-1],cuts[1:]):
            section=cents[left:right]
            if len(section)<9:continue
            median=medfilt(section,5)
            cleaned=section.copy()
            # Only correct large isolated deviations; retain normal vibrato.
            interior=slice(2,-2)
            mask=np.abs(section[interior]-median[interior])>65
            cleaned[interior]=np.where(mask,median[interior],section[interior])
            softened=.7*cleaned+.3*savgol_filter(cleaned,9,2)
            softened[:4]=section[:4];softened[-4:]=section[-4:]
            result[start+left:start+right]=2**(softened/1200)
    return result.astype(original.dtype)

def pitch_stats(values):
    f0=np.asarray(values);voiced=np.isfinite(f0)&(f0>1)
    consecutive=voiced[:-1]&voiced[1:]
    delta=1200*np.diff(np.log2(np.maximum(f0,1)))[consecutive]
    small=delta[np.abs(delta)<120]
    return dict(voicedFrames=int(voiced.sum()),medianHz=float(np.median(f0[voiced])) if voiced.any() else None,
                adjacentChangeMedianCents=float(np.median(np.abs(small))) if len(small) else None,
                adjacentChange95Cents=float(np.percentile(np.abs(small),95)) if len(small) else None)


# Approved Mousey v2 Memory Replaced take: 164.51 Hz sampled median, raised one octave.
MANA_TARGET_HZ = 329.0

def singing_register(f0):
    # RMVPE returns one value per 10 ms. A sparse or noisy guide stays in its original key.
    values = np.asarray(f0, dtype=float)
    voiced = values[np.isfinite(values) & (values >= 65) & (values <= 1000)]
    decision = dict(targetHz=MANA_TARGET_HZ, voicedFrames=int(voiced.size), pitchShiftSemitones=0)
    if voiced.size < max(100, .08 * values.size):
        return dict(decision, reason='insufficient-voice')
    low, center, high = np.percentile(voiced, [5, 50, 95])
    decision.update(medianHz=float(center), lowHz=float(low), highHz=float(high))
    # A single octave offset preserves all note intervals and the original backing.
    # Allow a margin around octave boundaries and avoid pushing the outer notes too far.
    if center < MANA_TARGET_HZ / 1.5 and high * 2 <= 720:
        decision['pitchShiftSemitones'] = 12
    elif center > MANA_TARGET_HZ * 1.5 and low / 2 >= 150:
        decision['pitchShiftSemitones'] = -12
    return dict(decision, reason='song-register')


def sample_singing_guide(guide):
    # At most 56 seconds across verses, choruses and outro; never analyze the backing.
    n = min(len(guide), 8 * 16000)
    if not n:
        return guide
    starts = np.linspace(0, len(guide) - n, min(7, len(guide) // n), dtype=int)
    return np.concatenate([guide[i:i+n] for i in starts])
