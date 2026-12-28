from pathlib import Path
from PIL import Image,ImageDraw
import sys,shutil
root=Path(__file__).resolve().parent.parent
out=root/'work/town-events/iris-master-v6';out.mkdir(parents=True,exist_ok=True)
shutil.copy2(sys.argv[1],out/'source.png')
im=Image.open(sys.argv[1]).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox();im=im.crop(b);s=416/im.height;im=im.resize((round(im.width*s),416),Image.Resampling.LANCZOS)
master=Image.new('RGBA',(443,443));master.alpha_composite(im,((443-im.width)//2,19));master.save(out/'iris-master.webp','WEBP',lossless=True,exact=True)
poster=Image.new('RGB',(1200,470),'#eee8df');d=ImageDraw.Draw(poster)
items=[('Luna',root/'public/companion-room/luna-template-v1/luna-idle.webp'),('Lyra',root/'public/companion-room/lyra-template-v3/lyra-idle.webp'),('Previous Iris',root/'public/companion-room/iris-template-v5/iris-idle.webp'),('New Iris master',out/'iris-master.webp')]
for i,(label,path) in enumerate(items):
 im=Image.open(path).convert('RGBA');b=im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox();im=im.crop(b);s=350/im.height;im=im.resize((round(im.width*s),350),Image.Resampling.LANCZOS);poster.paste(im,(i*300+(300-im.width)//2,25),im);d.text((i*300+85,405),label,fill='#302442')
poster.save(out/'comparison.png')
