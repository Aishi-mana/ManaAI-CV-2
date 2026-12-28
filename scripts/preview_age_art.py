"""Review anatomy sheets and actual measured town sizes against each other."""
from pathlib import Path
import json,math
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parent.parent;F=ROOT/'work/town-events/age-art'
font_path=Path('C:/Windows/Fonts/arial.ttf');FONT=ImageFont.truetype(str(font_path),14) if font_path.exists() else ImageFont.load_default()
def age_label(job):return {'young-child':'7–8','older-child':'9–10','teen':'teen','adult':'adult'}[job['age']['stage']]
jobs=[]
for name in ['results.json','rest-results.json']:
 if (F/name).exists():jobs+=json.loads((F/name).read_text())
for start in range(0,len(jobs),6):
 subset=jobs[start:start+6];out=Image.new('RGB',(1200,440*math.ceil(len(subset)/3)),'#ddd');d=ImageDraw.Draw(out)
 for n,j in enumerate(subset):
  im=Image.open(j['output']).convert('RGBA');im.thumbnail((390,405));x=n%3*400;y=n//3*440;out.paste(im,(x+(400-im.width)//2,y),im);d.text((x+4,y+411),j['id']+' / '+age_label(j),fill='black',font=FONT)
 out.save(F/f'generated-review-{start//6}.png')
if (F/'pending-metrics.json').exists():
 metrics=json.loads((F/'pending-metrics.json').read_text());mapping=json.loads((F/'pending-manifest.json').read_text());people=[j for j in jobs if (j['kind'] in ('resident','player') or j['id']=='mana-movement') and ('mana' if j['kind']=='mana' else j['id']) in metrics]
 out=Image.new('RGB',(240*min(6,len(people)),280*math.ceil(len(people)/6)),'#eee7f3');d=ImageDraw.Draw(out)
 for n,j in enumerate(people):
  id='mana' if j['kind']=='mana' else j['id'];m=metrics[id]
  source=next((source for source,cell in j.get('aliases',{}).items() if cell==0), './companion-room/mana_idle_1.webp' if id=='mana' else './companion-room/aishi-sprites.webp')
  target=mapping[source];im=Image.open(ROOT/'public'/target.removeprefix('./')).convert('RGBA')
  if id=='aishi':im=im.crop((0,0,443,443))
  height={'young-child':144,'older-child':156,'teen':170,'adult':180}[j['age']['stage']];width=round(height*m['canvasWidth']/m['standingHeight']);im=im.resize((width,round(im.height*width/im.width)),Image.Resampling.LANCZOS);x=n%6*240;y=n//6*280;out.paste(im,(x+(240-width)//2,y+225-im.height),im);d.text((x+10,y+243),id.replace('-',' ').title()+' / '+age_label(j),fill='#302442',font=FONT)
 out.save(F/'measured-cast-preview.png')
print(f'{len(jobs)} reviewed sheets available.')
