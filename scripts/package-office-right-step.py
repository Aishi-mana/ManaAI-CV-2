"""Package whole generated opposite-leg drawings, retaining all other Office art."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,shutil
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/office-right-step-v4';review.mkdir(parents=True,exist_ok=True)
out=root/'public/companion-room/office-coffee-walk-v4';out.mkdir(parents=True,exist_ok=True)
doc=root/'docs/manaverse/office-coffee-full-template-v2.json';previous=review/'previous-manifest.json'
if not previous.exists():shutil.copy2(doc,previous)
m=json.loads(previous.read_text());source=Path(sys.argv[1]);shutil.copy2(source,review/'right-half-source.png');sheet=Image.open(source).convert('RGBA')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
cells=[sheet.crop((round(i%2*sheet.width/2),round(i//2*sheet.height/2),round((i%2+1)*sheet.width/2),round((i//2+1)*sheet.height/2))) for i in range(4)]
boxes=[bounds(c) for c in cells];assert all(boxes)
scale=350/max(b[3]-b[1] for b in boxes)
names=['walk-contact-b','walk-down-b','walk-pass-b','walk-up-b'];replacements={}
for name,cell,b in zip(names,cells,boxes):
 assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(name,'source clipping',b)
 head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.43))))
 cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
 x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-cut.height
 assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443
 im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));target=out/('office-coffee-'+name+'.webp');im.save(target,'WEBP',lossless=True,exact=True)
 file='./companion-room/'+out.name+'/'+target.name;replacements[m['assets'][name]]=file;m['assets'][name]=file;m['metrics'][name]={'bounds':bounds(im),'scale':scale,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
walk=[n for n in m['slots'] if n.startswith('walk-')]
m['walk'].update({'frames':[m['assets'][n] for n in walk],'sourceFrameOrder':list(range(8)),'revision':'right-step-v4: new opposite-leg contact/down/passing/up drawings; canonical forward order'})
atlas=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1000,560),'#eee8df');draw=ImageDraw.Draw(poster);frames=[]
for i,n in enumerate(m['slots']):atlas.alpha_composite(Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA'),(i%4*443,i//4*443))
atlas.save(out/'office-coffee-full-template.webp','WEBP',lossless=True,exact=True);m['atlas']='./companion-room/'+out.name+'/office-coffee-full-template.webp'
for i,n in enumerate(walk):
 im=Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA');frames.append(im);thumb=im.resize((250,250),Image.Resampling.LANCZOS);poster.paste(thumb,(i%4*250,i//4*280),thumb);draw.text((i%4*250+10,i//4*280+257),str(i+1)+': '+n,fill='#302442')
poster.save(review/'walk-frames.png')
pair=Image.new('RGB',(700,390),'#eee8df');d=ImageDraw.Draw(pair)
for i,index in enumerate([2,6]):
 im=frames[index].resize((350,350),Image.Resampling.LANCZOS);pair.paste(im,(i*350,0),im);d.text((i*350+50,365),'Left leg lifted' if index==2 else 'Right leg lifted',fill='#302442')
pair.save(review/'opposite-legs.png')
previews=[]
for im in frames:
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((125,370),'Office Coffee',fill='#302442');previews.append(bg)
palette=Image.new('RGB',(2880,390))
for i,im in enumerate(previews):palette.paste(im,(i*360,0))
pal=palette.quantize(colors=256);indexed=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in previews]
for name,ms in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(review/name,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
if '--activate' in sys.argv:
 doc.write_text(json.dumps(m,indent=2)+'\n')
 actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['office-coffee']['walk']=m['walk']['frames'];actions.write_text(json.dumps(a,indent=2)+'\n')
 aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text())
 for k,v in list(a.items()):
  if isinstance(v,str) and v in replacements:a[k]=replacements[v]
 a.update(replacements);aliases.write_text(json.dumps(a,indent=2)+'\n')
 sequence=root/'src/core/chibiWalkSequences.json';s=json.loads(sequence.read_text());s['office-coffee']=list(range(8));sequence.write_text(json.dumps(s,indent=2)+'\n')
 print('Activated corrected Office right-leg half; stationary art, left-leg half, proportions and cadence preserved.')
else:print('Staged four opposite-leg drawings and normal/slow previews; live walk unchanged.')
