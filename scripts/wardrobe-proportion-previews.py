"""Decode original references for the review renderer, which cannot display WebP."""
import json
import sys
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent
refs = json.loads((root / 'src/core/chibiActionsManifest.json').read_text())
out = root / 'work/town-events/wardrobe-expansion-v1/proportion-reference-previews'
out.mkdir(exist_ok=True)
for owner in ['tavi', 'fenn', 'rhea', 'solene', 'soren', 'mallow', 'corin', 'ellis']:
    with Image.open(root / 'public' / refs[owner]['idle'].removeprefix('./')) as image:
        image.save(out / (owner + '.png'))
if len(sys.argv) > 1:
    owner = sys.argv[1]
    for name in ['idle', 'think', 'rest', 'play', 'walk-1', 'walk-3', 'walk-5', 'walk-8']:
        url = refs[owner]['walk'][int(name.split('-')[1]) - 1] if name.startswith('walk-') else refs[owner][name]
        with Image.open(root / 'public' / url.removeprefix('./')) as image:
            image.save(out / (owner + '-' + name + '.png'))
