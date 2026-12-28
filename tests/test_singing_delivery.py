import sys,unittest,tempfile
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
import numpy as np
import soundfile as sf
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_score import delivery_plan,phrase_clips,export_delivery


class DeliveryTests(unittest.TestCase):
    def test_natural_note_survives_retry_and_dynamics(self):
        from singing_score import keep_natural,liked_notes
        notes=self.score[0]['notes']
        x=self.clips[0]
        liked=liked_notes(dict(textureReview=dict(listener=[dict(syllable=2,issue='natural'),
                                                          dict(syllable=1,issue='robotic')])))
        trial=keep_natural(x,x*.5,16000,notes,liked)
        np.testing.assert_array_equal(x[9600:],trial[9600:])
        np.testing.assert_array_equal(x[:9000]*.5,trial[:9000])
        self.assertLess(np.max(abs(np.diff(trial))),.001)
        plans=delivery_plan(self.score,self.di)
        plans[0]['liked']=liked
        final=phrase_clips(self.score,[trial,*self.clips[1:]],plans,16000)[0]
        np.testing.assert_array_equal(final[9600:],x[9600:])
        self.assertFalse(np.array_equal(final[:9000],x[:9000]))
        self.assertIs(keep_natural(x,trial,16000,notes,[]),trial)

    def setUp(self):
        self.di=SimpleNamespace(dictionary={'light':['L','AY','T'],'rain':['R','EY','N']},
                                stress={'light':(1,),'rain':(1,)})
        self.score=[dict(lyrics='rain rain' if mood=='tender' else 'light light',
                         notes=[[62,600],[65,600]],mood=mood,section=section)
                    for mood,section in [('tender','verse'),('bright','hook'),('tender','turn'),('bright','hook')]]
        self.clips=[np.full(19200,.125,np.float32) if i%2==0 else np.zeros(3840) for i in range(7)]

    def test_shape_reprises_preserve_notes_and_time(self):
        plans=delivery_plan(self.score,self.di)
        self.assertNotEqual(plans[1]['gainDb'],plans[3]['gainDb'])
        self.assertGreater(sum(plans[3]['gainDb']),sum(plans[1]['gainDb']))
        self.assertEqual(sum(p['pauseMs'] for p in plans),720)
        self.assertGreater(len(set(p['pauseMs'] for p in plans[:-1])),1)
        parts=phrase_clips(self.score,self.clips,plans,16000)
        self.assertEqual(sum(map(len,parts)),sum(map(len,self.clips)))
        for i in range(0,7,2):
            self.assertEqual(len(parts[i]),19200)
            self.assertLess(np.max(abs(np.diff(parts[i]))),.001)
        self.assertTrue(np.all(self.clips[0]==.125))

    def test_tender_return_can_be_quieter(self):
        self.score[-1]=self.score[0]
        plans=delivery_plan(self.score,self.di)
        self.assertLess(sum(plans[-1]['gainDb']),sum(plans[0]['gainDb']))

    def test_long_arc_stays_bounded(self):
        score=self.score*4
        plans=delivery_plan(score,self.di)
        self.assertEqual(sum(p['pauseMs'] for p in plans),240*15)
        for p in plans[:-1]:
            self.assertTrue(80<=p['pauseMs']<=400)
            self.assertTrue(all(-3.5<=v<=3 for v in p['gainDb']))

    @patch('singing_score.review_export')
    def test_retry_and_fallback(self,review):
        for final_ok in [False,True]:
            calls=[]
            def listen(stream,sr,lines,clips,rows,*args):
                calls.append(1)
                if len(calls)==2:
                    rows[0]['uncertainSyllables']=[1]
                    return [],True,1
                return [],len(calls)==1 or final_ok,0
            review.side_effect=listen
            rows=[dict(matched=2,uncertainSyllables=[]) for _ in self.score]
            with tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp)/'test.wav'
                _,strength=export_delivery(path,16000,self.score,self.score,self.clips,rows,self.di,None)
                self.assertEqual(strength,.5 if final_ok else 0.)
                self.assertFalse(rows[0]['uncertainSyllables'])
                self.assertEqual('delivery' in rows[0],final_ok)
                if not final_ok:
                    np.testing.assert_array_equal(sf.read(path)[0],np.concatenate(self.clips))

