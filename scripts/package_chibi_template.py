"""One chibi frame/atlas contract; semantic artwork is generated with ImageGen.

Only crop, common-scale resize, registration, padding and lossless encoding occur here.
"""
from pathlib import Path
import json,sys
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent;PUBLIC=ROOT/'public';FOLDER=ROOT/'work/town-events/chibi-template';OUT=PUBLIC/'companion-room/chibi-template-v1'
style=json.loads((ROOT/'src/core/townArtManifest.json').read_text());old_age=json.loads((ROOT/'src/core/ageArtManifest.json').read_text())
originals=json.loads((ROOT/'docs/manaverse/age-proportions-manifest.json').read_text())['jobs']
style_jobs={j['id']:j for j in json.loads((ROOT/'docs/manaverse/town-art-refresh-manifest.json').read_text())['primaryJobs'] if j['kind']=='resident'}
jobs=json.loads((FOLDER/'results.json').read_text()) if (FOLDER/'results.json').exists() else []
overrides=FOLDER/'overrides.json'
if overrides.exists():
 updates={j['id']:j for j in json.loads(overrides.read_text())};jobs=[updates.get(j['id'],j) for j in jobs]
template=jobs[0]['template'] if jobs else {'canvas':443,'standingHeight':420,'floor':435,'slots':['idle','blink','read','think','walk-contact-a','walk-pass-a','walk-contact-b','walk-pass-b','sleep','drag','sketch','work','wave','window','rest','play']}
C=template['canvas'];B=template['standingHeight'];F=template['floor'];SLOTS=list(template['slots']);mapping={};metrics={};actions={};records=[]
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=200 else 0).getbbox()
def cell(im,n,cols,rows):return im.crop((round(n%cols*im.width/cols),round(n//cols*im.height/rows),round((n%cols+1)*im.width/cols),round((n//cols+1)*im.height/rows)))
def load(source):
 if isinstance(source,dict):
  im=Image.open(source['sheet']).convert('RGBA');return cell(im,source['cell'],source['cols'],source['rows'])
 return Image.open(source).convert('RGBA')
def square(im):return im.resize((C,C),Image.Resampling.LANCZOS)
def register(im,scale,center=False):
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS);b=bounds(im)
 head=bounds(im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*.38)))) or b
 x=round(C/2-(b[0]+b[2])/2) if center else round(C/2-(head[0]+head[2])/2);y=round(C/2-(b[1]+b[3])/2) if center else F-b[3]
 out=Image.new('RGBA',(C,C));out.alpha_composite(im,(x,y));return out
def save(im,path):
 path.parent.mkdir(parents=True,exist_ok=True)
 if path.exists():
  with Image.open(path) as old:
   if old.size==im.size and old.convert('RGBA').tobytes()==im.tobytes():return
 temporary=path.with_suffix('.tmp.webp');im.save(temporary,'WEBP',lossless=True,exact=True,method=6);temporary.replace(path)
 with Image.open(path) as check:assert check.convert('RGBA').tobytes()==im.tobytes()
def target(id,name):return f'./companion-room/chibi-template-v1/{id}/{id}-{name}.webp'
def bind(source,dest):
 styled=style.get(source,source);mapping[source]=dest;mapping[styled]=dest
 previous=old_age.get(source,old_age.get(styled))
 if previous:mapping[previous]=dest
def write(path,value):
 path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_suffix('.tmp.json');temp.write_text(json.dumps(value,indent=2)+'\n');temp.replace(path)
