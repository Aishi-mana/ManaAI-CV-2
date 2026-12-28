from pathlib import Path
import sys, unittest
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_quality import (spans, clean_backing, disagreement, better, corroborated,
                             describe, drift, alternate, rms)

def metrics(sim=.65,guide=.32):
    return dict(similarity=sim,guideSimilarity=guide,score=sim-.03,
                offNote=.02,missing=.01,medianCents=3)

class FullSongTests(unittest.TestCase):
    def test_near_silence_keeps_connected_tails_and_quiet_note(self):
        from singing_quality import reliable_pitch,vocal_context
        levels=np.full(800,.0001)
        levels[200:340]=.07
        pitch=np.zeros(800)
        pitch[200:350]=300
        pitch[360:380]=240
        pitch[600:609]=450
        levels[400:410]=.002
        pitch[400:410]=220
        source=np.repeat(levels,160)*np.tile([1.,-1.],64000)
        filtered=reliable_pitch(source,pitch)
        np.testing.assert_array_equal(filtered[:600],pitch[:600])
        self.assertFalse(filtered[600:].any())
        self.assertEqual(pitch[600],450)
        self.assertEqual(vocal_context(source,filtered),slice(175*160,435*160))

    def test_retry_excludes_only_affected_phrases_including_breath(self):
        from singing_quality import retry_passages
        parts=[dict(start=0,end=8),dict(start=8,end=16),dict(start=16,end=24,breathAt=15.5),
               dict(start=24,end=32)]
        checks=[dict(start=0,end=8,accepted=True),dict(start=8,end=16,accepted=False)]
        self.assertEqual(retry_passages(parts,checks),[0,3])

    def test_final_pass_detects_a_lost_note_outside_the_preview(self):
        from singing_quality import verify_phrasing
        from types import SimpleNamespace
        x=.1*np.sin(np.arange(24*16000)*2*np.pi*300/16000)
        y=x.copy()
        y[9*16000:10*16000]=0
        review=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
            refs=np.array([[.75,0]]),encoder=lambda audio:np.array([1.,0.]),
            f0=lambda audio:np.where(audio.reshape(-1,160).std(axis=1)>.001,300.,0.))
        scan=dict(windows=[dict(start=i,end=i+8,status='ok') for i in (0,8,16)])
        self.assertFalse(verify_phrasing(review,x,x,y,scan,[]))
        self.assertEqual([r['start'] for r in scan['phrasingChecks']],[8])
        self.assertAlmostEqual(scan['phrasingChecks'][0]['after']['missing'],.125)

    def test_audit_counts_unscorable_notes_and_excludes_sparse_windows(self):
        from audit_singing import summarize
        rows=[dict(status='unscored',guideFrames=150,matched=0,offFrames=0,uncertainFrames=4),
              dict(status='sparse',guideFrames=12,uncertainFrames=0),
              dict(status='ok',guideFrames=50,matched=50,offFrames=1,uncertainFrames=0)]
        result=summarize(rows)
        self.assertEqual(result['missingPct'],75)
        self.assertEqual(result['offNotePct'],2)
        self.assertEqual(result['unscored'],1)

    def test_tails_and_windows_cover_every_sample(self):
        for n in [1,19,80,81,150,160,170,320,36001]:
            ranges=list(spans(n,10))
            self.assertEqual(ranges[0][0],0)
            self.assertEqual(ranges[-1][1],n)
            self.assertEqual(sum(b-a for a,b in ranges),n)
            self.assertTrue(all(a[1]==b[0] for a,b in zip(ranges,ranges[1:])))

    def test_only_dirty_channel_and_span_changes(self):
        rng=np.random.default_rng(17)
        sr=16000
        guide=rng.normal(0,.08,(2,sr*16)).astype('float32')
        music=rng.normal(0,.06,guide.shape).astype('float32')
        dirty=music.copy()
        dirty[1,:sr*8]+=.4*guide[1,:sr*8]
        clean,events=clean_backing(guide,dirty,sr)
        self.assertEqual(len(events),1)
        self.assertTrue(events[0]['repaired'])
        self.assertTrue(np.array_equal(clean[0],music[0]))
        self.assertTrue(np.array_equal(clean[:,sr*8:],music[:,sr*8:]))
        self.assertLess(rms(clean-music),.2*rms(dirty-music))
        self.assertFalse(clean_backing(guide,music,sr)[1])

    def test_silence_and_shared_single_note_are_untouched(self):
        tone=np.sin(np.arange(32000)*2*np.pi*400/16000)[None,:]*.1
        for guide in [tone,tone*0]:
            result,_=clean_backing(guide,tone,16000)
            np.testing.assert_array_equal(result,tone)

    def test_homophones_are_not_errors(self):
        dictionary={'two':['T','UW'],'too':['T','UW']}
        self.assertEqual(disagreement(['one','two','three'],['one','too','three'],dictionary),0)
        self.assertIsNone(disagreement(['hey','hey','hey'],[],dictionary))

    def test_context_ambiguity_blocks_diction_only_edits(self):
        a='we are dancing here'.split()
        self.assertTrue(corroborated(a,a,'we are here'.split(),{}))
        self.assertFalse(corroborated(a,a,a[:-1],{}))
        self.assertFalse(corroborated(a,'new words for this'.split(),[],{}))

    def test_new_take_must_improve_without_costing_words_or_pitch(self):
        self.assertTrue(drift(metrics(.42,.83)))
        self.assertTrue(better(metrics(.42,.83),metrics(),.31,.28))
        self.assertFalse(better(metrics(.42,.83),metrics(),.10,.30))
        self.assertFalse(better(metrics(),metrics(),.25,.24))
        self.assertTrue(better(metrics(),metrics(),.30,.05))
        self.assertFalse(better(metrics(),dict(metrics(),medianCents=15),.30,.05))
        self.assertFalse(better(metrics(),metrics(.4),.30,.05))

    def test_fades_and_preserves_length(self):
        from types import SimpleNamespace
        c=SimpleNamespace(sample_rate=16000,settings=lambda n:None,
                          render=lambda x,s,p:-x)
        x=np.ones(16000*10,dtype='float32')*.1
        y=alternate(SimpleNamespace(converter=c,shift=0),x,x[16000:-16000],16000,9*16000,'clear',[])
        self.assertEqual(len(y),8*16000)
        self.assertEqual(y[0],x[0])
        self.assertEqual(y[-1],x[-1])
        self.assertLess(y[5000],0)

    def test_no_false_full_check_claim(self):
        self.assertIn('unavailable',describe(dict(unavailable=True)))
        self.assertIn('English word comparisons: 0',describe(dict(windows=[],repairs=0)))


    def test_local_diction_only_repair_requires_confirmed_improvement(self):
        from types import SimpleNamespace
        from unittest.mock import patch
        from singing_quality import inspect_song
        def timed(text):
            return [(i+.5,w) for i,w in enumerate(text.split())]
        target=timed('where the silver river bends')
        missed=timed('where the river bends')
        bad=timed('other sounds altogether')
        guide=np.ones(8*16000,dtype='float32')*.1
        vocal=guide.copy()
        mock=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000,root=None),refs=None,
            encoder=lambda x:1.,f0=lambda x:np.ones(800)*220,shift=0)
        for replacement,expected in [(target,1),(bad,0)]:
            with patch('singing_quality.Diction') as recognizer,patch('singing_quality.score',return_value=metrics()),patch('singing_quality.alternate',return_value=guide*.7):
                recognizer.return_value.dictionary={}
                recognizer.return_value.transcribe.side_effect=[target,missed,target,missed,replacement,replacement]
                out,result=inspect_song(mock,guide,vocal,{})
                self.assertEqual(result['repairs'],expected)
                self.assertEqual(np.array_equal(vocal,out),not expected)
