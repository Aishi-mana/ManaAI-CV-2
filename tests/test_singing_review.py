import unittest,sys,tempfile
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from singing_review import score,choose,remember,history,windows,summary,acceptable
from trained_voice import TrainedVoice

def sample(value):
    return dict(similarity=value,guideSimilarity=.20,offNote=.02,missing=.03,medianCents=10,score=value-.03)

class ReviewTests(unittest.TestCase):
    def test_practice_adds_a_nonoverlapping_passage_for_the_focus(self):
        from singing_review import practice_passage,RATE
        guide=.1*np.sin(np.arange(15*RATE)*2*np.pi*300/RATE)
        guide[5*RATE:10*RATE]*=.5
        def pitch(x):
            if x.std()<.05:
                return np.tile(np.repeat([300.,360.],25),10)
            return np.tile(np.repeat([0.,330.],25),10)
        parts=[(0,5*RATE)]
        for metric,start in [('offNote',5),('missing',10),('similarity',5)]:
            a,b,_=practice_passage(guide,parts,metric,pitch)
            self.assertEqual((a,b),(start*RATE,(start+5)*RATE))
        self.assertIsNone(practice_passage(guide[:5*RATE],parts,'missing',pitch))
        self.assertIsNone(practice_passage(guide*0,parts,'similarity',pitch))

    def test_practice_uses_last_accepted_measurements_and_voiced_duration(self):
        from singing_review import practice_review
        report=dict(bucket='0/6',beforePhrasing=sample(.6))
        rows=[dict(start=i,status='ok',guideFrames=100,before=sample(.6)) for i in range(3)]
        rows[0].update(status='repaired',after=sample(.7),guideFrames=200)
        rows.append(dict(start=4,status='sparse',guideFrames=100,before=sample(.1)))
        scan=dict(windows=rows,phrasingChecks=[dict(start=1,accepted=True,after=sample(.8))])
        result=practice_review(report,scan)
        self.assertEqual(result['windows'],3)
        self.assertAlmostEqual(result['similarity'],.7)
        rows[1]['before']=None
        scan['phrasingChecks'][0]['accepted']=False
        self.assertIsNone(practice_review(report,scan))

    def test_recurring_weakness_can_break_close_ties_but_not_override_favorites(self):
        from singing_review import practice_focus
        rows=[dict(bucket='0/6',windows=5,similarity=.68,offNote=x,missing=.03)
              for x in [.12,.11,.04,.2,.19,.15]]
        saved=[dict(bucket='0/6',practice=rows)]
        self.assertIsNone(practice_focus(saved,'12/6'))
        focus=practice_focus(saved,'0/6')
        self.assertEqual((focus['metric'],focus['trend']),('offNote','improving'))
        previews=dict(original=dict(sample(.7),offNote=.12),steady=dict(sample(.699),offNote=.08))
        self.assertEqual(choose(previews,None),'original')
        self.assertEqual(choose(previews,None,False,focus),'steady')
        note=summary(dict(status='checked',previews=previews,selected='steady',practice=focus,
                          final=previews['steady'],practiceReview=dict(offNote=.08)))
        self.assertIn('8.0% this cover, 11.0% recent median',note)
        self.assertEqual(choose(previews,'original',True,focus),'original')
        previews['steady']['similarity']=.5
        self.assertEqual(choose(previews,None,False,focus),'original')
        rows[0]['offNote']=.03
        self.assertIsNone(practice_focus(saved,'0/6'))
        for row in rows[:3]:
            row['missing']=.15
        self.assertEqual(practice_focus(saved,'0/6')['metric'],'missing')
        rows[0]['windows']=1
        rows[1]['similarity']=float('nan')
        del rows[3:]
        self.assertIsNone(practice_focus(saved,'0/6'))

    def test_rejected_song_contrast_retains_previous_lyric_delivery(self):
        from types import SimpleNamespace
        from unittest.mock import patch
        converter=TrainedVoice.__new__(TrainedVoice)
        converter.profile={}
        converter.sample_rate=16000
        converter.delivery=[dict(start=i,end=i+1,mood='hopeful',gesture='hold',
                                 arc=dict(section=name,intensity=n))
                            for i,(name,n) in enumerate([('verse',2),('chorus',5),('outro',1)])]
        take=.1*np.sin(np.arange(48000)*2*np.pi*300/16000)
        calls=[]
        def check(audio):
            calls.append(audio)
            return sample(.55 if len(calls)==3 else .65)
        review=SimpleNamespace(report={'previews':{}},path=None,bucket='0/5',check=check)
        with patch('singing_review.expression',return_value=(take,dict(applied=False))):
            with patch('singing_phrasing.perform',side_effect=lambda r,g,x,p:(x,p)):
                final=converter.finish_review(review,take,take,'original')
        self.assertTrue(review.report['songDynamicsRejected'])
        self.assertIs(final,calls[1])
        self.assertNotIn('songDynamics',review.report)

    def test_song_contrast_respects_a_quiet_return_and_existing_dynamics(self):
        from singing_review import song_dynamics
        sr=16000
        x=.1*np.sin(np.arange(sr*5)*2*np.pi*300/sr)
        for ending in (5,1):
            plan=[dict(start=i,end=i+1,arc=dict(section=section,intensity=n))
                  for i,(section,n) in enumerate(zip(['verse','chorus','verse','build','chorus'],
                                                    [2,4,2,3,ending]))]
            y,cues=song_dynamics(x,sr,plan)
            level=y.reshape(5,sr).std(axis=1)
            self.assertGreater(level[1],level[0])
            self.assertGreater((level[4]-level[1])*(ending-3),0)
            np.testing.assert_array_equal(x[3*sr:4*sr],y[3*sr:4*sr])
            self.assertTrue(all(abs(c['changeDb'])<=1.35 for c in cues))
            expressive=x*np.repeat(10**(np.array([-3,3,-3,0,3*(ending-3)])/20),sr)
            self.assertIs(song_dynamics(expressive,sr,plan)[0],expressive)
            self.assertIs(song_dynamics(x,sr,plan[:2])[0],x)
            self.assertEqual(song_dynamics(x*0,sr,plan)[1],[])

    def test_song_contrast_preserves_headroom_and_boundaries(self):
        from singing_review import song_dynamics
        sr=16000
        x=.1*np.sin(np.arange(sr*3)*2*np.pi*300/sr)
        x[sr+1000]=.984
        plan=[dict(start=i,end=i+1,arc=dict(section=name,intensity=n))
              for i,(name,n) in enumerate([('verse',2),('chorus',5),('outro',1)])]
        y,_=song_dynamics(x,sr,plan)
        np.testing.assert_array_equal(x[sr:2*sr],y[sr:2*sr])
        np.testing.assert_array_equal(x[::sr],y[::sr])
        self.assertLess(y[-sr:].std(),x[-sr:].std())
    def test_failed_final_window_retries_only_unaffected_phrasing(self):
        from types import SimpleNamespace
        from unittest.mock import patch
        sr=16000
        x=.1*np.sin(np.arange(16*sr)*2*np.pi*300/sr)
        c=TrainedVoice.__new__(TrainedVoice)
        c.profile={}
        c.sample_rate=sr
        c.full_review=True
        c.delivery=[dict(start=i,end=i+8,mood='hopeful',gesture='hold') for i in (0,8)]
        review=SimpleNamespace(converter=c,report={'previews':{}},shift=0,path=None,bucket='0/5',
            check=lambda y:sample(.75),refs=np.array([[.75,0]]),encoder=lambda y:np.array([1.,0.]),
            f0=lambda y:np.where(y.reshape(-1,160).std(axis=1)>.001,300.,0.))
        scan=dict(windows=[dict(start=i,end=i+8,status='ok') for i in (0,8)],repairs=0)
        def effects(review,guide,take,parts):
            y=take.copy()
            for p in parts:
                if p['start']==8:
                    y[9*sr:12*sr]=0
                else:
                    y[:8*sr]*=.98
            return y,[dict(p,depth=12) for p in parts]
        with patch('singing_quality.inspect_song',return_value=(x,scan)), \
             patch('singing_phrasing.perform',side_effect=effects) as perform:
            y=c.finish_review(review,x,x,'original')
        self.assertEqual(perform.call_count,2)
        np.testing.assert_array_equal(y[8*sr:],x[8*sr:])
        np.testing.assert_allclose(y[:8*sr],x[:8*sr]*.98)
        self.assertNotIn('depth',review.report['passages'][1])
        self.assertEqual(review.report['passages'][0]['depth'],12)

    def test_arrangement_protects_outro_and_ignores_single_hits(self):
        from singing_review import follow_arrangement,arrangement_curve
        sr=16000
        t=np.arange(16*sr)/sr
        voice=.12*np.sin(2*np.pi*330*t)
        tone=.06*np.sin(2*np.pi*220*t)
        flat=tone.copy()
        flat[sr*3:sr*3+800]*=8
        self.assertIsNone(arrangement_curve(flat[None],sr))
        self.assertIsNone(arrangement_curve(np.zeros((2,len(t))),sr))
        level=np.interp(t,[0,3,7,9,9.05,12,12.05,16],[-8,-8,5,5,-8,-8,5,5])
        music=tone*10**(level/20)
        backing=np.stack((music,-music))
        parts=[dict(start=i,end=i+2,mood='hopeful',arc=dict(
            section='outro' if i==14 else 'verse',intensity=3)) for i in range(0,16,2)]
        y,cues=follow_arrangement(voice,sr,parts,(backing,sr))
        self.assertIn('crescendo',{c['cue'] for c in cues})
        self.assertIn('drop',{c['cue'] for c in cues})
        self.assertLess(y[:sr].std(),voice[:sr].std())
        self.assertGreater(y[7*sr:8*sr].std(),voice[7*sr:8*sr].std())
        np.testing.assert_array_equal(y[14*sr:],voice[14*sr:])
        np.testing.assert_array_equal(np.sign(y),np.sign(voice))
        self.assertIs(follow_arrangement(voice,sr,parts,(backing[:,:sr],sr))[0],voice)

    def test_musical_returns_need_a_changing_pattern(self):
        from singing_review import returning_phrases
        parts=[dict(start=i) for i in (0,4,8,12)]
        pitches=np.repeat([0,4,7,2],10)
        x=np.eye(12)[np.r_[pitches,pitches,pitches,np.zeros(40,dtype=int)]]
        self.assertEqual(returning_phrases(parts,x),{80:0})
        self.assertFalse(returning_phrases(parts,np.ones_like(x)))

    def test_selects_distinct_active_phrases(self):
        x=np.zeros(40*16000)
        self.assertFalse(windows(x))
        x[16000:96000]=.1
        x[-80000:]=.2
        self.assertEqual(windows(x),[(16000,96000),(560000,640000)])

    def test_octave_conditioned_pitch_and_rejection(self):
        pitch=np.full(200,165.)
        args=(np.eye(2),np.array([1.,0]),np.array([0.,1]),pitch)
        self.assertTrue(acceptable(score(*args,pitch*2,12)))
        self.assertFalse(acceptable(score(*args,pitch,12)))
        with self.assertRaises(ValueError):score(*args,pitch*0,12)

    def test_learned_prior_only_breaks_close_ties(self):
        choices={'original':sample(.55),'gentle':sample(.60),'clear':sample(.602)}
        self.assertEqual(choose(choices,None),'clear')
        self.assertEqual(choose(choices,'gentle'),'gentle')
        choices['gentle']['offNote']=.20
        self.assertEqual(choose(choices,'gentle'),'clear')
        choices['clear']=sample(.551)
        self.assertEqual(choose(choices,None),'original')

    def test_best_only_and_recovery(self):
        with tempfile.TemporaryDirectory(dir=ROOT/'work') as tmp:
            path=Path(tmp)/'memory.json'
            path.write_text('{')
            self.assertFalse(history(path))
            self.assertFalse(remember(path,'0/5','original',sample(.32)))
            self.assertTrue(remember(path,'0/5','clear',sample(.62)))
            self.assertFalse(remember(path,'0/5','gentle',sample(.56)))
            self.assertFalse(remember(path,'0/5','gentle',dict(sample(.70),guideSimilarity=.68)))
            self.assertEqual(history(path)['0/5']['preset'],'clear')

    def test_bad_full_take_reverts(self):
        from types import SimpleNamespace
        converter=TrainedVoice.__new__(TrainedVoice)
        converter.profile={}
        converter.render=lambda guide,shift,settings:'restored'
        review=SimpleNamespace(report={'previews':{'original':sample(.55)}},shift=0,
            path=None,bucket='0/5',check=lambda take:sample(.56 if take=='restored' else .30))
        self.assertEqual(converter.finish_review(review,None,'bad','gentle'),'restored')
        self.assertIn('Restored',summary(review.report))
        self.assertEqual(review.report['selected'],'original')


    def test_retry_does_not_replace_a_better_correction(self):
        from types import SimpleNamespace
        converter=TrainedVoice.__new__(TrainedVoice)
        converter.profile={}
        converter.render=lambda guide,shift,settings:'restored'
        review=SimpleNamespace(report={'previews':{'original':sample(.75)}},shift=0,
            path=None,bucket='0/5',check=lambda take:sample(.56 if take=='restored' else .66))
        self.assertEqual(converter.finish_review(review,None,'better','gentle'),'better')
        self.assertIn('Kept the correction',summary(review.report))

    def test_envelope_respects_silence_pitch_and_headroom(self):
        from singing_review import expression
        t=np.arange(16000*8)/16000
        flat=.3*np.sin(2*np.pi*300*t)
        flat[:16000]=0
        guide=flat*(1+.55*np.sin(2*np.pi*t/3))
        shaped,m=expression(guide,flat,16000)
        self.assertTrue(m['applied'])
        self.assertLess(m['candidateDb'],m['beforeDb'])
        self.assertTrue(np.array_equal(np.sign(shaped),np.sign(flat)))
        self.assertLessEqual(abs(shaped).max(),.986)
        self.assertFalse(expression(flat,flat,16000)[1]['applied'])
        self.assertFalse(expression(flat*0,flat,16000)[1]['applied'])

    def test_favorite_must_still_pass(self):
        from singing_review import preference
        saved=[dict(preset='clear',bucket='0/6',score=.65,favorite=True)]
        self.assertEqual(preference(saved,'0/6',dict(preset='steady',score=.70)),('clear',True))
        self.assertEqual(preference(saved,'12/6',{}),(None,False))
        choices=dict(original=sample(.65),clear=sample(.648))
        self.assertEqual(choose(choices,'clear',True),'clear')
        choices['clear']['medianCents']=80
        self.assertEqual(choose(choices,'clear',True),'original')

    def test_rejects_dynamics_change_that_damages_timbre(self):
        from types import SimpleNamespace
        converter=TrainedVoice.__new__(TrainedVoice)
        converter.profile={}
        converter.sample_rate=16000
        t=np.arange(16000*6)/16000
        take=.2*np.sin(2*np.pi*300*t)
        review=SimpleNamespace(report={'previews':{'original':sample(.65)}},shift=0,
            path=None,bucket='0/5',check=lambda audio:sample(.65 if audio is take else .55))
        final=converter.finish_review(review,take*(1+.6*np.sin(t*2)),take,'original')
        self.assertIs(final,take)
        self.assertTrue(review.report['expression']['rejected'])
    def test_arc_distinguishes_repeated_choruses_and_respects_existing_contrast(self):
        from singing_review import lyric_shape
        sr=16000
        x=.1*np.sin(np.arange(sr*5)*2*np.pi*300/sr)
        plan=[dict(start=i,end=i+1,mood='hopeful',gesture='hold',
                   arc=dict(section='chorus' if i in (1,3) else 'verse',intensity=n))
              for i,n in enumerate([2,3,3,5,1])]
        y,parts=lyric_shape(x,sr,plan)
        self.assertEqual([p['arcDb'] for p in parts],[-.7,0,0,1.4,-1.4])
        levels=y.reshape(5,sr).std(axis=1)
        self.assertGreater(levels[3],levels[1])
        self.assertLess(levels[4],levels[0])
        x[3*sr:4*sr]*=2
        x[4*sr:]*=.5
        _,parts=lyric_shape(x,sr,plan)
        self.assertEqual(parts[3]['arcDb'],0)
        self.assertEqual(parts[4]['arcDb'],0)
        plan[0]['arc']['intensity']=float('nan')
        self.assertNotIn('arc',lyric_shape(x,sr,plan)[1][0])

    def test_lyric_gestures_keep_timing_and_unplanned_rests(self):
        from singing_review import lyric_shape
        t=np.arange(16000*8)/16000
        x=.2*np.sin(2*np.pi*300*t)
        y,parts=lyric_shape(x,16000,[dict(start=1,end=4,mood='tender',gesture='release'),dict(start=5,end=8,mood='defiant',gesture='swell')])
        self.assertEqual(len(parts),2)
        self.assertEqual(len(x),len(y))
        self.assertTrue(np.array_equal(x[:16000],y[:16000]))
        self.assertLess(np.mean(y[32000:48000]**2),np.mean(y[96000:112000]**2))
        self.assertAlmostEqual(np.argmax(abs(np.fft.rfft(y))),2400)

    def test_invalid_or_neutral_plan_preserves_vocal(self):
        from singing_review import lyric_shape
        x=np.ones(64000)
        part=dict(start=0,end=2,mood='tender',gesture='hold')
        for plan in [None,[part,part],[dict(part,start=-1)],[dict(part,end=8)],[dict(part,mood='neutral')],[dict(part,gesture='invalid')]]:
            self.assertIs(lyric_shape(x,16000,plan)[0],x)
