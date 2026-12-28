"""Measure connected whole figures without changing source artwork."""
import argparse
import json
from pathlib import Path
from PIL import Image


def figures(source, expected, threshold=160, columns=4):
    with Image.open(source) as image:
        alpha = image.convert('RGBA').getchannel('A')
    width, height = alpha.size
    parents, areas, boxes = [], [], []

    def root(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    previous = []
    data = alpha.tobytes()
    for y in range(height):
        runs, x = [], 0
        while x < width:
            if data[y * width + x] < threshold:
                x += 1
                continue
            start = x
            while x < width and data[y * width + x] >= threshold:
                x += 1
            end = x
            connected = {root(index) for left, right, index in previous if left <= end and right >= start}
            if connected:
                index = min(connected)
                for other in connected - {index}:
                    parents[other] = index
                    areas[index] += areas[other]
                    boxes[index] = [min(boxes[index][0], boxes[other][0]), min(boxes[index][1], boxes[other][1]),
                                    max(boxes[index][2], boxes[other][2]), max(boxes[index][3], boxes[other][3])]
                areas[index] += end - start
                box = boxes[index]
                boxes[index] = [min(box[0], start), min(box[1], y), max(box[2], end), y + 1]
            else:
                index = len(parents)
                parents.append(index)
                areas.append(end - start)
                boxes.append([start, y, end, y + 1])
            runs.append((start, end, index))
        previous = runs
    components = [{'bounds': boxes[index], 'pixels': areas[index]} for index in range(len(parents)) if root(index) == index]
    components.sort(key=lambda component: component['pixels'], reverse=True)
    main = components[:expected]
    # Sort proposed rows by vertical center, then left-to-right. This is a
    # proposed ordering only: sleeping/suspended figures still need pose review.
    main.sort(key=lambda component: (component['bounds'][1] + component['bounds'][3]) / 2)
    ordered = []
    for start in range(0, len(main), columns):
        ordered.extend(sorted(main[start:start + columns], key=lambda component: component['bounds'][0]))
    for index, component in enumerate(ordered):
        left, top, right, bottom = component['bounds']
        component.update({'index': index + 1, 'width': right - left, 'height': bottom - top,
                          'touchesImageEdge': left == 0 or top == 0 or right == width or bottom == height})
    return {'path': str(source), 'size': [width, height], 'alphaThreshold': threshold,
            'expectedFigures': expected, 'figures': ordered,
            'nextLargestComponentPixels': components[expected]['pixels'] if len(components) > expected else 0,
            'note': 'Read-only component bounds, not an approval or automatic crop. Review detached hair/accessories, antialias padding, pose order and anatomy separately.'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('images', nargs='+', type=Path)
    parser.add_argument('--figures', type=int, default=4)
    parser.add_argument('--columns', type=int, default=4)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    reports = [figures(source, args.figures, columns=args.columns) for source in args.images]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(reports, indent=2) + '\n', encoding='utf-8')
    for report in reports:
        print(json.dumps({'path': report['path'], 'figures': len(report['figures']),
                          'bounds': [figure['bounds'] for figure in report['figures']],
                          'nextLargestPixels': report['nextLargestComponentPixels']}))
