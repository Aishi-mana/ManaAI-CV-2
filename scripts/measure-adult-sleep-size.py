"""Measure shipped whole-figure sleeping extents; no sprite pixels are edited."""
from pathlib import Path
from PIL import Image
import json
r=Path(__file__).resolve().parent.parent
a=json.loads((r/'src/core/chibiActionsManifest.json').read_text())
m=json.loads((r/'src/core/chibiArtMetrics.json').read_text())
ids=['luna','lyra','orion','atlas','iris','nova','edda','bram','tessa','gem','banan']
result={}
for id in ids:
    im=Image.open(r/'public'/a[id]['sleep'].removeprefix('./')).convert('RGBA')
    b=im.getchannel('A').point(lambda v:255 if v>=160 else 0).getbbox()
    result[id]={'source':a[id]['sleep'],'canvas':im.width,'sleepLength':b[2]-b[0]}
(r/'src/core/residentSleepMetrics.json').write_text(json.dumps(result,indent=2)+'\n')
