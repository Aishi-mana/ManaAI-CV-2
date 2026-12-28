"""Read-only inventory of Mousey v2 material for a singing synthesis pilot."""
import hashlib
import json
from pathlib import Path
import wave


def inventory(folder):
    folder = Path(folder).resolve()
    manifest = json.loads((folder / 'manifest.json').read_text(encoding='utf-8-sig'))
    seconds = {}
    problems = []
    seen = set()
    for row in manifest['sources']:
        split = row['split']
        name = Path(row['workingCopy']).name
        clip = (folder / split / name).resolve()
        if split not in ('train', 'holdout') or clip.parent != folder / split or clip in seen:
            problems.append('Unexpected or duplicate entry ' + name)
            continue
        seen.add(clip)
        try:
            with wave.open(str(clip), 'rb') as stream:
                duration = stream.getnframes() / stream.getframerate()
            with clip.open('rb') as stream:
                digest = hashlib.sha256()
                for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                    digest.update(chunk)
            if digest.hexdigest() != row['sha256'] or abs(duration-row['seconds']) > .001:
                problems.append('Changed clip ' + str(clip.relative_to(folder)))
                continue
        except (wave.Error, OSError, EOFError):
            problems.append('Missing or invalid ' + name)
            continue
        key = split + ('_singing' if row['style']=='singing' else '_other')
        seconds[key] = seconds.get(key, 0.) + duration
    csv = [str(p.relative_to(folder)) for p in folder.rglob('transcriptions.csv')]
    return dict(verifiedClips=len(seen)-sum(p.startswith(('Changed','Missing')) for p in problems),
                seconds={k:round(seconds.get(k,0.),3) for k in
                         ('train_singing','train_other','holdout_singing','holdout_other')},
                transcriptionFiles=csv, problems=problems)


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    result = inventory(root / 'data/custom-voice/mousey-v2-rvc-trial-v1')
    print(json.dumps(result,indent=2))
    raise SystemExit(int(bool(result['problems'])))
