import unittest
import numpy as np
from svs_realism import repair


class RealismTests(unittest.TestCase):
    def setUp(self):
        self.notes=[[69,600]]
        t=np.arange(24000)/40000
        self.tone=np.round(.16*np.sin(2*np.pi*440*t)*32768)/32768
        self.ring=self.tone+np.round(.11*np.sin(2*np.pi*3520*t)*32768)/32768

    def test_preserved(self):
        y,changes,_,flags=repair(self.tone,40000,self.notes,[(3000,3001)])
        self.assertEqual(flags,1)
        self.assertFalse(changes)
        np.testing.assert_array_equal(y,self.tone)

    def test_attack_and_release(self):
        y,changes,_,_=repair(self.tone,40000,self.notes)
        self.assertTrue(changes)
        np.testing.assert_array_equal(y[:3000],self.tone[:3000])
        np.testing.assert_array_equal(y[-3000:],self.tone[-3000:])

    def test_silence(self):
        x=np.zeros_like(self.tone)
        self.assertEqual(repair(x,40000,self.notes)[1],[])


if __name__=='__main__':
    unittest.main()
