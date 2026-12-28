"""Verify the active age-aware files, animation margins and measured scale data."""
from pathlib import Path
import json,hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
manifest=json.loads((ROOT/'docs/manaverse/age-proportions-manifest.json').read_text());aliases=json.loads((ROOT/'src/core/ageArtManifest.json').read_text())
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=200 else 0).getbbox()
def pieces(im):
 if im.size==(886,886):return [im.crop((x*443,y*443,(x+1)*443,(y+1)*443)) for y in range(2) for x in range(2)]
 assert im.size==(443,443),im.size
 return [im]
for asset in manifest['assets']:
 path=ROOT/'public'/asset['path'].removeprefix('./');assert hashlib.sha256(path.read_bytes()).hexdigest()==asset['sha256'],path
 with Image.open(path) as source:
  assert source.format=='WEBP';image=source.convert('RGBA')
  for im in pieces(image):
   b=bounds(im);assert b and b[0]>0 and b[1]>0 and b[2]<443 and b[3]<443,(path,b)
for actor in manifest['actors']:
 with Image.open(ROOT/'public'/actor['idleArt'].removeprefix('./')) as source:b=bounds(pieces(source.convert('RGBA'))[0])
 assert b[3]-b[1]==actor['standingHeight'],actor['id']
 assert abs(actor['width']*actor['standingHeight']/actor['canvas']-actor['visibleHeight'])<.001,actor['id']
for frame in range(1,9):
 target=aliases[f'./companion-room/cel/workforce/office-coffee-walk-{frame}-v5.webp']
 with Image.open(ROOT/'public'/target.removeprefix('./')) as source:assert bounds(source.convert('RGBA'))[3]==435
print(f'{len(manifest["actors"])} ages calibrated; {len(manifest["assets"])} assets have clear margins; eight live walk frames share the floor baseline.')
