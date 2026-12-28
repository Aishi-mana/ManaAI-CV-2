"""Regression tests for the optional job-time listener pass."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import numpy as np
import soundfile as sf

from singing_preferences import preferences,score_pass,cover_pass,sustained
from singing_score import export_delivery
from svs_listener_transfer import read_score
from svs_listener import ROOT


class PipelineTests(unittest.TestCase):
    def test_missing_feedback_is_noop(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            self.assertFalse(preferences(root,{'listening':{'original-7':[{}]}}))
            x=np.zeros(40000)
            self.assertIs(cover_pass(root,None,x,40000)[0],x)
            self.assertFalse(list(sustained(x)))

    def test_live_feedback_supersedes_import(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            file=root/'data/custom-voice/mousey-v2-rvc-trial-v1/listener-texture-v1.json'
            file.parent.mkdir(parents=True)
            file.write_text(json.dumps(dict(version=1,examples=[
                dict(label=k,features=[0]*5) for k in ['natural','robotic']])))
            self.assertEqual(len(preferences(root,None)),2)
            with patch('singing_preferences.read_score',return_value=(np.zeros(20000),[([(64,500)],np.array([0,20000]))])),patch('singing_preferences.signature',return_value=np.ones(5)):
                live=preferences(root,{'listening':{'original-1':[dict(at=.2,issue='robotic')]}})
                np.testing.assert_array_equal(dict(live)['robotic'],np.ones(5))

    def test_protect_and_transfer(self):
        x,sections=read_score(ROOT/'work/practice-e2e/composition')
        notes,edges=sections[0]
        parts=[x[:edges[-1]]]
        lines=[('test',notes,[],'warm')]
        examples=preferences(ROOT,{})
        with patch('singing_preferences.identity',return_value=True):
            _,edits=score_pass(parts,lines,[{}],examples,None,None)
            self.assertTrue(edits)
            marked=dict(textureReview=dict(listener=[dict(syllable=3,issue='natural')]))
            result,_=score_pass(parts,lines,[marked],examples,None,None)
            np.testing.assert_array_equal(result[0][edges[2]:edges[3]],parts[0][edges[2]:edges[3]])

    def test_imperfect_original_can_keep_identical_words(self):
        with tempfile.TemporaryDirectory() as tmp:
            x=np.zeros(20000)
            line=dict(lyrics='we',notes=[(64,500)],mood='warm')
            path=Path(tmp)/'out.wav'
            for transcript,accepted in [(['weigh'],True),(['away'],False)]:
                rows=[dict(matched=1,uncertainSyllables=[])]
                with patch('singing_score.review_export',side_effect=[(['weigh'],False,0),(transcript,False,0)]),patch('singing_preferences.score_pass',return_value=([x+.1],{0:[{}]})):
                    export_delivery(path,40000,[line],[line],[x],rows,None,None,True,True,[True])
                self.assertEqual('listenerTransfer' in rows[0],accepted)

    def test_cover_rollback(self):
        x=np.ones(40000,dtype=np.float32)*.1
        with patch('singing_preferences.preferences',return_value=[True]),patch('singing_preferences.sustained',return_value=[(0,20000,64)]),patch('singing_preferences.adjust',return_value=(x[:20000]*.8,[{}])),patch('singing_preferences.identity',return_value=True),patch('singing_review.Encoder'),patch('singing_quality.Diction') as mock:
            mock.return_value.transcribe.side_effect=[[(0,'me')],[(0,'you')]]
            result,events=cover_pass(ROOT,None,x,40000)
            self.assertFalse(events)
            np.testing.assert_array_equal(x,result)

    def test_final_verification_rollback(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'out.wav'
            x=np.zeros(20000)
            row=dict(matched=1,uncertainSyllables=[])
            line=dict(lyrics='we',notes=[(64,500)],mood='warm')
            with patch('singing_score.review_export',side_effect=[([],True,0),([],False,1)]),patch('singing_score.delivery_plan',return_value=[{}]),patch('singing_score.tone_trial',return_value=(x,None)),patch('singing_preferences.score_pass',return_value=([x+.1],{0:[{}]})):
                export_delivery(path,40000,[line],[line],[x],[row],None,None,True,True,[True])
            np.testing.assert_array_equal(sf.read(path)[0],x)


if __name__=='__main__':
    unittest.main()
