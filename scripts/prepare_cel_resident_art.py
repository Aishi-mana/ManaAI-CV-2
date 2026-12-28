"""Extract approved cel sheets and losslessly encode project assets. No semantic edits."""
import sys
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parent.parent
SOURCE=Path(sys.argv[1])
OUT=ROOT/'public/companion-room/workforce'
SHEETS={
 'git-coffee':'ec463f53-db07-4b07-a8d0-72cc85cfad10',
 'office-coffee':'d05ee393-99a4-4dd9-99b4-83c35d4a23ad',
 'gem':'784b5c41-b131-4719-bc3a-4e45379f1293',
 'banan':'8370b21f-b963-4d58-aba1-e21a0e05f052',
}
POSES=['idle','blink','read','think','walk-1','walk-2','walk-3','walk-4','sleep','drag','wave','window']

def source(id):return Image.open(SOURCE/f'exec-{id}.png').convert('RGBA')
def cell(im,x,y,cols,rows,inset=0):
 return im.crop((round(x*im.width/cols)+inset,round(y*im.height/rows)+inset,round((x+1)*im.width/cols)-inset,round((y+1)*im.height/rows)-inset))
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=200 else 0).getbbox()
def save(im,path):
 path.parent.mkdir(parents=True,exist_ok=True)
 if path.exists():
  with Image.open(path) as old:
   if old.convert('RGBA').tobytes()==im.tobytes():return
 temporary=path.with_suffix('.tmp.webp')
 im.save(temporary,'WEBP',lossless=True,exact=True,method=6)
 temporary.replace(path)
 with Image.open(path) as check:assert check.convert('RGBA').tobytes()==im.tobytes(),path
def pad(im,pose,scale):
 b=bounds(im)
 if pose.startswith('walk-'):scale=420/(b[3]-b[1])
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
 left,top,right,bottom=bounds(im)
 result=Image.new('RGBA',(443,443))
 dx=round(221.5-(left+right)/2)
 dy=round(221.5-(top+bottom)/2) if pose in ('sleep','drag') else 435-bottom
 result.alpha_composite(im,(dx,dy))
 return result

walk=source('6f4d50cf-8e99-49a9-9a78-606fad4f0605')
for id,ref in SHEETS.items():
 sheet=source(ref);idle=cell(sheet,0,0,4,3);b=bounds(idle);scale=420/(b[3]-b[1])
 for i,pose in enumerate(POSES):
  # The separate Office strip includes panel borders; exclude the gutters when extracting.
  frame=cell(walk,i-4,0,4,1,12) if id=='office-coffee' and pose.startswith('walk-') else cell(sheet,i%4,i//4,4,3)
  save(pad(frame,pose,scale),OUT/f'{id}-{pose}-cel-v3.webp')
for name,ref in {
 'coffee-living-v3':'ceb99f5b-e208-4230-a5db-3111f1b485ac',
 'git-coffee-room-v3':'f83ea0a4-2a23-41a9-9ff8-c53cb2f6237e',
 'office-coffee-room-v3':'777a8024-e0ee-4d2f-a0e1-687b84fb6fe6',
}.items():save(source(ref),OUT/f'{name}.webp')
portraits=source('1cd2fb74-8226-49f5-953d-5618bb726240')
for i,id in enumerate(SHEETS):save(cell(portraits,i,0,4,1),ROOT/f'public/companion-room/portraits/{id}-fullbody-cel-v3.webp')
print('Saved 48 cel frames, living room, two bedrooms, and four cel identity portraits.')
