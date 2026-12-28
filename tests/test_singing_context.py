import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_score import vowel_context,protected_vowels,preserves_delivery
from singing_phones import IDS,Sound


class SungContextTests(unittest.TestCase):
    def classify(self,goal='AH',heard=('IH',),duration=320,stress=0,confidence=.96,
                 anchor='T',shift=.5,other=None):
        diction=SimpleNamespace(dictionary={'test':('T',goal,'N')},
                                stress={'test':(1,) if stress==1 else ()},
                                unstressed={'test':(1,) if stress==0 else ()})
        def sounds(labels,left,delta):
            return [Sound(IDS[left],2+delta,.95),
                    *[Sound(IDS[p],6+5*i+delta,confidence) for i,p in enumerate(labels)],
                    Sound(IDS['N'],duration/20-1+delta,.95)]
        return vowel_context('test',diction,[(65,duration)],[duration*.00043],[0,duration/1000],
                             set(),sounds(heard,'T',0),lambda:sounds(other or heard,anchor,shift))

    def test_only_short_explicitly_unstressed_reductions(self):
        self.assertEqual(self.classify()[0]['reason'],'weak vowel')
        for params in [dict(stress=1),dict(stress=2),dict(duration=500),dict(confidence=.46),
                       dict(anchor='P'),dict(shift=4),dict(other=('AA',)),dict(goal='IY')]:
            with self.subTest(params=params):
                self.assertFalse(self.classify(**params))

    def test_sustained_glide_requires_order_and_duration(self):
        decision=self.classify('AY',('AA','IY'),500,1)
        self.assertEqual(decision[0]['reason'],'sustained glide')
        self.assertFalse(self.classify('AY',('IY','AA'),500,1))
        self.assertFalse(self.classify('AY',('AA','IY'),350,1))
        self.assertFalse(self.classify('AY',('AA',),500,1))

    def test_stressed_substitution_stays_eligible_for_repair(self):
        wrong=self.classify('UW',('IH',),500,1)
        self.assertEqual(wrong[0]['reason'],'possible substitution')
        self.assertFalse(protected_vowels(wrong))
        self.assertFalse(self.classify('UW',('IH',),500,1,confidence=.78))
        self.assertFalse(preserves_delivery({},wrong,set()))
        self.assertTrue(preserves_delivery(wrong,{}, {0}))

    def test_protect_natural_delivery_when_another_note_improves(self):
        weak=self.classify()
        self.assertFalse(preserves_delivery(weak,{}, {1}))
        self.assertTrue(preserves_delivery(weak,weak,{1}))
        self.assertTrue(preserves_delivery(weak,{}, {0,1}))

    def test_exact_match_skips_second_listen(self):
        listen=Mock()
        d=SimpleNamespace(dictionary={'tune':('T','UW','N')},stress={'tune':(1,)})
        self.assertEqual(vowel_context('tune',d,[(60,500)],[.2],[0,.5],{0},[],listen),{})
        listen.assert_not_called()

    def test_across_word_boundary(self):
        d=SimpleNamespace(dictionary={'the':('DH','AH'),'song':('S','AO','NG')},
                          stress={'song':(1,)},unstressed={'the':(1,)})
        marks=[Sound(IDS[k],f,.9) for k,f in [('DH',1),('IH',7),('S',16),('AA',23),('NG',30)]]
        result=vowel_context('the song',d,[(62,320),(64,400)],[.14,.49],[0,.32,.72],
                             {1},marks,lambda:marks)
        self.assertEqual(result[0]['word'],'the')
        self.assertEqual(protected_vowels(result),{0})
