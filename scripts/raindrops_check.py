"""Re-articulate the existing Raindrops opening score, without a prior vocal."""
import check_svs_english as check
from svs_pilot import bank, sing, RATE
import json, sys, shutil
import soundfile as sf
import numpy as np

out = check.out
check.names = ('story',)
phones = 'r ey n d r aa p s t r ey s dh ah p ey v m ah n t z s k ih n'.split()

from svs_pilot import allocate
from svs_envelope import shape
from scipy.ndimage import gaussian_filter1d

weights = [7,22,6, 4,5,16,4,8, 4,5,23,7, 5,12, 10,18,9,6,12,6,3,3,8,6,32,9]
changes = {18:('ah','ih'),21:('z','s')}
expected = [changes[i][1] if i in changes else p for i,p in enumerate(phones)]
source = 'art4-0'

def guide():
    from singing_quality import Diction
    line = json.loads((out.parent/'story/report.json').read_text())['phraseScore'][0]
    n = round(sum(ms for _,ms in line['notes'])*RATE/512000)
    counts = allocate(weights,n).tolist()
    with bank() as z:
        g = sing(z,line,Diction(check.root).dictionary,english=True,merge=False,
                 articulation=(expected,counts),phone_overrides=changes)
    g *= min(.9/max(abs(g)),.1/np.std(g))
    sf.write(out/f'story-{source}.wav',g,RATE)

def finish():
    g,s = sf.read(out/f'story-{source}.wav')
    a,r = sf.read(out/f'story-{source}-gentle.wav')
    if s!=RATE or r!=40000 or len(a)!=round(len(g)*r/s):
        raise ValueError('Expected aligned guide and full conversion')
    b = shape(g,s,a,r,1.1,3000)
    edges = np.cumsum([0]+allocate(weights,round(len(g)/512)).tolist())*512/RATE
    t = np.arange(len(a))/r
    mask = np.zeros(len(a))
    for j,p in enumerate(expected):
        if p in ('ey','aa','ah','ih'):
            mask[(t>edges[j]+.025)&(t<edges[j+1]-.025)]=1
    # Restore converted vowel cores with 14 ms smoothing on a 1 kHz grid.
    w = np.interp(t,t[::40],gaussian_filter1d(mask[::40],14))
    y = b+(a*np.std(b)/np.std(a)-b)*w
    if not np.isfinite(y).all() or np.std(y)<.001:
        raise ValueError('Invalid conversion')
    sf.write(out/'story-full.wav',y*min(1,.94/max(abs(y))),r)
    check.review(['full'])

if __name__ == '__main__':
    if shutil.disk_usage(out).free < 20*1024**3:
        raise RuntimeError('Keep 20 GiB free')
    if sys.argv[1:] == ['guide']:
        guide()
    elif sys.argv[1:] == ['convert']:
        check.convert(source,source+'-',0,['gentle'])
    elif sys.argv[1:] == ['finish']:
        finish()
    else:
        raise SystemExit('Choose guide, convert or finish')
