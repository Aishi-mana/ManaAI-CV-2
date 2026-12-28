import unittest
from singing_phones import Sound, IDS
from singing_extra_vowel import detect
import numpy as np


class ExtraVowelTests(unittest.TestCase):
    def setUp(self):
        self.dictionary={'petal':['P','EH','T','AH','L']}
        self.line=('petal',[[65,535],[64,237]],[IDS['EH'],IDS['AH']],'tender')
        self.seq=[Sound(IDS[k],t,.9) for k,t in zip(['EH','L','IH','DX','AH','L'],[10,21,25,28,31,32])]

    def detect(self,other,row=None):
        return list(detect(self.line,row or {},self.dictionary,self.seq,other))

    def test_stable_repetition(self):
        self.assertEqual(self.detect(self.seq)[0][0],0)

    def test_disagreement_and_weak_evidence(self):
        self.assertFalse(self.detect(self.seq[1:]))
        self.assertFalse(self.detect([s._replace(frame=s.frame+4) for s in self.seq]))
        self.assertFalse(self.detect([s._replace(confidence=.31) for s in self.seq]))

    def test_glide_and_protection(self):
        self.assertFalse(self.detect(self.seq,{'textureReview':{'listener':[{'syllable':1,'issue':'natural'}]}}))
        self.assertFalse(self.detect(self.seq,{'vowelContext':[{'syllable':1,'reason':'sustained glide'}]}))
        self.dictionary['petal'][1]='AY'
        self.assertFalse(self.detect(self.seq))

    def test_no_duplicate_release(self):
        self.seq.pop(1)
        self.assertFalse(self.detect(self.seq))

    def test_export_keeps_repaired_phrase(self):
        import io
        from unittest.mock import patch, Mock
        import soundfile as sf
        import singing_score as score
        fixed=io.BytesIO()
        sf.write(fixed,np.full(4000,.25),40000,format='WAV',subtype='PCM_16')
        review=(['petal'],True,0)
        rows=[{'extraVowelRepair':{'syllable':1}}]
        target=Mock()
        report=[{}]
        with patch.object(score,'review_export',return_value=review), \
             patch.object(score,'delivery_plan',return_value=[{}]), \
             patch('singing_extra_vowel.repair',return_value=(fixed,rows,review)), \
             patch.object(score,'tone_trial') as tone:
            score.export_delivery(target,40000,[{}],[self.line],[np.zeros(4000)],
                                  report,None,object(),object(),[])
        tone.assert_not_called()
        target.write_bytes.assert_called_once_with(fixed.getvalue())
        self.assertEqual(report,rows)


if __name__=='__main__':
    unittest.main()
