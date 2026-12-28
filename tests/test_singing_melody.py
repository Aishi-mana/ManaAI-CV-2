import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_pitch import syllable_melody
from unittest.mock import Mock
from singing_phones import generated_syllable, Sound, IDS


class GeneratedMelody(unittest.TestCase):
    def setUp(self):
        self.target = np.r_[np.full(7,440.),425,410,395,380,382,395,415,435,np.full(12,440.)]
        self.guide = self.target.copy()
        self.guide[7:10] = 0

    def test_recovery_and_transposition(self):
        for ratio in (.5,1.,1.5):
            target = self.target*ratio
            before = target.copy()
            actual = syllable_melody(target,self.guide,self.guide*ratio)
            self.assertGreater(min(actual),400*ratio)
            self.assertLess(min(actual),415*ratio)
            np.testing.assert_array_equal(actual[:7],before[:7])
            np.testing.assert_array_equal(actual[14:],before[14:])
            np.testing.assert_array_equal(target,before)

    def test_vibrato_and_continuous_slide(self):
        for line in (440*2**(.04*np.sin(np.arange(80)*.34)),np.linspace(330,510,80),self.target):
            np.testing.assert_array_equal(syllable_melody(line,line,line),line)

    def test_unavailable_softened_unit_retries_original_melody(self):
        review = Mock(shift=0)
        review.converter.sample_rate = 16000
        pitch = np.r_[np.full(10,440.),self.guide,440.]
        review.f0.return_value = pitch
        heard = [Sound(IDS[p],i*4,.99) for i,p in enumerate(('M','P','AA','HH'))]
        generate = Mock(return_value=[])
        audio = np.zeros(6400)
        result = generated_syllable(review,audio,audio,heard,1,(IDS['R'],IDS['IY']),
                                    (5,19),Mock(),lambda z:z,generate)
        self.assertIsNone(result)
        self.assertEqual(generate.call_count,2)
        first,last = [call.args[2] for call in generate.call_args_list]
        self.assertGreater(first.min(),400)
        self.assertEqual(last.min(),380)

    def test_no_shared_gap_or_unstable_anchors(self):
        for take in (self.target,np.full(len(self.target),440.)):
            np.testing.assert_array_equal(syllable_melody(self.target,self.guide,take),self.target)
        for tail in (np.full(17,380.),np.linspace(380,530,17),np.full(17,488.)):
            guide = np.r_[self.guide[:10],tail]
            target = np.r_[self.target[:10],tail]
            np.testing.assert_array_equal(syllable_melody(target,guide,guide),target)
