"""Register one complete grounded drawing; keep the other nineteen assets intact."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,shutil
variants=[('--hidden-rear-hand','v10','lyra-hidden-hand-v10'),('--relaxed-arm','v9','lyra-relaxed-arm-v9'),('--opposite-lead','v8','lyra-opposite-contact-v8'),('--right-lead','v7','lyra-right-contact-v7'),('--a1','v6','lyra-grounded-a1-v6')]
flag,version,folder=next((v for v in variants if v[0] in sys.argv),('', 'v5','lyra-grounded-b2-v5'))
opposite=flag=='--opposite-lead';right_lead=flag=='--right-lead';relaxed=flag=='--relaxed-arm';a1=bool(flag);label='4/A1' if a1 else '5/B2'
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events'/folder;review.mkdir(parents=True,exist_ok=True);out=root/f'public/companion-room/lyra-walk-{version}';out.mkdir(parents=True,exist_ok=True)
doc=root/'docs/manaverse/lyra-full-template-v2.json';before=review/'previous-manifest.json'
if not before.exists():shutil.copy2(doc,before)
m=json.loads(before.read_text());pose='walk-contact-a' if a1 else 'walk-down-b';old=m['assets'][pose];source=Path(sys.argv[1]);shutil.copy2(source,review/'whole-body-source.png');im=Image.open(source).convert('RGBA')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
b=bounds(im);rb=m['metrics'][pose]['bounds'];scale=(rb[3]-rb[1])/(b[3]-b[1]);cut=im.crop(b).resize((round((b[2]-b[0])*scale),rb[3]-rb[1]),Image.Resampling.LANCZOS);head=bounds(im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*.4))));x=round(221.5-((head[0]+head[2])/2-b[0])*scale)
assert x>=0 and x+cut.width<=443
frame=Image.new('RGBA',(443,443));frame.alpha_composite(cut,(x,435-cut.height));file=out/('lyra-'+pose+'.webp');frame.save(file,'WEBP',lossless=True,exact=True);new='./companion-room/'+out.name+'/'+file.name;m['assets'][pose]=new;m['metrics'][pose]={'bounds':bounds(frame),'scale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
walk=[n for n in m['slots'] if n.startswith('walk-')];order=m['walk']['sourceFrameOrder'];m['walk']['frames']=[m['assets'][walk[i]] for i in order]
grounded=set(m['walk'].get('groundedFrames',[m['walk'].get('groundedFrame')]));grounded.discard(None);grounded.add(label);m['walk']['groundedFrames']=sorted(grounded)
m['walk'].setdefault('groundedFrame',label);m['walk']['revision']=version+': frame'+label+' whole-body grounded stance with both boots on floor'
if right_lead:m['walk']['rightFootForwardFrame']='4/A1';m['walk']['revision']='v7: whole-body right/near thigh crosses in front into forward grounded boot; left/far leg trails'
if opposite:
 m['walk'].pop('rightFootForwardFrame',None);m['walk']['oppositeLeadFrames']=['4/A1','8/B1'];m['walk']['revision']='v8: complete opposite-lead contact, near leg trails and near arm advances'
if relaxed:m['walk']['rearArmFrame']='4/A1';m['walk']['revision']='v9: whole-body regeneration with relaxed rear arm close to torso, approved v8 step retained'
if flag=='--hidden-rear-hand':m['walk']['hiddenRearHandFrame']='4/A1';m['walk']['revision']='v10: rear hand naturally occluded by torso and hair; approved step retained'
atlas=Image.new('RGBA',(1772,2215))
for i,n in enumerate(m['slots']):atlas.alpha_composite(Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA'),(i%4*443,i//4*443))
atlas.save(out/'lyra-full-template.webp','WEBP',lossless=True,exact=True);m['atlas']='./companion-room/'+out.name+'/lyra-full-template.webp'
poster=Image.new('RGB',(1000,580),'#eee8df');d=ImageDraw.Draw(poster);frames=[]
for i,index in enumerate(order):
 im=Image.open(root/'public'/m['assets'][walk[index]][2:]).convert('RGBA');thumb=im.resize((250,250),Image.Resampling.LANCZOS);poster.paste(thumb,(i%4*250,i//4*290),thumb);d.text((i%4*250+25,i//4*290+260),f'{i+1}: '+('A' if index<4 else 'B')+str(index%4+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((140,370),'Lyra',fill='#302442');frames.append(bg)
poster.save(review/'all-eight-frames.png');pal=Image.new('RGB',(2880,390))
if opposite:
 pair=Image.new('RGB',(700,390),'#eee8df');pd=ImageDraw.Draw(pair)
 for col,n in enumerate(['walk-contact-a','walk-contact-b']):
  im=Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA').resize((350,350),Image.Resampling.LANCZOS);pair.paste(im,(col*350,0),im);pd.text((col*350+65,365),'4/A1 new' if col==0 else '8/B1 unchanged',fill='#302442')
 pair.save(review/'contact-comparison.png')
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);ix=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:ix[0].save(review/file,save_all=True,append_images=ix[1:],duration=ms,loop=0,disposal=2,optimize=False)
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
if '--activate' in sys.argv:
 doc.write_text(json.dumps(m,indent=2)+'\n');actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['lyra']['walk']=m['walk']['frames'];actions.write_text(json.dumps(a,indent=2)+'\n');aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text())
 for key,value in list(a.items()):
  if value==old:a[key]=new
 a[old]=new;aliases.write_text(json.dumps(a,indent=2)+'\n');print('Activated only Lyra frame'+label+'; other nineteen drawings and playback order unchanged.')
else:print('Staged grounded '+label+' complete drawing and eight-frame previews; live walk unchanged.')
