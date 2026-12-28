"""Whole-figure packaging of one coherent 20-pose sheet using the shared adult template."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,shutil
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/atlas-full-set-v5';review.mkdir(parents=True,exist_ok=True);out=root/'public/companion-room/atlas-template-v5';out.mkdir(parents=True,exist_ok=True)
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
 figures=[cell.crop((0,max(0,r[0]-3),cell.width,min(cell.height,r[1]+4))) for r in runs]
 # The horizontal sleeping figure extends into the empty gutter, not the next figure.
 if col==0:
  r=runs[2];figures[2]=sheet.crop((0,max(0,r[0]-3),round(sheet.width*.285),min(sheet.height,r[1]+4)))
 if col==1:
  r=runs[2];figures[2]=sheet.crop((round(sheet.width*.285),max(0,r[0]-3),round(sheet.width*.5),min(sheet.height,r[1]+4)))
 columns.append(figures)
cells=[columns[i%4][i//4] for i in range(20)];boxes=[bounds(c) for c in cells];assert all(boxes)
scale=420/(boxes[0][3]-boxes[0][1]);images={};assets={};metrics={}
for n,cell,b in zip(names,cells,boxes):
 assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(n,'source clipping',b,cell.size)
 cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
 if n=='sleep':x,y=round((443-cut.width)/2),round((443-cut.height)/2)
 else:
  head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
  x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-cut.height
 assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(n,'whole figure does not fit common scale',cut.size,x,y)
 im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));file=out/('atlas-'+n+'.webp')
 if n in names[:12]:
  shutil.copy2(root/'public/companion-room/atlas-template-v3'/('atlas-'+n+'.webp'),file);im=Image.open(file).convert('RGBA')
 else:im.save(file,'WEBP',lossless=True,exact=True)
 images[n]=im;assets[n]='./companion-room/'+out.name+'/'+file.name;metrics[n]={'bounds':bounds(im),'uniformSheetScale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
prior=json.loads((root/'work/town-events/atlas-full-set-v3/manifest.json').read_text())
for n in names[:12]:metrics[n]=dict(prior['metrics'][n],retainedCompletePose=True)
atlas=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1120,1600),'#eee8df');d=ImageDraw.Draw(poster)
for i,n in enumerate(names):
 atlas.alpha_composite(images[n],(i%4*443,i//4*443));im=images[n].resize((280,280),Image.Resampling.LANCZOS);poster.paste(im,(i%4*280,i//4*320),im);d.text((i%4*280+12,i//4*320+292),n,fill='#302442')
atlas.save(out/'atlas-full-template.webp','WEBP',lossless=True,exact=True);poster.save(review/'full-template.png')
walk=names[12:];walksheet=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(walksheet);frames=[]
for i,n in enumerate(walk):
 im=images[n];thumb=im.resize((280,280),Image.Resampling.LANCZOS);walksheet.paste(thumb,(i%4*280,i//4*320),thumb);d.text((i%4*280+125,i//4*320+292),str(i+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((130,370),'Atlas',fill='#302442');frames.append(bg)
walksheet.save(review/'all-eight-frames.png');pal=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);ix=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:ix[0].save(review/file,save_all=True,append_images=ix[1:],duration=ms,loop=0,disposal=2,optimize=False)
comparison=Image.new('RGB',(1329,490),'#eee8df');d=ImageDraw.Draw(comparison)
for col,n in enumerate(['idle','walk-contact-a','work']):comparison.paste(images[n],(col*443,0),images[n]);d.text((col*443+140,462),n,fill='#302442')
for y in [185,265,330,435]:
 for start in range(0,1329,12):d.line((start,y,min(start+5,1329),y),fill='#88a5a0')
comparison.save(review/'master-walk-action-comparison.png')
m={'version':5,'resident':'atlas','age':'adult','status':'Shared adult template full set','canvas':443,'floor':435,'columns':4,'rows':5,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':90,'frames':[assets[n] for n in walk],'sourceFrameOrder':list(range(8)),'templateSource':'accepted Lyra full template'},'atlas':'./companion-room/'+out.name+'/atlas-full-template.webp','proportions':{'heads':3.25,'standingHeight':420,'sharedCanvasWidth':160*443/420,'templateReference':'public/companion-room/luna-template-v1/luna-full-template.webp'},'method':'New whole-body walking drawings, common scale; twelve existing complete action drawings retained after the generated sheet failed sleep and drag. No limb edits.'}
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
if '--activate' in sys.argv:
 actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['atlas']={**{n:assets[n] for n in names[:12]},'walk':m['walk']['frames']};actions.write_text(json.dumps(a,indent=2)+'\n')
 aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text());replacements={}
 for key,value in list(a.items()):
  if not isinstance(value,str) or not Path(value).stem.startswith('atlas-'):continue
  n=Path(value).stem.removeprefix('atlas-');n='play' if n=='bottle' else n
  if n in assets:replacements[value]=assets[n]
 for key,value in list(a.items()):
  if isinstance(value,str) and value in replacements:a[key]=replacements[value]
 a.update(replacements);aliases.write_text(json.dumps(a,indent=2)+'\n')
 metricfile=root/'src/core/chibiArtMetrics.json';a=json.loads(metricfile.read_text());a['atlas']={'canvasWidth':443,'standingHeight':420,'standingBounds':metrics['idle']['bounds'],'heads':3.25,'sharedCanvasWidth':160*443/420,'proportionReference':'shared-adult-template-v2'};metricfile.write_text(json.dumps(a,indent=2)+'\n')
 sequence=root/'src/core/chibiWalkSequences.json';a=json.loads(sequence.read_text());a['atlas']=list(range(8));sequence.write_text(json.dumps(a,indent=2)+'\n')
 for file in ['atlas-full-template-v2.json','atlas-full-template-v3.json','atlas-full-template-v2.json']:(root/'docs/manaverse'/file).write_text(json.dumps(m,indent=2)+'\n')
 print('Activated Atlas full set; twenty unified slots and eight Luna-template walk frames.')
else:print('Staged all twenty slots and walk previews; runtime references unchanged.')
