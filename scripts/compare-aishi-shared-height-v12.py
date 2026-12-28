"""Comparison only: uniform whole-figure scaling, extra canvas for ahoge."""
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent.parent
out=root/'work/town-events/aishi-standing-v12'
items=[('Luna','public/companion-room/luna-template-v1/luna-idle.webp',20),('Lyra','public/companion-room/lyra-template-v3/lyra-idle.webp',19),('Aishi','work/town-events/aishi-standing-v12/aishi-standing.png',190)]
p=Image.new('RGB',(1080,560),'#eee8df');d=ImageDraw.Draw(p)
for i,(label,file,crown) in enumerate(items):
 im=Image.open(root/file).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
 scale=380/(b[3]-crown);q=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
 x=round(i*360+180-(b[0]+b[2])*scale/2);y=round(480-b[3]*scale)
 p.paste(q,(x,y),q);d.text((i*360+155,505),label,fill='#302442')
for y in [100,480]:
 for x in range(0,1080,12):d.line((x,y,x+5,y),fill='#a2ada8')
d.text((35,540),'Shared sole-to-crown height; Aishi has extra canvas for the ahoge. No anatomy edits in this comparison.',fill='#51493f')
p.save(out/'comparison.png')