class ToneTests(unittest.TestCase):
    def test_natural_first_note_survives_export_tone(self):
        from singing_score import tone_trial
        v=np.array([1.,0.])
        y,_=tone_trial(self.x,self.sr,self.line,dict(self.plan,liked=[0]),lambda _:v,np.array([v]))
        np.testing.assert_array_equal(y[:9600],self.x[:9600])
        self.assertFalse(np.array_equal(y[9600:],self.x[9600:]))

    def setUp(self):
        self.line=dict(lyrics='light light',notes=[[69,600],[69,600]],mood='bright')
        self.plan=dict(section='hook',visit=1,focusSyllable=1)
        self.sr=16000
        t=np.arange(19200)/self.sr
        self.x=(.12*np.sin(2*np.pi*440*t)+.04*np.sin(2*np.pi*2640*t)).astype(np.float32)

    def test_upper_partial_control_preserves_fundamental(self):
        from singing_score import smooth_sung_vowels
        y,details=smooth_sung_vowels(self.x,self.sr,self.line['notes'])
        self.assertTrue(0<details['peakCutDb']<=3)
        before,after=[abs(np.fft.rfft(w)) for w in (self.x,y)]
        self.assertLess(after[3168],before[3168]*.95)
        self.assertAlmostEqual(after[528]/before[528],1,places=4)
        self.assertEqual(len(y),len(self.x))
        noise=np.random.default_rng(42).normal(0,.04,len(y))
        self.assertIsNone(smooth_sung_vowels(noise,self.sr,self.line['notes'])[1])

    def test_join_eases_steps_but_leaves_gaps(self):
        from singing_score import smooth_sung_vowels
        x=self.x.copy()
        x[9600:]*=.55
        y,details=smooth_sung_vowels(x,self.sr,self.line['notes'])
        self.assertEqual(details['joinsAfter'],[1])
        def jump(w):
            return np.std(w[9280:9600])/np.std(w[9600:9920])
        self.assertLess(jump(y),jump(x))
        x[9000:10200]=0
        y,details=smooth_sung_vowels(x,self.sr,self.line['notes'])
        self.assertFalse(details['joinsAfter'])
        np.testing.assert_array_equal(y[9200:10000],0)

    def test_mood_and_return_change_presence(self):
        from singing_score import tone_contour
        bright=tone_contour(self.line,self.plan)
        soft=tone_contour(dict(self.line,lyrics='rain rain',mood='tender'),self.plan)
        self.assertLess(max(soft),0)
        self.assertGreater(min(bright),0)
        self.assertGreater(bright[0],bright[1])
        self.assertGreater(sum(tone_contour(self.line,dict(self.plan,visit=2))),sum(bright))

    def test_timbre_changes_without_replacing_pitch(self):
        from singing_score import shade_vowels
        def ratio(y):
            fft=abs(np.fft.rfft(y))
            self.assertEqual(fft.argmax(),528)
            self.assertAlmostEqual(float(np.std(y)),float(np.std(self.x)),delta=.001)
            return fft[3168]/fft[528]
        soft=shade_vowels(self.x,self.sr,self.line['notes'],[-2,-2])
        bright=shade_vowels(self.x,self.sr,self.line['notes'],[2,2])
        self.assertLess(ratio(soft),ratio(self.x))
        self.assertGreater(ratio(bright),ratio(self.x))
        np.testing.assert_array_equal(soft[:300],self.x[:300])
        noise=np.random.default_rng(5).normal(0,.03,len(soft)).astype(np.float32)
        np.testing.assert_array_equal(noise,shade_vowels(noise,self.sr,self.line['notes'],[2,2]))

    def test_voice_drift_reverts(self):
        from singing_score import tone_trial
        from unittest.mock import Mock
        same=np.array([1.,0.])
        changed=np.array([0.,1.])
        encoder=Mock(side_effect=[same,changed,changed])
        y,details=tone_trial(self.x,self.sr,self.line,self.plan,encoder,np.array([same]))
        self.assertIsNone(details)
        np.testing.assert_array_equal(y,self.x)
        encoder=Mock(side_effect=[same,changed,same])
        y,details=tone_trial(self.x,self.sr,self.line,self.plan,encoder,np.array([same]))
        self.assertEqual(details['agreement'],1.)
        self.assertFalse(np.array_equal(y,self.x))

    @patch('singing_score.tone_trial')
    @patch('singing_score.review_export')
    def test_failed_words_keep_original_audio(self,review,trial):
        trial.return_value=(self.x*.8,dict(agreement=.99))
        review.side_effect=[(['light','light'],True,0),(['wrong'],False,0)]
        rows=[dict(matched=2,uncertainSyllables=[])]
        di=SimpleNamespace(dictionary={'light':['L','AY','T']},stress={'light':(1,)})
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'test.wav'
            export_delivery(path,self.sr,[self.line],[self.line],[self.x],rows,di,None,True,True)
            np.testing.assert_allclose(sf.read(path)[0],self.x,atol=1/32768)
            self.assertNotIn('tone',rows[0])

