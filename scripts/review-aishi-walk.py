"""Preview complete generated figures without modifying anatomy or installing assets."""
from pathlib import Path
from PIL import Image, ImageDraw
import sys, shutil

root=Path(__file__).resolve().parent.parent
out=root/'work/town-events/aishi-full-set-v2'
source=Path(sys.argv[1])
shutil.copy2(source,out/'corrected-source.png')
sheet=Image.open(source).convert('RGBA')
frames=[]
rows=2 if sheet.width>sheet.height else 5
for row in range(rows-2,rows):
    for col in range(4):
        cell=sheet.crop((round(col*sheet.width/4),round(row*sheet.height/rows),round((col+1)*sheet.width/4),round((row+1)*sheet.height/rows)))
        box=cell.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
        assert box,(row,col)
        frames.append(cell.crop(box))
# One common scale, foot baseline and centered whole figures; no anatomy edits.
scale=260/max(im.height for im in frames)
poster=Image.new('RGB',(1120,640),'#eee8df')
animation=[]
for i,im in enumerate(frames):
    im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
    frame=Image.new('RGB',(280,320),'#eee8df')
    frame.paste(im,((280-im.width)//2,278-im.height),im)
    ImageDraw.Draw(frame).text((125,295),str(i+1),fill='#302442')
    poster.paste(frame,(i%4*280,i//4*320))
    animation.append(frame)
poster.save(out/'all-eight-frames.png')
palette=poster.quantize(colors=256)
animation=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in animation]
for name,ms in [('walk.gif',120),('walk-slow.gif',240)]:
    animation[0].save(out/name,save_all=True,append_images=animation[1:],duration=ms,loop=0,disposal=2,optimize=False)
print(out)
