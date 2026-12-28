"""Register complete whole-character drawings; never splice or transform body parts."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,shutil
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/lyra-whole-frames-v4';review.mkdir(parents=True,exist_ok=True);out=root/'public/companion-room/lyra-walk-v4';out.mkdir(parents=True,exist_ok=True)
m=json.loads((root/'work/town-events/lyra-foot-fixes-v3/previous-manifest.json').read_text());jobs=json.loads(Path(sys.argv[1]).read_text())
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
assert set(jobs)=={'walk-contact-a','walk-down-b','walk-pass-b'}
replacements={}
for n,source in jobs.items():
 shutil.copy2(source,review/(n+'-whole-body-source.png'));cell=Image.open(source).convert('RGBA');b=bounds(cell)
 target=m['metrics'][n]['bounds'];scale=(target[3]-target[1])/(b[3]-b[1])
 assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(n,'source clipped',b)
 cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
 head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))));x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-cut.height
 assert x>=0 and y>=0 and x+cut.width<=443
 frame=Image.new('RGBA',(443,443));frame.alpha_composite(cut,(x,y))
 file=out/('lyra-'+n+'.webp');frame.save(file,'WEBP',lossless=True,exact=True);old=m['assets'][n];new='./companion-room/'+out.name+'/'+file.name;replacements[old]=new;m['assets'][n]=new;m['metrics'][n]={'bounds':bounds(frame),'scale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
walk=[n for n in m['slots'] if n.startswith('walk-')];order=m['walk']['sourceFrameOrder'];m['walk']['frames']=[m['assets'][walk[i]] for i in order];m['walk']['correctedFrames']=['4/A1','5/B2','6/B3'];m['walk']['revision']='v4 complete whole-body regeneration; uniform whole-figure registration only; no body-part editing'
atlas=Image.new('RGBA',(1772,2215))
for i,n in enumerate(m['slots']):atlas.alpha_composite(Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA'),(i%4*443,i//4*443))
atlas.save(out/'lyra-full-template.webp','WEBP',lossless=True,exact=True);m['atlas']='./companion-room/'+out.name+'/lyra-full-template.webp'
poster=Image.new('RGB',(1000,580),'#eee8df');d=ImageDraw.Draw(poster);frames=[]
for i,index in enumerate(order):
 im=Image.open(root/'public'/m['assets'][walk[index]][2:]).convert('RGBA');thumb=im.resize((250,250),Image.Resampling.LANCZOS);poster.paste(thumb,(i%4*250,i//4*290),thumb);d.text((i%4*250+25,i//4*290+260),f'{i+1}: '+('A' if index<4 else 'B')+str(index%4+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((140,370),'Lyra',fill='#302442');frames.append(bg)
poster.save(review/'all-eight-frames.png');pal=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);ix=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:ix[0].save(review/file,save_all=True,append_images=ix[1:],duration=ms,loop=0,disposal=2,optimize=False)
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
if '--activate' in sys.argv:
 (root/'docs/manaverse/lyra-full-template-v2.json').write_text(json.dumps(m,indent=2)+'\n');actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['lyra']['walk']=m['walk']['frames'];actions.write_text(json.dumps(a,indent=2)+'\n')
 aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text())
 for key,value in list(a.items()):
  if isinstance(value,str) and value in replacements:a[key]=replacements[value]
 a.update(replacements);aliases.write_text(json.dumps(a,indent=2)+'\n');print('Activated whole-body replacements for Lyra 4/A1, 5/B2 and 6/B3 only.')
else:print('Staged whole-body replacements and full eight-frame preview. Live artwork unchanged.')
