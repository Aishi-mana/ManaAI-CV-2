"""Read-only diagnostics for 4x5 wardrobe review sheets; never modifies artwork."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageStat


def inspect_sheet(path, columns=4, rows=5):
    with Image.open(path) as source:
        image = source.convert('RGBA')
    width, height = image.size
    cells, thumbs = [], []
    for index in range(columns * rows):
        column, row = index % columns, index // columns
        box = (round(column * width / columns), round(row * height / rows),
               round((column + 1) * width / columns), round((row + 1) * height / rows))
        cell = image.crop(box)
        # Ignore nearly invisible matte pixels when measuring the figure.
        bounds = cell.getchannel('A').point(lambda alpha: 255 if alpha > 32 else 0).getbbox()
        cells.append({'index': index, 'bounds': bounds, 'cellSize': cell.size,
                      'touchesCellEdge': bool(bounds and (bounds[0] == 0 or bounds[1] == 0 or bounds[2] == cell.width or bounds[3] == cell.height)),
                      'visibleHeightFraction': round((bounds[3] - bounds[1]) / cell.height, 4) if bounds else 0,
                      'floorFraction': round(bounds[3] / cell.height, 4) if bounds else None})
        thumbs.append(cell.resize((64, 64)).convert('RGBa'))
    comparisons = []
    for first in (range(12, 16) if (columns, rows) == (4, 5) else []):
        mean = sum(ImageStat.Stat(ImageChops.difference(thumbs[first], thumbs[first + 4])).mean) / (4 * 255)
        comparisons.append({'frames': [first - 11, first - 7], 'normalizedDifference': round(mean, 5)})
    walk_cells = cells[12:] if (columns, rows) == (4, 5) else cells
    floors = [cell['floorFraction'] for cell in walk_cells if cell['bounds']]
    heights = [cell['visibleHeightFraction'] for cell in walk_cells if cell['bounds']]
    return {'path': str(path), 'size': image.size, 'columns': columns, 'rows': rows,
            'occupiedCells': sum(bool(cell['bounds']) for cell in cells),
            'walkFloorRange': [min(floors), max(floors)] if floors else None,
            'walkHeightRange': [min(heights), max(heights)] if heights else None,
            'cells': cells, 'halfCycleComparisons': comparisons,
            'note': 'Diagnostics only. Similar silhouettes do not prove duplicate anatomical steps. All eight phases still need gait review; this report does not approve a set.'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('images', nargs='*', type=Path)
    parser.add_argument('--registry', type=Path, help='Audit all original sheets and alternate walk strips in a review registry')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    reports = [inspect_sheet(path) for path in args.images]
    if args.registry:
        root = Path(__file__).resolve().parent.parent
        registry = json.loads(args.registry.read_text(encoding='utf-8'))
        for candidate in registry['candidates']:
            reports.append(inspect_sheet(root / candidate['path']))
            for strip in candidate.get('walkAlternatives', []):
                reports.append(inspect_sheet(root / strip['path'], strip['columns'], strip['rows']))
    if not reports:
        parser.error('Provide image paths or --registry')
    text = json.dumps(reports, indent=2) + '\n'
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(text, encoding='utf-8')
    else:
        print(text, end='')