ready={j['id']:j for j in jobs}
for id,job in ready.items():
 base_job=next(j for j in originals if j['id']==id or id=='mana' and j['id']=='mana-movement')
 inputs=[square(load(source)) for source in base_job['frames']]
 if id=='mana':
  by_pose={pose:inputs[n] for n,pose in enumerate(base_job['poses'])}
  for j in originals:
   if j['kind']=='mana':by_pose.update({pose:square(load(j['frames'][n])) for n,pose in enumerate(j['poses'])})
  base=[by_pose['idle_1'],by_pose['idle_3'],by_pose['read_1'],by_pose['think_1'],by_pose['walk_1'],by_pose['walk_2'],by_pose['walk_3'],by_pose['walk_2'],by_pose['sleep_1'],by_pose['drag_1'],by_pose['think_1'],by_pose['think_1'],by_pose['idle_1'],by_pose['window_1'],by_pose['idle_1'],by_pose['play_1']]
 elif id=='aishi':base=[inputs[n] for n in [0,1,0,0,2,0,3,0,0,0,0,0,0,0,0,0]]
 else:
  base=[inputs[n] for n in [0,1,2,3,4,5,6,7,8,9,10,3,12,11,14,12 if id=='mira' else 0]]
  if id in style_jobs:
   original=Image.open(style_jobs[id]['output']).convert('RGBA');idle=cell(original,0,4,3);box=bounds(idle);scale=B/(box[3]-box[1])
   for n in range(4):base[4+n]=register(cell(original,4+n,4,3),scale)
 generated=Image.open(job['output']).convert('RGBA');fresh=[cell(generated,n,2,2) for n in range(4)]
 b=bounds(base[0]);g=bounds(fresh[0]);base_h=b[3]-b[1];fresh_h=g[3]-g[1]
 base_max=max(max(bounds(im)[2]-bounds(im)[0],bounds(im)[3]-bounds(im)[1]) for im in base)
 fresh_max=max(max(bounds(im)[2]-bounds(im)[0],bounds(im)[3]-bounds(im)[1]) for im in fresh)
 body=min(B,(C-15)*base_h/base_max,(C-15)*fresh_h/fresh_max)
 frames=[register(im,body/base_h,n in (8,9)) for n,im in enumerate(base)]
 for n,slot in enumerate([2,3,10,11]):frames[slot]=register(fresh[n],body/fresh_h)
 atlas=Image.new('RGBA',(C*4,C*4));paths={}
 supported=set(SLOTS) if id!='aishi' else set(SLOTS[:8]+['sketch','work'])
 for n,name in enumerate(SLOTS):
  if name not in supported:continue
  dest=target(id,name);save(frames[n],PUBLIC/dest.removeprefix('./'));paths[name]=dest;atlas.alpha_composite(frames[n],(n%4*C,n//4*C))
 save(atlas,OUT/id/f'{id}-template.webp')
 actions[id]={name:paths[name] for name in ['read','think','sketch','work']};actions[id]['walk']=[paths[name] for name in SLOTS[4:8]]
 b=bounds(frames[0]);metrics[id]={'canvasWidth':C,'standingHeight':b[3]-b[1],'standingBounds':b}
 if base_job['kind']=='resident':
  translation={0:0,1:1,2:2,3:3,4:4,5:5,6:6,7:7,8:8,9:9,10:10,11:13,12:12,14:14}
  for source,old_slot in base_job['aliases'].items():
   if old_slot in translation:
    slot=11 if source.endswith('luna-write.webp') else translation[old_slot];bind(source,paths[SLOTS[slot]])
   else:
    image=register(inputs[old_slot],body/base_h);name='leaf' if old_slot==13 else 'bottle';dest=target(id,name);save(image,PUBLIC/dest.removeprefix('./'));bind(source,dest)
  if id=='mira':bind('./companion-room/children/mira-leaf.webp',paths['work'])
  if id=='lyra' and job.get('signature')=='bottle':bind('./companion-room/lyra-bottle.webp',paths['work'])
 elif id=='mana':
  for pose,image in by_pose.items():
   if pose.startswith('read'):dest=paths['read']
   elif pose.startswith('think'):dest=paths['think']
   else:
    image=register(image,body/base_h,pose.startswith(('sleep','drag')));dest=target(id,pose);save(image,PUBLIC/dest.removeprefix('./'))
   bind(f'./companion-room/mana_{pose}.webp',dest)
 else:
  sheet=Image.new('RGBA',(C*2,C*2))
  for n,slot in enumerate([0,1,4,6]):sheet.alpha_composite(frames[slot],(n%2*C,n//2*C))
  dest='./companion-room/chibi-template-v1/aishi-sprites.webp';save(sheet,PUBLIC/dest.removeprefix('./'));bind('./companion-room/aishi-sprites.webp',dest)
 if id=='office-coffee':
  walk_job=next(j for j in originals if j['kind']=='walk');walk=[square(load(source)) for source in walk_job['frames']];b=bounds(walk[0]);cycle=[]
  for n,image in enumerate(walk[1:],1):
   image=register(image,body/(b[3]-b[1]));dest=target(id,f'walk-cycle-{n}');save(image,PUBLIC/dest.removeprefix('./'));bind(f'./companion-room/cel/workforce/office-coffee-walk-{n}-v5.webp',dest);cycle.append(dest)
  actions[id]['walk']=cycle
 records.append({'id':id,'template':target(id,'template'),'supported':sorted(supported),'bodyHeight':body,'frameBounds':[bounds(im) if SLOTS[n] in supported else None for n,im in enumerate(frames)]})
write(FOLDER/'pending-manifest.json',mapping);write(FOLDER/'pending-metrics.json',metrics);write(FOLDER/'pending-actions.json',actions);write(FOLDER/'review.json',records)
if '--activate' in sys.argv:
 assert len(ready)==16 and len(metrics)==16,'Do not activate an incomplete cast.'
 write(ROOT/'src/core/chibiArtMetrics.json',metrics);write(ROOT/'src/core/chibiArtManifest.json',mapping);write(ROOT/'src/core/chibiActionsManifest.json',actions)
print(f'{len(ready)} shared chibi templates packaged. '+('Activated.' if '--activate' in sys.argv else 'Staged.'))