class ExpressionTests(unittest.TestCase):
    def test_robotic_edges_cannot_hide_flat_center(self):
        from singing_score import robotic_rigidity
        flat=np.zeros(20)
        flat[:3]=[46,30,12]
        flat[-2:]=[15,65]
        self.assertEqual(robotic_rigidity(flat),1.)
        self.assertLess(robotic_rigidity(np.linspace(-20,20,20)),.65)

    def test_robotic_retry_follows_each_vowel_independently(self):
        from singing_score import texture_controls
        notes=[[65,600],[65,600]]
        hz=np.full(120,349.)
        flags={j:dict(rigid=.7,ring=.3) for j in range(2)}
        raw=texture_controls(notes,hz,flags)
        motion=raw.copy()
        motion[:2,:60]*=-1
        adjusted=texture_controls(notes,hz,flags,motion)
        np.testing.assert_allclose(adjusted,motion)
        self.assertGreater(np.dot(adjusted[0,:60],motion[0,:60]),0)

    def test_extra_damping_only_on_marked_metallic_vowel(self):
        from singing_score import listener_damping
        base=np.full(150,.22)
        repair=np.full(150,.35)
        repair[70]=0
        result=listener_damping([[74,500]]*3,base,repair,{0:'robotic',1:'metallic'})
        self.assertEqual(result[70],.22)
        self.assertEqual(result[50],.56)
        self.assertEqual(result[99],.56)
        self.assertTrue(np.all(result[:50]==.4) and np.all(result[100:]==.4))

    def test_local_listener_marks_follow_pauses_and_require_evidence(self):
        import json
        from singing_score import listener_examples,listener_targets,compile_score
        lines=[dict(lyrics='light light',notes=[[65,600],[65,600]])]*2
        dictionary={'light':['L','AY','T']}
        score=compile_score(lines,dictionary)
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            path=root/'exports/singing/original-123'
            path.mkdir(parents=True)
            (path/'result.json').write_text(json.dumps(dict(phraseScore=lines,
                scoreReview=[dict(delivery=dict(pauseMs=350)),{}],
                voiceProfile=dict(profileId='mousey-trained-v2'))))
            feedback=dict(listening={'original-123':[dict(at=1.5,issue='metallic'),dict(at=2.09,issue='robotic')]})
            examples=listener_examples(root,feedback,dictionary)
            self.assertEqual(len(examples),1)
            self.assertEqual(listener_targets(examples,score[1],1),{0:'robotic'})
            self.assertEqual(listener_targets(examples,score[0],0),{})
            examples.append(('original-124',*examples[0][1:]))
            self.assertEqual(listener_targets(examples,score[0],0),{0:'robotic',1:'robotic'})
            self.assertFalse(listener_examples(root,{},dictionary))

    def test_listener_can_flag_an_otherwise_clear_vowel(self):
        from singing_score import texture_review
        t=np.arange(9600)/16000
        x=.1*np.sin(2*np.pi*440*t)*(1+.45*np.sin(2*np.pi*4*t))
        args=x,16000,[[69,600]],{0}
        self.assertFalse(texture_review(*args))
        self.assertIn(0,texture_review(*args,listener={0:'robotic'}))
        self.assertFalse(texture_review(*args,listener={0:'natural'}))

    def test_texture_requires_measurable_improvement(self):
        from singing_score import texture_review,texture_improved,texture_controls
        notes=[[69,600],[69,600]]
        t=np.arange(19200)/16000
        x=.1*np.sin(2*np.pi*440*t)
        flags=texture_review(x,16000,notes,{0})
        self.assertGreater(flags[0]['rigid'],.5)
        self.assertNotIn(1,flags)
        self.assertFalse(texture_review(x*0,16000,notes,{0,1}))
        self.assertFalse(texture_improved(flags,{},set()))
        self.assertFalse(texture_improved(flags,flags,{0}))
        self.assertFalse(texture_improved(flags,{1:flags[0]},{0,1}))
        self.assertTrue(texture_improved(flags,{},{0}))
        hz=np.full(120,440.)
        hz[20:24]=0
        controls=texture_controls(notes,hz,flags)
        self.assertTrue(controls[0].any())
        self.assertFalse(controls[:,20:24].any())
        self.assertFalse(controls[:,60:].any())

    def test_decoder_respects_register_and_voicing(self):
        from singing_score import decoder_articulation
        notes=[[64,400],[74,400],[74,400]]
        hz=np.repeat([330.,587.,587.],40)
        hz[39]=0
        high,join=decoder_articulation(notes,hz,{0,1,2},'warm')
        self.assertFalse(high[:40].any())
        self.assertGreater(high[60],.2)
        self.assertFalse(join[:70].any())
        self.assertGreater(join[80],.4)
        self.assertFalse(decoder_articulation(notes,hz,{0},'bright').any())

    @patch('singing_score.smooth_sung_vowels',side_effect=AssertionError('duplicate processing'))
    def test_decoder_path_skips_export_smoothing(self,unused):
        from singing_score import tone_trial
        v=np.array([1.,0.])
        tone_trial(np.zeros(8000,dtype=np.float32),16000,
                   dict(notes=[[72,500]],mood='bright',lyrics='light'),
                   dict(decoderArticulation=True,visit=1,section='verse',focusSyllable=1),
                   lambda _:v,np.array([v]))

    def test_motion_respects_alignment_and_pitch_center(self):
        from singing_score import vowel_motion
        notes=[[65,200],[64,700],[67,700],[66,600]]
        hz=np.full(220,330.)
        hz[60:65]=0
        plan=dict(focusSyllable=2,visit=1)
        m=vowel_motion(notes,'bright',plan,hz,{0,1,3})
        self.assertTrue(np.all(m[:,:31]==0))
        self.assertTrue(np.all(m[:,60:170]==0))
        self.assertTrue(np.all(m[:,209:]==0))
        self.assertTrue(np.all(np.ptp(m[:,170:209],axis=1)>0))
        self.assertLessEqual(abs(m[0]).max(),14)
        self.assertLess(abs(m[0,170:].mean()),.2)
        self.assertLess(abs(m[1]).max(),.2)
        self.assertFalse(np.allclose(m,vowel_motion(notes,'tender',plan,hz,{0,1,3})))
        self.assertFalse(np.allclose(m,vowel_motion(notes,'bright',dict(plan,visit=2),hz,{0,1,3})))
        self.assertFalse(vowel_motion(notes,'bright',plan,hz*0,{0,1,2,3}).any())

    def test_independent_texture_levels(self):
        from singing_score import expressive_choices
        def choose(text,mood='bright',pitch=65,ms=650):
            plan=dict(section='chorus',focusSyllable=2,visit=1)
            expressive_choices([dict(lyrics=text,mood=mood,notes=[[64,400],[pitch,ms]])],[plan])
            return plan['gesture']
        neutral=choose('we sing')
        mixed=choose('we cry')
        self.assertGreater(mixed['breathiness'],neutral['breathiness'])
        self.assertLess(mixed['tension'],neutral['tension'])
        self.assertGreater(choose('we sing',pitch=70)['tension'],neutral['tension'])
        self.assertGreater(choose('we sing',ms=900)['breathiness'],neutral['breathiness'])
        self.assertGreater(choose('we cry','tender')['breathiness'],mixed['breathiness'])
        self.assertLessEqual(choose('tears rain','tender',ms=1200)['breathiness'],.95)
        self.assertLessEqual(choose('rise bright',pitch=74)['tension'],.92)

    def test_contrast_and_restraint(self):
        from singing_score import expressive_choices
        score=[dict(lyrics='we sing',mood=m,notes=[[64,600],[65,700]])
               for m in ['tender','bright','warm','bright','warm','warm']]
        plans=[dict(section=s,focusSyllable=2,visit=1) for s in
               ('verse','hook','turn','hook','turn','verse')]
        expressive_choices(score,plans)
        self.assertEqual([p.get('gesture',{}).get('style') for p in plans],
                         ['breathy','firm','catch','firm','breathy',None])
        score[0]['notes']=[[60,180],[61,200]]
        p=dict(section='verse',focusSyllable=2,visit=1)
        expressive_choices(score[:1],[p])
        self.assertNotIn('gesture',p)

    def test_voiced_only_and_local(self):
        from singing_score import expressive_vowel
        sr=16000
        t=np.arange(sr)/sr
        x=(.15*np.sin(2*np.pi*440*t)+.03*np.sin(2*np.pi*1320*t)).astype('float32')
        noise=np.random.default_rng(2).normal(0,.08,sr).astype('float32')
        for style in ('breathy','firm','catch'):
            gesture=dict(style=style,syllable=2,amount=.9)
            def edit(y):
                return expressive_vowel(y,sr,[[69,400],[69,600]],gesture,1.)
            for y in (noise,np.zeros_like(x)):
                np.testing.assert_array_equal(edit(y),y)
            z=edit(x)
            np.testing.assert_array_equal(z,edit(x))
            np.testing.assert_array_equal(z[:8000],x[:8000])
            np.testing.assert_array_equal(z[14000:],x[14000:])
            self.assertGreater(np.std(z-x),.0005)
            self.assertTrue(np.isfinite(z).all() and max(abs(z))<.99)
            self.assertEqual(abs(np.fft.rfft(z)).argmax(),440)
            if style=='catch':
                self.assertLess(np.std(z[10600:11000]),.8*np.std(x[10600:11000]))

    def test_catch_moves_off_repaired_vowel_or_skips(self):
        from singing_score import protect_catch
        plan=dict(gesture=dict(style='catch',syllable=2))
        notes=[[65,550],[67,600],[64,300]]
        protect_catch(plan,notes,dict(localVowel=dict(syllable=2)))
        self.assertEqual(plan['gesture']['syllable'],1)
        protect_catch(plan,notes,dict(uncertainSyllables=[1],nasalRepair=dict(syllable=2)))
        self.assertNotIn('gesture',plan)
