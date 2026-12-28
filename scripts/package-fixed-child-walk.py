"""Package offline-rendered complete frames, previews and review metadata."""
from pathlib import Path
from PIL import Image,ImageDraw
import hashlib,json
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/child-walk-v3'
poses=['walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']
allframes={}; records={}
for who in ['mana','mira']:
 out=root/'public/companion-room/child-walk-v3'/who;out.mkdir(parents=True,exist_ok=True)
 frames=[Image.open(review/f'{who}-fixed-{i}.png').convert('RGBA') for i in range(8)]
 assert len({f.crop((100,120,340,320)).tobytes() for f in frames})==1,'head/body changed'
 sheet=Image.new('RGB',(1000,560),'#eee8df');draw=ImageDraw.Draw(sheet);records[who]=[]
 for i,(pose,im) in enumerate(zip(poses,frames)):
  target=out/(pose+'.webp');im.save(target,'WEBP',lossless=True,exact=True)
  records[who].append({'pose':pose,'path':'./companion-room/child-walk-v3/'+who+'/'+target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'bounds':im.getbbox()})
  thumb=im.resize((250,250),Image.Resampling.LANCZOS);sheet.paste(thumb,(i%4*250,i//4*280),thumb);draw.text((i%4*250+10,i//4*280+255),f'{i+1}: {pose}',fill='#302442')
 sheet.save(review/(who+'-frames.png'));allframes[who]=frames
previews=[]
for i in range(8):
 im=Image.new('RGB',(660,360),'#eee8df');d=ImageDraw.Draw(im)
 for j,who in enumerate(['mana','mira']):
  frame=allframes[who][i].resize((330,330),Image.Resampling.LANCZOS);im.paste(frame,(330*j,0),frame);d.text((330*j+140,340),who.title(),fill='#302442')
 previews.append(im)
palette=Image.new('RGB',(660*8,360))
for i,im in enumerate(previews):palette.paste(im,(660*i,0))
pal=palette.quantize(colors=256);indexed=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in previews]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(review/file,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
(review/'candidates.json').write_text(json.dumps(records,indent=2)+'\n')
print('Exported complete frames; verified exact head/body pixels across all eight frames.')
