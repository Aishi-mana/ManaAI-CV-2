from pathlib import Path
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parent.parent
items=[('Luna','luna-template-v1/luna-idle.webp'),('Lyra','lyra-template-v3/lyra-idle.webp'),('Iris idle','iris-template-v5/iris-idle.webp'),('Iris walking','iris-template-v5/iris-walk-contact-a.webp')]
out=Image.new('RGB',(1200,440),'#eee8df');d=ImageDraw.Draw(out)
for i,(label,file) in enumerate(items):
 im=Image.open(root/'public/companion-room'/file).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox();im=im.crop(b);scale=350/im.height;im=im.resize((round(im.width*scale),350),Image.Resampling.LANCZOS);out.paste(im,(i*300+(300-im.width)//2,25),im);d.text((i*300+110,400),label,fill='#302442')
out.save(root/'work/town-events/iris-cel-set-v5/cast-comparison.png')
