from pathlib import Path
from PIL import Image
import json,sys
root=Path(__file__).resolve().parent.parent
version=sys.argv[1] if len(sys.argv)>1 else 'v3'
records=json.loads((root/f'work/town-events/child-walk-{version}/candidates.json').read_text())
actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());replacements={}
for who,items in records.items():
 if isinstance(items,dict):items=items['frames']
 doc=root/f'docs/manaverse/{who}-full-template-v2.json';m=json.loads(doc.read_text())
 for item in items:
  pose=item['pose'];replacements[m['assets'][pose]]=item['path'];m['assets'][pose]=item['path'];m['metrics'][pose]={'bounds':item['bounds'],'sha256':item['sha256']}
 m['walk']['frames']=[i['path'] for i in items];a[who]['walk']=m['walk']['frames']
 atlas=Image.new('RGBA',(443*m['columns'],443*m['rows']))
 for i,pose in enumerate(m['slots']):atlas.alpha_composite(Image.open(root/'public'/m['assets'][pose][2:]).convert('RGBA'),(i%m['columns']*443,i//m['columns']*443))
 atlaspath=f'./companion-room/child-walk-{version}/{who}/full-template.webp';atlas.save(root/'public'/atlaspath[2:],'WEBP',lossless=True,exact=True);m['atlas']=atlaspath
 m['walk']['revision']=('full-body generated walk with opposing arm swings and hip/knee movement' if version=='v4' else 'fixed anatomical leg assets; alternating eight-frame gait; exact unchanged head/body raster')
 m['method']=('Built-in ImageGen full-body walking drawings; uniform scale, head registration, transparent padding and lossless encoding. Stationary poses unchanged.' if version=='v4' else 'Generated artwork; stationary poses registered as whole figures. Walks exported offline from fixed generated legs and the unchanged idle upper body; runtime plays complete lossless frames.')
 doc.write_text(json.dumps(m,indent=2)+'\n')
actions.write_text(json.dumps(a,indent=2)+'\n')
manifest=root/'src/core/chibiArtManifest.json';art=json.loads(manifest.read_text())
for k,v in list(art.items()):
 if isinstance(v,str) and v in replacements:art[k]=replacements[v]
for old,new in replacements.items():art[old]=new
manifest.write_text(json.dumps(art,indent=2)+'\n')
