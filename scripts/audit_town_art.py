"""Check packaged town art for missing alpha, clipped animation cells and footprint drift."""
import json
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
mapping=json.loads((ROOT/'src/core/townArtManifest.json').read_text())
jobs={job['source']:job for job in json.loads((ROOT/'work/town-events/town-art-results.json').read_text())}
poses=ROOT/'docs/manaverse/town-art-pose-refresh.json'
if poses.exists():jobs.update({job['source']:job for job in json.loads(poses.read_text())})
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=200 else 0).getbbox()
report=[]
for source,target in mapping.items():
 path=ROOT/'public'/target.removeprefix('./')
 with Image.open(path) as image:
  assert image.format=='WEBP',path
  image=image.convert('RGBA');box=bounds(image)
  assert box and image.getchannel('A').getextrema()[1]>=250,path
  job=jobs.get(source.removeprefix('./companion-room/'))
  if job and job['kind'] in ('scene','object','portrait','player'):
   with Image.open(ROOT/'public'/source.removeprefix('./')) as original:
    assert image.size==original.size,(path,image.size,original.size)
    if job['kind'] in ('object','portrait'):
     old=bounds(original.convert('RGBA'));assert max(abs(a-b) for a,b in zip(old,box))<=3,(path,old,box)
  report.append({'source':source,'target':target,'size':image.size,'opaqueBounds':box})
for i in range(1,9):
 path=ROOT/f'public/companion-room/cel/workforce/office-coffee-walk-{i}-v5.webp'
 with Image.open(path) as image:
  box=bounds(image.convert('RGBA'))
  assert box[3]==435,(path,box)
  assert box[0]>0 and box[2]<443 and box[1]>0,(path,box)
(ROOT/'work/town-events/town-art-packaged-audit.json').write_text(json.dumps(report,indent=2)+'\n')
print(f'{len(report)} redirects valid; all eight walking frames have clear margins and a shared floor baseline.')
