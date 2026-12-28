"""Register a complete reference-guided blink; retain idle and every other pose."""
from pathlib import Path
from PIL import Image
import hashlib, json

root = Path(__file__).resolve().parents[1]
review = root / 'work/town-events/aishi-blink-continuity-20261219'
source = review / 'source.png'
idle = root / 'public/companion-room/aishi-standing-v15/aishi-idle.webp'
output = root / 'public/companion-room/aishi-blink-v4/aishi-blink.webp'
output.parent.mkdir(parents=True, exist_ok=True)
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
bounds = lambda im: im.getchannel('A').point(lambda a: 255 if a >= 160 else 0).getbbox()
reference = Image.open(idle).convert('RGBA')
master = Image.open(source).convert('RGBA')
ib, sb = bounds(reference), bounds(master)
scale = (ib[3] - ib[1]) / (sb[3] - sb[1])
resized = master.resize((round(master.width * scale), round(master.height * scale)), Image.Resampling.LANCZOS)
translation = [round((ib[0] + ib[2]) / 2 - (sb[0] + sb[2]) / 2 * scale), round(ib[3] - sb[3] * scale)]
canvas = Image.new('RGBA', reference.size)
canvas.alpha_composite(resized, tuple(translation))
canvas.save(output, 'WEBP', lossless=True, exact=True)
record = {'source': str(source.relative_to(root)).replace('\\', '/'), 'sourceSha256': digest(source), 'src': './companion-room/aishi-blink-v4/aishi-blink.webp', 'sha256': digest(output), 'bounds': list(bounds(canvas)), 'idleBounds': list(ib), 'idleSha256': digest(idle), 'uniformSourceScale': scale, 'translation': translation, 'method': 'Built-in imagegen edit of restored standing source; complete figure uniformly resized and translated only. No body-part edits, splicing, nonuniform stretch or alpha cleanup. Other poses preserved.'}
assert abs((record['bounds'][3] - record['bounds'][1]) - (ib[3] - ib[1])) <= 1
assert record['bounds'][3] == ib[3]
(review / 'registration.json').write_text(json.dumps(record, indent=2) + '\n', encoding='utf-8')
path = root / 'src/core/chibiActionsManifest.json'
actions = json.loads(path.read_text(encoding='utf-8'))
actions['aishi']['blink'] = record['src']
path.write_text(json.dumps(actions, indent=2) + '\n', encoding='utf-8')
path = root / 'src/core/chibiArtManifest.json'
aliases = json.loads(path.read_text(encoding='utf-8'))
for key, value in list(aliases.items()):
    if isinstance(value, str) and value.endswith('/aishi-actions-v3/aishi-blink.webp'):
        aliases[key] = record['src']
aliases['./companion-room/aishi-actions-v3/aishi-blink.webp'] = record['src']
path.write_text(json.dumps(aliases, indent=2) + '\n', encoding='utf-8')
path = root / 'docs/manaverse/aishi-full-template-v2.json'
manifest = json.loads(path.read_text(encoding='utf-8'))
manifest['assets']['blink'] = record['src']
manifest['metrics']['blink'] = record
manifest['standingRestoration']['blink'] = 'Matching v4 reference-guided blink, registered to restored idle; see work/town-events/aishi-blink-continuity-20261219/registration.json'
path.write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print(json.dumps(record))
