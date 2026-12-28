"""Compare time-aligned English vocal content without copying guide audio."""
from difflib import SequenceMatcher
import numpy as np


class Transcript(list):
    def __init__(self):
        super().__init__()
        self.bounds = []


def word_windows(windows, bounds, rate, length):
    # Keep timed words intact at internal passage boundaries.
    left = 0
    for _, end in windows:
        cut = end
        for span in bounds:
            if span is None:
                continue
            a, b = (round(t*rate) for t in span)
            if a < end < b <= length and b-a <= 2*rate:
                # Prefer an earlier boundary so the final window stays measurable.
                cut = a
                break
        yield left, cut
        left = cut


def mismatches(source, take, dictionary):
    def keys(rows):
        return [tuple(dictionary.get(word, word)) for _, word in rows]
    matcher = SequenceMatcher(None, keys(source), keys(take), autojunk=False)
    return {i for tag, a, b, _, _ in matcher.get_opcodes()
            if tag != 'equal' for i in range(a, b)}


def features(model, audio):
    import torch
    with torch.inference_mode():
        frames = model(torch.from_numpy(audio).float()[None])['last_hidden_state'][0]
        return torch.nn.functional.normalize(frames, dim=-1).cpu().numpy()


def distances(ref, actual):
    # ContentVec has a 20 ms stride. Permit slight consonant timing differences.
    n = min(len(ref), len(actual))
    indices = np.arange(n)
    return 1 - np.maximum.reduce([
        (ref[:n] * actual[np.clip(indices + offset, 0, n-1)]).sum(axis=1)
        for offset in (-1, 0, 1)])


def splice(current, replacement, start, end, sr):
    output = current.copy()
    width = min((end-start)//3, round(.018*sr))
    weights = np.ones(end-start, dtype=np.float32)
    weights[:width] = np.sin(np.linspace(0, np.pi/2, width))**2
    weights[-width:] = weights[:width][::-1]
    output[start:end] += weights*(replacement[start:end]-current[start:end])
    return output


def safe(old, new, expected, before, after):
    from singing_quality import drift
    if (not new or drift(new) or new['similarity'] < old['similarity']-.003
            or new['score'] < old['score']-.003
            or new['guideSimilarity']-new['similarity'] >
               max(.035, old['guideSimilarity']-old['similarity'])):
        return False
    voiced = expected > 50
    if voiced.sum() < 5:
        return False
    def errors(actual):
        cents = abs(1200*np.log2(np.maximum(actual[voiced], 1)/expected[voiced]))
        return np.mean(cents > 100), np.median(cents)
    wrong, median = errors(before)
    changed, pitch = errors(after)
    return bool(changed <= min(.30, wrong+.03) and pitch <= min(60, median+6))


def correct(review, source, original, start, bounds, suspect, down, evaluate, render, old, pitch):
    sr = review.converter.sample_rate
    intervals = []
    for index, span in enumerate(bounds):
        if span is None:
            continue
        left, right = span[0]-start, span[1]-start
        if 0 <= left and right <= len(source)/16000 and .12 <= right-left <= 2:
            intervals.append((index, left, right))
    if not intervals:
        return original, old, 0, []
    model = review.converter.hubert
    ref = features(model, source)
    audio = down(original)
    diffs = distances(ref, features(model, audio))
    baseline = float(np.median(diffs))
    current = original
    events = []
    alternatives = {}
    checked = 0
    for index, left, right in intervals:
        a, b = round(left*16000), round(right*16000)
        level = np.linalg.norm(source[a:b])
        if level < .003*np.sqrt(b-a):
            continue
        frames = slice(round(left*50), round(right*50))
        loss = float(np.mean(diffs[frames]))
        checked += 1
        dropped = np.linalg.norm(audio[a:b]) < .10*level
        if not dropped and loss < max(.25, baseline + (.075 if index in suspect else .18)):
            continue
        event = dict(start=start+left, end=start+right, status='review', distance=round(loss, 4))
        events.append(event)
        i, j = round(left*sr), round(right*sr)
        notes = slice(round(left*100), round(right*100))
        expected = pitch[notes]*2**(review.shift/12)
        before = review.f0(audio)[notes]
        for preset in ('clear', 'gentle'):
            if preset not in alternatives:
                alternatives[preset] = render(preset)
            if alternatives[preset] is None:
                continue
            trial = splice(current, alternatives[preset], i, j, sr)
            converted = down(trial)
            if np.linalg.norm(converted[a:b]) < .15*level:
                continue
            updated = distances(ref, features(model, converted))
            cost = float(np.mean(updated[frames]))
            if not cost <= min(loss-.055, loss*.82, baseline+.12):
                continue
            new = evaluate(trial)
            if not safe(old, new, expected, before, review.f0(converted)[notes]):
                continue
            event.update(status='repaired', preset=preset, afterDistance=round(cost, 4))
            current, old, audio, diffs = trial, new, converted, updated
            break
    return current, old, checked, events
