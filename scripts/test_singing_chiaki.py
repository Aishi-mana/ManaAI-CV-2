import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch
import numpy as np
import soundfile as sf
import singing_chiaki as chiaki


class ChiakiTests(TestCase):
    def test_uninterrupted_retries_keep_their_own_direction(self):
        line=('we sing',[[62,500],[64,500]],[19,18],'bright')
        lines=[line,line]
        with patch.object(chiaki,'directed_delivery',return_value=dict(intent='resolve',strength=.77)), \
             patch.object(chiaki,'uninterrupted_take',return_value=None) as attempt:
            take=chiaki.uninterrupted_line(None,None,lines,0,None,None,None,None,None,None,None)
        self.assertIsNone(take)
        self.assertEqual([call.args[3] for call in attempt.call_args_list],[0,0,0])
        self.assertEqual([call.args[-1]['strength'] for call in attempt.call_args_list],[.77,.41,.62])
        self.assertTrue(all(call.args[-1]['intent']=='resolve' for call in attempt.call_args_list))

    def test_uninterrupted_path_never_calls_syllable_repairs(self):
        line=('test',[[62,500]],[11],'warm')
        voice=SimpleNamespace(sample_rate=40000)
        with patch.object(chiaki,'bank'),patch.object(chiaki,'uninterrupted_line',return_value=None), \
             patch.object(chiaki,'retry_vowels') as repair:
            with self.assertRaisesRegex(ValueError,'No vowel replacements'):
                chiaki.render_phrases(None,None,[line],voice,None,None,None,None,uninterrupted=True)
            repair.assert_not_called()

    def test_resonance_preserves_time_and_rejects_excessive_gain(self):
        y=.1*np.sin(np.arange(27640)*.06)
        db=np.zeros((25,9),np.float32)
        out=chiaki.apply_resonance(y,db)
        np.testing.assert_allclose(out,y,atol=1.e-6)
        with self.assertRaises(ValueError):
            chiaki.apply_resonance(y,db+10)

    def test_stop_envelope_preserves_neighbors(self):
        y=np.ones(40000)
        line=('at the',[[62,500],[62,500]],[2,3],'warm')
        out=chiaki.stop_envelope(y,line,{'at':('AE','T'),'the':('DH','AH')})
        self.assertLess(out[18000],.1)
        np.testing.assert_array_equal(out[:16000],y[:16000])
        np.testing.assert_array_equal(out[20000:],y[20000:])

    def test_continuous_take_preserves_listener_interval(self):
        line=('test',[[65,500]]*4,[11]*4,'warm')
        row=dict(chiaki={},textureReview=dict(listener=[dict(syllable=2,issue='natural')]))
        x=np.zeros(80000)
        def approve(line,y,row,trial,*args):
            return trial,row
        with patch.object(chiaki,'audition_centers',side_effect=approve):
            y,report=chiaki.continuous_take(line,x,row,x+.1,None,{},None,None,None,None)
        self.assertFalse(y[20000:40000].any())
        self.assertTrue(y[59000:61000].all())
        self.assertEqual(report['chiaki']['reprise']['coverage'],.75)

    def test_decoder_delivery_confined_to_phrase(self):
        import torch
        x=torch.ones(1,2,50000)
        hook=chiaki.delivery_hook(4000,[[62,500],[65,500]],dict(peak=.5,strength=.8,release=-.3))
        y,=hook(None,(x,))
        self.assertTrue(torch.equal(y[...,:4000],x[...,:4000]))
        self.assertTrue(torch.equal(y[...,44000:],x[...,44000:]))
        self.assertGreater(float(y[0,0,24000]),1.)
        self.assertTrue(torch.all(x==1))

    def test_expression_changes_pressure_and_breath_at_equal_strength(self):
        from svs_pilot import reprise_controls
        def controls(intent):
            return reprise_controls([[65,600],[67,600]],150,200,
                                    dict(peak=.5,strength=.7,intent=intent))
        intimate,firm,calm=map(controls,('intimacy','resolve','reassurance'))
        self.assertGreater(intimate[1][0,34],firm[1][0,34])
        self.assertGreater(firm[2][0,69],calm[2][0,69])
        self.assertGreater(calm[1][0,103],firm[1][0,103])
        for take in (intimate,firm,calm):
            for values in take:
                self.assertFalse(values[0,:16].any())
                self.assertFalse(values[0,122:].any())

    def test_expression_excludes_repaired_linked_vowels(self):
        line=('test',[[65,550]]*4,[11]*4,'warm')
        row=dict(chiaki=dict(linkedGlide=True),linkedVowels=[2,3])
        self.assertEqual(chiaki.reprise_notes(line,row),({1,2},{0,3}))

    def test_same_refrain_responds_to_verse_and_preferences(self):
        hook=('We sing',[[64,500],[66,500]],[19,18],'warm')
        def plan(verse,profile=None):
            return chiaki.reprise_plan([hook,(verse,*hook[1:]),('we sing!',*hook[1:])],2,profile)
        self.assertEqual(plan('you are gone')['intent'],'reassurance')
        self.assertEqual(plan('you return')['intent'],'relief')
        self.assertEqual(plan('it ends and starts')['intent'],'reunion')
        self.assertEqual(plan('never return')['intent'],'reassurance')
        soft=plan('you return',dict(sound='gentle'))
        clear=plan('you return',dict(sound='clear'))
        self.assertLess(soft['strength'],clear['strength'])
        self.assertEqual(plan('you return')['preference'],0)

    def test_phrase_return_follows_mood_and_stays_inside_score(self):
        from svs_pilot import reprise_controls
        line=('test',[[65,500],[68,500],[66,500]],[11]*3,'bright')
        lines=[line,line,(*line[:3],'tender')]
        self.assertIsNone(chiaki.reprise_plan(lines,0))
        plan=chiaki.reprise_plan(lines,1)
        self.assertGreater(plan['strength'],chiaki.reprise_plan(lines,2)['strength'])
        for control in reprise_controls(line[1],200,200,plan):
            self.assertFalse(control[0,:15].any())
            self.assertFalse(control[0,150:].any())
            self.assertGreater(np.ptp(control),.02)

    def test_reprise_protects_liked_and_repaired_notes(self):
        line=('test',[[65,500]]*4,[11]*4,'warm')
        row=dict(chiaki=dict(restoredCenters=[2]),
                 textureReview=dict(listener=[dict(syllable=1,issue='natural')]))
        self.assertEqual(chiaki.reprise_notes(line,row),({0,1},{2,3}))
        audio=np.zeros(80000)
        with patch.object(chiaki,'guard'),patch.object(chiaki,'sing_phrase',return_value=(audio,None)), \
             patch.object(chiaki,'audition_centers',return_value=None) as review:
            result,_=chiaki.vary_reprise(None,None,[line,line],1,audio,row,(),None,
                                          SimpleNamespace(dictionary={}),None,None,None)
            self.assertIs(result,audio)
            self.assertTrue(review.called)
            for call in review.call_args_list:
                np.testing.assert_array_equal(call.args[3][:40000],audio[:40000])

    def test_reprise_keeps_best_verified_take(self):
        motion=dict(onset=.31,duration=.12,ease=.25,visit=2)
        self.assertEqual(len(list(chiaki.reprise_options(dict(motion,visit=1)))),1)
        line=('her',[[62,820]],[12],'bright')
        row=dict(uncertainSyllables=[1])
        voice=SimpleNamespace(dictionary={})
        with patch.object(chiaki,'guard'), patch.object(chiaki,'sing_phrase',return_value=(None,None)), \
             patch.object(chiaki,'grade_rhotic',side_effect=[(.37,1,row),None,(.58,2,row),(.41,3,row)]):
            result,_=chiaki.sung_rhotic(None,None,line,0,row,(),None,voice,None,None,None,motion)
        self.assertEqual(result,2)
        self.assertEqual(motion['onset'],.31)

    def test_returning_line_changes_rhotic_motion_without_shifting_boundaries(self):
        from svs_pilot import rhotic_curve
        line=('another',[[66,310],[67,450],[62,830]],[3,3,12],'bright')
        lines=[line,('her',[[62,620]],[12],'warm'),line]
        first,other,last=[chiaki.rhotic_motion(lines,i) for i in range(3)]
        self.assertEqual([first['visit'],other['visit'],last['visit']],[1,1,2])
        self.assertLess(last['duration'],first['duration'])
        t=np.linspace(0,.6,121)
        a,b=[rhotic_curve(t,m) for m in (first,last)]
        for curve in (a,b):
            self.assertTrue(np.all(np.diff(curve)<=0))
            self.assertEqual(curve[0],1.)
            self.assertEqual(curve[-1],0.)
        self.assertGreater(b[72],a[72])

    def test_rhotic_mel_preserves_surrounding_frames(self):
        from svs_pilot import rhotic_mel,RATE
        m=np.zeros((1,240,128),np.float32)
        shaped=rhotic_mel(m,24,1.)
        t=(np.arange(240)-24)*512/RATE
        self.assertFalse(shaped[:,(t<1.21)|(t>1.56)].any())
        self.assertGreater(shaped[0,135].argmax(),shaped[0,152].argmax())
        self.assertFalse(m.any())

    def test_rhotic_decoder_preserves_context_and_input(self):
        import torch
        layer=torch.nn.Conv1d(2,1,7,padding=3,bias=False)
        t=torch.arange(32000)*(.05)
        x=torch.stack([t.sin(),(t*7).sin()])[None]
        original=x.clone()
        out,=chiaki.rhotic_hook(2000,28000,6)(layer,(x,))
        self.assertTrue(torch.equal(x,original))
        self.assertTrue(torch.equal(x[:,:,:10000],out[:,:,:10000]))
        self.assertTrue(torch.equal(x[:,:,25000:],out[:,:,25000:]))
        self.assertFalse(torch.equal(x,out))
        self.assertTrue(torch.isfinite(out).all())

    def test_soft_rhotic_limits_upper_harmonics(self):
        sr=40000
        t=np.arange(33080)/sr
        x=sum(.1/k*np.sin(2*np.pi*294*k*t) for k in range(1,15))
        def brightness(y):
            segment=y[10000:22000]
            power=abs(np.fft.rfft(segment*np.hanning(len(segment))))**2
            f=np.fft.rfftfreq(len(segment),1/sr)
            return power[(f>2450)&(f<3400)].sum()/power.sum()
        previous=chiaki.rhotic_release(x,sr,.30,.12,soft=False)
        self.assertLess(brightness(chiaki.rhotic_release(x,sr)),brightness(previous))

    def test_rhotic_release_preserves_attack_tail_and_level(self):
        sr=40000
        t=np.arange(33080)/sr
        x=.1*np.sin(2*np.pi*294*t)+.05*np.sin(2*np.pi*2352*t)
        y=chiaki.rhotic_release(x,sr)
        self.assertEqual(y.shape,x.shape)
        np.testing.assert_array_equal(y[:2000],x[:2000])
        np.testing.assert_array_equal(y[-240:],x[-240:])
        self.assertLess(abs(np.std(y)/np.std(x)-1),.05)
        self.assertGreater(np.std(y-x),.001)

    def test_rhotic_retry_skips_short_liked_and_confirmed_notes(self):
        for ms,uncertain,listener in [(400,[1],[]),(820,[],[]),
                (820,[1],[dict(syllable=1,issue='natural')])]:
            row=dict(uncertainSyllables=uncertain,textureReview=dict(listener=listener))
            x=np.zeros(ms*40)
            line=('her',[[62,ms]],[12],'bright')
            with patch.object(chiaki,'rhotic_release') as shape:
                self.assertIs(chiaki.rhotic_retry(line,x,row,None,None,None,None)[0],x)
                shape.assert_not_called()

    def test_sustained_retry_respects_listener_and_short_notes(self):
        line=('test',[[65,500],[62,300]],[11,12],'bright')
        row=dict(uncertainSyllables=[1,2],textureReview=dict(listener=[dict(syllable=1,issue='natural')]))
        y=np.zeros(32000)
        with patch.object(chiaki,'sing_phrase') as sing:
            out,report=chiaki.sustained_retry(None,None,line,y,row,(52,4,1.),None,None,None,None,None)
            sing.assert_not_called()
            self.assertIs(out,y)
            self.assertIs(report,row)

    def test_sustained_retry_rejects_unverified_center(self):
        line=('test',[[62,500]],[11],'bright')
        row=dict(uncertainSyllables=[1])
        y=np.zeros(20000)
        with patch.object(chiaki,'guard'), patch.object(chiaki,'sing_phrase',return_value=(y+0.1,None)), \
             patch.object(chiaki,'audition_centers',return_value=None) as review:
            out,report=chiaki.sustained_retry(None,None,line,y,row,(52,4,1.),None,SimpleNamespace(dictionary={}),None,None,None)
            self.assertTrue(review.called)
            self.assertIs(out,y)
            self.assertIs(report,row)
            self.assertFalse(y.any())

    def test_separation_preserves_duration_and_source(self):
        dictionary={'it':('IH','T'),'ends':('EH','N','D','Z')}
        timing=(['ih','t','eh','n','d','z'],[20,8,24,10,4,8])
        ph,ct=chiaki.separate_word_timing({'lyrics':'it ends'},timing,dictionary)
        self.assertEqual(ph,['ih','t','SP','eh','n','d','z'])
        self.assertEqual(ct[:3],[16,8,4])
        self.assertEqual(sum(ct),sum(timing[1]))
        self.assertEqual(timing[1][0],20)
        self.assertNotIn('SP',timing[0])

    def test_repeat_preserves_closure_and_respects_pitch_distance(self):
        sr=40000
        notes=[[62,318],[63,318]]
        edges=[0,.318,.636]
        y=np.r_[np.zeros(12720),np.ones(12720)*.1]
        trial=chiaki.repeat_vowel(y,sr,notes,edges,0,1)
        np.testing.assert_array_equal(trial[:800],y[:800])
        np.testing.assert_array_equal(trial[9520:],y[9520:])
        self.assertAlmostEqual(trial[4000],.1)
        notes[1][0]=67
        self.assertIs(chiaki.repeat_vowel(y,sr,notes,edges,0,1),y)

    def test_glide_is_local_to_connected_vowels(self):
        dictionary={'how':('HH','AW'),'is':('IH','Z'),'that':('DH','AE','T')}
        new=chiaki.glide_dictionary(('how is that',),dictionary)
        self.assertEqual(new['how'],('HH','AW','W'))
        self.assertEqual(dictionary['how'],('HH','AW'))
        self.assertIsNone(chiaki.glide_dictionary(('how that',),dictionary))
        self.assertIsNone(chiaki.glide_dictionary(('how is how',),dictionary))

    def test_linked_timing_and_release_keep_the_sung_score(self):
        dictionary={'how':('HH','AW'),'it':('IH','T'),'fits':('F','IH','T','S')}
        line=('how it fits',[[61,540],[63,320],[61,670]],[],'warm')
        linked=chiaki.glide_dictionary(line,dictionary)
        score,offset,timing=chiaki.phrase_plan(line,linked,4,linked=True)
        phones,counts=timing
        self.assertEqual(phones[:3],['hh','aw','w'])
        self.assertEqual(sum(counts),round(1530*chiaki.RATE/512000))
        self.assertTrue(chiaki.extend_release(score,timing))
        self.assertEqual(sum(counts[:-1]),round(1530*chiaki.RATE/512000))
        self.assertEqual(sum(counts),round(1810*chiaki.RATE/512000))
        self.assertGreater(min(counts),0)
        self.assertEqual(line[0],'how it fits')
        self.assertEqual(len(line[1]),3)
        self.assertFalse(chiaki.extend_release(score,timing))

    def test_line_controls_continue_across_words_but_skip_padding(self):
        from svs_pilot import line_controls
        notes=[[64,500]]*4
        tender=line_controls(notes,'tender',230,320,1.)
        hook=line_controls(notes,'bright',230,320,1.)
        self.assertLess(hook[2].argmax(),tender[2].argmax())
        self.assertGreater(hook[2].max(),tender[2].max())
        for curve in (*hook,*tender):
            self.assertEqual(curve.shape,(1,230))
            self.assertFalse(curve[:,:27].any() or curve[:,200:].any())
            self.assertNotEqual(curve[0,113],0)
            self.assertLess(np.max(np.abs(np.diff(curve))),.04)
        self.assertLess(tender[1][0,130],tender[1][0,184])
        self.assertFalse(np.any(line_controls(notes,'bright',230,320,0.)))

    def test_continuous_take_keeps_protected_sounds_and_short_notes(self):
        x=np.zeros(56000)
        y,changed=chiaki.sung_centers(x,np.ones_like(x),40000,[0,.4,.8,1.,1.4],{1},{})
        self.assertEqual(changed,[0,3])
        self.assertFalse(y[11200:44800].any())
        self.assertEqual(y[8000],1.)
        self.assertFalse(x.any())

    def test_line_builds_once_and_releases_across_note_boundaries(self):
        t=np.linspace(0,1,1001)
        notes=[[64,500]]*6
        soft=chiaki.line_dynamics(notes,'tender',t)
        hook=chiaki.line_dynamics(notes,'bright',t)
        self.assertLess(hook.argmax(),soft.argmax())
        self.assertGreater(hook.max(),soft.max())
        for curve in (hook,soft):
            peak=curve.argmax()
            self.assertTrue(np.all(np.diff(curve[:peak+1])>=0))
            self.assertTrue(np.all(np.diff(curve[peak:])<=0))
            self.assertLess(curve[-1],curve[0])
            self.assertLess(np.abs(np.diff(curve)).max(),.03)
        notes[2]=[72,500]
        self.assertLess(chiaki.line_dynamics(notes,'tender',t).argmax(),soft.argmax())

    def test_line_preserves_liked_note_and_timing(self):
        t=np.arange(60000)/40000
        x=.25*np.sin(2*np.pi*330*t)
        y=chiaki.shape_line(x,40000,[[64,500]]*3,'warm',{1},1.)
        self.assertEqual(len(x),len(y))
        np.testing.assert_array_equal(x[20000:40000],y[20000:40000])
        self.assertFalse(np.array_equal(x,y))

    def test_phrasing_respects_vowel_boundaries_and_emotion(self):
        from svs_pilot import phrasing
        phones=['SP','en/s','en/ey','en/m','en/ih']
        lengths=[24,12,44,24,12]
        tender=phrasing(phones,lengths,'tender',1.)
        bright=phrasing(phones,lengths,'bright',1.)
        for curve in (*tender,*bright):
            self.assertEqual(curve.shape,(1,sum(lengths)))
            self.assertFalse(curve[:,:36].any() or curve[:,80:].any())
            self.assertGreater(np.ptp(curve),.03)
            self.assertLess(np.max(abs(curve)),.26)
        self.assertGreater(bright[1].max(),tender[1].max())
        self.assertFalse(np.allclose(bright[0],tender[0]))
        self.assertFalse(np.any(phrasing(phones,lengths,'bright',0)))
        with self.assertRaises(ValueError):
            phrasing(phones,lengths,'bright',1.1)

    def test_expression_preserves_approved_and_repaired_syllables(self):
        row=dict(nasalTransition=dict(syllable=2),vowelRetryDetails=dict(syllables=[4]),
                 uncertainSyllables=[5],textureReview=dict(listener=[dict(syllable=1,issue='natural')]))
        self.assertEqual(chiaki.expressive_notes([[60,550]]*5,row),[2])
        row['ringRepair']=dict(syllables=[3])
        self.assertEqual(chiaki.expressive_notes([[60,550]]*6,row),[2])

    def test_ring_repair_preserves_boundaries_and_other_notes(self):
        t=np.arange(60000)/40000
        y=.1*np.sin(2*np.pi*350*t)+.06*np.sin(2*np.pi*3500*t)
        result=chiaki.soften_ring(y,40000,[0,.5,1,1.5],{1},.35)
        self.assertTrue(np.array_equal(result[:22600],y[:22600]))
        self.assertTrue(np.array_equal(result[36000:],y[36000:]))
        def upper(x):
            return abs(np.fft.rfft(x[26000:32000])[525])
        self.assertLess(upper(result),.8*upper(y))

    def test_ring_repair_skips_liked_and_corrected_vowels(self):
        row={'textureReview':{'listener':[{'syllable':1,'issue':'natural'}]},
             'nasalTransition':{'syllable':2}}
        y=np.zeros(40000)
        flags={i:{'ring':.4} for i in (0,1)}
        with patch('singing_score.texture_review',return_value=flags):
            result,_=chiaki.ring_retry(None,('',[(60,500)]*2,[],None),y,row,
                SimpleNamespace(sample_rate=40000),None,None,None,None)
        self.assertIs(result,y)

    def test_central_nucleus_keeps_lip_transition_and_onset_exact(self):
        t=np.arange(40000)/40000
        y=.1*np.sin(2*np.pi*350*t)+.1*np.sin(2*np.pi*1400*t)
        result=chiaki.central_nucleus(y,40000,.2,.75)
        self.assertTrue(np.array_equal(result[:9280],y[:9280]))
        self.assertTrue(np.array_equal(result[23200:],y[23200:]))
        self.assertFalse(np.array_equal(result,y))
        self.assertIs(chiaki.central_nucleus(y,40000,.5,.75),y)

    def test_central_nucleus_requires_single_ah_then_m(self):
        from singing_phones import IDS,Sound
        ah=Sound(IDS['AH'],38,.55)
        m=Sound(IDS['M'],55,.98)
        self.assertTrue(chiaki.check_nucleus([ah,m],.58,1.16))
        for p in ('AA','OW','NG','N'):
            self.assertFalse(chiaki.check_nucleus([ah,Sound(IDS[p],45,.7),m],.58,1.16))
        self.assertFalse(chiaki.check_nucleus([Sound(IDS['AH'],38,.34),m],.58,1.16))

    def test_lip_closure_rejects_competing_nasals(self):
        from singing_phones import IDS,Sound
        m=Sound(IDS['M'],55,.98)
        self.assertEqual(chiaki.lip_closure([m],.58,1.16),m)
        for p in ('N','NG'):
            self.assertIsNone(chiaki.lip_closure([Sound(IDS[p],50,.72),m],.58,1.16))
        self.assertIsNone(chiaki.lip_closure([m],0,.58))

    def test_closure_only_eases_abrupt_falls(self):
        t=np.arange(40000)/40000
        x=.09*np.sin(2*np.pi*350*t)
        self.assertIs(chiaki.soften_closure(x,40000,.7),x)
        x+=.2*np.sin(2*np.pi*1400*t)*(t<.66)
        y=chiaki.soften_closure(x,40000,.7)
        self.assertFalse(np.array_equal(x,y))
        self.assertTrue(np.array_equal(x[:21200],y[:21200]))
        self.assertTrue(np.array_equal(x[29800:],y[29800:]))

    def test_central_resonance_preserves_boundaries_and_part_of_original(self):
        x=np.zeros(40000)
        y=chiaki.vowel_core(x,np.ones_like(x),[0,.5,1],1,40000,central=True)
        self.assertTrue(np.all(y[:23200]==0))
        self.assertTrue(np.all(y[36000:]==0))
        self.assertAlmostEqual(y.max(),.7)
        self.assertFalse(x.any())

    def test_central_vowel_skips_pickup_and_unrelated_notes(self):
        frame=512000/chiaki.RATE
        notes=[[61,round(50*frame)],[63,round(50*frame)]]
        timing=(['ah','hh','ah','m','ch','ah','n'],[28,6,36,8,9,33,8])
        self.assertEqual(chiaki.central_overrides(timing,notes,round(28*frame),{1},'ax'),
                         {5:('ah','ax')})
        self.assertEqual(chiaki.central_overrides(timing,notes,round(28*frame),{0},'ax'),
                         {2:('ah','ax')})

    def test_pitch_cue_is_local_and_unvoiced_frames_unchanged(self):
        import torch
        layer=torch.nn.Embedding(256,1)
        with torch.no_grad():
            layer.weight[:,0]=torch.arange(256)
        p=torch.full((1,270),100,dtype=torch.long)
        p[0,197]=1
        old=layer(p)
        new=chiaki.vowel_pitch_hook([[62,500],[64,500]],{1},0,.9)(layer,(p,),old)
        self.assertTrue(torch.equal(old[:,:177],new[:,:177]))
        self.assertTrue(torch.equal(old[:,214:],new[:,214:]))
        self.assertEqual(new[0,190,0],90)
        self.assertEqual(new[0,197,0],1)

    def test_conversion_only_replaces_the_sustain(self):
        x=np.zeros(40000)
        y=np.ones_like(x)
        result=chiaki.vowel_core(x,y,[0,.5,1],1,40000)
        self.assertTrue(np.all(result[:25600]==0))
        self.assertTrue(np.all(result[34000:]==0))
        self.assertEqual(result[30000],1.)
        self.assertLess(np.max(abs(np.diff(result))),.002)
        self.assertFalse(np.any(x))

    def test_vowel_controls_leave_consonants_and_rests_alone(self):
        from svs_pilot import vowel_controls
        phones=['SP','en/t','en/uw','en/n','en/eh']
        sizes=[2,4,32,4,12]
        gender,speed=vowel_controls(phones,sizes,{'uw':.35})
        self.assertEqual(gender.shape,(1,sum(sizes)))
        self.assertTrue(np.all(gender[0,:6]==0) and np.all(gender[0,38:]==0))
        self.assertTrue(np.all(speed[0,:6]==1) and np.all(speed[0,38:]==1))
        self.assertLess(gender[0,6],gender[0,16])
        np.testing.assert_allclose(gender[0,6:38],gender[0,6:38][::-1])
        flat,neutral=vowel_controls(phones,sizes,0.)
        self.assertTrue(np.all(flat==0) and np.all(neutral==1))

    def test_no_retry_of_liked_vowel(self):
        row={'uncertainSyllables':[1],'textureReview':{'listener':[{'issue':'natural','syllable':1}]}}
        audio=np.zeros(100)
        out,review=chiaki.retry_vowels(None,None,('on',[[61,550]],[1],None),
                                       audio,row,None,None,None,None,None,None)
        self.assertIs(out,audio)
        self.assertIs(review,row)

    def test_sustained_vowel_and_final_stop(self):
        d={'a':['AH'],'keep':['K','IY','P'],'still':['S','T','IH','L']}
        line=('still keep',[[63,520],[61,1030]],[], 'warm')
        score,offset,(phones,counts)=chiaki.phrase_plan(line,d,4)
        self.assertEqual(offset,0)
        self.assertEqual(score['lyrics'],'still keep a')
        self.assertEqual(sum(counts),round(1810*44100/512000))
        self.assertGreater(counts[phones.index('iy')],60)
        self.assertGreater(min(counts),0)

    def test_short_cluster_keeps_vowel_and_timing(self):
        d={'a':['AH'],'clear':['K','L','IH','R'],'skies':['S','K','AY','Z']}
        line=('clear skies',[[50,140],[55,1100]],[], 'warm')
        for _,shift,scale in chiaki.phrase_trials(line):
            score,offset,(phones,counts)=chiaki.phrase_plan(line,d,shift,scale)
            self.assertEqual(offset,320)
            self.assertEqual(score['notes'][0][0],50)
            self.assertEqual(sum(counts),round(1560*44100/512000))
            self.assertGreaterEqual(counts[phones.index('ih')],4)
            self.assertGreater(min(counts),0)

    def test_cluster_score_excludes_carriers(self):
        dictionary={'a':['AH'],'rain':['R','EY','N'],'taps':['T','AE','P','S'],'on':['AA','N']}
        notes=[[65,450],[64,410],[63,260]]
        line=('rain taps on',notes,[],None)
        row={'chiaki':{'mode':'original'}}
        windows=list(chiaki.cluster_windows([line],[row],dictionary))
        score,spans,(_,counts),_=chiaki.context_score(windows,dictionary,4)
        self.assertEqual(spans,[(0,0,2,320,860)])
        self.assertEqual(sum(counts),round(sum(t for _,t in score['notes'])*44100/512000))
        self.assertGreater(min(counts),0)
        row['textureReview']={'listener':[dict(issue='natural',syllable=2)]}
        self.assertFalse(list(chiaki.cluster_windows([line],[row],dictionary)))

    def test_cluster_never_replaces_an_existing_repair(self):
        line=('sun comes up',[[66,455]]*3,[],None)
        dictionary={'sun':['S','AH','N'],'comes':['K','AH','M','Z'],'up':['AH','P']}
        for row in [dict(chiaki=dict(mode='sung')),
                    dict(chiaki=dict(mode='original'),extraVowelRepair={'syllable':1})]:
            self.assertFalse(list(chiaki.cluster_windows([line],[row],dictionary)))

    def test_pitch_bounds(self):
        x=np.array([0.,220.,220.,220.])
        y=chiaki.contour(x,np.array([330.,0.,110.,440.]),1.)
        np.testing.assert_allclose(y,[0.,220.,220*2**(-2/12),220*2**(2/12)])

    def test_guard(self):
        with patch.object(chiaki.shutil,'disk_usage',return_value=SimpleNamespace(free=20*1024**3)):
            with self.assertRaises(RuntimeError):
                chiaki.guard('.')

    def test_uncertain_cannot_move(self):
        self.assertFalse(chiaki.safe(dict(matched=2,uncertainSyllables=[1]),
                                     dict(matched=2,uncertainSyllables=[2])))

    def run_score(self,accept):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            target=root/'song.wav'
            archive=root/'data/svs-pilot/Chiaki.zip'
            archive.parent.mkdir(parents=True)
            archive.touch()
            x=np.sin(np.arange(40000)*.04)*.1
            sf.write(target,x,40000)
            old=target.read_bytes()
            baseline=(['sing','on'],True,0)
            row=dict(matched=2,uncertainSyllables=[],textureReview={'listener':[dict(issue='natural',syllable=2)]})
            rows=[row]
            def review(stream,sr,lines,clips,report,diction,model):
                if 'chiaki' in report[0] and report[0]['chiaki']['mode']!='original' and not accept:
                    return [],False,1
                return baseline
            with patch.object(chiaki,'bank'),patch.object(chiaki,'guard'), \
                 patch.object(chiaki,'sing',return_value=x.copy()), \
                 patch.object(chiaki,'variants',return_value=[('sung',-x)]), \
                 patch('singing_score.review_export',side_effect=review), \
                 patch('singing_score.texture_review',return_value={}), \
                 patch('singing_score.recognize',return_value=[]), \
                 patch('singing_extra_vowel.detect',return_value=[]):
                emb=iter([np.array([0.,1.]),np.array([1.,0.]),np.array([1.,0.])])
                result,status=chiaki.audition(root,target,[{}],[('sing on',[[60,500],[61,500]],[],None)],
                    rows,SimpleNamespace(sample_rate=40000),SimpleNamespace(dictionary={}),None,
                    lambda a:next(emb),np.array([[1.,0.]]),baseline)
            self.assertEqual(result,baseline)
            if accept:
                self.assertIn('CHiAKi',status)
                self.assertNotEqual(old,target.read_bytes())
                self.assertEqual(old[-40000:],target.read_bytes()[-40000:])
            else:
                self.assertEqual(old,target.read_bytes())
                self.assertNotIn('chiaki',row)

    def test_exact_listener_protection(self):
        self.run_score(True)

    def test_whole_song_rollback(self):
        self.run_score(False)
