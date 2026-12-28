"""Stage complete generated figures; never alter individual body parts."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib
import numpy as np
root=Path(__file__).resolve().parent.parent
review=root/'work/town-events/iris-large-panels-v12';out=review/'assets';out.mkdir(exist_ok=True)
names=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play','walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
cells=[]
for panel in range(1,6):
 im=Image.open(review/f'panel-{panel}.png').convert('RGBA')
 for i in range(4):
  col,row=i%2,i//2;left=round(col*im.width/2);right=round((col+1)*im.width/2)
  if panel==3 and row==0:left=0 if col==0 else round(im.width*.56);right=round(im.width*.56) if col==0 else im.width
  cell=im.crop((left,round(row*im.height/2),right,round((row+1)*im.height/2)))
  b=bounds(cell);assert b and b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(panel,i,'clipped',b,cell.size)
  cells.append(cell.crop(b))
scale=380/cells[0].height;images={};metrics={};assets={}
for n,cell in zip(names,cells):
 cut=cell.resize((round(cell.width*scale),round(cell.height*scale)),Image.Resampling.LANCZOS)
 if n=='sleep':x,y=(443-cut.width)//2,(443-cut.height)//2
 else:
  head=bounds(cut.crop((0,0,cut.width,round(cut.height*.36))))
  x=round(221.5-(head[0]+head[2])/2);y=435-cut.height
 assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(n,cut.size,x,y)
 im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));images[n]=im
 metrics[n]={'bounds':bounds(im),'uniformPanelScale':scale,'sourcePanel':names.index(n)//4+1}
# Whole-frame registration only: align face pixels, no limb warping or repainting.
ref=np.asarray(images[names[12]].convert('RGB'),dtype=float)[105:180,190:285];ref-=ref.mean(axis=(0,1));rn=np.sqrt((ref*ref).sum())
alignment=[]
for n in names[12:]:
 a=np.asarray(images[n].convert('RGB'),dtype=float);best=(-1,None)
 for dy in range(-12,13):
  for dx in range(-12,13):
   patch=a[105+dy:180+dy,190+dx:285+dx];patch=patch-patch.mean(axis=(0,1));score=float((ref*patch).sum()/(rn*np.sqrt((patch*patch).sum())+1e-9))
   if score>best[0]:best=(score,(dx,dy))
 score,(dx,dy)=best;assert max(abs(dx),abs(dy))<12,(n,'face drift exceeds registration range',dx,dy)
 b=bounds(images[n]);assert b[0]-dx>=0 and b[1]-dy>=0 and b[2]-dx<=443 and b[3]-dy<=443,(n,'translation clips')
 fixed=Image.new('RGBA',(443,443));fixed.alpha_composite(images[n],(-dx,-dy));images[n]=fixed
 metrics[n]['bounds']=bounds(fixed);metrics[n]['wholeFrameTranslation']=[-dx,-dy];alignment.append({'pose':n,'translation':[-dx,-dy],'correlation':score})
for n,im in images.items():
 file=out/f'iris-{n}.webp';im.save(file,'WEBP',lossless=True,exact=True);assets[n]=f'./companion-room/iris-template-v12/{file.name}';metrics[n]['sha256']=hashlib.sha256(file.read_bytes()).hexdigest();metrics[n]['uniformSheetScale']=scale
atlas=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1120,1600),'#eee8df');d=ImageDraw.Draw(poster)
for i,n in enumerate(names):
 atlas.alpha_composite(images[n],(i%4*443,i//4*443));q=images[n].resize((280,280),Image.Resampling.LANCZOS);poster.paste(q,(i%4*280,i//4*320),q);d.text((i%4*280+15,i//4*320+292),n,fill='#302442')
atlas.save(out/'iris-full-template.webp','WEBP',lossless=True,exact=True);poster.save(review/'full-template.png')
poster=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(poster);frames=[]
for i,n in enumerate(names[12:]):
 q=images[n].resize((280,280),Image.Resampling.LANCZOS);poster.paste(q,(i%4*280,i//4*320),q);d.text((i%4*280+130,i//4*320+292),str(i+1),fill='#302442');f=Image.new('RGB',(443,470),'#eee8df');f.paste(images[n],(0,0),images[n]);frames.append(f)
poster.save(review/'all-eight-frames.png');palette=Image.new('RGB',(443*8,470))
for i,f in enumerate(frames):palette.paste(f,(443*i,0))
palette=palette.quantize(colors=256);frames=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]
for name,ms in [('walk.gif',90),('walk-slow.gif',180)]:frames[0].save(review/name,save_all=True,append_images=frames[1:],duration=ms,loop=0,disposal=2,optimize=False)
items=[('Luna',root/'public/companion-room/luna-template-v1/luna-idle.webp'),('Lyra',root/'public/companion-room/lyra-template-v3/lyra-idle.webp'),('Iris idle',out/'iris-idle.webp'),('Iris walk',out/'iris-walk-contact-a.webp'),('Iris notes',out/'iris-sketch.webp')]
compare=Image.new('RGB',(1500,440),'#eee8df');d=ImageDraw.Draw(compare)
for i,(label,file) in enumerate(items):
 im=Image.open(file).convert('RGBA');im=im.crop(bounds(im));q=im.resize((round(im.width*350/im.height),350),Image.Resampling.LANCZOS);compare.paste(q,(i*300+(300-q.width)//2,25),q);d.text((i*300+100,400),label,fill='#302442')
compare.save(review/'cast-comparison.png')
m={'version':12,'resident':'iris','age':'adult','canvas':443,'floor':435,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':90,'frames':[assets[n] for n in names[12:]],'sourceFrameOrder':list(range(8)),'alignment':alignment},'proportions':{'heads':3.25,'standingHeight':380,'sharedCanvasWidth':160*443/380},'atlas':'./companion-room/iris-template-v12/iris-full-template.webp','method':'Large generated whole-figure panels with identical reference set; one common scale and whole-frame registration; no body-part edits','status':'STAGED: visual style and walk review required before installation'}
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');print('Staged20 complete figures. Runtime unchanged.')
