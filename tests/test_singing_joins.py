import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import join_syllable


class TransitionTests(unittest.TestCase):
    def test_opposite_phase_held_vowel(self):
        sr = 40000
        x = .25*np.sin(2*np.pi*440*np.arange(sr)/sr)
        unit = -x[4000:36000]
        result = join_syllable(x,unit,4000,sr,True)
        for edge in (result[4000:4720],result[35280:36000]):
            # No cancellation at the center of either fade.
            self.assertGreater(np.std(edge[260:460]),.13)
        np.testing.assert_array_equal(result[9000:31000],unit[5000:-5000])
        np.testing.assert_array_equal(result[:4000],x[:4000])
        np.testing.assert_array_equal(result[36000:],x[36000:])

    def test_fast_unvoiced_attack_and_timing(self):
        for sr in (16000,40000):
            x = np.zeros(sr)
            unit = np.random.default_rng(3).normal(0,.04,round(.14*sr))
            start = sr//4
            result = join_syllable(x,unit,start,sr,False)
            self.assertEqual(len(result),len(x))
            attack = slice(round(.005*sr),round(.05*sr))
            np.testing.assert_allclose(result[start:start+len(unit)][attack],unit[attack])
            self.assertFalse(result[:start].any() or result[start+len(unit):].any())

    def test_rejects_clipping(self):
        self.assertIsNone(join_syllable(np.zeros(40000),np.ones(8000)*1.2,4000,40000,True))
