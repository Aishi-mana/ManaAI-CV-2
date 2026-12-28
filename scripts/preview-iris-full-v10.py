from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent.parent
items=[('Luna',root/'public/companion-room/luna-template-v1/luna-idle.webp'),('Lyra',root/'public/companion-room/lyra-template-v3/lyra-idle.webp'),('Iris reference',root/'work/town-events/iris-master-v8/iris-ear-braid.png'),('Iris new idle',root/'public/companion-room/iris-template-v10/iris-idle.webp'),('Iris new walk',root/'public/companion-room/iris-template-v10/iris-walk-contact-a.webp')]
out=Image.new('RGB',(1500,440),'#eee8df');d=ImageDraw.Draw(out)
for i,(label,file) in enumerate(items):
 im=Image.open(file).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox();im=im.crop(b);s=350/im.height;im=im.resize((round(im.width*s),350),Image.Resampling.LANCZOS);out.paste(im,(i*300+(300-im.width)//2,25),im);d.text((i*300+95,400),label,fill='#302442')
out.save(root/'work/town-events/iris-full-set-v10/cast-comparison.png')

