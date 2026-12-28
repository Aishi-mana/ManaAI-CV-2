import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import singing_phones as p
from singing_listener import tone_profile


class LyricGeneration(unittest.TestCase):
    def test_generated_vowel_keeps_edges_and_tracks_local_level(self):
        sr=40000
        time=np.arange(sr)/sr
        current=((.05+.2*time)*np.sin(2*np.pi*250*time)).astype('float32')
        unit=(.3*np.sin(2*np.pi*250*time[:sr//2]+.6)).astype('float32')
        before=current.copy()
        trials=list(p.nucleus_joins(current,unit,4000,sr,13,9,16))
        self.assertEqual([span for _,span in trials],[(9,16),(10,16)])
        trial,(a,b)=trials[0]
        start,end=4000+a*800,4000+b*800
        np.testing.assert_array_equal(current,before)
        np.testing.assert_array_equal(trial[:start+1],before[:start+1])
        np.testing.assert_array_equal(trial[end-1:],before[end-1:])
        self.assertFalse(np.array_equal(trial,current))
        self.assertAlmostEqual(np.std(trial[start:end])/np.std(current[start:end]),1,delta=.08)

    def test_blend_does_not_bridge_dropouts_or_short_vowels(self):
        for unit in (np.zeros(8000),np.full(8000,np.nan)):
            self.assertFalse(list(p.nucleus_joins(self.audio,unit,0,16000,13,8,19)))
        self.assertFalse(list(p.nucleus_joins(self.audio,self.audio[:8000],0,16000,13,11,15)))

    def setUp(self):
        self.audio=np.random.default_rng(40).normal(0,.05,16000).astype('float32')
        self.marks=[p.Sound(p.IDS[k],t,.98) for k,t in zip(('Z','L','IY','D','HH'),(5,12,20,29,37))]
        self.rows=[(.44,'laid')]
        self.dictionary={'laid':('L','EY','D')}
        self.plan=[dict(start=0,end=1,mood='tender',pronunciationText='is laid out')]
        self.event=dict(start=.32,end=.48,heard='IY',target='EY',status='review',vowelEvidence='shared delivery')
        self.review=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000))

    def job(self):
        return p.lyric_syllable(self.event,self.marks,0,self.rows,self.dictionary,self.plan)

    def test_only_unique_written_and_anchored_syllables(self):
        word,i,goal,span=self.job()
        self.assertEqual((word,i,goal),('laid',1,tuple(p.IDS[k] for k in ('L','EY','D'))))
        self.assertTrue(span[0]<12<29<span[1])
        self.plan[0]['pronunciationText']='laid laid'
        self.assertIsNone(self.job())
        self.plan[0]['pronunciationText']='laid'
        self.dictionary['laid(2)']=()
        self.assertIsNone(self.job())
        del self.dictionary['laid(2)']
        self.event['vowelEvidence']='uncertain vowel'
        self.assertIsNone(self.job())

    def test_failed_generation_preserves_audio_and_pending_review(self):
        with patch.object(p,'generated_syllable',return_value=None) as generate:
            result=p.audition_lyrics(self.review,self.audio,self.audio,0,self.rows,self.dictionary,
                                    self.plan,[self.event],lambda _:self.marks,lambda x:x)
        generate.assert_called_once()
        self.assertIs(result,self.audio)
        self.assertFalse(self.event['lyricTrial']['accepted'])
        self.assertEqual(self.event['status'],'review')

    def test_style_only_uses_negative_example_and_never_creates_a_missing_sound(self):
        cue=dict(start=.32,end=.48,word='laid')
        def request():
            return p.style_request(self.audio,0,[cue],self.dictionary,self.plan)
        self.assertIsNone(request())
        example=dict(vote='more',tone=tone_profile(self.audio[5120:7680]),sameGesture=True)
        self.plan[0]['listener']=[example]
        self.assertIsNone(request())
        example['vote']='less'
        req=request()
        self.assertIsNotNone(req)
        self.marks[2]=p.Sound(p.IDS['EY'],20,.99)
        events=[]
        with patch.object(p,'generated_syllable',return_value=None):
            p.audition_lyrics(self.review,self.audio,self.audio,0,self.rows,self.dictionary,
                              self.plan,events,lambda _:self.marks,lambda x:x,req)
        self.assertEqual(events[0]['status'],'kept')

    def test_accepted_generation_records_whole_span_and_protects_neighbors(self):
        trial=self.audio.copy()
        _,_,_,(a,b)=self.job()
        with patch.object(p,'generated_syllable',return_value=trial):
            result=p.audition_lyrics(self.review,self.audio,self.audio,0,self.rows,self.dictionary,
                                    self.plan,[self.event],lambda _:self.marks,lambda x:x)
        self.assertIs(result,trial)
        self.assertEqual(self.event['status'],'repaired')
        self.assertEqual((self.event['start'],self.event['end']),(a/50,b/50))
        self.assertEqual(self.event['lyricTrial']['phones'],['L','EY','D'])
