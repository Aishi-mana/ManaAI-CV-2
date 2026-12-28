"""Package approved generated art; only crop, register/pad, resize and losslessly encode.

Original verified assets remain unchanged. Re-run as generation results arrive.
"""
import hashlib,json,sys
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parent.parent
PUBLIC=ROOT/'public/companion-room'
OUT=PUBLIC/'cel'
RESULTS=ROOT/'work/town-events/town-art-results.json'
OVERRIDES=ROOT/'docs/manaverse/town-art-overrides.json'
POSES=ROOT/'docs/manaverse/town-art-pose-refresh.json'
MANIFEST=ROOT/'src/core/townArtManifest.json'
mapping=json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}

def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=200 else 0).getbbox()
def cell(im,x,y,cols,rows):return im.crop((round(x*im.width/cols),round(y*im.height/rows),round((x+1)*im.width/cols),round((y+1)*im.height/rows)))
def save(im,path):
 path.parent.mkdir(parents=True,exist_ok=True)
 if path.exists():
  with Image.open(path) as old:
   if old.size==im.size and old.convert('RGBA').tobytes()==im.tobytes():return
 temp=path.with_suffix('.tmp.webp');im.save(temp,'WEBP',lossless=True,exact=True,method=6);temp.replace(path)
 with Image.open(path) as check:assert check.convert('RGBA').tobytes()==im.tobytes(),path
def register(source,target):
 key='./companion-room/'+source
 if (PUBLIC/source).exists():mapping[key]='./companion-room/cel/'+target
 else:mapping.pop(key,None)
def sprite(im,scale,center=False):
 # Fixed scale throughout a character's animation: never stretch each pose to its own height.
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
 left,top,right,bottom=bounds(im);canvas=Image.new('RGBA',(443,443))
 head=im.crop((0,0,im.width,min(im.height,top+round((bottom-top)*.43))))
 hb=bounds(head) or (left,top,right,bottom)
 x=round(221.5-(hb[0]+hb[2])/2) if not center else round(221.5-(left+right)/2)
 y=round(221.5-(top+bottom)/2) if center else 435-bottom
 canvas.alpha_composite(im,(x,y));return canvas

def office():
 path=Path(sys.argv[1]) if len(sys.argv)>1 else None
 if not path:return
 im=Image.open(path).convert('RGBA');idle=cell(im,0,0,3,3);b=bounds(idle);scale=420/(b[3]-b[1])
 for i in range(8):
  n=i+1;save(sprite(cell(im,n%3,n//3,3,3),scale),OUT/f'workforce/office-coffee-walk-{i+1}-v5.webp')
office()
if '--office-only' not in sys.argv:
 results=json.loads(RESULTS.read_text()) if RESULTS.exists() else json.loads((ROOT/'docs/manaverse/town-art-refresh-manifest.json').read_text())['primaryJobs']
 if POSES.exists():results+=json.loads(POSES.read_text())
 overrides=json.loads(OVERRIDES.read_text()) if OVERRIDES.exists() else {}
 for job in results:
  job={**job,**overrides.get(job['id'],{})}
  im=Image.open(job['output']).convert('RGBA');source=job['source'];kind=job['kind']
  if kind=='scene':
   with Image.open(PUBLIC/source) as original:size=original.size
   save(im.resize(size,Image.Resampling.LANCZOS),OUT/source);register(source,source)
  elif kind in ('object','portrait'):
   original=Image.open(PUBLIC/source).convert('RGBA');box=bounds(original);crop=im.crop(bounds(im));w,h=box[2]-box[0],box[3]-box[1]
   crop=crop.resize((w,h),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',original.size);canvas.alpha_composite(crop,(box[0],box[1]));save(canvas,OUT/source);register(source,source)
   if source=='cartoon/pet_bot.webp':register('pet_bot.webp',source)
  elif kind=='resident':
   id=job['id'];idle=cell(im,0,0,4,3);b=bounds(idle);scale=420/(b[3]-b[1])
   prefix=source.rsplit('/',1)[0] if '/' in source else ''
   aliases={0:[f'{id}-idle.webp'],1:[f'{id}-blink.webp'],2:[f'{id}-read.webp'],3:[f'{id}-think.webp'],4:[f'{id}-walk-1.webp'],6:[f'{id}-walk-2.webp'],8:[f'{id}-sleep.webp'],9:[f'{id}-drag.webp'],10:[f'{id}-sketch.webp',f'{id}-wave.webp'],11:[f'{id}-window.webp']}
   if id=='luna':aliases[0]=['luna-visitor.webp'];aliases[4]=['luna-stride.webp'];aliases[5]=['luna-passing.webp'];aliases[10]=['luna-sketch.webp','luna-write.webp']
   if id=='lyra':aliases[0]=['lyra-visitor-clean.webp','lyra-visitor.webp'];aliases[4]=['lyra-step.webp'];aliases[10]=['lyra-bottle.webp']
   if id=='mira':aliases[10]=['mira-sketch.webp','mira-wave.webp','mira-leaf.webp','mira-rest.webp']
   # Only Luna consumes a separate window pose. Other residents use neutral art;
   # do not introduce a portable window prop from the sheet's unused last cell.
   if id!='luna':
    aliases.pop(11,None);mapping.pop('./companion-room/'+(prefix+'/' if prefix else '')+f'{id}-window.webp',None)
   for n,names in aliases.items():
    frame=sprite(cell(im,n%4,n//4,4,3),scale,n in (8,9))
    for name in names:
     target=(prefix+'/' if prefix else '')+name
     if (PUBLIC/target).exists():save(frame,OUT/target);register(target,target)
  elif kind=='mana':
   idle=cell(im,0,0,4,3);b=bounds(idle);scale=420/(b[3]-b[1])
   seen=set()
   for i,pose in enumerate(job['poses']):
    if pose in seen:continue
    seen.add(pose)
    frame=sprite(cell(im,i%4,i//4,4,3),scale,pose.startswith(('sleep','drag')));target=f'mana_{pose}.webp';save(frame,OUT/target);register(target,target)
  elif kind=='player':
   original=Image.open(PUBLIC/source).convert('RGBA');canvas=Image.new('RGBA',original.size)
   anchor=bounds(cell(original,0,0,2,2));new_anchor=bounds(cell(im,0,0,2,2));scale=(anchor[3]-anchor[1])/(new_anchor[3]-new_anchor[1])
   for i in range(4):
    piece=cell(im,i%2,i//2,2,2);piece=piece.resize((round(piece.width*scale),round(piece.height*scale)),Image.Resampling.LANCZOS);box=bounds(piece)
    head=bounds(piece.crop((0,0,piece.width,box[1]+round((box[3]-box[1])*.43)))) or box
    x=round(i%2*original.width/2+(anchor[0]+anchor[2])/2-(head[0]+head[2])/2);y=round(i//2*original.height/2+anchor[3]-box[3])
    canvas.alpha_composite(piece,(x,y))
   save(canvas,OUT/source);register(source,source)
temporary=MANIFEST.with_suffix('.tmp.json')
temporary.write_text(json.dumps(mapping,indent=2)+'\n');temporary.replace(MANIFEST)
print(f'Packaged {len(mapping)} active art redirects.')
