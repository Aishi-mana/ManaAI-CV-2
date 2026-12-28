import sys
import unittest
from pathlib import Path
from unittest.mock import patch,Mock
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_score import independent_seed,syllable_anchors
from singing_phones import IDS,Sound,RATE


def sounds(labels):
    return [Sound(IDS[label],10+5*i,.95) for i,label in enumerate(labels.split())]


class IndependentSeedTests(unittest.TestCase):
    def setUp(self):
        self.dictionary={'tune':('T','UW','N')}
        t=np.arange(RATE)/RATE
        self.seed=(.15*np.sin(2*np.pi*145*t)).astype('float32')
        self.generated=(.12*np.sin(2*np.pi*190*t)).astype('float32')

    @patch('singing_score.speech_seed')
    def test_wrong_source_replaced_inside_consonants(self,speak):
        speak.return_value=self.generated
        for wrong in ('IH','EH'):
            marks=sounds('T '+wrong+' N')
            index,y=independent_seed(self.seed,marks,'tune',self.dictionary,{0},{},
                                     lambda x:sounds('T UW N'))
            speak.assert_called_with([IDS['T'],IDS['UW'],IDS['N']])
            self.assertEqual(index,0)
            self.assertEqual(len(self.seed),len(y))
            changed=np.flatnonzero(y!=self.seed)
            self.assertGreater(changed[0],.2*RATE)
            self.assertLess(changed[-1],.4*RATE)
            self.assertTrue(np.isfinite(y).all())

    @patch('singing_score.speech_seed')
    def test_never_guess_without_both_anchors(self,speak):
        for labels in ('S IH N','T IH M','T IH','T IH IH N'):
            self.assertIsNone(independent_seed(self.seed,sounds(labels),'tune',self.dictionary,
                                               {0},{},Mock()))
        self.assertIsNone(independent_seed(self.seed,sounds('T IH N'),'tune',self.dictionary,
                                          set(),{},Mock()))
        speak.assert_not_called()

    @patch('singing_score.speech_seed')
    def test_discard_bad_or_ambiguous_generated_pronunciation(self,speak):
        speak.return_value=self.generated
        weak=sounds('T UW N')
        weak[1]=weak[1]._replace(confidence=.6)
        for heard in (weak,sounds('T EH N'),sounds('T UW M'),[]):
            self.assertIsNone(independent_seed(self.seed,sounds('T IH N'),'tune',self.dictionary,
                                               {0},{},lambda x:heard))

    def test_repeated_peak_keeps_actual_wrong_label_for_repair(self):
        marks=sounds('T IH IH N')
        aligned=syllable_anchors(marks,'tune',self.dictionary)
        self.assertEqual([m.label for m in aligned],[IDS['T'],IDS['IH'],IDS['N']])
        for bad in (sounds('T IH IH M'),sounds('T IH EH N')):
            self.assertEqual(syllable_anchors(bad,'tune',self.dictionary),bad)

class SustainedWindowTests(unittest.TestCase):
    def window(self,guide,converted):
        from singing_score import sustained_window
        def marks(labels):
            return [Sound(IDS[k],frame,.95) for k,frame in labels]
        return sustained_window(marks(guide),marks(converted),IDS['UW'],2.4,2.09,2.817)

    def test_repeated_guide_peak_and_verified_conversion(self):
        guide=[('T',103),('UW',115),('UW',118)]
        converted=[('T',103),('UW',118),('N',132)]
        self.assertEqual(self.window(guide,converted),[212,260])

    def test_reject_old_vowel_at_either_stage_and_missing_release(self):
        ok=[('T',103),('UW',118),('N',132)]
        mixed=[('T',103),('IH',108),('UW',118),('N',132)]
        self.assertIsNone(self.window(mixed,ok))
        self.assertIsNone(self.window(ok,mixed))
        self.assertIsNone(self.window(ok,ok[:-1]))

