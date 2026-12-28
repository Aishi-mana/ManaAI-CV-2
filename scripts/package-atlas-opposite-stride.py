"""Register eight generated whole figures; retain all existing Atlas action drawings."""
from pathlib import Path
from PIL import Image, ImageDraw
import sys,json,hashlib,shutil
root=Path(__file__).resolve().parent.parent
out=root/'public/companion-room/atlas-walk-v6';out.mkdir(exist_ok=True)
review=root/'work/town-events/atlas-opposite-stride-v6';review.mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[1]);shutil.copy2(source,review/'source.png')
sheet=Image.open(source).convert('RGBA')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
cells=[]
for row in range(2):
 for col in range(4):
  cells.append(sheet.crop((round(col*sheet.width/4),round(row*sheet.height/2),round((col+1)*sheet.width/4),round((row+1)*sheet.height/2))))
boxes=[bounds(c) for c in cells]
scale=420/(boxes[0][3]-boxes[0][1])
m=json.loads((root/'docs/manaverse/atlas-full-template-v3.json').read_text());names=m['slots'][12:]
images={};poster=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(poster);frames=[]
for i,(name,cell,b) in enumerate(zip(names,cells,boxes)):
 assert b and b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(name,'clipped source')
 cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
 head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
 x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-cut.height
 assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(name,'common scale does not fit')
 im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));file=out/('atlas-'+name+'.webp');im.save(file,'WEBP',lossless=True,exact=True)
 images[name]=im;m['assets'][name]='./companion-room/'+out.name+'/'+file.name
 m['metrics'][name]={'bounds':bounds(im),'uniformSheetScale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'reference':'opposite Atlas contact keys'}
 thumb=im.resize((280,280),Image.Resampling.LANCZOS);poster.paste(thumb,(i%4*280,i//4*320),thumb);d.text((i%4*280+125,i//4*320+292),str(i+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((155,370),str(i+1),fill='#302442');frames.append(bg)
poster.save(review/'all-eight-frames.png')
pal=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);frames=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:frames[0].save(review/file,save_all=True,append_images=frames[1:],duration=ms,loop=0,disposal=2,optimize=False)
m['walk'].update(frames=[m['assets'][n] for n in names],templateSource='opposite Atlas contact keys and whole-body inbetween drawings')
atlas=Image.new('RGBA',(1772,2215));full=Image.new('RGB',(1120,1600),'#eee8df');draw=ImageDraw.Draw(full)
for i,n in enumerate(m['slots']):
 im=images.get(n)
 if im is None:im=Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA')
 atlas.alpha_composite(im,(i%4*443,i//4*443));thumb=im.resize((280,280),Image.Resampling.LANCZOS);full.paste(thumb,(i%4*280,i//4*320),thumb);draw.text((i%4*280+12,i//4*320+292),n,fill='#302442')
atlas.save(out/'atlas-full-template.webp','WEBP',lossless=True,exact=True);m['atlas']='./companion-room/'+out.name+'/atlas-full-template.webp';full.save(review/'full-template.png')
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
if '--activate' in sys.argv:
 p=root/'src/core/chibiActionsManifest.json';a=json.loads(p.read_text());a['atlas']['walk']=m['walk']['frames'];p.write_text(json.dumps(a,indent=2)+'\n')
 p=root/'src/core/chibiArtManifest.json';a=json.loads(p.read_text());replacement={}
 for v in list(a.values()):
  if isinstance(v,str) and Path(v).stem.startswith('atlas-walk-'):
   n=Path(v).stem.removeprefix('atlas-')
   if n in images:replacement[v]=m['assets'][n]
 for k,v in list(a.items()):
  if isinstance(v,str) and v in replacement:a[k]=replacement[v]
 a.update(replacement);p.write_text(json.dumps(a,indent=2)+'\n')
 for name in ['atlas-full-template-v2.json','atlas-full-template-v3.json','atlas-full-template-v5.json','atlas-full-template-v6.json']:(root/'docs/manaverse'/name).write_text(json.dumps(m,indent=2)+'\n')
 print('Activated Atlas walk; all twelve non-walking poses retained.')
else:print('Staged eight whole-body walking frames.')
