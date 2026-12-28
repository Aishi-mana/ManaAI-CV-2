"""Assemble existing approved frames as pose references; no semantic image edits."""
from pathlib import Path
import json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parent.parent
folder=ROOT/'work/town-events/age-art'
jobs=json.loads((folder/'jobs.json').read_text())
overview=Image.new('RGB',(1200,270*((len(jobs)+3)//4)),'#ddd');draw=ImageDraw.Draw(overview)
for j,job in enumerate(jobs):
 sheet=Image.new('RGBA',(job['cols']*512,job['rows']*512))
 for i,source in enumerate(job['frames']):
  if isinstance(source,dict):
   im=Image.open(source['sheet']).convert('RGBA');n=source['cell'];c=source['cols'];r=source['rows'];im=im.crop((round(n%c*im.width/c),round(n//c*im.height/r),round((n%c+1)*im.width/c),round((n//c+1)*im.height/r)))
  else:im=Image.open(source).convert('RGBA')
  scale=min(480/im.width,480/im.height);im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
  sheet.alpha_composite(im,(i%job['cols']*512+(512-im.width)//2,i//job['cols']*512+(512-im.height)//2))
 sheet.save(job['reference'])
 sheet.thumbnail((290,240));overview.paste(sheet,(j%4*300,j//4*270),sheet);draw.text((j%4*300+4,j//4*270+242),job['id']+' / '+job['age']['age'],fill='black')
overview.save(folder/'reference-overview.png')
print(f'Prepared {len(jobs)} reference sheets.')
