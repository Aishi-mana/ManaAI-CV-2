"""Reorder playback only. No sprite files, poses, sizing or cadence are changed."""
from pathlib import Path
from PIL import Image,ImageDraw
import json
root=Path(__file__).resolve().parent.parent
who='office-coffee';doc=root/f'docs/manaverse/{who}-full-template-v2.json'
m=json.loads(doc.read_text());order=json.loads((root/'src/core/chibiWalkSequences.json').read_text())[who]
names=[n for n in m['slots'] if n.startswith('walk-')]
assert sorted(order)==list(range(8))
m['walk']['sourceFrameOrder']=order;m['walk']['frames']=[m['assets'][names[i]] for i in order]
doc.write_text(json.dumps(m,indent=2)+'\n')
review=root/'work/town-events/coffee-templates-v3/office-coffee/manifest.json';review.write_text(json.dumps(m,indent=2)+'\n')
actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());a[who]['walk']=m['walk']['frames'];actions.write_text(json.dumps(a,indent=2)+'\n')
out=root/'work/town-events/office-walk-sequence-v4';out.mkdir(parents=True,exist_ok=True)
frames=[]
for i,file in enumerate(m['walk']['frames']):
 bg=Image.new('RGB',(360,390),'#eee8df');im=Image.open(root/'public'/file[2:]).convert('RGBA').resize((360,360),Image.Resampling.LANCZOS);bg.paste(im,(0,0),im);ImageDraw.Draw(bg).text((125,370),'Office Coffee',fill='#302442');frames.append(bg)
palette=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):palette.paste(im,(360*i,0))
pal=palette.quantize(colors=256);indexed=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for name,ms in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(out/name,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
(out/'sequence.json').write_text(json.dumps({'resident':who,'sourceFrameOrder':order,'frameMs':90,'frames':m['walk']['frames']},indent=2)+'\n')
print('Office walk order changed to 1,8,7,6,5,4,3,2; original artwork and 90ms cadence preserved.')
