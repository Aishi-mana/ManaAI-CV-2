import unittest
from unittest.mock import patch
import numpy as np
from singing_learn import align

class Alignment(unittest.TestCase):
    def test_japanese_octave_attack_and_register_change(self):
        for duration,expected in ((20,69),(60,57)):
            f=np.r_[np.full(duration,220.),np.full(120-duration,440.)]
            with patch('librosa.pyin',return_value=(f,None,None)):
                notes=align(np.ones(160*120),[],None,japanese_units=['ka','ze'])
            self.assertEqual([p for p,_ in notes],[expected,69])
            self.assertEqual(sum(d for _,d in notes),1200)

    def test_two_notes_one_word(self):
        f=np.repeat([220.,330.],60)
        with patch('librosa.pyin',return_value=(f,None,None)):
            notes=align(np.ones(160*120),[(0,'hello')],{'hello':['HH','EH','L','OW']})
        self.assertEqual(notes,[[57,600],[64,600]])

    def test_unvoiced(self):
        with patch('librosa.pyin',return_value=(np.full(120,np.nan),None,None)):
            with self.assertRaises(ValueError):
                align(np.ones(160*120),[(0,'we')],{'we':['W','IY']})

    def test_stress_retry_preserves_melody(self):
        from singing_learn import stress_retry
        score=[dict(lyrics='a song',mood='warm',notes=[[60,500],[64,740]]),
               dict(lyrics='a dream',mood='warm',notes=[[65,600],[63,640]])]
        with patch('singing_composer.syllables',return_value=[False,True]):
            retry=stress_retry(score,None)
            self.assertEqual([n for r in retry for n,_ in r['notes']],[60,64,65,63])
            self.assertLess(retry[0]['notes'][0][1],500)
            self.assertEqual(score[0]['notes'][0][1],500)
            score[1]['notes'][1][1]=1300
            self.assertIsNone(stress_retry(score,None))
