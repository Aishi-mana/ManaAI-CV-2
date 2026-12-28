import sys, unittest
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import IDS, Sound, lyric_names, locate_name, confirmed_name_jobs, brighten_s
from singing_phones import kana_reading, syllable_matches, resolve_spelling, repair_syllables, repeated_context
from unittest.mock import Mock, patch


class Syllables(unittest.TestCase):
    def test_melody_is_local_to_render_even_on_failure(self):
        from trained_voice import TrainedVoice
        voice = Mock()
        pipeline = voice.pipeline
        original = pipeline.get_f0
        original.return_value = (None,np.full(12,180.))
        pipeline.f0_mel_min,pipeline.f0_mel_max = 50,1200
        def check(*args):
            _,track = pipeline.get_f0()
            np.testing.assert_array_equal(track,[180]*4+[300,310,320,330]+[180]*4)
            raise RuntimeError('render failed')
        pipeline.pipeline.side_effect = check
        with self.assertRaisesRegex(RuntimeError,'render failed'):
            TrainedVoice.render(voice,np.zeros(640),12,(.33,1,False),
                                melody=np.array([300,310,320,330]))
        self.assertIs(pipeline.get_f0,original)
        np.testing.assert_array_equal(original()[1],np.full(12,180.))

    def test_other_profiles_do_not_synthesize(self):
        from singing_phones import sing_units
        review = Mock()
        review.converter.profile = {'profileId':'other'}
        with patch('singing_phones.speech_seed') as seed:
            self.assertEqual(list(sing_units(review,(1,29,19,1),np.full(40,330.),Mock())),[])
            seed.assert_not_called()

    def test_generated_without_repetition(self):
        review = Mock(shift=0)
        review.converter.sample_rate = 16000
        audio = np.random.default_rng(3).normal(0,.04,24000)
        before = [Sound(IDS[p],10+i*8,.98) for i,p in enumerate('S AA K UW P IY N AW'.split())]
        after = before.copy()
        after[4:6] = [Sound(IDS['R'],42,.94),Sound(IDS['AA'],50,.97)]
        jobs = [(before[4],before[5],(IDS['R'],IDS['AA']))]
        metrics = dict(similarity=.8,guideSimilarity=.2,score=.8,medianCents=2,offNote=0,missing=0)
        for decoded,hz,identity,accepted in [(after,330,.8,True),(before,330,.8,False),
                                            (after,420,.8,False),(after,330,.6,False)]:
            events = []
            notes = np.full(150,330.)
            review.f0.side_effect = [notes,notes,np.full(150,hz),np.full(150,hz)]
            unit = np.random.default_rng(4).normal(0,.04,17*320)
            generate = Mock(return_value=[unit])
            with patch('singing_review.score',side_effect=[metrics,dict(metrics,similarity=identity)]*2):
                result = repair_syllables(review,audio,audio,0,Mock(side_effect=[before,decoded,decoded]),
                                          lambda z:z,jobs,events,generate)
            generate.assert_called_once()
            self.assertEqual(events[0].get('generated',False),accepted)
            self.assertEqual(np.array_equal(result,audio),not accepted)
            np.testing.assert_array_equal(result[:38*320],audio[:38*320])
            np.testing.assert_array_equal(result[55*320:],audio[55*320:])

    def test_repeated_context_needs_both_flanks(self):
        audio = np.tile(np.random.default_rng(1).normal(0,.04,16000),2)
        self.assertTrue(repeated_context(audio,16000,5000,10000,21000))
        audio[26000:] = 0
        self.assertFalse(repeated_context(audio,16000,5000,10000,21000))

    def test_reuse_and_rollback(self):
        review = Mock(shift=0)
        review.converter.sample_rate = 16000
        review.f0.return_value = np.full(300,330.)
        audio = np.random.default_rng(1).normal(0,.04,48000)
        before = [Sound(IDS[p],10+i*8,.98) for i,p in
                  enumerate('S AA K UW P IY N AW S AA K UW R AA N AW'.split())]
        after = before.copy()
        after[4:6] = [Sound(s.label,s.frame-64,.98) for s in before[12:14]]
        jobs = [(before[4],before[5],(IDS['R'],IDS['AA']))]
        metrics = dict(similarity=.8,guideSimilarity=.2,score=.8,medianCents=2,offNote=0,missing=0)
        for similarity in (.8,.7):
            events = []
            with patch('singing_review.score',side_effect=[metrics,dict(metrics,similarity=similarity)]):
                result = repair_syllables(review,audio,audio,0,Mock(side_effect=[before,after]),
                                          lambda z:z,jobs,events)
            self.assertEqual(events[0]['status'],'repaired' if similarity==.8 else 'review')
            self.assertEqual(np.array_equal(result,audio),similarity!=.8)
            np.testing.assert_array_equal(result[22000:],audio[22000:])

    def test_kana(self):
        self.assertEqual(kana_reading('サクラ'),('S','AA','K','UW','R','AA'))
        self.assertEqual(kana_reading('しおり'),kana_reading('シオリ'))
        self.assertEqual(kana_reading('キョウ'),('K','Y','OW','UW'))
        self.assertEqual(kana_reading('リー'),('R','IY'))
        for word in ('光','リX','っ','カッパ','ー'):
            self.assertEqual(kana_reading(word),())

    def test_kana_substitution_requires_agreement_and_unique_location(self):
        plan = [dict(start=2,end=7,pronunciationText='my サクラ now')]
        name, = lyric_names(plan,dict(my=['M','AY'],now=['N','AW']),
                            lambda w: resolve_spelling(w,{}, {},None))
        self.assertEqual(name[-1],'kana')
        marks = [Sound(IDS[p],10+i*6,.95) for i,p in enumerate('AY S AA K UW P IY N'.split())]
        job, = syllable_matches(name,marks,2)
        self.assertEqual(job[2],(IDS['R'],IDS['AA']))
        again = [Sound(m.label,m.frame+60,m.confidence) for m in marks]
        self.assertFalse(list(syllable_matches(name,marks+again,2)))
        self.assertFalse(list(syllable_matches(name,marks[1:-1],2)))
        marks[5] = Sound(IDS['P'],40,.45)
        self.assertFalse(list(syllable_matches(name,marks,2)))