class ContextSeedTests(unittest.TestCase):
    @patch('singing_score.speech_seed',return_value=None)
    def test_primary_stress_only(self,speak):
        marks=sounds('HH AA M')
        args=np.ones(RATE),marks,'hum',{'hum':['HH','AH','M']},{0},{},Mock()
        independent_seed(*args,stress={'hum':(1,)})
        pattern=[IDS[k] for k in ('HH','AH','M')]
        speak.assert_called_once_with(pattern,strong_ah=True)
        independent_seed(*args,stress={'hum':()})
        speak.assert_called_with(pattern)

    @patch('singing_score.speech_seed')
    def test_following_vowel_is_only_context(self,speak):
        t=np.arange(RATE)/RATE
        x=np.sin(2*np.pi*150*t).astype('float32')
        speak.return_value=np.sin(2*np.pi*220*t).astype('float32')
        marks=sounds('W IH R AY T')
        index,y=independent_seed(x,marks,'we write',dict(we=['W','IY'],write=['R','AY','T']),
                                 {0},{},lambda _:sounds('W IY R AY'))
        speak.assert_called_once_with([IDS[k] for k in ('W','IY','R','AY')])
        self.assertEqual(index,0)
        np.testing.assert_array_equal(x[6400:],y[6400:])

    @patch('singing_phones._speak')
    def test_stressed_ipa_leaves_default_unchanged(self,speak):
        from singing_phones import speech_seed
        pattern=[IDS[k] for k in ('HH','AH','M')]
        speech_seed(pattern,strong_ah=True)
        self.assertIn('hʌm',speak.call_args.args[0])
        speech_seed(pattern)
        self.assertIn('həm',speak.call_args.args[0])

class LocalVowelTests(unittest.TestCase):
    def test_r_release_and_insertion(self):
        from singing_score import rhotic_evidence
        marks=[Sound(IDS['EH'],40,.94),Sound(IDS['ER'],49,.91)]
        self.assertTrue(rhotic_evidence(marks,IDS['EH'],.8))
        self.assertTrue(rhotic_evidence([Sound(IDS['W'],30,.99),*marks],IDS['EH'],.8))
        self.assertFalse(rhotic_evidence(marks,IDS['IH'],.8))
        self.assertFalse(rhotic_evidence(marks[:1],IDS['EH'],.8))
        marks.insert(1,Sound(IDS['DX'],45,.9))
        self.assertFalse(rhotic_evidence(marks,IDS['EH'],.8))

    def test_window_keeps_duration_and_surroundings(self):
        from singing_score import local_vowel
        x=.1*np.sin(2*np.pi*220*np.arange(RATE)/RATE)
        self.assertIsNone(local_vowel(x,RATE,.3,.7,3))
        self.assertIsNone(local_vowel(x,RATE,.3,.92,1))
        y=local_vowel(x,RATE,.3,.7,2)
        self.assertEqual(len(x),len(y))
        changed=np.flatnonzero(x!=y)
        self.assertGreaterEqual(changed[0],round(.61*RATE))
        self.assertLessEqual(changed[-1],round(.79*RATE))

class NasalHoldTests(unittest.TestCase):
    def test_preserves_boundaries_length_and_pitch(self):
        from singing_score import sustain_nasal
        sr=40000
        t=np.arange(sr)/sr
        x=np.sin(2*np.pi*440*t)*np.where(t<.7,.15,.04)
        trial=sustain_nasal(x,sr,.2,.8,69,.7,.41)
        self.assertEqual(len(x),len(trial))
        np.testing.assert_array_equal(x[:8000],trial[:8000])
        np.testing.assert_array_equal(x[32000:],trial[32000:])
        self.assertLess(np.std(trial[22000:25000]),np.std(x[22000:25000])*.5)
        peak=np.argmax(abs(np.fft.rfft(trial[8000:32000])))*sr/24000
        self.assertAlmostEqual(peak,440,delta=2)
        self.assertIsNone(sustain_nasal(x,sr,.2,.4,69,.35,.41))
        self.assertIsNone(sustain_nasal(x,sr,.2,.8,69,.25,.41))

    def test_confirm_vowel_and_nasal_in_order(self):
        from singing_score import nasal_anchor
        check=lambda marks:nasal_anchor(marks,IDS['AH'],IDS['M'],.1,.8)
        self.assertTrue(check(sounds('HH AH M')))
        for labels in ('HH AA M','HH AH N','HH AH AA M','HH M AH','HH AH'):
            self.assertFalse(check(sounds(labels)))
