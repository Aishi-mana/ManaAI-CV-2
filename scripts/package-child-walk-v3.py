"""Register whole ImageGen walk figures; no leg recoloring, mirroring or repainting.

Usage: package-child-walk-v3.py sources.json
Stages candidates and previews without changing town playback.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,shutil,hashlib
ROOT=Path(__file__).resolve().parent.parent
version=sys.argv[2] if len(sys.argv)>2 else 'v3'
OUT=ROOT/('public/companion-room/child-walk-'+version);REVIEW=ROOT/('work/town-events/child-walk-'+version)
REVIEW.mkdir(parents=True,exist_ok=True)
sources=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'));records={};all_frames={}
poses=['walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
for id,source in sources.items():
    folder=OUT/id;folder.mkdir(parents=True,exist_ok=True);shutil.copy2(source,REVIEW/(id+'-source.png'))
    sheet=Image.open(source).convert('RGBA');cells=[sheet.crop((round(i%4*sheet.width/4),round(i//4*sheet.height/2),round((i%4+1)*sheet.width/4),round((i//4+1)*sheet.height/2))) for i in range(8)]
    boxes=[bounds(im) for im in cells];scale=300/max(b[3]-b[1] for b in boxes);frames=[];items=[]
    strip=Image.new('RGB',(1000,560),'#eee8df');draw=ImageDraw.Draw(strip)
    for i,(name,cell,b) in enumerate(zip(poses,cells,boxes)):
        assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(id,i,'source clipped')
        head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.45))))
        cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
        x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-cut.height
        result=Image.new('RGBA',(443,443));result.alpha_composite(cut,(x,y));frames.append(result)
        target=folder/(name+'.webp');result.save(target,'WEBP',lossless=True,exact=True)
        items.append({'pose':name,'path':'./companion-room/child-walk-'+version+'/'+id+'/'+target.name,'bounds':bounds(result),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
        thumb=result.resize((250,250),Image.Resampling.LANCZOS);strip.paste(thumb,(i%4*250,i//4*280),thumb);draw.text((i%4*250+12,i//4*280+258),str(i+1)+': '+name,fill='#302442')
    strip.save(REVIEW/(id+'-frames.png'));records[id]={'frames':items,'scale':scale,'source':source};all_frames[id]=frames
adult=Image.open(ROOT/'public/companion-room/luna-template-v1/luna-idle.webp').convert('RGBA');previews=[]
for i in range(8):
    out=Image.new('RGB',(900,340),'#eee8df');draw=ImageDraw.Draw(out)
    for col,id in enumerate(['mana','mira']):
        im=all_frames[id][i].resize((300,300),Image.Resampling.LANCZOS);out.paste(im,(col*300,0),im);draw.text((col*300+132,316),id.title(),fill='#302442')
    im=adult.resize((300,300),Image.Resampling.LANCZOS);out.paste(im,(600,0),im);draw.text((730,316),'Luna',fill='#302442');previews.append(out)
# Shared palette prevents GIF color quantization from adding frame-to-frame flicker.
palette_sheet=Image.new('RGB',(900*8,340))
for i,im in enumerate(previews):palette_sheet.paste(im,(900*i,0))
palette=palette_sheet.quantize(colors=256);indexed=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in previews]
for name,duration in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(REVIEW/name,save_all=True,append_images=indexed[1:],duration=duration,loop=0,disposal=2,optimize=False)
(REVIEW/'candidates.json').write_text(json.dumps(records,indent=2)+'\n',encoding='utf-8')
print('Staged two walk candidates and normal/slow previews; no live references changed.')
