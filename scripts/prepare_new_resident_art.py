"""Extract approved generated sheets, pad frames consistently, and encode lossless WebP.

No drawing, background removal or semantic edits. Pass the generated-image folder.
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1])
OUT = ROOT / 'public/companion-room/workforce'
SHEETS = {
    'git-coffee': '4c63c725-fc63-4831-a84c-f88905aafb1b',
    'office-coffee': 'f8884566-519f-4da7-875d-e3cb9ef610a7',
    'gem': 'ff72def7-7c8b-428d-9af4-a2b51ddcb756',
    'banan': '9200ed43-e20e-4ca2-9f02-22ff36d805e3',
}
POSES = ['idle', 'blink', 'walk-1', 'walk-2', 'read', 'think', 'sleep', 'drag']

def source(id):
    return Image.open(SOURCE / f'exec-{id}.png').convert('RGBA')

def save(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, 'WEBP', lossless=True, exact=True, method=6)
    with Image.open(path) as check:
        assert check.convert('RGBA').tobytes() == image.tobytes(), path

def cell(image, x, y, cols, rows):
    return image.crop((round(x*image.width/cols), round(y*image.height/rows),
                       round((x+1)*image.width/cols), round((y+1)*image.height/rows)))

def pad(image, pose, scale=1):
    # Strong-alpha bounds ignore faint antialiasing when measuring foot placement;
    # retain the complete source pixels when moving the sprite onto its canvas.
    alpha = image.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    left, top, right, bottom = alpha.getbbox()
    if scale != 1:
        image = image.resize((round(image.width*scale), round(image.height*scale)), Image.Resampling.LANCZOS)
        left, top, right, bottom = [round(v*scale) for v in (left, top, right, bottom)]
    target = Image.new('RGBA', (443, 443))
    dx = round(221.5-(left+right)/2)
    dy = round(221.5-(top+bottom)/2) if pose in ('sleep','drag') else 435-bottom
    target.alpha_composite(image, (dx,dy))
    return target

OUT.mkdir(parents=True, exist_ok=True)
walks = source('4c320489-7255-4e94-9e63-86a5c2f21df6')
for row, (id, sheet) in enumerate(SHEETS.items()):
    image = source(sheet)
    for i, pose in enumerate(POSES):
        frame = cell(walks,i-2,row,2,4) if pose.startswith('walk-') else cell(image,i%4,i//4,4,2)
        save(pad(frame,pose), OUT/f'{id}-{pose}.webp')

for name, id in {
    'git-coffee-home':'531cf568-9ea9-4203-94a3-2a60633bd26d',
    'gem-home':'db57e966-1df8-463e-a2c0-e1025aeff638',
    'banan-home':'934ab002-709c-46af-85ae-a8078e1410a1',
    'coffee-lane-v2':'2a47d709-4fb5-4894-86b1-e840836ecc77',
}.items():
    save(source(id),OUT/f'{name}.webp')
save(source('fc10d99c-fcfa-41a7-8346-d6625555ea18'),ROOT/'public/companion-room/manaverse-town-map-coffee-v3.webp')

portraits = source('7ead14cc-4f46-4342-8900-c799da7b5cbd')
edges=[0,443,825,1328,portraits.width]
for i,id in enumerate(SHEETS):
    save(portraits.crop((edges[i],0,edges[i+1],portraits.height)),ROOT/f'public/companion-room/portraits/{id}-fullbody-v2.webp')
print('Saved 32 animation frames, 3 homes, Coffee Lane, town overview, and 4 identity portraits.')
