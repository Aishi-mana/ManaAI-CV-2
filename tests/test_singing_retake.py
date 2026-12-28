import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_score import arrange,clearer_take,vowel_hits
from singing_phones import IDS,Sound,RATE


class RetakeTests(unittest.TestCase):
    def test_vowel_formation_keeps_cluster_and_note_centers(self):
        from singing_score import articulation_knots
        marks=[Sound(IDS[p],f,.92) for p,f in [('EY',10),('N',13),('D',15),('AA',21)]]
        source=[0,.14,.255,.365,.48,.6]
        dest=[0,.1,.38,.65,.94,1.1]
        a,b,changed=articulation_knots(source,dest,marks,[[64,550],[64,550]],
                                      [.24,.79],'tender',{0,1})
        self.assertEqual(changed,[1,2])
        self.assertTrue(np.all(np.diff(a)>0) and np.all(np.diff(b)>0))
        np.testing.assert_allclose(np.interp([.2,.42],a,b),[.24,.79])
        self.assertLess(a[4],.26)
        self.assertGreater(b[3],(.24+b[4])*.5)
        self.assertEqual((a[-1],b[-1]),(.6,1.1))

    def test_formation_skips_uncertain_and_short_notes(self):
        marks=[Sound(IDS['EY'],10,.32),Sound(IDS['AA'],30,.95)]
        self.assertIsNone(arrange(np.zeros(RATE),marks,[[64,700],[65,240]],'warm',articulate={0,1}))

    def test_require_new_evidence_without_losing_old_hits(self):
        m=dict(similarity=.63,score=.62,medianCents=2,offNote=.01,missing=.02)
        self.assertTrue(clearer_take(m,m,{0},{0,1}))
        self.assertFalse(clearer_take(m,m,{0},{1,2}))
        self.assertFalse(clearer_take(m,m,{0},{0}))
        for field,value in dict(similarity=.60,score=.57,medianCents=10,offNote=.1,missing=.1).items():
            self.assertFalse(clearer_take(m,{**m,field:value},{0},{0,1}),field)

    def test_weak_or_mistimed_vowels_are_uncertain(self):
        v=IDS['AE']
        sounds=[Sound(v,10,.9),Sound(v,25,.34),Sound(v,44,.95)]
        self.assertEqual(vowel_hits(sounds,[v,v],[.2,.6],[0,.4,.8]),{0})

    def test_retime_only_target_keep_duration_pitch_and_beats(self):
        seed=np.zeros(RATE)
        marks=[Sound(IDS['AE'],i,.9) for i in (10,30)]
        args=seed,marks,[[60,400],[62,400]],'warm'
        with patch('singing_score.fit_time',return_value=seed) as fit:
            original=arrange(*args)
            retry=arrange(*args,emphasize={1})
        first,second=[call.args[2] for call in fit.call_args_list]
        self.assertEqual(first[:3],second[:3])
        self.assertEqual(first[-1],second[-1])
        self.assertLess(second[3],first[3])
        self.assertGreater(second[4],first[4])
        for a,b in zip(original,retry):
            np.testing.assert_array_equal(a,b)

    def test_long_holds_ease_overstretch(self):
        marks=[Sound(IDS['AE'],i,.9) for i in (10,30)]
        args=np.zeros(RATE),marks,[[60,750],[62,750]],'bright'
        with patch('singing_score.fit_time',return_value=args[0]) as fit:
            arrange(*args)
            arrange(*args,emphasize={0})
        first,second=[call.args[2] for call in fit.call_args_list]
        self.assertGreater(second[1],first[1])
        self.assertLess(second[2],first[2])
        self.assertEqual(first[3:],second[3:])

    @patch('singing_score.review_export',return_value=([],True,0))
    def test_render_keeps_only_verified_improvement(self,review_export):
        import hashlib,tempfile
        from unittest.mock import MagicMock
        from singing_score import render_score
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            ref=root/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json'
            ref.parent.mkdir(parents=True)
            ref.write_bytes(b'{"model":"test","refs":[]}')
            modules={name:MagicMock() for name in ('torch','transformers','trained_voice','singing_review',
                                                    'singing_quality','librosa','soundfile')}
            review=modules['singing_review']
            review.PIN=hashlib.sha256(ref.read_bytes()).hexdigest()
            review.score.return_value=dict(similarity=.65,score=.64,medianCents=2,offNote=.01,missing=.01)
            review.qualified.return_value=True
            modules['librosa'].resample.side_effect=lambda x,**kw:x
            diction=modules['singing_quality'].Diction.return_value
            diction.dictionary={'we':['W','IY'],'go':['G','OW']}
            voice=modules['trained_voice'].TrainedVoice.return_value
            voice.profile={'modelSha256':'test'}
            voice.sample_rate=RATE
            voice.pipeline.get_f0.return_value=(None,np.full(120,220))
            audio=np.sin(np.arange(int(RATE*1.2))*.1)
            voice.render.side_effect=lambda *a,**kw:audio.copy()
            job=dict(data_root=tmp,output=tmp,phraseScore=[dict(lyrics='we go',notes=[[60,600],[62,600]])])
            marks=[Sound(IDS['IY'],13,.95),Sound(IDS['OW'],43,.95)]
            words=[(0,'we'),(1,'go')]
            for transcript,accepted in [(words,True),([(0,'wrong')],False)]:
                diction.transcribe.side_effect=[transcript,words]
                with patch.dict(sys.modules,modules),patch('singing_score._speak',return_value=audio),patch(
                     'singing_score.recognize',side_effect=[marks,marks[:1],marks[:1],marks]):
                    row=render_score(job)['scoreReview'][0]
                self.assertEqual(row['retakeAccepted'],accepted)
                self.assertEqual(row['uncertainSyllables'],[] if accepted else [2])

            # A repeated line may borrow only from identical notes and delivery.
            line=job['phraseScore'][0]
            for mood,transcript,expected in [('warm',words,1),('bright',words,None),
                                             ('warm',[(0,'wrong')],None)]:
                job['phraseScore']=[line,dict(line,mood=mood)]
                diction.transcribe.side_effect=([transcript] if mood=='warm' else [])+[words*2]
                with patch.dict(sys.modules,modules),patch('singing_score._speak',return_value=audio),patch(
                     'singing_score.recognize',side_effect=[marks,marks,marks,marks,marks[:1],marks[:1],marks[:1]]):
                    row=render_score(job)['scoreReview'][1]
                self.assertEqual(row['reusedLine'],expected)
                self.assertFalse(row['retakeAccepted'])
                self.assertEqual(row['matched'],2 if expected else 1)

            # A short unstressed syllable alone should not trigger another render.
            diction.dictionary={'the':['DH','AH'],'song':['S','AO','NG']}
            diction.stress={'song':(1,)}
            diction.unstressed={'the':(1,)}
            diction.transcribe.side_effect=[[(0,'the'),(1,'song')]]
            job['phraseScore']=[dict(lyrics='the song',notes=[[60,320],[62,880]])]
            heard=[Sound(IDS[k],f,.95) for k,f in [('DH',2),('IH',7),('S',16),('AA',35),('NG',50)]]
            shifted=[m._replace(frame=m.frame+7) for m in heard]
            voice.render.reset_mock()
            with patch.dict(sys.modules,modules),patch('singing_score._speak',return_value=audio),patch(
                 'singing_score.recognize',side_effect=[heard,heard,heard,shifted]):
                row=render_score(job)['scoreReview'][0]
            self.assertEqual(row['matched'],1)
            self.assertEqual(row['vowelContext'][0]['reason'],'weak vowel')
            self.assertEqual(row['uncertainSyllables'],[])
            self.assertFalse(row['vowelRetry'])
            self.assertEqual(voice.render.call_count,2)

            # The independent repair must improve the target and preserve the words.
            diction.dictionary={'we':['W','IY'],'go':['G','OW']}
            diction.stress={'we':(1,),'go':(1,)}
            job['phraseScore']=[line]
            for confidence,transcript,accepted in [(.95,words,True),(.5,words,False),(.95,[(0,'wrong')],False)]:
                candidate=[marks[0],marks[1]._replace(confidence=confidence)]
                diction.transcribe.side_effect=([transcript]*3 if confidence>=.75 else [])+[words]
                if accepted:
                    diction.transcribe.side_effect=[words,words]
                with patch.dict(sys.modules,modules),patch('singing_score._speak',return_value=audio),patch(
                     'singing_score.recognize',side_effect=[marks,marks[:1],marks[:1],marks[:1],candidate,candidate]+[candidate]*3),patch(
                     'singing_score.independent_seed',return_value=(1,audio)),patch(
                     'singing_phones.aligned_splice',return_value=audio.copy()):
                    row=render_score(job)['scoreReview'][0]
                self.assertEqual(row['independentVowel']['accepted'],accepted)
                self.assertEqual(row['matched'],2 if accepted else 1)
                self.assertEqual(row['uncertainSyllables'],[] if accepted else [2])

            # A stronger later performance can repair an earlier identical line.
            for mood,transcript,expected in [('warm',words,True),('warm',[(0,'wrong')],False),
                                             ('bright',words,False)]:
                job['phraseScore']=[line,dict(line,mood=mood)]
                diction.transcribe.side_effect=([transcript] if mood=='warm' else [])+[words*2]
                sequence=[marks,marks[:1],marks[:1],marks[:1],marks,marks,marks,marks]
                with patch.dict(sys.modules,modules),patch('singing_score._speak',return_value=audio),patch(
                     'singing_score.recognize',side_effect=sequence),patch(
                     'singing_phones.aligned_splice',return_value=audio.copy()):
                    rows=render_score(job)['scoreReview']
                self.assertEqual('repeatRepair' in rows[0],expected)
                self.assertEqual(rows[0]['matched'],2 if expected else 1)
                self.assertEqual(rows[1]['matched'],2)
                if expected:
                    self.assertEqual(rows[0]['repeatRepair']['sourceLine'],2)
                    self.assertEqual(rows[0]['repeatRepair']['syllable'],2)
