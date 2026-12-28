"""Mix a verified uninterrupted Mousey score with a supplied instrumental."""
from pathlib import Path
from math import gcd
import shutil
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly


def render_cover(job, render_score):
    score = job.get('phraseScore')
    starts = job.get('lineStartsMs')
    if job.get('source') or not score or not isinstance(starts, list) or len(starts) != len(score):
        raise ValueError('Supply a score and one start time per line with an instrumental only.')
    dest = Path(job['output']).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    path = dest / 'Mana-cover.wav'
    if path.exists():
        raise FileExistsError(path)
    rate = 40000
    with sf.SoundFile(job['coverBacking']) as src:
        if not (1 <= src.channels <= 2 and 8000 <= src.samplerate <= 96000
                and 0 < len(src) <= min(200, job.get('duration',200))*src.samplerate):
            raise ValueError('Use a mono or stereo instrumental within the preview duration.')
        end = 0
        spans = []
        for start, line in zip(starts, score):
            if type(start) is not int or start < end:
                raise ValueError('Line starts must be nonnegative integer milliseconds without overlap.')
            end = start + sum(ms for _,ms in line['notes'])
            if end*src.samplerate > len(src)*1000:
                raise ValueError('The vocal extends past the instrumental.')
            spans.append((start*40,end*40))
        def check_space():
            if shutil.disk_usage(dest).free < 20*1024**3 + 96*1024**2:
                raise RuntimeError('Keep 20 GiB free for Windows.')
        check_space()
        div = gcd(rate,src.samplerate)
        mix = resample_poly(src.read(dtype='float32',always_2d=True),
                            rate//div,src.samplerate//div,axis=0)
    if not np.isfinite(mix).all() or not mix.any():
        raise ValueError('Invalid or silent backing.')
    result = render_score(dict(job,fullySung=True,uninterrupted=True))
    preview=job.get('language')=='ja' and job.get('previewOnly') is True and result.get('japanesePreview') is True
    if not result.get('exportVerified') and not preview:
        raise ValueError('Vocal review failed. Kept the isolated take for review.')
    vocal,sr = sf.read(result['vocal'],dtype='float32')
    # render_phrases inserts 240 ms between lines for isolated vocal review.
    gap = 9600
    if sr != rate or vocal.ndim != 1 or len(vocal) != sum(b-a for a,b in spans)+gap*(len(spans)-1):
        raise ValueError('Unexpected score timing.')
    mix *= .55 * np.std(vocal) / max(1e-5,np.std(mix))
    cursor = 0
    for a,b in spans:
        mix[a:b] += vocal[cursor:cursor+b-a,None]
        cursor += b-a+gap
    mix *= min(1.,.94/max(.001,np.max(np.abs(mix))))
    check_space()
    with path.open('xb') as output:
        sf.write(output,mix,rate,format='WAV',subtype='PCM_16')
    return dict(result,mix=str(path),seconds=len(mix)/rate,lineStartsMs=starts,
                vocalVerified=bool(result.get('exportVerified')),mixVerified=False)
