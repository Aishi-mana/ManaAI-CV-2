from raindrops_check import out, check, sf, np, shutil
from scipy.signal import resample_poly
from trained_voice import TrainedVoice
import torch, sys

if __name__ == '__main__':
    if shutil.disk_usage(out).free < 20*1024**3:
        raise RuntimeError('Keep 20 GiB free')
    c = TrainedVoice(check.root,'mousey-trained-v2')
    for tag in sys.argv[1:]:
        i,speed = map(int,tag.split('-'))
        g,r = sf.read(out/f'story-art{i}-0.wav',dtype='float32')
        x = resample_poly(g,160*speed,r)
        with torch.inference_mode():
            torch.manual_seed(42)
            y = c.render(x,0,c.settings('gentle'))
        n = round(len(g)*c.sample_rate/r)
        y = resample_poly(y,100,speed)[:n]
        y = np.pad(y,(0,n-len(y)))
        y *= min(.94/max(abs(y)),.1/np.std(y))
        sf.write(out/f'story-slow{tag}.wav',y,c.sample_rate)
        print(tag)
