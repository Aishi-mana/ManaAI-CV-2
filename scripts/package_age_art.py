"""Package reviewed age anatomy, preserving each sheet's fixed scale and pose sequence.

Staging never changes live art. --activate requires the complete nineteen-sheet set.
"""
from pathlib import Path
import json,sys
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent;PUBLIC=ROOT/'public';FOLDER=ROOT/'work/town-events/age-art';OUT=PUBLIC/'companion-room/age-v1'
style=json.loads((ROOT/'src/core/townArtManifest.json').read_text())
jobs=[]
for file in ['results.json','rest-results.json']:
 if (FOLDER/file).exists():jobs+=json.loads((FOLDER/file).read_text())
names=['idle','blink','read','think','walk-1','walk-pass-1','walk-2','walk-pass-2','sleep','drag','sketch','window','wave','leaf','rest','bottle']
mapping={};metrics={};review=[]
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=200 else 0).getbbox()
def cell(im,n,cols,rows):return im.crop((round(n%cols*im.width/cols),round(n//cols*im.height/rows),round((n%cols+1)*im.width/cols),round((n//cols+1)*im.height/rows)))
def save(im,path):
 path.parent.mkdir(parents=True,exist_ok=True)
 if path.exists():
  with Image.open(path) as old:
   if old.size==im.size and old.convert('RGBA').tobytes()==im.tobytes():return
 temporary=path.with_suffix('.tmp.webp');im.save(temporary,'WEBP',lossless=True,exact=True,method=6);temporary.replace(path)
 with Image.open(path) as check:assert check.convert('RGBA').tobytes()==im.tobytes()
def bind(source,target):
 mapping[source]=target
 mapping[style.get(source,source)]=target
def frame(im,scale,center=False,head_fraction=.3):
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS);b=bounds(im)
 head=bounds(im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*head_fraction)))) or b
 x=round(221.5-(b[0]+b[2])/2) if center else round(221.5-(head[0]+head[2])/2)
 y=round(221.5-(b[1]+b[3])/2) if center else 435-b[3]
 canvas=Image.new('RGBA',(443,443));canvas.alpha_composite(im,(x,y));return canvas
prepared=[];actor_heights={}
for job in jobs:
 im=Image.open(job['output']).convert('RGBA');cells=[cell(im,n,job['cols'],job['rows']) for n in range(job['cols']*job['rows'])];boxes=[bounds(c) for c in cells];assert all(boxes),job['id']
 first=boxes[0];scale=420/(first[3]-first[1])
 # One common scale even if raised hands or a curled sleep pose need extra space.
 scale=min(scale,*[428/max(b[2]-b[0],b[3]-b[1]) for b in boxes])
 key='mana' if job['kind']=='mana' else 'office-coffee' if job['kind']=='walk' else job['id']
 height=(first[3]-first[1])*scale;actor_heights[key]=min(actor_heights.get(key,height),height)
 prepared.append((job,cells,boxes))
for job,cells,boxes in sorted(prepared,key=lambda item:item[0]['kind']=='walk'):
 key='mana' if job['kind']=='mana' else 'office-coffee' if job['kind']=='walk' else job['id']
 # Shared across separate action sheets too: walking and care never change age scale.
 scale=actor_heights[key]/(boxes[0][3]-boxes[0][1])
 head_fraction=min(.4,1/job['age']['heads']+.08)
 rendered=[frame(c,scale,(job['kind']=='resident' and n in (8,9)) or (job['kind']=='mana' and job['poses'][n].startswith(('sleep','drag'))),head_fraction) for n,c in enumerate(cells)]
 if job['kind'] in ('resident','player') or job['id']=='mana-movement':
  b=bounds(rendered[0]);metrics[key]={'canvasWidth':443,'standingHeight':b[3]-b[1],'standingBounds':b}
 if job['kind']=='resident':
  for source,n in job['aliases'].items():
   target=f'./companion-room/age-v1/{job["id"]}/{job["id"]}-{names[n]}.webp';save(rendered[n],PUBLIC/target.removeprefix('./'));bind(source,target)
 elif job['kind']=='mana':
  seen=set()
  for n,pose in enumerate(job['poses']):
   if pose in seen:continue
   seen.add(pose);target=f'./companion-room/age-v1/mana/mana_{pose}.webp';save(rendered[n],PUBLIC/target.removeprefix('./'));bind(f'./companion-room/mana_{pose}.webp',target)
 elif job['kind']=='walk':
  for n in range(1,9):
   target=f'./companion-room/age-v1/office-coffee/office-coffee-walk-cycle-{n}.webp';save(rendered[n],PUBLIC/target.removeprefix('./'));bind(f'./companion-room/cel/workforce/office-coffee-walk-{n}-v5.webp',target)
 elif job['kind']=='player':
  sheet=Image.new('RGBA',(886,886))
  for n,piece in enumerate(rendered):sheet.alpha_composite(piece,(n%2*443,n//2*443))
  target='./companion-room/age-v1/aishi-sprites.webp';save(sheet,PUBLIC/target.removeprefix('./'));bind('./companion-room/aishi-sprites.webp',target)
 review.append({'id':job['id'],'age':job['age']['age'],'headTarget':job['age']['heads'],'scale':scale,'frameBounds':[bounds(piece) for piece in rendered]})
def write(path,value):
 temp=path.with_suffix('.tmp.json');temp.write_text(json.dumps(value,indent=2)+'\n');temp.replace(path)
write(FOLDER/'pending-manifest.json',mapping);write(FOLDER/'pending-metrics.json',metrics);write(FOLDER/'packaged-review.json',review)
if '--activate' in sys.argv:
 assert len({job['id'] for job in jobs})==19,'Do not activate a partial cast.'
 assert len(metrics)==16,'Every human needs measured age scale.'
 write(ROOT/'src/core/ageArtMetrics.json',metrics);write(ROOT/'src/core/ageArtManifest.json',mapping)
print(f'{len(jobs)} sheets staged, {len(mapping)} age-art aliases, {len(metrics)} measured actors. '+('Activated.' if '--activate' in sys.argv else 'Live art unchanged.'))
