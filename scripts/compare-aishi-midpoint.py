"""Keep Aishi's previous head render scale; do not normalize away limb changes."""
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent.parent;out=root/'work/town-events/aishi-standing-v15'
prev=Image.open(root/'work/town-events/aishi-standing-v12/aishi-standing.png').convert('RGBA')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
fixed_aishi_scale=380/(bounds(prev)[3]-190)
items=[('Luna','public/companion-room/luna-template-v1/luna-idle.webp',None,20),('Lyra','public/companion-room/lyra-template-v3/lyra-idle.webp',None,19),('Aishi — smaller adjustment','work/town-events/aishi-standing-v15/aishi-standing.png',fixed_aishi_scale,None)]
p=Image.new('RGB',(1080,560),'#eee8df');d=ImageDraw.Draw(p)
for i,(label,file,scale,crown) in enumerate(items):
 im=Image.open(root/file).convert('RGBA');b=bounds(im)
 if scale is None:scale=380/(b[3]-crown)
 q=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
 x=round(i*360+180-(b[0]+b[2])*scale/2);y=round(480-b[3]*scale);p.paste(q,(x,y),q);d.text((i*360+90,505),label,fill='#302442')
for y in [100,480]:
 for x in range(0,1080,12):d.line((x,y,x+5,y),fill='#a2ada8')
d.text((30,540),'Feet aligned. Aishi keeps the previous preview scale; limb changes are not scaled back down.',fill='#51493f')
p.save(out/'comparison.png')

