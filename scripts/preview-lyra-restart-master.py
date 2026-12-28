"""Review a complete proposed master against Luna before generating other poses."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,shutil
root=Path(__file__).resolve().parent.parent;out=root/'work/town-events/lyra-restart-v1';out.mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[1]);shutil.copy2(source,out/'master-source.png');im=Image.open(source).convert('RGBA')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
b=bounds(im);assert b and b[0]>0 and b[1]>0 and b[2]<im.width and b[3]<im.height
scale=420/(b[3]-b[1]);cut=im.crop(b).resize((round((b[2]-b[0])*scale),420),Image.Resampling.LANCZOS)
head=bounds(im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*.4))));x=round(221.5-((head[0]+head[2])/2-b[0])*scale);assert x>=0 and x+cut.width<=443
master=Image.new('RGBA',(443,443));master.alpha_composite(cut,(x,15));master.save(out/'lyra-proposed-master.webp','WEBP',lossless=True,exact=True)
luna=Image.open(root/'public/companion-room/luna-template-v1/luna-idle.webp').convert('RGBA')
comparison=Image.new('RGB',(1000,490),'#eee8df');d=ImageDraw.Draw(comparison)
comparison.paste(luna,(0,0),luna);comparison.paste(master,(443,0),master)
for y,label in [(185,'Neck / shoulder'),(265,'Waist guide'),(330,'Hem guide'),(435,'Floor')]:
 for start in range(0,886,12):d.line((start,y,min(start+5,886),y),fill='#88a5a0',width=1)
 d.text((890,y-5),label,fill='#38635c')
d.text((160,462),'Luna - template',fill='#302442');d.text((580,462),'Lyra - proposed master',fill='#302442');comparison.save(out/'template-comparison.png')
(out/'master-review.json').write_text(json.dumps({'status':'proposed master only; not installed','source':str(source),'canvas':443,'standingHeight':420,'floor':435,'commonWorldWidth':160*443/420,'registration':'single uniform scale and whole-figure translation; no body-part transforms','reference':'public/companion-room/luna-template-v1/luna-idle.webp','visualReferenceGuides':{'neckShoulder':185,'waist':265,'hem':330,'floor':435},'plannedUniqueActions':{'read':'open book supported by one arm','think':'fingertips together in quiet thought','sketch':'drawing a tidy systems diagram','work':'studying a rolled systems plan','bottle':'examining a small purple glass bottle'}},indent=2)+'\n')
print('Saved proposed master and template comparison. No app assets or character manifests changed.')
