"""Arm-cleanup asset plus the user's 2-3-4-1 order for the new half-step."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,shutil,hashlib
root=Path(__file__).resolve().parent.parent;out=root/'public/companion-room/office-coffee-walk-v5';out.mkdir(parents=True,exist_ok=True)
review=root/'work/town-events/office-walk-v5';review.mkdir(parents=True,exist_ok=True)
doc=root/'docs/manaverse/office-coffee-full-template-v2.json';m=json.loads(doc.read_text());source=Path(sys.argv[1]);shutil.copy2(source,review/'arm-cleanup-source.png')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
old=m['assets']['walk-up-b'];reference=Image.open(root/'public'/old[2:]).convert('RGBA');rb=bounds(reference)
im=Image.open(source).convert('RGBA');b=bounds(im);scale=(rb[3]-rb[1])/(b[3]-b[1]);head=bounds(im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*.43))))
cut=im.crop(b).resize((round((b[2]-b[0])*scale),rb[3]-rb[1]),Image.Resampling.LANCZOS);x=round(221.5-((head[0]+head[2])/2-b[0])*scale)
frame=Image.new('RGBA',(443,443));frame.alpha_composite(cut,(x,435-cut.height));target=out/'office-coffee-walk-up-b.webp';frame.save(target,'WEBP',lossless=True,exact=True)
file='./companion-room/'+out.name+'/'+target.name;m['assets']['walk-up-b']=file;m['metrics']['walk-up-b']={'bounds':bounds(frame),'scale':scale,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
order=[0,1,2,3,5,6,7,4];walk=[n for n in m['slots'] if n.startswith('walk-')]
m['walk'].update({'sourceFrameOrder':order,'newHalfOrder':[2,3,4,1],'frames':[m['assets'][walk[i]] for i in order],'revision':'v5: two-arm cleanup in new frame4; new half uses user-requested 2-3-4-1'})
atlas=Image.new('RGBA',(1772,2215))
for i,n in enumerate(m['slots']):atlas.alpha_composite(Image.open(root/'public'/m['assets'][n][2:]).convert('RGBA'),(i%4*443,i//4*443))
atlas.save(out/'office-coffee-full-template.webp','WEBP',lossless=True,exact=True);m['atlas']='./companion-room/'+out.name+'/office-coffee-full-template.webp'
doc.write_text(json.dumps(m,indent=2)+'\n');(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a['office-coffee']['walk']=m['walk']['frames'];actions.write_text(json.dumps(a,indent=2)+'\n')
aliases=root/'src/core/chibiArtManifest.json';a=json.loads(aliases.read_text())
for k,v in list(a.items()):
 if v==old:a[k]=file
a[old]=file;aliases.write_text(json.dumps(a,indent=2)+'\n')
seq=root/'src/core/chibiWalkSequences.json';s=json.loads(seq.read_text());s['office-coffee']=order;seq.write_text(json.dumps(s,indent=2)+'\n')
frames=[]
for file in m['walk']['frames']:
 bg=Image.new('RGB',(360,390),'#eee8df');im=Image.open(root/'public'/file[2:]).convert('RGBA').resize((360,360),Image.Resampling.LANCZOS);bg.paste(im,(0,0),im);ImageDraw.Draw(bg).text((125,370),'Office Coffee',fill='#302442');frames.append(bg)
palette=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):palette.paste(im,(i*360,0))
pal=palette.quantize(colors=256);indexed=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(review/file,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
print('Arm cleanup and new-half sequence 2-3-4-1 activated; original half and cadence retained.')
