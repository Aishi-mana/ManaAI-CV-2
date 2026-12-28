import unittest
from types import SimpleNamespace
import numpy as np
from singing_score import vowel_context,protected_vowels
from singing_phones import IDS,Sound
from singing_vowel_refine import blends,variations

class SungVowelTests(unittest.TestCase):
    def test_article_requires_two_views_and_vowel_onset(self):
        dictionary={'the':['DH','AH'],'end':['EH','N','D'],'bend':['B','EH','N','D']}
        d=SimpleNamespace(dictionary=dictionary,stress={})
        seq=[Sound(IDS[k],f,.94) for k,f in [('DH',1),('IY',5),('EH',20)]]
        def decide(text,other):
            return protected_vowels(vowel_context(text,d,[(64,240),(65,400)],[.103,.412],[0,.24,.64],{1},seq,lambda:other))
        self.assertEqual(decide('the end',seq),{0})
        self.assertFalse(decide('the end',seq[:-1]))
        self.assertFalse(decide('the end',[seq[0],seq[1]._replace(confidence=.4),seq[2]]))
        self.assertFalse(decide('the bend',seq))

    def test_nucleus_keeps_edges(self):
        t=np.arange(16000)/40000
        x=np.rint(.3*np.sin(2*np.pi*350*t)*32768)/32768
        for options in (blends(x,40000,.2,[x[1200:-1200]]),variations(x,40000,.2)):
            _,y=next(options)
            self.assertEqual(len(x),len(y))
            np.testing.assert_array_equal(x[:2000],y[:2000])
            np.testing.assert_array_equal(x[-2000:],y[-2000:])

if __name__=='__main__':unittest.main()