class SungNames(unittest.TestCase):
    def setUp(self):
        plan = [dict(start=8,end=12,pronunciationText='to Skara fair')]
        self.name, = lyric_names(plan,dict(to=['T','UW'],fair=['F','EH','R']),
                                 lambda word: (['S','K','AA','R','AH'],'name'))
        self.marks = [Sound(IDS[p],10+i*6,.95) for i,p in enumerate('UW SH K AA R AH F'.split())]

    def test_omitted_name(self):
        info,changes = locate_name(self.name,self.marks,8)
        self.assertEqual(info['time'],8.32)
        self.assertEqual(changes,[(self.marks[1],IDS['S'])])
        self.assertEqual(len(list(confirmed_name_jobs(changes,self.marks))),1)
        for label,conf in [('S',.99),('SH',.7)]:
            take = self.marks.copy()
            take[1] = Sound(IDS[label],16,conf)
            self.assertFalse(list(confirmed_name_jobs(changes,take)))

    def test_requires_unique_time_and_anchor(self):
        self.assertIsNone(locate_name(self.name,self.marks,1))
        self.assertIsNone(locate_name(self.name,self.marks[1:-1],8))
        again = [Sound(m.label,m.frame+60,m.confidence) for m in self.marks]
        self.assertIsNone(locate_name(self.name,self.marks+again,8))

    def test_uncertain_guide(self):
        self.marks[1] = Sound(IDS['SH'],16,.7)
        self.assertFalse(locate_name(self.name,self.marks,8)[1])

    def test_filter_keeps_surroundings_and_rejects_silence(self):
        x = np.random.default_rng(1).normal(0,.04,40000)
        y = brighten_s(x,40000,(10,16))
        np.testing.assert_array_equal(x[:8000],y[:8000])
        np.testing.assert_array_equal(x[12800:],y[12800:])
        self.assertFalse(np.array_equal(x,y))
        self.assertIsNone(brighten_s(x*0,40000,(10,16)))
