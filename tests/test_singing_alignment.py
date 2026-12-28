from pathlib import Path
import sys, unittest
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import (Sound, sung_alignment, sung_gaps, continuous_vowel,
                            aligned_splice, restore_sung)


class SungAlignment(unittest.TestCase):
    def setUp(self):
        self.x=(.1*np.sin(np.arange(32000)*2*np.pi*300/16000)).astype('float32')
        self.bad=self.x.copy()
        self.bad[12800:16000]=0

    def test_monotone_repeated_words(self):
        expected=[(1,10.2,False),(1,10.9,False),(30,11.1,False),(21,11.2,False)]
        marks=[Sound(1,13,.9),Sound(1,30,.2),Sound(1,44,.92),Sound(30,51,.93),Sound(21,54,.98)]
        actual,n=sung_alignment(expected,marks,10)
        self.assertEqual(n,4)
        self.assertEqual([r[1] for r in actual],[10.26,10.88,11.02,11.08])
        self.assertEqual(sung_alignment(expected,marks,20),(expected,0))

    def test_detect_loss_not_pause_or_soft_fade(self):
        self.assertEqual(sung_gaps(self.x,self.bad,16000),[(80,100)])
        self.assertFalse(sung_gaps(self.bad,self.bad,16000))
        self.assertFalse(sung_gaps(self.x,self.x,16000))
        fade=self.x.copy()
        fade[12480:16320]*=np.repeat([.03,.01]+[.005]*20+[.01,.03],160)
        self.assertFalse(sung_gaps(self.x,fade,16000))

    def test_phase_and_envelope(self):
        fixed=aligned_splice(self.bad,np.roll(self.x,7),16000,(80,100),True)
        self.assertTrue(continuous_vowel(fixed,12800,16000))
        self.assertFalse(continuous_vowel(self.bad,12800,16000))
        self.assertIsNone(aligned_splice(self.bad,np.zeros_like(self.x),16000,(80,100),True))
        np.testing.assert_array_equal(fixed[:12512],self.x[:12512])
        np.testing.assert_array_equal(fixed[16288:],self.x[16288:])

    def test_repair_requires_recognition_and_identity(self):
        rev=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),refs=[],shift=0,
                            encoder=lambda x:1,f0=lambda x:np.full(200,300.))
        marks=[Sound(1,42,.95)]
        stats=dict(similarity=.65,guideSimilarity=.28,score=.6,medianCents=2,missing=.1,offNote=.02)
        for recognized,similarity,accept in [(marks,.65,True),([],.65,False),(marks,.42,False)]:
            with patch('singing_review.score',side_effect=[stats]+[dict(stats,similarity=similarity)]*2):
                out,events=restore_sung(rev,self.x,self.bad,0,[(80,100)],marks,lambda x:recognized,
                                        lambda x:x,lambda preset:self.x)
                self.assertEqual(events[0]['status']=='repaired',accept)
                self.assertEqual(np.array_equal(out,self.bad),not accept)

    def test_silence_bias_requires_continuous_timbre(self):
        rev=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),refs=[],shift=0,
                            encoder=lambda x:1,f0=lambda x:np.full(200,300.))
        marks=[Sound(1,42,.95)]
        old=dict(similarity=.65,guideSimilarity=.28,score=.6,medianCents=2,missing=.1,offNote=.02)
        for similar,missing,continuous,accept in [(.636,.05,True,True),(.636,.1,True,False),
                                                 (.636,.05,False,False),(.61,.05,True,False)]:
            stats=dict(old,similarity=similar,missing=missing)
            with patch('singing_review.score',side_effect=[old,stats,stats]),patch('singing_phones.continuous_vowel',return_value=continuous):
                out,events=restore_sung(rev,self.x,self.bad,0,[(80,100)],marks,lambda x:marks,
                                        lambda x:x,lambda preset:self.x)
                self.assertEqual(events[0]['status']=='repaired',accept)
                self.assertEqual(np.array_equal(out,self.bad),not accept)

    def test_unrecognized_gap_is_never_guessed(self):
        rev=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                            encoder=lambda x:1,f0=lambda x:np.full(200,300.))
        out,events=restore_sung(rev,self.x,self.bad,0,[(80,100)],[],None,None,None)
        self.assertEqual(events[0]['status'],'review')
        np.testing.assert_array_equal(out,self.bad)
