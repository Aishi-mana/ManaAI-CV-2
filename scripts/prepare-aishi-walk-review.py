from pathlib import Path
from PIL import Image,ImageDraw
import json,shutil
root=Path(__file__).resolve().parent.parent;out=root/'work/town-events/aishi-full-set-v2';out.mkdir(parents=True,exist_ok=True)
a=json.loads((root/'src/core/chibiActionsManifest.json').read_text())
sheet=Image.new('RGBA',(1772,886));poster=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(poster)
for i,file in enumerate(a['luna']['walk']):
 im=Image.open(root/'public'/file.removeprefix('./')).convert('RGBA');sheet.alpha_composite(im,(i%4*443,i//4*443));q=im.resize((280,280),Image.Resampling.LANCZOS);poster.paste(q,(i%4*280,i//4*320),q);d.text((i%4*280+125,i//4*320+292),str(i+1),fill='#302442')
sheet.save(out/'luna-walk-reference.png');poster.save(out/'luna-all-eight-reference.png')
