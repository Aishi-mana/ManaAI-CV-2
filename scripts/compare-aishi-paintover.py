"""Review composite only; original sprite artwork is never modified."""
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent.parent
out=root/'work/town-events/aishi-paintover-v9'
# Chin landmarks set a common body scale, so ahoge height cannot shrink the figure.
items=[('Original Aishi','public/companion-room/chibi-template-v1/aishi/aishi-idle.webp',177),('Rendering-only attempt','work/town-events/aishi-paintover-v9/aishi-standing.png',493),('Luna','public/companion-room/luna-template-v1/luna-idle.webp',180),('Lyra','public/companion-room/lyra-template-v3/lyra-idle.webp',180)]
canvas=Image.new('RGB',(1360,510),'#eee8df');d=ImageDraw.Draw(canvas)
for i,(label,file,chin) in enumerate(items):
 im=Image.open(root/file).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
 scale=250/(b[3]-chin)
 q=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
 x=round(i*340+170-(b[0]+b[2])*scale/2);y=round(440-b[3]*scale)
 canvas.paste(q,(x,y),q)
 d.text((i*340+100,465),label,fill='#302442')
for y in [190,440]:
 for x in range(0,1360,12):d.line((x,y,x+5,y),fill='#a2ada8')
d.text((25,493),'Shared chin-to-feet scale; extra height above the head is retained.',fill='#51493f')
canvas.save(out/'comparison.png')

