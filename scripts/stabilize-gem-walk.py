"""Align complete Gem drawings by face registration; no body-part or pixel repainting."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
import json,hashlib
root=Path(__file__).resolve().parent.parent
review=root/'work/town-events/gem-stable-walk-v6';review.mkdir(parents=True,exist_ok=True)
out=root/'public/companion-room/gem-walk-v6';out.mkdir(exist_ok=True)
m=json.loads((root/'work/town-events/gem-awake-set-v5/manifest.json').read_text())
names=m['slots'][12:];ims=[Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA') for n in names]
def registration(im,ref):
 a=np.asarray(im.convert('RGB'),dtype=float);best=(-1,None)
 ref=ref-ref.mean(axis=(0,1));rn=np.sqrt((ref*ref).sum())
 for dy in range(-10,11):
  for dx in range(-10,11):
   p=a[165+dy:235+dy,180+dx:295+dx];p=p-p.mean(axis=(0,1));score=float((ref*p).sum()/(rn*np.sqrt((p*p).sum())))
   if score>best[0]:best=(score,(dx,dy))
 return best
ref=np.asarray(ims[0].convert('RGB'),dtype=float)[165:235,180:295];report=[];images={}
for n,im in zip(names,ims):
 score,(dx,dy)=registration(im,ref)
 fixed=Image.new('RGBA',im.size);fixed.alpha_composite(im,(-dx,-dy))
 before=im.getchannel('A').getbbox();assert before[0]-dx>=0 and before[1]-dy>=0 and before[2]-dx<=443 and before[3]-dy<=443
 file=out/('gem-'+n+'.webp');fixed.save(file,'WEBP',lossless=True,exact=True)
 after_score,residual=registration(fixed,ref);assert residual==(0,0),(n,residual)
 report.append({'pose':n,'sourceOffset':[dx,dy],'wholeFrameTranslation':[-dx,-dy],'residualOffset':list(residual),'correlation':after_score})
 images[n]=fixed;m['assets'][n]='./companion-room/'+out.name+'/'+file.name
 m['metrics'][n]={**m['metrics'][n],'bounds':fixed.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox(),'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'wholeFrameTranslation':[-dx,-dy]}
m['walk'].update(frames=[m['assets'][n] for n in names],frameMs=140,registration='Whole-frame translation to the first frame face; no rescaling or limb edits')
m['walk']['alignmentAudit']=report
full=Image.new('RGB',(1120,1600),'#eee8df');atlas=Image.new('RGBA',(1772,2215));d=ImageDraw.Draw(full)
for i,n in enumerate(m['slots']):
 im=images[n] if n in images else Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA')
 atlas.alpha_composite(im,(i%4*443,i//4*443));thumb=im.resize((280,280),Image.Resampling.LANCZOS);full.paste(thumb,(i%4*280,i//4*320),thumb);d.text((i%4*280+12,i//4*320+292),n,fill='#302442')
full.save(review/'full-template.png');atlas.save(out/'gem-full-template.webp','WEBP',lossless=True,exact=True)
m['gem']='./companion-room/'+out.name+'/gem-full-template.webp'
poster=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(poster);frames=[]
for i,n in enumerate(names):
 im=images[n];thumb=im.resize((280,280),Image.Resampling.LANCZOS);poster.paste(thumb,(i%4*280,i//4*320),thumb);d.text((i%4*280+125,i//4*320+292),str(i+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=im.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);frames.append(bg)
poster.save(review/'all-eight-frames.png');pal=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);frames=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',140),('walk-slow.gif',280)]:frames[0].save(review/file,save_all=True,append_images=frames[1:],duration=ms,loop=0,disposal=2,optimize=False)
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');(review/'alignment-audit.json').write_text(json.dumps(report,indent=2)+'\n')
if '--activate' in __import__('sys').argv:
 p=root/'src/core/chibiActionsManifest.json';a=json.loads(p.read_text());old=a['gem']['walk'];a['gem']['walk']=m['walk']['frames'];a['gem']['walkFrameMs']=140;p.write_text(json.dumps(a,indent=2)+'\n')
 p=root/'src/core/chibiArtManifest.json';a=json.loads(p.read_text());replacements=dict(zip(old,m['walk']['frames']))
 for k,v in list(a.items()):
  if isinstance(v,str) and v in replacements:a[k]=replacements[v]
 a.update(replacements);p.write_text(json.dumps(a,indent=2)+'\n')
 for file in ['gem-full-template-v2.json','gem-full-template-v3.json','gem-full-template-v4.json','gem-full-template-v5.json','gem-full-template-v6.json']:(root/'docs/manaverse'/file).write_text(json.dumps(m,indent=2)+'\n')
 print('Activated face-registered Gem walk at 140ms; twelve action drawings unchanged.')
else:print('Staged complete-frame alignment and slower preview; live artwork unchanged.')
