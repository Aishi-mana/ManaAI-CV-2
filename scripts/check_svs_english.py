"""Compare local English guide and converted excerpts without changing Mana settings."""
import json, shutil, sys
from pathlib import Path
import numpy as np
import soundfile as sf
import torch
from scipy.signal import resample_poly

root = Path(__file__).resolve().parents[1]
out = root / 'work/practice-e2e/svs-pilot'
names = ('composition', 'story')
torch.set_num_threads(4)

def convert(source="en", prefix="", shift=0, presets=("gentle","clear")):
    from trained_voice import TrainedVoice
    c = TrainedVoice(root, 'mousey-trained-v2')
    for name in names:
        g, sr = sf.read(out / f'{name}-{source}.wav', dtype='float32')
        for preset in presets:
            with torch.inference_mode():
                torch.manual_seed(42)
                y = c.render(resample_poly(g, 16000, sr), shift, c.settings(preset))
            n = round(len(g)*c.sample_rate/sr)
            y = np.pad(y[:n], (0, max(0,n-len(y))))
            y *= min(.1/max(1e-6,np.mean(y*y)**.5), .94/max(1e-6,np.max(abs(y))))
            sf.write(out / f'{name}-{prefix}{preset}.wav', y, c.sample_rate)

def review(tags):
    from singing_quality import Diction
    from singing_review import Encoder
    d, enc = Diction(root), Encoder(root)
    refs = np.array(json.loads((root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
    for name in names:
        for tag in tags:
            y, sr = sf.read(out / f'{name}-{tag}.wav', dtype='float32')
            x = resample_poly(y,16000,sr)
            words = [w for _,w in d.transcribe(x)]
            print(name, tag, round(float(np.mean(refs@enc(x))),4), words)
            if tag in ('english','full'):
                expected = {"composition":"i was waiting for someone", "story":"raindrops trace the pavement's skin"}
                if ' '.join(words) != expected[name]:
                    raise ValueError(f'Check {name} pronunciation before use')

def preview():
    from svs_edges import restore_edges
    shutil.copyfile(out/'composition-gentle.wav', out/'composition-english.wav')
    sf.write(out/'story-english.wav', *restore_edges(out,[1,22]))
    review(['english'])


if __name__ == '__main__':
    if shutil.disk_usage(root).free < 20*1024**3:
        raise RuntimeError('Keep 20 GiB free for Windows')
    if sys.argv[1:] == ['convert']:
        convert()
    elif sys.argv[1:] == ['preview']:
        preview()
    else:
        review(sys.argv[1:] or ['en','gentle','clear'])

