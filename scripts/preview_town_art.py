"""Contact sheets for visual review of generated art; no asset edits."""
import json
from pathlib import Path
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parent.parent
folder=ROOT/'work/town-events'
jobs=json.loads((folder/'town-art-results.json').read_text())
for start in range(0,len(jobs),8):
 subset=jobs[start:start+8]
 out=Image.new('RGB',(1280,340*((len(subset)+3)//4)),'#dedede');draw=ImageDraw.Draw(out)
 for i,job in enumerate(subset):
  im=Image.open(job['output']).convert('RGBA');im.thumbnail((310,305))
  x=i%4*320+(320-im.width)//2;y=i//4*340
  out.paste(im,(x,y),im);draw.text((i%4*320+4,y+307),job['id'][:42],fill='black')
 out.save(folder/f'town-art-generated-{start//8}.png')
print(f'{len(jobs)} generated assets available for review.')
