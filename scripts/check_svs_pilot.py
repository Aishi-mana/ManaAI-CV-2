import numpy as np,json,sys,soundfile as sf,torch
from pathlib import Path
from scipy.signal import resample_poly
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from trained_voice import TrainedVoice
from svs_pilot import CREDIT
print(CREDIT)
from singing_quality import Diction
from singing_review import Encoder
d=Diction(root);enc=Encoder(root)
refs=np.array(json.loads((root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_text())['refs'])
out=root/'work/practice-e2e/svs-pilot'
import shutil
if shutil.disk_usage(root).free<20*1024**3:
 raise RuntimeError('Keep 20 GiB free for Windows')
c=TrainedVoice(root,'mousey-trained-v2')
for name in ['composition','story']:
 g,s=sf.read(out/(name+'-guide.wav'),dtype='float32')
 old,r=sf.read(out.parent/name/'Mana-score.wav',dtype='float32')
 old=old[:round(len(g)*r/s)]
 results=[]
 for tag,y,sr in [('old',old,r),('guide',g,s),('mana',*c.convert(g,s,pitch_shift=0))]:
  if tag=='mana':sf.write(out/(name+'-mana.wav'),y,sr)
  x=resample_poly(y,16000,sr)
  e=enc(x)
  print(name,tag,round(float(np.mean(refs@e)),4),round(float(np.max(abs(y))),3),[w for _,w in d.transcribe(x)])
  results.append(e)
 print('old-new',results[0]@results[2],'guide-new',results[1]@results[2])
