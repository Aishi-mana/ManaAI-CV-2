"""Read-only checks of actual exported/installed PNGs, not just layout metadata."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image
from importlib.util import spec_from_file_location, module_from_spec

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / 'work/town-events/wardrobe-expansion-v1'
spec = spec_from_file_location('audit', ROOT / 'scripts/wardrobe-registration-audit.py')
audit = module_from_spec(spec)
spec.loader.exec_module(audit)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--owner', choices=list(json.loads((ROOT / 'docs/manaverse/wardrobe-runtime-jobs.json').read_text(encoding='utf-8'))), default='tavi')
parser.add_argument('--staged', action='store_true', help='Validate exported PNGs before installation')
args = parser.parse_args()
job = json.loads((ROOT / 'docs/manaverse/wardrobe-runtime-jobs.json').read_text(encoding='utf-8'))[args.owner]
directory = WORK / job.get('runtimeDirectory', f'{args.owner}-outfit-2-runtime-v1')
record = json.loads((directory / ('packaging.json' if args.staged else 'installation.json')).read_text())
assert record['item'] == f"{job.get('owner', args.owner)}:{job.get('kind', 'outfit')}-{job.get('outfit', 2)}"
if args.staged:
    record['installed'] = [{'pose': frame['name'], 'path': frame['pngPath'], 'sha256': frame['pngSha256']} for frame in record['frames']]
swimming = job.get('kind') == 'swimsuit'
assert len(record['installed']) == (28 if swimming else 20)
if swimming:
    metadata = record if args.staged else record['art']
    assert metadata['swimCanvas'] == 640 and metadata['swimAnchor'] == [440,220]
expected = ['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play']+[f'walk-{i}' for i in range(1,9)]+([f'swim-{i}' for i in range(1,9)] if swimming else [])
assert sorted(f['pose'] for f in record['installed']) == sorted(expected)
frames = []
for installed in record['installed']:
    file = ROOT / installed['path']
    assert hashlib.sha256(file.read_bytes()).hexdigest() == installed['sha256']
    report = audit.figures(file, 1)
    swim = installed['pose'].startswith('swim-')
    canvas = 640 if swim else 512
    assert report['size'] == [canvas, canvas]
    assert report['nextLargestComponentPixels'] == 0, (installed['pose'], 'unexpected detached figure')
    figure = report['figures'][0]
    assert not figure['touchesImageEdge'], installed['pose']
    with Image.open(file) as image:
        assert image.mode == 'RGBA'
        assert all(image.getpixel(point)[3] == 0 for point in [(0, 0), (canvas-1, 0), (0, canvas-1), (canvas-1, canvas-1)])
    if not swim and installed['pose'] != 'sleep':
        assert figure['bounds'][3] == 495, (installed['pose'], figure['bounds'])
    frames.append({'name': installed['pose'], 'bounds': figure['bounds'], 'height': figure['height'], **({'canvas':640} if swim else {}), 'sha256': installed['sha256']})
walk = [frame for frame in frames if frame['name'].startswith('walk-')]
assert len(walk) == 8 and len({frame['sha256'] for frame in walk}) == 8
spread = max(frame['height'] for frame in walk) - min(frame['height'] for frame in walk)
assert spread <= 6, spread
if swimming:
    assert len({f['sha256'] for f in frames if f['name'].startswith('swim-')}) == 8
result = {'item': record['item'], 'frames': len(frames), 'canvas': 512, 'walkFloor': 495,
          'walkHeightSpread': spread, 'allCornersTransparent': True, 'noClippedFigures': True,
          **({'swimCanvas':640, 'swimAnchor':[440,220]} if swimming else {}),
          'framesMeasured': frames, 'nativeAcceptance': 'not run'}
(directory / ('staged-verification.json' if args.staged else 'runtime-verification.json')).write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({key: value for key, value in result.items() if key != 'framesMeasured'}))
