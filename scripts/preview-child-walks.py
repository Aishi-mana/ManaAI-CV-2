"""Side-by-side normal and half-speed previews; identical canvas display size."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys
ROOT=Path(__file__).resolve().parent.parent
version=sys.argv[1] if len(sys.argv)>1 else 'v2'
folder=ROOT/'work/town-events'/('child-templates-'+version)
manifests=[json.loads((folder/id/'manifest.json').read_text(encoding='utf-8')) for id in ['mana','mira']]
adult=Image.open(ROOT/'public/companion-room/luna-template-v1/luna-idle.webp').convert('RGBA')
frames=[]
for index in range(8):
    out=Image.new('RGB',(900,340),'#eee8df');draw=ImageDraw.Draw(out)
    for col,m in enumerate(manifests):
        frame=Image.open(ROOT/'public'/m['walk']['frames'][index].removeprefix('./')).convert('RGBA').resize((300,300),Image.Resampling.LANCZOS)
        out.paste(frame,(col*300,0),frame);draw.text((col*300+132,316),m['resident'].title(),fill='#302442')
    image=adult.resize((300,300),Image.Resampling.LANCZOS);out.paste(image,(600,0),image);draw.text((725,316),'Luna',fill='#302442')
    frames.append(out)
for name,ms in [('walk-comparison.gif',90),('walk-comparison-slow.gif',180)]:
    frames[0].save(folder/name,save_all=True,append_images=frames[1:],duration=ms,loop=0,disposal=2)
frames[0].save(folder/'walk-scale-still.png')
print('Saved normal-speed and half-speed side-by-side walk previews.')
