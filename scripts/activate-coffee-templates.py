"""Activate a visually reviewed coffee-twin batch without modifying original source art."""
from pathlib import Path
import json,sys
root=Path(__file__).resolve().parent.parent
def read(p):return json.loads((root/p).read_text())
def write(p,v):(root/p).write_text(json.dumps(v,indent=2)+'\n')
actions=read('src/core/chibiActionsManifest.json');aliases=read('src/core/chibiArtManifest.json');metrics=read('src/core/chibiArtMetrics.json')
version=sys.argv[1] if len(sys.argv)>1 else 'v2'
for who in (sys.argv[2:] or ['git-coffee','office-coffee']):
 m=read(f'work/town-events/coffee-templates-{version}/{who}/manifest.json');assets=m['assets']
 replacements={}
 for key,value in list(aliases.items()):
  if not isinstance(value,str) or not (f'/{who}/' in value or f'/{who}-template-' in value):continue
  filename=Path(value).stem;pose=filename.removeprefix(who+'-')
  if pose.startswith('walk-cycle-'):pose=m['slots'][12+int(pose.rsplit('-',1)[1])-1]
  if pose in assets:replacements[value]=assets[pose]
 for key,value in list(aliases.items()):
  if isinstance(value,str) and value in replacements:aliases[key]=replacements[value]
 for pose,value in assets.items():
  old=f'./companion-room/chibi-template-v1/{who}/{who}-{pose}.webp'
  if (root/'public'/old[2:]).exists():aliases[old]=value
  else:aliases.pop(old,None)
 for old,new in replacements.items():aliases[old]=new
 actions[who]={**{pose:assets[pose] for pose in m['slots'][:12]},'walk':m['walk']['frames']}
 metrics[who]={'canvasWidth':443,'standingHeight':350,'standingBounds':m['metrics']['idle']['bounds'],'heads':2.5,'sharedCanvasWidth':160*443/420,'proportionReference':'rightmost-older-child-v2'}
 write(f'docs/manaverse/{who}-full-template-v2.json',m)
write('src/core/chibiActionsManifest.json',actions);write('src/core/chibiArtManifest.json',aliases);write('src/core/chibiArtMetrics.json',metrics)
