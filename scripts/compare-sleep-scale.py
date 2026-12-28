from pathlib import Path
from PIL import Image,ImageDraw
import json
r=Path(__file__).resolve().parent.parent;a=json.loads((r/'src/core/chibiActionsManifest.json').read_text());m=json.loads((r/'src/core/chibiArtMetrics.json').read_text());sleep_metrics=json.loads((r/'src/core/residentSleepMetrics.json').read_text())
ids=['luna','lyra','orion','atlas','iris','nova','edda','bram','tessa','gem','banan']
def art(id,pose):return Image.open(r/'public'/a[id][pose].removeprefix('./')).convert('RGBA')
def width(id):return m[id].get('sharedCanvasWidth',160*443/m[id]['standingHeight'])
poster=Image.new('RGB',(1500,1320),'#eee8df');d=ImageDraw.Draw(poster)
for i,id in enumerate(ids):
 x=i%3*500;y=i//3*330
 for person,pose,dx in [('aishi','idle',0),(id,'idle',140),(id,'sleep',280)]:
  correction=.85*m[person]['standingHeight']/sleep_metrics[person]['sleepLength'] if pose=='sleep' else 1
  im=art(person,pose);w=round(width(person)*correction);im=im.resize((w,w),Image.Resampling.LANCZOS)
  top=y+215-round(435*w/443) if pose=='idle' else y+15
  poster.paste(im,(x+dx,top),im)
  if pose=='sleep':
   b=art(person,pose).getchannel('A').point(lambda v:255 if v>160 else 0).getbbox();visible=(b[2]-b[0])*width(person)/443
   print(id,round(visible,1),'sleep length vs standing',m[person]['standingHeight']*width(person)/443)
 d.text((x+10,y+245),'Aishi / '+id+' standing / sleeping',fill='#302442')
poster.save(r/'work/town-events/bed-placement-audit/adult-size-comparison.png')
