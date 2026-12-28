"""Whole-figure packaging of one coherent 20-pose sheet using the shared adult template."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,shutil
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/gem-master-set-v10';review.mkdir(parents=True,exist_ok=True);out=root/'public/companion-room/gem-template-v10';out.mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[1]);shutil.copy2(source,review/'full-set-source.png');sheet=Image.open(source).convert('RGBA')
names=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play','walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
columns=[]
for col in range(4):
 cell=sheet.crop((round(col*sheet.width/4),0,round((col+1)*sheet.width/4),sheet.height));alpha=cell.getchannel('A');runs=[]
 for y in range(cell.height):
  if sum(v>=160 for v in alpha.crop((0,y,cell.width,y+1)).getdata())>5:
   if not runs or y>runs[-1][1]+1:runs.append([y,y])
   else:runs[-1][1]=y
 runs=[r for r in runs if r[1]-r[0]>25];assert len(runs)==5,('clear whole-figure rows',col,runs)
 figures=[]
 for ri,r in enumerate(runs):
  top=(runs[ri-1][1]+r[0]+1)//2 if ri else max(0,r[0]-3)
  bottom=(r[1]+runs[ri+1][0]+1)//2 if ri<4 else min(sheet.height,r[1]+4)
  left,right=max(0,round(col*sheet.width/4)-28),min(sheet.width,round((col+1)*sheet.width/4)+28)
  if ri==2 and col==0:right=round(sheet.width*.285)
  if ri==2 and col==1:left=round(sheet.width*.285)
  cut=sheet.crop((left,top,right,bottom));padded=Image.new('RGBA',(cut.width,cut.height+8));padded.alpha_composite(cut,(0,4));figures.append(padded)
 columns.append(figures)
cells=[columns[i%4][i//4] for i in range(20)]
# Separate whole figures at clear vertical gutters; neighboring hair can cross
# the nominal grid boundary. Never crop or transform individual body parts.
import numpy as np
for i,cell in enumerate(cells):
 alpha=np.asarray(cell.getchannel('A'));counts=(alpha>=160).sum(axis=0);occupied=np.where(counts>=3)[0];runs=[]
 for x in occupied:
  if not runs or x-runs[-1][-1]>6:runs.append([int(x)])
  else:runs[-1].append(int(x))
 if len(runs)>1:
  main=max(runs,key=lambda run:counts[run[0]:run[-1]+1].sum());left=max(0,main[0]-3);right=min(cell.width,main[-1]+4)
  trimmed=cell.crop((left,0,right,cell.height));padded=Image.new('RGBA',(trimmed.width+8,trimmed.height));padded.alpha_composite(trimmed,(4,0));cells[i]=padded
boxes=[bounds(c) for c in cells];assert all(boxes)
scale=336/(boxes[0][3]-boxes[0][1]);images={};assets={};metrics={}
for n,cell,b in zip(names,cells,boxes):
 cell.save(review/('source-'+n+'.png'))
 assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(n,'source clipping',b,cell.size)
 cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
 if n=='sleep':x,y=round((443-cut.width)/2),round((443-cut.height)/2)
 else:
  head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
  x=round(221.5-((head[0]+head[2])/2-b[0])*scale)
  # Keep walking heads registered to idle, instead of moving the whole figure
  # when the supporting foot changes. Every complete drawing keeps one scale.
  y=(435-336) if n.startswith('walk-') else 435-cut.height
 assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(n,'whole figure does not fit common scale',cut.size,x,y)
 im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));file=out/('gem-'+n+'.webp')
 if n=='idle':
  im.save(review/'generated-idle-check.png');shutil.copy2(root/'work/town-events/gem-master-audit-v10/master.webp',file);im=Image.open(file).convert('RGBA')
 else:im.save(file,'WEBP',lossless=True,exact=True)
 images[n]=im;assets[n]='./companion-room/'+out.name+'/'+file.name;metrics[n]={'bounds':bounds(im),'uniformSheetScale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
 if n=='idle':metrics[n].pop('uniformSheetScale');metrics[n]['lockedMasterRetainedExactly']=True
 if n.startswith('walk-'):
  opaque=im.getchannel('A').point(lambda a:255 if a>=160 else 0);ib=opaque.getbbox();hb=opaque.crop((0,ib[1],443,ib[1]+135)).getbbox()
  metrics[n]['upperSilhouetteWidth']=hb[2]-hb[0]
# Register entire walking drawings by face; preserve one source scale and all anatomy.
import numpy as np
walk_audit=[]
ref=np.asarray(images[names[12]].convert('RGB'),dtype=float)[165:235,180:295];ref-=ref.mean(axis=(0,1));rn=np.sqrt((ref*ref).sum())
for n in names[12:]:
 im=images[n];a=np.asarray(im.convert('RGB'),dtype=float);best=(-1,None)
 for dy in range(-10,11):
  for dx in range(-10,11):
   patch=a[165+dy:235+dy,180+dx:295+dx];patch=patch-patch.mean(axis=(0,1));score=float((ref*patch).sum()/(rn*np.sqrt((patch*patch).sum())))
   if score>best[0]:best=(score,(dx,dy))
 score,(dx,dy)=best
 assert max(abs(dx),abs(dy))<=8,(n,'too much source drift',dx,dy)
 b=im.getchannel('A').getbbox();assert b[0]-dx>=0 and b[1]-dy>=0 and b[2]-dx<=443 and b[3]-dy<=443
 fixed=Image.new('RGBA',im.size);fixed.alpha_composite(im,(-dx,-dy));images[n]=fixed
 file=out/('gem-'+n+'.webp');fixed.save(file,'WEBP',lossless=True,exact=True)
 metrics[n].update(bounds=bounds(fixed),sha256=hashlib.sha256(file.read_bytes()).hexdigest(),wholeFrameTranslation=[-dx,-dy])
 # Independently recheck the registered frame over a local translation search.
 registered=np.asarray(fixed.convert('RGB'),dtype=float);check=(-1,None)
 for sy in range(-3,4):
  for sx in range(-3,4):
   patch=registered[165+sy:235+sy,180+sx:295+sx];patch=patch-patch.mean(axis=(0,1));fit=float((ref*patch).sum()/(rn*np.sqrt((patch*patch).sum())))
   if fit>check[0]:check=(fit,(sx,sy))
 assert check[1]==(0,0),(n,'residual alignment',check)
 walk_audit.append({'pose':n,'sourceOffset':[dx,dy],'wholeFrameTranslation':[-dx,-dy],'residualOffset':list(check[1]),'correlation':score})
gem=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1120,1600),'#eee8df');d=ImageDraw.Draw(poster)
for i,n in enumerate(names):
 gem.alpha_composite(images[n],(i%4*443,i//4*443));im=images[n].resize((280,280),Image.Resampling.LANCZOS);poster.paste(im,(i%4*280,i//4*320),im);d.text((i%4*280+12,i//4*320+292),n,fill='#302442')
gem.save(out/'gem-full-template.webp','WEBP',lossless=True,exact=True);poster.save(review/'full-template.png')
walk=names[12:];walksheet=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(walksheet);frames=[]
for i,n in enumerate(walk):
 im=images[n];thumb=im.resize((280,280),Image.Resampling.LANCZOS);walksheet.paste(thumb,(i%4*280,i//4*320),thumb);d.text((i%4*280+125,i//4*320+292),str(i+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((130,370),'Gem',fill='#302442');frames.append(bg)
walksheet.save(review/'all-eight-frames.png');pal=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);ix=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',140),('walk-slow.gif',280)]:ix[0].save(review/file,save_all=True,append_images=ix[1:],duration=ms,loop=0,disposal=2,optimize=False)
comparison=Image.new('RGB',(1329,490),'#eee8df');d=ImageDraw.Draw(comparison)
for col,n in enumerate(['idle','walk-contact-a','work']):comparison.paste(images[n],(col*443,0),images[n]);d.text((col*443+140,462),n,fill='#302442')
for y in [185,265,330,435]:
 for start in range(0,1329,12):d.line((start,y,min(start+5,1329),y),fill='#88a5a0')
comparison.save(review/'master-walk-action-comparison.png')
m={'version':10,'resident':'gem','age':'adult','status':'Original Gem identity anchored to the cel-shaded master','canvas':443,'floor':435,'columns':4,'rows':5,'slots':names,'assets':assets,'metrics':metrics,'walk':{'alignmentAudit':walk_audit,'frameMs':140,'frames':[assets[n] for n in walk],'sourceFrameOrder':list(range(8)),'templateSource':'accepted Lyra full template'},'atlas':'./companion-room/'+out.name+'/gem-full-template.webp','masterReference':'work/town-events/gem-master-audit-v10/master.webp','proportions':{'heads':3.25,'standingHeight':336,'sharedCanvasWidth':160*443/336,'templateReference':'public/companion-room/luna-template-v1/luna-full-template.webp'},'method':'One built-in ImageGen complete full-body sheet; one common sheet scale, whole-figure registration and lossless encoding.'}
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
if '--activate' in sys.argv:
 actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['gem']={**{n:assets[n] for n in names[:12]},'walk':m['walk']['frames'],'walkFrameMs':140};actions.write_text(json.dumps(a,indent=2)+'\n')
 aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text());replacements={}
 for key,value in list(a.items()):
  if not isinstance(value,str) or not Path(value).stem.startswith('gem-'):continue
  n=Path(value).stem.removeprefix('gem-');n='play' if n=='bottle' else n
  if n in assets:replacements[value]=assets[n]
 for key,value in list(a.items()):
  if isinstance(value,str) and value in replacements:a[key]=replacements[value]
 a.update(replacements);aliases.write_text(json.dumps(a,indent=2)+'\n')
 metricfile=root/'src/core/chibiArtMetrics.json';a=json.loads(metricfile.read_text());a['gem']={'canvasWidth':443,'standingHeight':336,'standingBounds':metrics['idle']['bounds'],'heads':3.25,'sharedCanvasWidth':160*443/336,'proportionReference':'shared-adult-template-v2'};metricfile.write_text(json.dumps(a,indent=2)+'\n')
 sequence=root/'src/core/chibiWalkSequences.json';a=json.loads(sequence.read_text());a['gem']=list(range(8));sequence.write_text(json.dumps(a,indent=2)+'\n')
 for file in ['gem-full-template-v2.json','gem-full-template-v3.json','gem-full-template-v4.json','gem-full-template-v5.json','gem-full-template-v6.json','gem-full-template-v7.json','gem-full-template-v8.json','gem-full-template-v9.json','gem-full-template-v10.json']:(root/'docs/manaverse'/file).write_text(json.dumps(m,indent=2)+'\n')
 print('Activated Gem full set; twenty unified slots and eight Luna-template walk frames.')
else:print('Staged all twenty slots and walk previews; runtime references unchanged.')
