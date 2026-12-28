from pathlib import Path
from PIL import Image
import json,shutil
root=Path(__file__).resolve().parent.parent
out=root/'work/town-events/child-walk-v3'
sources={'mana':'exec-7d8739c4-20de-41cb-9f74-66ba789c4936.png','mira':'exec-51669dc6-b62d-424c-82bb-2bda26ac836b.png'}
records={}
for who,file in sources.items():
 p=Path('C:/Users/Admin/.codex/generated_images/01a148f8-8892-73c0-ab61-f3b5fcf0462e')/file
 shutil.copy2(p,out/(who+'-leg-source.png')); im=Image.open(p).convert('RGBA'); parts={}
 for i,name in enumerate(['right','left','right-bent','left-bent']):
  cell=im.crop((i%2*im.width//2,i//2*im.height//2,(i%2+1)*im.width//2,(i//2+1)*im.height//2))
  b=cell.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox(); cell=cell.crop(b)
  target=out/(who+'-'+name+'.png');cell.save(target)
  top=cell.crop((0,0,cell.width,max(1,cell.height//15))).getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
  parts[name]={'path':str(target),'width':cell.width,'height':cell.height,'pivot':(top[0]+top[2])/2}
 records[who]=parts
(out/'parts.json').write_text(json.dumps(records,indent=2))
