import sys,unittest
from pathlib import Path
import numpy as np
from unittest.mock import patch
from types import SimpleNamespace
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phrasing import held_notes,choose_gap,vibrate,air,perform
from singing_review import lyric_shape

class Phrasing(unittest.TestCase):
    def test_score_excitation_inside_decoder(self):
        import torch
        from trained_voice import TrainedVoice
        class Generator(torch.nn.Module):
            def forward(self):
                wave=torch.ones(1,1400,1)
                mask=wave.clone()
                mask[:,710]=0
                return wave,mask,wave*.01
        source=Generator()
        c=TrainedVoice.__new__(TrainedVoice)
        c.sample_rate=1000
        c.net=SimpleNamespace(dec=SimpleNamespace(m_source=SimpleNamespace(l_sin_gen=source)))
        c.render=lambda *a,melody:(source()[0].flatten(),melody)
        hz=np.full(100,200.)
        for style in ('airy','firm','catch'):
            y,p=c.expressive_render(np.ones(10),hz,style,window=(.5,.1,.8))
            self.assertTrue(torch.all(y[:600]==1) and torch.all(y[800:]==1))
            self.assertEqual(y[710],1)
            self.assertGreater((y[700]-1)*(1 if style=='firm' else -1),0)
            self.assertEqual(p[50]<200,style=='catch')
            self.assertEqual(p[70],200)
            self.assertFalse(source._forward_hooks)
        self.assertTrue(np.all(hz==200))
        y,_=c.expressive_render(np.ones(10),hz,'firm',window=(.5,.1,.8),texture=(.7,.7))
        self.assertGreater(y[670],1)
        self.assertLess(y[730],1)
        self.assertTrue(torch.all(y[:600]==1) and torch.all(y[800:]==1))
        self.assertEqual(y[710],1)
        self.assertFalse(source._forward_hooks)
        control=np.zeros(100)
        control[49:53]=.1
        y,_=c.expressive_render(np.ones(10),hz,'neutral',pressure_curve=control)
        self.assertGreater(y[700],1)
        self.assertEqual(y[710],1)
        self.assertTrue(torch.all(y[:680]==1) and torch.all(y[740:]==1))
        self.assertFalse(source._forward_hooks)

    def test_learned_tone_is_bounded_and_listener_votes_override_it(self):
        from singing_phrasing import vocal_color,performance_reference
        from singing_listener import tone_profile
        sr=16000
        t=np.arange(sr)/sr
        x=sum(.08*np.sin(2*np.pi*f*t) for f in (300,2100,5100))
        pitch=np.full(100,300.)
        part=dict(mood='tender',gesture='hold')
        ref=dict(tone=tone_profile(x,sr),songs=3,sameGenre=True)
        self.assertIsNone(performance_reference(ref,[dict(vote='less')]))
        self.assertIsNone(performance_reference(dict(ref,songs=1),None))
        self.assertIsNone(performance_reference(dict(ref,tone=[np.nan,0,1]),None))
        self.assertIs(performance_reference(ref,None),ref)
        y,amount=vocal_color(x,sr,pitch,part,reference=ref)
        self.assertEqual(amount,.55)
        self.assertAlmostEqual(x.std(),y.std(),delta=.001)
        self.assertEqual(vocal_color(x,sr,pitch,part,reference=dict(ref,sameGenre=False))[1],.8)
        self.assertEqual(vocal_color(x,sr,pitch,part,reference=dict(ref,tone=[-45,-60,4]))[1],1.)

    def test_beat_placement_keeps_pitch_and_neighboring_audio_intact(self):
        from singing_phrasing import rhythm_plan,move_phrase
        quiet=np.ones(140,dtype=bool)
        quiet[50:95]=False
        x=np.zeros(140*160)
        x[8000:15200]=.2*np.sin(2*np.pi*330*np.arange(7200)/16000)
        for mood,d,ms in [('joyful',4,-14),('wistful',2,14)]:
            part=dict(mood=mood,arc=dict(intensity=d))
            plan=rhythm_plan(part,[100,150,200],100,quiet,~quiet)
            self.assertEqual(plan,(50,95,ms,150,150))
            y=move_phrase(x,16000,*plan[:3])
            self.assertEqual(len(y),len(x))
            np.testing.assert_array_equal(y,np.roll(x,16*ms))
            self.assertIsNone(rhythm_plan(part,[100,150,211],100,quiet,~quiet))
            self.assertIsNone(rhythm_plan(part,[100,150,200],110,quiet,~quiet))
            self.assertIsNone(rhythm_plan(part,[100,150,200],100,quiet,quiet))
            self.assertIsNone(rhythm_plan(part,[],100,quiet,~quiet))
            onset=~quiet
            onset[50:57]=False
            self.assertEqual(rhythm_plan(part,[107,157,207],100,quiet,onset),(50,95,ms,157,157))
        self.assertIsNone(rhythm_plan(dict(mood='neutral'),[100,150,200],100,quiet,~quiet))

    def test_slide_smooths_both_directions_without_moving_anchors(self):
        from singing_phrasing import slide_plan,ornament_audio
        from scipy.signal import hilbert
        part=dict(mood='tender',gesture='hold')
        for direction in (-1,1):
            f=330*2**(direction*np.interp(np.arange(60),[28,31],[0,200])/1200)
            v=np.full(60,.1)
            a,b,kind,depth=slide_plan(part,f,f,v)
            self.assertEqual((kind,b-a),('slide',24))
            freq=np.interp(np.arange(3840)/160,np.arange(24),f[a:b])
            x=np.sin(2*np.pi*np.cumsum(freq)/16000)
            y=ornament_audio(x,kind,depth,f[a:b])
            np.testing.assert_array_equal(y[[0,-1]],x[[0,-1]])
            def steepness(w):
                hz=np.diff(np.unwrap(np.angle(hilbert(w))))*16000/(2*np.pi)
                return np.max(abs(np.diff(1200*np.log2(hz[640:-640:160]))))
            self.assertLess(steepness(y),steepness(x))
            self.assertIsNone(slide_plan(dict(part,gesture='accent'),f,f,v))
            self.assertIsNone(slide_plan(part,f,f*2,v))
            self.assertIsNone(slide_plan(part,f,f,np.zeros_like(v)))
            v[29]=0
            self.assertIsNone(slide_plan(part,f,f,v))

    def test_light_high_notes_taper_harmonics_and_protect_lower_notes(self):
        from singing_phrasing import light_high_notes
        sr=16000
        f=np.repeat([330.,550.,550.],60)
        phase=2*np.pi*np.cumsum(np.repeat(f,160))/sr
        x=.08*(np.sin(phase)+.65*np.sin(2*phase)+.55*np.sin(3*phase))
        part=dict(mood='tender',arc=dict(intensity=2))
        guide=f.copy()
        guide[112:135]=0
        y,info=light_high_notes(x,sr,f,guide,part)
        self.assertLess(info['peakDb'],0)
        np.testing.assert_array_equal(x[:60*160],y[:60*160])
        np.testing.assert_array_equal(x[112*160:135*160],y[112*160:135*160])
        self.assertAlmostEqual(x.std(),y.std(),delta=.0002)
        region=slice(75*160,100*160)
        def ratio(h):
            carrier=np.sin(h*phase[region])
            return (y[region]@carrier)/(x[region]@carrier)
        self.assertLess(ratio(3),ratio(2))
        self.assertLess(ratio(2),ratio(1))
        for other in (dict(part,gesture='accent'),dict(part,mood='defiant'),dict(part,arc=dict(intensity=4))):
            self.assertIsNone(light_high_notes(x,sr,f,f,other))
        self.assertIsNone(light_high_notes(.1*np.sin(phase),sr,f,f,part))
        self.assertIsNone(light_high_notes(x,sr,f,f*2,part))
        self.assertIsNone(light_high_notes(x+.12*np.sin(9*phase),sr,f,f,part))

    def test_power_tracks_harmonics_without_lifting_level_or_uncertain_frames(self):
        from singing_phrasing import vocal_power
        sr=16000
        f=np.full(150,350.)
        phase=2*np.pi*350*np.arange(24000)/sr
        x=.1*(np.sin(phase)+.55*np.sin(2*phase))
        part=dict(mood='defiant',arc=dict(section='chorus',intensity=5))
        guide=f.copy()
        guide[65:85]=0
        y,info=vocal_power(x,sr,f,guide,part)
        def balance(wave):
            return (wave@np.sin(2*phase))/(wave@np.sin(phase))
        self.assertGreater(balance(y),1.1*balance(x))
        self.assertAlmostEqual(x.std(),y.std(),delta=.0002)
        np.testing.assert_array_equal(x[65*160:85*160],y[65*160:85*160])
        self.assertLessEqual(info['peakDb'],2.2)
        build,_=vocal_power(x,sr,f,guide,dict(part,arc=dict(section='build',intensity=4)))
        self.assertLess(balance(build),balance(y))
        for other in (dict(part,mood='wistful'),dict(part,arc=dict(section='verse',intensity=5)),
                      dict(part,arc=dict(section='chorus',intensity=3))):
            self.assertIsNone(vocal_power(x,sr,f,f,other))
        self.assertIsNone(vocal_power(x+.1*np.sin(13*phase),sr,f,f,part))
        self.assertIsNone(vocal_power(x,sr,f,f*2,part))

    def test_phonation_needs_matching_steady_pitch_and_intent(self):
        from singing_phrasing import phonation_plan
        pitch=np.full(100,330.)
        energy=np.full(100,.07)
        for mood,intensity,style in [('defiant',5,'firm'),('tender',2,'airy')]:
            part=dict(mood=mood,arc=dict(intensity=intensity))
            a,b,kind=phonation_plan(part,pitch,pitch,energy)
            self.assertEqual(kind,style)
            self.assertTrue(0<a<b<100)
            self.assertIsNone(phonation_plan(part,pitch,2*pitch,energy))
            self.assertIsNone(phonation_plan(part,pitch[:45],pitch,energy))
            self.assertIsNone(phonation_plan(part,pitch,pitch,energy*0))
        self.assertIsNone(phonation_plan(dict(mood='neutral'),pitch,pitch,energy))

    def test_source_hook_leaves_unvoiced_audio_and_model_state_intact(self):
        import torch
        from trained_voice import TrainedVoice
        class Generator(torch.nn.Module):
            def forward(self):
                return torch.ones(2),torch.tensor([1.,0.]),torch.tensor([.01,.02])
        source=Generator()
        c=TrainedVoice.__new__(TrainedVoice)
        c.net=SimpleNamespace(dec=SimpleNamespace(m_source=SimpleNamespace(l_sin_gen=source)))
        c.render=lambda *a,**kw:source()[0]
        state=torch.get_rng_state()
        for style,direction in [('airy',-1),('firm',1)]:
            voiced,quiet=c.expressive_render(np.ones(5),np.ones(1),style)
            self.assertGreater((voiced-1)*direction,0)
            self.assertEqual(quiet,1)
            self.assertTrue(torch.equal(source()[0],torch.ones(2)))
            self.assertTrue(torch.equal(state,torch.get_rng_state()))
        def fail(*args,**kw):
            raise ValueError('interrupted trial')
        c.render=fail
        with self.assertRaises(ValueError):
            c.expressive_render(np.ones(5),np.ones(1),'airy')
        self.assertFalse(source._forward_hooks)

    def test_feedback_outweighs_good_takes_without_leaking_to_other_gestures(self):
        from singing_phrasing import ornament_preference,mark_ornament
        m=dict(similarity=.7,offNote=.01,score=.66)
        event=mark_ornament(dict(kind='run',direction='down'),m,m,None)
        self.assertTrue(event['strong'])
        self.assertFalse(mark_ornament({},m,dict(m,score=.65),None)['strong'])
        history=[event]*8
        self.assertEqual(ornament_preference(history,'run'),(1,'takes','down'))
        history.append(dict(kind='run',vote='less'))
        self.assertEqual(ornament_preference(history,'run'),(-2,'listener',None))
        self.assertEqual(ornament_preference(history,'turn'),(0,None,None))
        self.assertEqual(ornament_preference([event],'run'),(0,None,None))
    def test_run_requires_stable_chord_rhythm_and_scale(self):
        from singing_phrasing import run_plan
        chroma=np.zeros((12,150))
        chroma[[0,4,9]]=1
        music=dict(key='9:minor',scale={0,2,4,5,7,9,11},beats=np.array([50,100,150]),chroma=chroma)
        cue=(105,155,'turn',40)
        pitch=np.full(200,440.)
        event=run_plan(music,0,cue,pitch)
        self.assertEqual(event['notes'],[69,71,67,69])
        pitch[:60]=500
        self.assertEqual(run_plan(music,0,cue,pitch)['notes'],[69,67,71,69])
        self.assertIsNone(run_plan(None,0,cue,pitch))
        self.assertIsNone(run_plan(dict(music,scale={0,4,9}),0,cue,pitch))
        self.assertIsNone(run_plan(dict(music,beats=np.array([30,100,150])),0,cue,pitch))
        chroma[:,63:]=0
        chroma[[2,5,9],63:]=1
        self.assertIsNone(run_plan(music,0,cue,pitch))

    def test_run_audio_matches_preplanned_notes_and_absolute_timing(self):
        from singing_phrasing import run_audio,run_target
        from scipy.signal import hilbert
        event=dict(start=4.5,end=4.8)
        base=np.full(100,440.)
        goal=run_target(base,4,[event])
        np.testing.assert_array_equal(base,np.full(100,440.))
        np.testing.assert_allclose(goal[:50],440)
        np.testing.assert_allclose(goal[80:],440)
        np.testing.assert_allclose(goal[[56,72]],440*2**(np.array([2,-2])/12))
        x=np.sin(np.arange(4800)*2*np.pi*440/16000)
        y=run_audio(x)
        np.testing.assert_array_equal(x[[0,-1]],y[[0,-1]])
        measured=np.diff(np.unwrap(np.angle(hilbert(y))))*16000/(2*np.pi)
        np.testing.assert_allclose(measured[160::160],goal[51:80],atol=2)
    def test_ornament_veto_keeps_previously_accepted_color(self):
        sr=16000
        x=.1*np.sin(np.arange(4*sr)*2*np.pi*330/sr)
        review=SimpleNamespace(converter=SimpleNamespace(sample_rate=sr),refs=None,shift=0,
             f0=lambda y:np.full(len(y)//160,330.),encoder=lambda y:None)
        parts=[dict(start=1,end=3,mood='hopeful',gesture='swell')]
        metrics=dict(similarity=.65,guideSimilarity=.4,offNote=0,missing=0,medianCents=1,score=.64)
        with patch('singing_phrasing.vocal_color',side_effect=lambda audio,*args:(audio*.95,1.)), \
             patch('singing_phrasing.score',side_effect=[metrics,metrics,dict(metrics,similarity=.45)]):
            y,notes=perform(review,x,x,parts)
            self.assertNotIn('ornament',notes[0])
            self.assertIn('timbreStrength',notes[0])
            np.testing.assert_array_equal(y[sr:3*sr],x[sr:3*sr]*.95)
    def test_ornaments_require_a_matching_stable_vowel(self):
        from singing_phrasing import ornament_plan
        f=np.full(120,330.)
        v=np.full(120,.1)
        for gesture,kind in [('accent','scoop'),('swell','turn'),('release','fall')]:
            p=dict(mood='joyful',gesture=gesture)
            a,b,name,amount=ornament_plan(p,f,f,v)
            self.assertEqual(name,kind)
            self.assertTrue(0<a<b<120 and amount<=40)
        self.assertIsNone(ornament_plan(dict(p,gesture='hold'),f,f,v))
        self.assertIsNone(ornament_plan(p,f,2*f,v))
        self.assertIsNone(ornament_plan(p,f,np.linspace(330,360,120),v))
        self.assertIsNone(ornament_plan(p,f[:44],f,v))
        vibrato=f*2**(.03*np.sin(np.arange(120)*.32))
        self.assertIsNone(ornament_plan(p,vibrato,vibrato,v))
        v[55:60]=0
        self.assertIsNone(ornament_plan(p,f,f,v))

    def test_catch_needs_emotional_context_and_stable_volume(self):
        from singing_phrasing import ornament_plan,ornament_audio
        pitch=np.full(100,330.)
        v=np.full(100,.1)
        part=dict(gesture='release',mood='wistful',arc=dict(intensity=4))
        a,b,kind,depth=ornament_plan(part,pitch,pitch,v)
        self.assertEqual((kind,b-a),('catch',24))
        for other in [dict(part,mood='joyful'),dict(part,arc=dict(intensity=2))]:
            self.assertNotEqual(ornament_plan(other,pitch,pitch,v)[2],'catch')
        v[a+8]=.05
        self.assertNotEqual(ornament_plan(part,pitch,pitch,v)[2],'catch')
        wave=np.sin(2*np.pi*330*np.arange(3840)/16000)
        out=ornament_audio(wave,kind,depth)
        self.assertLess(out[1450:1700].std(),.85*wave[1450:1700].std())
        self.assertAlmostEqual(out[-500:].std(),wave[-500:].std(),delta=.01)

    def test_ornaments_preserve_boundaries_and_return_to_note(self):
        from singing_phrasing import ornament_audio
        from scipy.signal import hilbert
        x=np.sin(2*np.pi*300*np.arange(8000)/16000)
        for kind in ('turn','scoop','fall','catch'):
            y=ornament_audio(x,kind,40)
            self.assertEqual(len(x),len(y))
            np.testing.assert_array_equal(x[[0,-1]],y[[0,-1]])
            pitch=np.diff(np.unwrap(np.angle(hilbert(y))))*16000/(2*np.pi)
            cents=1200*np.log2(pitch[100:-100]/300)
            self.assertLess(np.max(abs(cents)),42)
            self.assertGreater(np.max(abs(cents)),35)
            self.assertLess(abs(np.mean(cents)),1)
    def test_register_tracks_glide_and_protects_uncertain_audio(self):
        from singing_phrasing import register_blend
        sr=16000
        pitch=np.interp(np.arange(300),[0,80,180,299],[200,200,600,600])
        phase=2*np.pi*np.cumsum(np.repeat(pitch,160))/sr
        x=.1*(np.sin(phase)+np.sin(2*phase))
        guide=pitch.copy()
        guide[130:150]=0
        y,stats=register_blend(x,sr,pitch,guide,'tender')
        strong,_=register_blend(x,sr,pitch,guide,'defiant')
        self.assertLess(stats['minDb'],0)
        self.assertGreater(stats['maxDb'],1)
        def ratio(audio,start,f):
            spectrum=abs(np.fft.rfft(audio[start:start+8000]))
            return spectrum[f//2]/spectrum[f]
        self.assertLess(ratio(y,1600,200),.97)
        self.assertGreater(ratio(y,35200,600),ratio(strong,35200,600))
        np.testing.assert_array_equal(x[130*160:150*160],y[130*160:150*160])
        self.assertAlmostEqual(y.std(),x.std(),delta=.0005)
        self.assertIsNone(register_blend(x,sr,pitch,pitch*2,'tender'))
        self.assertIsNone(register_blend(x,sr,pitch,pitch,'neutral'))

    def test_register_bridge_softens_a_tone_step_in_both_directions(self):
        from singing_phrasing import register_blend,register_bridge
        sr=16000
        for direction in (1,-1):
            f=330*2**(direction*np.linspace(-5,5,80)/12)
            phase=2*np.pi*np.cumsum(np.repeat(f,160))/sr
            one,two=np.sin(phase),np.sin(2*phase)
            gain=np.repeat(np.where(np.arange(80)<40,.8,1.35),160)
            x=.08*(gain*one+two)/np.sqrt(1+gain**2)
            y,stats=register_blend(x,sr,f,f,'tender')
            self.assertGreater(stats['bridgeFrames'],0)
            def jump(audio):
                def balance(i):
                    r=slice(i*160,(i+4)*160)
                    return 20*np.log10((audio[r]@one[r])/(audio[r]@two[r]))
                return abs(balance(40)-balance(36))
            self.assertLess(jump(y),jump(x))
            self.assertAlmostEqual(x.std(),y.std(),delta=.0005)
            np.testing.assert_array_equal(register_bridge(x,sr,np.full(80,330.)),0)
            np.testing.assert_array_equal(register_bridge(.08*one,sr,f),0)

    def test_centered_vibrato_needs_no_register_change(self):
        from singing_phrasing import register_blend
        f=329*2**(.04*np.sin(np.arange(100)*.3))
        x=.1*np.sin(np.cumsum(np.repeat(f,160))*2*np.pi/16000)
        self.assertIsNone(register_blend(x,16000,f,f,'joyful'))

    def test_color_changes_harmonics_without_moving_pitch_or_unvoiced_audio(self):
        from singing_phrasing import vocal_color
        sr=16000
        t=np.arange(sr)/sr
        x=sum(.08*np.sin(2*np.pi*f*t) for f in (300,2100,5100))
        pitch=np.full(100,300.)
        pitch[40:60]=0
        def presence(audio):
            spec=abs(np.fft.rfft(audio))
            return spec[2100]/spec[300]
        for mood,sign in [('tender',-1),('defiant',1)]:
            y,strength=vocal_color(x,sr,pitch,dict(mood=mood,gesture='hold'))
            self.assertGreater(sign*(presence(y)-presence(x)),.025)
            np.testing.assert_array_equal(x[6400:9600],y[6400:9600])
            self.assertAlmostEqual(x.std(),y.std(),delta=.001)
            self.assertEqual(300+np.argmax(abs(np.fft.rfft(y))[300:400]),300)
            self.assertEqual(strength,1)
        self.assertIsNone(vocal_color(x,sr,pitch,dict(mood='neutral')))
        self.assertIsNone(vocal_color(x,sr,pitch*0,dict(mood='tender')))

    def test_votes_can_reduce_or_reject_color(self):
        from singing_phrasing import vocal_color
        t=np.arange(16000)/16000
        x=.1*(np.sin(600*np.pi*t)+np.sin(4200*np.pi*t))
        args=(x,16000,np.full(100,300.),dict(mood='joyful'),[{}])
        with patch('singing_listener.preference_cost',side_effect=[.01,0.,0.]):
            self.assertEqual(vocal_color(*args)[1],.55)
        with patch('singing_listener.preference_cost',side_effect=[.01,.005,0.]):
            self.assertIsNone(vocal_color(*args))

    def test_focus_requires_one_matching_word(self):
        from singing_phrasing import locate_focus
        part=dict(start=0,end=4)
        plan=[dict(**part,focus=dict(word='home',action='soften'))]
        locate_focus([part],plan,[('home',1,2),('home',2,3)])
        self.assertNotIn('focusSpan',part)
        locate_focus([part],plan,[('Home!',1,2),('homes',2,3)])
        self.assertEqual(part['focusSpan'],(1,2,'soften'))

    def test_shape_preserves_consonants_and_zero_crossings(self):
        from singing_phrasing import shape_focus
        f0=np.zeros(100)
        f0[20:80]=200
        x=.1*np.sin(np.arange(16000)*np.pi/40)
        for action,direction in [('emphasize',1),('soften',-1)]:
            y=x.copy()
            self.assertTrue(shape_focus(y,16000,f0,(.1,.9,action),0))
            self.assertGreater(direction*(y.std()-x.std()),0)
            np.testing.assert_array_equal(np.sign(x),np.sign(y))
            np.testing.assert_array_equal(x[:3200],y[:3200])
            np.testing.assert_array_equal(x[12800:],y[12800:])
        self.assertIsNone(shape_focus(x,16000,f0,(.1,.9,'sustain'),0))
        y=x*np.linspace(1,.15,len(x))
        prior=y.copy()
        self.assertTrue(shape_focus(y,16000,f0,(.1,.9,'sustain'),0))
        self.assertGreater(y[9000:11000].std(),prior[9000:11000].std())

    def test_gaps(self):
        quiet=np.zeros(800,bool)
        quiet[100:155]=True
        p=dict(start=1.55,end=6,breath='before')
        a,b=choose_gap(p,quiet,[])
        self.assertTrue(100<a<b<155)
        self.assertIsNone(choose_gap(p,quiet,[1.2]))
        self.assertIsNone(choose_gap(dict(p,breath='skip'),quiet,[]))
        self.assertIsNone(choose_gap(p,~quiet & False,[]))

    def test_sustains_not_slides_or_existing_vibrato(self):
        self.assertFalse(list(held_notes(np.zeros(100))))
        self.assertFalse(list(held_notes(np.ones(40)*330)))
        self.assertFalse(list(held_notes(np.linspace(170,420,100))))
        natural=330*2**(28*np.sin(np.arange(150)*2*np.pi*5/100)/1200)
        self.assertTrue(all(depth>19 for _,_,depth in held_notes(natural)))
        self.assertEqual(len(list(held_notes(np.ones(140)*330))),1)

    def test_modulation_is_centered_and_delayed(self):
        from scipy.signal import hilbert
        t=np.arange(80000)/40000
        x=np.sin(2*np.pi*330*t)
        y=vibrate(x,40000,24,23)
        self.assertEqual(len(y),len(x))
        np.testing.assert_allclose(x[:4000],y[:4000],atol=1e-6)
        hz=np.diff(np.unwrap(np.angle(hilbert(y))))*40000/(2*np.pi)
        cents=1200*np.log2(hz[20000:-6000]/330)
        self.assertLess(abs(np.mean(cents)),2)
        self.assertTrue(19<np.percentile(abs(cents),95)<28)

    def test_intake_fades(self):
        x=air(10000,40000,8)
        self.assertTrue(np.isfinite(x).all())
        self.assertAlmostEqual(x[0],0)
        self.assertAlmostEqual(x[-1],0)

    def test_passage_protection_and_confidence(self):
        sr=40000
        t=np.arange(sr*6)/sr
        x=(.12*np.sin(2*np.pi*320*t)).astype('float32')
        x[sr:sr*2]=0
        g=np.ones(6*16000,dtype='float32')*.1
        g[16000:32000]=0
        p=dict(start=2,end=5,mood='hopeful',gesture='hold',breath='before',vibrato='warm')
        _,parts=lyric_shape(x,sr,[p])
        review=SimpleNamespace(converter=SimpleNamespace(sample_rate=sr),refs=None,shift=0,
             f0=lambda y:np.where(np.mean(y[:len(y)//160*160].reshape(-1,160)**2,axis=1)<1e-8,0,320.),encoder=lambda y:None)
        with patch('singing_phrasing.score',return_value={}),patch('singing_phrasing.keeps_voice',return_value=True):
            y,notes=perform(review,g,x,parts)
            self.assertIn('breathAt',notes[0])
            self.assertGreater(notes[0]['depth'],0)
            self.assertTrue(np.array_equal(x[:sr],y[:sr]))
            self.assertTrue(np.array_equal(x[5*sr:],y[5*sr:]))
        with patch('singing_phrasing.score',return_value={}), \
             patch('singing_phrasing.vocal_color',side_effect=lambda audio,*args:(audio*.9,1.)), \
             patch('singing_phrasing.keeps_voice',side_effect=[False,True]):
            retry,notes=perform(review,g,x,parts)
            self.assertIn('breathAt',notes[0])
            self.assertNotIn('timbreStrength',notes[0])
            self.assertFalse(np.array_equal(x,retry))
        with patch('singing_phrasing.score',return_value={}),patch('singing_phrasing.keeps_voice',return_value=False):
            y,notes=perform(review,g,x,parts)
            self.assertTrue(np.array_equal(x,y))
            self.assertNotIn('depth',notes[0])

