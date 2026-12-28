import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import IDS, Sound, match_vowel, vowel_color


class VowelTone(unittest.TestCase):
    def setUp(self):
        self.sr = 40000
        t = np.arange(2*self.sr)/self.sr
        low = np.sin(2*np.pi*440*t)
        upper = np.sin(2*np.pi*1320*t)
        self.take = .1*low+.04*upper
        self.unit = (.04*low+.1*upper)[:16000]
        self.mark = Sound(IDS['IY'],20,.95)

    def match(self,mark,hz=440):
        return match_vowel(self.unit,self.take,self.sr,[mark],IDS['IY'],
                           (50,70),60,np.full(200,hz),np.full(40,440.))

    def test_moves_toward_own_vowel_without_touching_onset(self):
        before = self.unit.copy()
        result = self.match(self.mark)
        ref = vowel_color(self.take[14400:18400],self.sr)
        def distance(x):
            return np.linalg.norm(vowel_color(x[6400:10400],self.sr)-ref)
        self.assertLess(distance(result),distance(before))
        np.testing.assert_array_equal(self.unit,before)
        np.testing.assert_array_equal(result[:4800],before[:4800])
        self.assertEqual(len(result),len(before))
        self.assertAlmostEqual(result[-1],before[-1])
        self.assertAlmostEqual(np.std(result),np.std(before),delta=.003)

    def test_skip_unreliable_or_unrelated_vowels(self):
        for mark in (self.mark._replace(confidence=.6),self.mark._replace(frame=61),
                     self.mark._replace(label=IDS['AA'])):
            self.assertIsNone(self.match(mark))
        self.assertIsNone(self.match(self.mark,0))
        self.assertIsNone(self.match(self.mark,220))

    def test_skip_already_matched_vowel(self):
        self.unit = self.take[:16000].copy()
        self.assertIsNone(self.match(self.mark))

    def test_delivery_uses_absolute_time_and_excludes_conflicting_mood(self):
        plan = [dict(start=8,end=9,mood='defiant',gesture='accent'),
                dict(start=9,end=10,mood='tender',gesture='release')]
        details = {}
        def run():
            return match_vowel(self.unit,self.take,self.sr,[self.mark],IDS['IY'],
                               (50,70),60,np.full(200,440.),np.full(40,440.),
                               plan,8,details)
        self.assertIsNone(run())
        self.assertFalse(details)
        plan[0]['mood']='tender'
        self.assertIsNotNone(run())
        self.assertEqual(details['referenceSeconds'],[8.4])

    def test_louder_context_reduces_strength_without_using_damaged_region(self):
        def run():
            details = {}
            result = match_vowel(self.unit,self.take,self.sr,[self.mark],IDS['IY'],
                                 (50,70),60,np.full(200,440.),np.full(40,440.),details=details)
            return details['strength'],result
        normal,before = run()
        self.take[40000:56000]=0
        np.testing.assert_array_equal(run()[1],before)
        self.take[:28000]*=4
        self.assertLess(run()[0],normal)

    def test_same_phrase_preferred_over_closer_different_gesture(self):
        plan = [dict(start=0,end=1.45,mood='calm',gesture='hold'),
                dict(start=1.45,end=2,mood='calm',gesture='swell')]
        details = {}
        alternate = self.mark._replace(frame=80)
        match_vowel(self.unit,self.take,self.sr,[alternate,self.mark],IDS['IY'],
                    (50,70),60,np.full(200,440.),np.full(40,440.),plan,0,details)
        self.assertEqual(details['referenceSeconds'],[.4,1.6])
