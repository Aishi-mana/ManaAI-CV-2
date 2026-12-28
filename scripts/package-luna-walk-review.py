"""Package ImageGen's Luna-only review sheet; no pose synthesis or repainting.

Usage: python scripts/package-luna-walk-review.py path/to/generated-sheet.png
Only uniform scaling, transparent padding, registration and encoding occur here.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json, sys, shutil, hashlib

ROOT = Path(__file__).resolve().parent.parent
VERSION = sys.argv[2] if len(sys.argv)>2 else 'v2'
assert VERSION in ('v2','v3')
COUNT = 8 if VERSION=='v3' else 4
COLS = 4 if VERSION=='v3' else 2
FOLDER = 'luna-walk-review-'+VERSION
OUT = ROOT / 'public/companion-room' / FOLDER
REVIEW = ROOT / 'work/town-events' / FOLDER
OUT.mkdir(parents=True, exist_ok=True)
REVIEW.mkdir(parents=True, exist_ok=True)
source = Path(sys.argv[1])
shutil.copy2(source, REVIEW / 'generated-sheet.png')
sheet = Image.open(source).convert('RGBA')
cells = [sheet.crop((round(i % COLS * sheet.width / COLS), round(i // COLS * sheet.height / 2),
                     round((i % COLS + 1) * sheet.width / COLS), round((i // COLS + 1) * sheet.height / 2))) for i in range(COUNT)]
def box(image):
    return image.getchannel('A').point(lambda a: 255 if a >= 160 else 0).getbbox()
bounds = [box(c) for c in cells]
assert all(bounds), 'Each cell must contain one complete sprite.'
scale = 420 / max(b[3]-b[1] for b in bounds)
frames, records = [], []
names = ['contact-a','down-a','passing-a','up-a','contact-b','down-b','passing-b','up-b'] if COUNT==8 else ['contact-a', 'passing-a', 'contact-b', 'passing-b']
for name, cell, b in zip(names, cells, bounds):
    # Align by the head, never independently stretch body parts or flip a frame.
    head = box(cell.crop((0, 0, cell.width, b[1]+round((b[3]-b[1])*.40))))
    image = cell.resize((round(cell.width*scale), round(cell.height*scale)), Image.Resampling.LANCZOS)
    x = round(221.5-(head[0]+head[2])/2*scale)
    y = 435-round(b[3]*scale)
    result = Image.new('RGBA', (443,443))
    result.alpha_composite(image, (x,y))
    assert box(result)[3] <= 436
    target = OUT / (name+'.webp')
    result.save(target, 'WEBP', lossless=True, exact=True)
    frames.append(result)
    records.append({'pose':name,'path':'./companion-room/'+FOLDER+'/'+target.name,
                    'bounds':box(result),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
strip = Image.new('RGB', (4*250, 580 if COUNT==8 else 290), '#eee8df')
draw = ImageDraw.Draw(strip)
for i, (name, frame) in enumerate(zip(names,frames)):
    thumb = frame.resize((250,250),Image.Resampling.LANCZOS)
    strip.paste(thumb,(250*(i%4),10+290*(i//4)),thumb)
    draw.text((250*(i%4)+12,270+290*(i//4)),name,fill='#302442')
strip.save(REVIEW/'frames.png')
preview=[]
for frame in frames:
    bg=Image.new('RGB',(443,443),'#eee8df');bg.paste(frame,(0,0),frame);preview.append(bg)
preview[0].save(REVIEW/'luna-walk.gif',save_all=True,append_images=preview[1:],duration=90 if COUNT==8 else 160,loop=0,disposal=2)
(REVIEW/'packaging.json').write_text(json.dumps({'source':str(source),'scale':scale,'canvas':443,'floor':435,'frames':records},indent=2)+'\n',encoding='utf-8')
print(json.dumps(records,indent=2))
