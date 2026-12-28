"""Create read-only whole-figure registration metadata for reference-guided reviews.

Only JSON/HTML are written. Original/generated raster files are never changed.
"""
import argparse
import json
import statistics
from pathlib import Path
from PIL import Image
from importlib.util import spec_from_file_location, module_from_spec

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / 'work/town-events/wardrobe-expansion-v1'
JOBS = json.loads((ROOT / 'docs/manaverse/wardrobe-runtime-jobs.json').read_text(encoding='utf-8'))
REFERENCES = json.loads((ROOT / 'src/core/chibiActionsManifest.json').read_text(encoding='utf-8'))
spec = spec_from_file_location('registration_audit', ROOT / 'scripts/wardrobe-registration-audit.py')
audit = module_from_spec(spec)
spec.loader.exec_module(audit)


def build_plan(owner='tavi', continuity=False):
    job = JOBS[owner]
    resident = job.get('owner', owner)
    actions = ['idle', 'blink', 'think', 'wave', 'read', 'sketch', 'work', 'window', 'sleep', 'drag', 'rest', 'play']
    groups = [
        ('tavi-outfit-2-reference-poses-v2/poses-1-4.png', actions[:4], 4),
        ('tavi-outfit-2-reference-poses-v2/poses-5-8.png', actions[4:8], 4),
        ('tavi-outfit-2-reference-poses-v3/poses-9-12.png', actions[8:], 2),
        ('tavi-outfit-2-walk-reference-v2/walk-1-4.png', [f'walk-{i}' for i in range(1, 5)], 4),
        ('tavi-outfit-2-walk-reference-v3/walk-5-8.png', [f'walk-{i}' for i in range(5, 9)], 4),
    ]
    if owner == 'fenn' and continuity:
        groups = [
            ('fenn-outfit-2-continuity-v6/poses-1-4.png', actions[:4], 4),
            ('fenn-outfit-2-continuity-v6/poses-5-8.png', actions[4:8], 4),
            ('fenn-outfit-2-continuity-v6/poses-9-12.png', actions[8:], 2),
            ('fenn-outfit-2-continuity-v6/walk-1-4.png', [f'walk-{i}' for i in range(1, 5)], 4),
            ('fenn-outfit-2-continuity-v6/walk-5-8.png', [f'walk-{i}' for i in range(5, 9)], 4),
        ]
    elif owner == 'fenn':
        groups = [
            ('fenn-outfit-2-reference-walk-v4/walk-1-4.png', [f'walk-{i}' for i in range(1, 5)], 4),
            ('fenn-outfit-2-reference-walk-v5/walk-5-8.png', [f'walk-{i}' for i in range(5, 9)], 4),
        ]
    elif continuity:
        groups = [
            ('tavi-outfit-2-continuity-v4/poses-1-4.png', actions[:4], 4),
            ('tavi-outfit-2-continuity-v4/poses-5-8.png', actions[4:8], 4),
            ('tavi-outfit-2-continuity-v4/poses-9-12.png', actions[8:], 2),
            ('tavi-outfit-2-continuity-v4/walk-1-4.png', [f'walk-{i}' for i in range(1, 5)], 4),
            ('tavi-outfit-2-continuity-v4/walk-5-8.png', [f'walk-{i}' for i in range(5, 9)], 4),
        ]
    frames, sources = [], []
    swimming = job.get('kind') == 'swimsuit'
    if swimming and not continuity:
        raise ValueError('Swimsuit jobs require --continuity and all seven reviewed source groups')
    assets = json.loads((ROOT / 'src/core/wardrobeAssets.json').read_text())
    if continuity:
        directory = JOBS[owner]['sourceDirectory']
        groups = [(f'{directory}/poses-1-4.png', actions[:4], 4),
                  (f'{directory}/poses-5-8.png', actions[4:8], 4),
                  (f'{directory}/poses-9-12.png', actions[8:], 2),
                  (f'{directory}/walk-1-4.png', [f'walk-{i}' for i in range(1, 5)], 4),
                  (f'{directory}/walk-5-8.png', [f'walk-{i}' for i in range(5, 9)], 4)]
    if swimming:
        groups += [(f"{directory}/swim-1-4.png", [f'swim-{i}' for i in range(1, 5)], 4),
                   (f"{directory}/swim-5-8.png", [f'swim-{i}' for i in range(5, 9)], 4)]
    if not continuity and owner not in ['tavi', 'fenn']:
        raise ValueError('This owner requires --continuity')
    for relative, names, columns in groups:
        source = WORK / relative
        measured = audit.figures(source, len(names), columns=columns)
        if len(measured['figures']) != len(names):
            raise ValueError(f'Expected {len(names)} whole figures: {source}')
        if measured['nextLargestComponentPixels'] > 20:
            raise ValueError(f'Unexpected detached components: {source}')
        references = []
        for name in names:
            if name.startswith('swim-'):
                url = assets[resident + ':beach-default']['swim'][int(name.split('-')[1])-1]
            else:
                url = REFERENCES[resident]['walk'][int(name.split('-')[1]) - 1] if name.startswith('walk-') else REFERENCES[resident][name]
            reference = ROOT / 'public' / url.removeprefix('./')
            report = audit.figures(reference, 1)
            references.append((reference, report['figures'][0]))
        # Preserve within-strip walk proportions and natural height variation:
        # one uniform scale per entire walking source, plus whole-frame offsets.
        walk_scale = statistics.median(reference['height'] / figure['height']
                                       for (_, reference), figure in zip(references, measured['figures']))
        if continuity and names[0].startswith('walk-'):
            # Original halves can differ in visible height. Keep their poses,
            # but register each whole source to the same idle-height target.
            idle = audit.figures(ROOT / 'public' / REFERENCES[resident]['idle'].removeprefix('./'), 1)['figures'][0]
            walk_scale = idle['height'] / statistics.median(figure['height'] for figure in measured['figures'])
        sources.append({'path': str(source.relative_to(ROOT)).replace('\\', '/'), **measured})
        for name, figure, (reference_path, reference) in zip(names, measured['figures'], references):
            left, top, right, bottom = figure['bounds']
            swim = name.startswith('swim-')
            if swim:
                scale = statistics.median(ref['width'] / fig['width'] for (_, ref), fig in zip(references, measured['figures']))
            elif name.startswith('walk-'):
                scale = walk_scale
            elif name == 'sleep':
                scale = min(420 / figure['width'], reference['width'] / figure['width'])
            else:
                scale = reference['height'] / figure['height']
            # Never fit by stretching. If a whole pose is wider than the shared
            # canvas, record the conflict for drawing correction instead.
            if figure['width'] * scale > (620 if swim else 435):
                raise ValueError(f'Whole figure too wide after reference scaling: {name}')
            if swim:
                x = reference['bounds'][2] - right * scale
                y = (reference['bounds'][1] + reference['bounds'][3] - (top + bottom) * scale) / 2
            elif name == 'sleep':
                x = 221.5 - (left + right) / 2 * scale
                y = 221.5 - (top + bottom) / 2 * scale
            else:
                reference_center = (reference['bounds'][0] + reference['bounds'][2]) / 2
                x = reference_center - (left + right) / 2 * scale
                y = 435 - bottom * scale
            bounds = [left * scale + x, top * scale + y, right * scale + x, bottom * scale + y]
            if min(bounds[:2]) < 0 or max(bounds[2:]) > (640 if swim else 443):
                raise ValueError(f'Clipped registered drawing: {name}: {bounds}')
            clip = [max(0, left - 3), max(0, top - 3), min(measured['size'][0], right + 3), min(measured['size'][1], bottom + 3)]
            frames.append({'name': name, 'source': str(source.relative_to(ROOT)).replace('\\', '/'),
                           'reference': str(reference_path.relative_to(ROOT)).replace('\\', '/'),
                           'sourceSize': measured['size'], 'figureBounds': figure['bounds'],
                           'clip': clip, 'scale': scale, 'x': x, 'y': y, 'registeredBounds': bounds})
    walk = [frame for frame in frames if frame['name'].startswith('walk-')]
    return {'item': f"{resident}:{job.get('kind', 'outfit')}-{job.get('outfit', 2)}", 'canvas': 443, 'floor': 435,
            **({'swimCanvas':640, 'swimAnchor':[440,220]} if swimming else {}),
            'status': 'review-only; computed registration, not native acceptance',
            'method': 'Original PNGs, whole-figure uniform scale and translation; one scale per walk strip. No raster files modified.',
            'frames': frames, 'sourceMeasurements': sources,
            'checks': {'frameCount': len(frames), 'walkFrameCount': len(walk),
                       'walkFloorSpread': max(frame['registeredBounds'][3] for frame in walk) - min(frame['registeredBounds'][3] for frame in walk),
                       'allFiguresInsideCanvas': True}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--owner', choices=list(JOBS), default='tavi')
    parser.add_argument('--continuity', action='store_true', help='Use the corrected complete buttonless sources for the selected owner')
    args = parser.parse_args()
    plan = build_plan(args.owner, args.continuity)
    suffix = '-continuity' if args.continuity else ''
    output = WORK / f'{args.owner}{suffix}-registration-plan-20261218.json'
    output.write_text(json.dumps(plan, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(plan['checks']))
