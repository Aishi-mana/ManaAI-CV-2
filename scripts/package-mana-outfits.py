"""Install approved PNG bytes unchanged and build render-only SVG backdrop masks."""
from pathlib import Path
from PIL import Image
from collections import deque
import hashlib,json,shutil
root=Path(__file__).resolve().parent.parent
review=root/'work/town-events/mana-outfit-prototype/full-sets-v1'
dest=root/'public/companion-room/mana-outfits-v1'
slots=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play','water-a','water-b','nap-a','nap-b']+[f'walk-{i:02}' for i in range(1,9)]
registry={}
for outfit in ['default','sailor']:
    folder=dest/outfit;folder.mkdir(parents=True,exist_ok=True);registry[outfit]={}
    for slot in slots:
        source=review/outfit/(slot+'.png');target=folder/(slot+'.png');shutil.copyfile(source,target)
        assert source.read_bytes()==target.read_bytes()
        im=Image.open(source).convert('RGB');w,h=im.size;px=list(im.getdata())
        # Border-connected warm paper only. Closed white clothes/skin/hair remain opaque.
        def paper(i):
            r,g,b=px[i]
            return r>=218 and g>=210 and b>=190 and -8<=r-g<=18 and -10<=g-b<=27 and -10<=r-b<=40
        bg=bytearray(w*h);q=deque()
        def add(i):
            if not bg[i] and paper(i):bg[i]=1;q.append(i)
        for x in range(w):add(x);add((h-1)*w+x)
        for y in range(h):add(y*w);add(y*w+w-1)
        while q:
            i=q.popleft();x=i%w
            if x:add(i-1)
            if x<w-1:add(i+1)
            if i>=w:add(i-w)
            if i<(h-1)*w:add(i+w)
        # A mask is code-native coverage geometry; the approved RGB drawing is never rewritten.
        runs=[];visible=0
        for y in range(h):
            x=0
            while x<w:
                if bg[y*w+x]:x+=1;continue
                start=x
                while x<w and not bg[y*w+x]:x+=1
                length=x-start;visible+=length;runs.append(f'M{start} {y}h{length}v1h-{length}z')
        assert 1000<visible<w*h*.65,(outfit,slot,visible)
        mask=folder/(slot+'.mask.svg')
        mask.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><path fill="white" shape-rendering="crispEdges" d="'+''.join(runs)+'"/></svg>',encoding='utf-8')
        prefix=f'./companion-room/mana-outfits-v1/{outfit}/{slot}'
        registry[outfit][slot]={'src':prefix+'.png','mask':prefix+'.mask.svg','sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
(root/'src/core/manaOutfitAssets.json').write_text(json.dumps(registry,indent=2)+'\n')
# Keep the common sprite API pointed at the approved default; the render context selects sailor live.
manifest_path=root/'src/core/chibiActionsManifest.json';manifest=json.loads(manifest_path.read_text())
mana={slot:registry['default'][slot]['src'] for slot in slots if not slot.startswith('walk-')}
mana.update(walk=[registry['default'][f'walk-{i:02}']['src'] for i in range(1,9)],walkFrameMs=90,water=mana['water-a'],nap=mana['nap-a'],cycles={'water':[mana['water-a'],mana['water-b']],'nap':[mana['nap-a'],mana['nap-b']]})
manifest['mana']=mana;manifest_path.write_text(json.dumps(manifest,indent=2)+'\n')
print('Installed 48 approved PNGs unchanged, with separate render masks. Walking order/timing: 8 frames,90ms. Size metrics unchanged.')
