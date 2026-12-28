import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
import soundfile as sf

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_score import review_export
from singing_phones import IDS,Sound
from singing_identity import identity
from singing_story import history


class ExportReview(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        self.path=self.root/'song.wav'
        self.diction=SimpleNamespace(dictionary={'we':['W','IY'],'go':['G','OW']},
                                    stress={},transcribe=lambda x:[(0,'we'),(.6,'go')])
        self.clips=[np.zeros(19200)]
        self.lines=[('we go',[[62,600],[65,600]],[IDS['IY'],IDS['OW']],'warm')]
        self.report=[dict(matched=2,uncertainSyllables=[])]
        sf.write(self.path,np.full(19200,.125),16000)

    def check(self):
        return review_export(self.path,16000,self.lines,self.clips,self.report,self.diction,None)

    @patch('singing_score.recognize')
    def test_pcm_differs_from_in_memory_and_words_still_match(self,listen):
        listen.return_value=[Sound(IDS['IY'],13,.98)]
        self.assertEqual(self.check(),(['we','go'],True,1))
        self.assertAlmostEqual(float(listen.call_args.args[1].mean()),.125)
        self.assertEqual(self.report[0]['preExportMatched'],2)
        self.assertEqual(self.report[0]['matched'],1)
        self.assertEqual(self.report[0]['uncertainSyllables'],[2])

    @patch('singing_score.recognize')
    def test_final_repeated_line_and_gap(self,listen):
        self.lines*=2
        self.report.append(dict(matched=2,uncertainSyllables=[]))
        self.clips.extend([np.zeros(3840),np.zeros(19200)])
        sf.write(self.path,np.r_[np.ones(19200)*.125,np.zeros(3840),np.ones(19200)*.25],16000)
        listen.return_value=[Sound(IDS['IY'],13,.9),Sound(IDS['OW'],43,.9)]
        self.assertEqual(self.check()[1:],(False,0))
        self.assertEqual(listen.call_count,2)
        self.assertAlmostEqual(float(listen.call_args.args[1].mean()),.25)

    def test_truncated_or_wrong_rate(self):
        for size,rate in [(19200,8000),(19199,16000)]:
            sf.write(self.path,np.zeros(size),rate)
            with self.assertRaises(ValueError):
                self.check()

    def test_learning_ignores_uncertain_and_failed_exports(self):
        for i in range(4):
            folder=self.root/'exports/singing'/f'original-{i}'
            folder.mkdir(parents=True)
            text=['bright sky','soft rain','still air','cold snow'][i]
            row=dict(lyrics=text,matched=2,syllables=2,selected='gentle',
                     uncertainSyllables=[1] if i==0 else [],
                     metrics=dict(similarity=.7,guideSimilarity=.2,offNote=.01,missing=.05,medianCents=3))
            r=dict(wordsMatched=True,kind='original',exportVerified=i!=1,
                   voiceProfile=dict(profileId='mousey-trained-v2'),scoreReview=[row],
                   phraseScore=[dict(lyrics=text,notes=[[62,500],[65,500]],mood='warm')])
            (folder/'result.json').write_text(json.dumps(r))
        self.assertEqual(identity(self.root,{})['songs'],2)
        self.assertEqual(history(self.root)['warm']['songs'],2)

    @patch('singing_score.recognize')
    def test_two_views_can_confirm_absent_peak_but_never_override_conflict(self,listen):
        sf.write(self.path,np.full(48000,.125),40000)
        first=Sound(IDS['IY'],13,.98)
        second=Sound(IDS['OW'],43,.95)
        shifted=second._replace(frame=50)
        wrong=second._replace(label=IDS['IH'])
        for views,pending in [([[first],[second],[shifted]],0),
                              ([[first],[wrong],[shifted]],1),([[first,wrong]],1)]:
            listen.side_effect=views
            self.report=[dict(matched=2,uncertainSyllables=[])]
            result=review_export(self.path,40000,self.lines,[range(48000)],self.report,self.diction,None)
            self.assertEqual(result[-1],pending)
            self.assertEqual(self.report[0]['confirmedOnReplay'],[] if pending else [2])
