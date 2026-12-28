from pathlib import Path
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_words import mismatches, correct, safe, distances


def stats(sim=.7):
    return dict(similarity=sim, guideSimilarity=.41, score=sim,
                medianCents=4, missing=.01, offNote=.02)


class WordTests(unittest.TestCase):
    def test_no_split_word_or_lost_tail(self):
        from singing_words import word_windows
        windows = [(0,800), (800,1600)]
        bounds = [None, (7.6,8.3), (15.8,16.2)]
        self.assertEqual(list(word_windows(windows,bounds,100,1600)), [(0,760),(760,1600)])

    def test_homophones_and_repetition(self):
        source = list(enumerate(['see','me','see','you']))
        take = list(enumerate(['sea','me','you']))
        self.assertEqual(mismatches(source, take, {'sea':('S','IY'), 'see':('S','IY')}), {2})

    def test_small_time_shift(self):
        frames = np.eye(6)
        np.testing.assert_allclose(distances(frames, np.roll(frames,1,axis=0))[:-1], 0)

    def test_voice_and_note_guards(self):
        notes = np.full(20, 220.)
        self.assertFalse(safe(stats(), stats(.63), notes, notes, notes))
        self.assertFalse(safe(stats(), stats(), notes, notes, notes*2))
        self.assertFalse(safe(stats(), stats(), notes, notes, notes*0))
        self.assertTrue(safe(stats(), stats(), notes, notes*0, notes))

    def test_single_word_repair(self):
        review = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000, hubert=None),
                                 shift=0, f0=lambda x: np.full(200, 220.))
        guide = np.full(32000, .2, dtype=np.float32)
        take = guide.copy()
        take[8000:16000] = 0
        def embed(model, audio):
            return (audio.reshape(-1,320).mean(axis=1,keepdims=True) > .1).astype(float)
        def run(candidate, sim=.7):
            with patch('singing_words.features', embed):
                return correct(review, guide, take, 8, [None,(8.5,9),(9,9.05),(9.8,10.2)],
                               set(), lambda x:x, lambda x:stats(sim), lambda preset:candidate,
                               stats(), review.f0(take))
        for candidate, sim in [(None,.7), (take,.7), (guide,.55)]:
            result, _, count, events = run(candidate,sim)
            self.assertEqual(count,1)
            self.assertEqual(events[0]['status'],'review')
            np.testing.assert_array_equal(result,take)
        result, _, _, events = run(guide*.9)
        self.assertEqual(events[0]['status'],'repaired')
        np.testing.assert_array_equal(result[:8001],take[:8001])
        np.testing.assert_array_equal(result[15999:],take[15999:])
        self.assertAlmostEqual(result[12000],.18)


    def test_final_transcript_can_veto_splice(self):
        from singing_quality import inspect_song
        from singing_words import Transcript
        target = Transcript()
        target.extend(enumerate('blue sky over water'.split()))
        target.bounds = [(i,i+.5) for i in range(4)]
        wrong = list(enumerate('green grass under snow'.split()))
        vocal = np.full(80000,.1,dtype=np.float32)
        review = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000,root=None,hubert=None),
                                 refs=None, encoder=lambda x:1., f0=lambda x:np.full(500,220.),shift=0)
        for after, accepted in [(wrong,False),(target,True)]:
            event = dict(start=1,end=1.5,status='repaired')
            with patch('singing_quality.Diction') as diction, patch('singing_quality.score',return_value=stats()), patch('singing_words.correct',return_value=(vocal*.9,stats(),4,[event])):
                diction.return_value.dictionary = {}
                diction.return_value.transcribe.side_effect = [target,wrong,target,target,after]
                out, scan = inspect_song(review,vocal,vocal,{})
                self.assertEqual(scan['repairs'],int(accepted))
                self.assertEqual(scan['pending'],int(not accepted))
                self.assertEqual(np.array_equal(out,vocal),not accepted)
