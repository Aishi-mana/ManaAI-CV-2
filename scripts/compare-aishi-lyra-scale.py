"""Whole-figure scale review. No generated artwork or anatomy is edited."""
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent.parent
out=root/'work/town-events/aishi-scale-review-v10';out.mkdir(exist_ok=True)
items=[('Lyra',root/'public/companion-room/lyra-template-v3/lyra-idle.webp',180,1),('Aishi — whole figure enlarged',root/'work/town-events/aishi-paintover-v9/aishi-standing.png',493,1.20)]
canvas=Image.new('RGB',(800,600),'#eee8df');d=ImageDraw.Draw(canvas)
for i,(label,file,chin,factor) in enumerate(items):
 im=Image.open(file).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
 scale=250/(b[3]-chin)*factor
 q=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
 x=round(i*400+200-(b[0]+b[2])*scale/2);y=round(530-b[3]*scale)
 canvas.paste(q,(x,y),q)
 d.text((i*400+70,553),label,fill='#302442')
for x in range(0,800,12):d.line((x,530,x+5,530),fill='#a2ada8')
d.text((30,580),'Feet aligned. Aishi enlarged uniformly by 20%; face/body proportions unchanged.',fill='#51493f')
canvas.save(out/'lyra-aishi-comparison.png')
