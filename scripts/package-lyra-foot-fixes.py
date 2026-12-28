"""Replace only the three user-selected drawings; preserve playback and all other art."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,shutil
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/lyra-foot-fixes-v3';review.mkdir(parents=True,exist_ok=True);out=root/'public/companion-room/lyra-walk-v3';out.mkdir(parents=True,exist_ok=True)
doc=root/'docs/manaverse/lyra-full-template-v2.json';before=review/'previous-manifest.json'
if not before.exists():shutil.copy2(doc,before)
m=json.loads(before.read_text());jobs=json.loads(Path(sys.argv[1]).read_text());replacements={}
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
for pose,source in jobs.items():
 shutil.copy2(source,review/(pose+'-source.png'));im=Image.open(source).convert('RGBA');b=bounds(im);old=m['assets'][pose];rb=m['metrics'][pose]['bounds'];height=rb[3]-rb[1];scale=height/(b[3]-b[1]);head=bounds(im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*.4))))
 cut=im.crop(b).resize((round((b[2]-b[0])*scale),height),Image.Resampling.LANCZOS);x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-height
 assert x>=0 and x+cut.width<=443 and y>=0
 frame=Image.new('RGBA',(443,443));frame.alpha_composite(cut,(x,y));file=out/('lyra-'+pose+'.webp');frame.save(file,'WEBP',lossless=True,exact=True)
 new='./companion-room/'+out.name+'/'+file.name;replacements[old]=new;m['assets'][pose]=new;m['metrics'][pose]={'bounds':bounds(frame),'scale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
walk=[n for n in m['slots'] if n.startswith('walk-')];order=m['walk']['sourceFrameOrder'];m['walk']['frames']=[m['assets'][walk[i]] for i in order];m['walk']['correctedFrames']=['4/A1','5/B2','6/B3']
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
 doc.write_text(json.dumps(m,indent=2)+'\n');actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['lyra']['walk']=m['walk']['frames'];actions.write_text(json.dumps(a,indent=2)+'\n')
 aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text())
 for key,value in list(a.items()):
  if isinstance(value,str) and value in replacements:a[key]=replacements[value]
 a.update(replacements);aliases.write_text(json.dumps(a,indent=2)+'\n');print('Activated only Lyra 4/A1, 5/B2, 6/B3. All other drawings and sequence retained.')
else:print('Staged only the three selected Lyra drawings and full eight-frame previews.')
