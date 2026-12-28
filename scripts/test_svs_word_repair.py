"""Offline safety checks for score-aligned repairs."""
import unittest
import numpy as np
from svs_word_repair import spans, patch, distance, layout, improves


class WordRepairTests(unittest.TestCase):
    def test_errors(self):
        self.assertEqual(spans('one two three'.split(),'one tree'.split()),[(1,3)])
        self.assertEqual(spans(['one'],['extra','one']),[(0,1)])
        self.assertEqual(spans(['one'],['one','extra']),[(0,1)])
        self.assertEqual(spans(['one','two','one'],['one','two','won']),[(2,3)])
        self.assertEqual(spans(['one'],['one']),[])
        self.assertEqual(distance(['a','b'],['a','x','b']),1)

    def test_no_new_mistakes(self):
        target='one two three four'.split()
        previous='one who tree four'.split()
        self.assertTrue(improves(target,previous,'one two tree four'.split()))
        self.assertFalse(improves(target,previous,'one two three floor'.split()))
        self.assertFalse(improves(target,previous,previous))

    def test_disagreement(self):
        from svs_disagreement import resolve
        words=['a','b','c']
        x=np.round(np.sin(np.arange(24000)*.1)*3000)/32768
        def run(fail=False,sim=.7):
            def listen(y,pad):
                return ['wrong'] if fail and pad==5600 else words
            return resolve(x,40000,[(words,np.arange(4)*8000)],0,words,words,
                           ['a','wrong','c'],listen,lambda y:sim,spans)
        y,changes=run()
        self.assertEqual(changes[0]['words'],['b'])
        np.testing.assert_array_equal(x[:8000],y[:8000])
        np.testing.assert_array_equal(x[16000:],y[16000:])
        self.assertFalse(np.array_equal(x,y))
        self.assertFalse(run(True)[1])
        self.assertFalse(run(sim=.5)[1])

    def test_patch_is_bounded(self):
        rng=np.random.default_rng(7)
        x=np.round(rng.normal(0,.1,50000)*32768)/32768
        y=patch(x,x[::-1],10000,18000)
        np.testing.assert_array_equal(x[:10001],y[:10001])
        np.testing.assert_array_equal(x[17999:],y[17999:])
        self.assertFalse(np.array_equal(x,y))
        with self.assertRaises(ValueError):
            patch(x,np.zeros_like(x),10000,18000)

    def test_score_alignment(self):
        line=dict(lyrics="Open, eyes",notes=[[62,400],[64,400],[65,600]],mood="warm")
        words,edges=layout(line,{'open':('OW','P','AH','N'),'eyes':('AY','Z')})
        self.assertEqual(words,['open','eyes'])
        self.assertEqual(list(edges),[0,32000,56000])
        with self.assertRaises(ValueError):
            layout(line,{})


if __name__=='__main__':
    unittest.main()
