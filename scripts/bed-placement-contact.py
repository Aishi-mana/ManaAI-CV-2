from pathlib import Path
from PIL import Image,ImageDraw
p=Path(__file__).resolve().parent.parent/'work/town-events/bed-placement-audit'
names=['mana','luna','lyra','mira','edda','bram','tessa','orion','atlas','iris','nova','git-coffee','office-coffee','gem','banan']
out=Image.new('RGB',(1600,1200),'#fff6fa');d=ImageDraw.Draw(out)
for i,n in enumerate(names):
    im=Image.open(p/(n+'.png')).convert('RGB')
    # Display each complete room at one uniform preview width.
    im.thumbnail((400,270))
    x=i%4*400;y=i//4*300
    out.paste(im,(x,y));d.text((x+10,y+278),n,fill='#302442')
out.save(p/'all-bedrooms.png')
