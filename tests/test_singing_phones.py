import sys, unittest
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import targets, candidates, Sound, verified, repair, patch_sound


class PronunciationTests(unittest.TestCase):
    def test_sustained_vowel_requires_consistent_guide_and_lead_context(self):
        from singing_phones import IDS,sung_vowel_evidence
        def block(center,vowel,last='D'):
            return [Sound(IDS[k],center+j,.95) for k,j in [('L',-10),(vowel,0),(last,10)]]
        audio=np.full(96000,.05,dtype='float32')
        def check(full,short,long):
            views=iter([block(40,short),block(40,'IY'),block(100,long),block(100,'IY')])
            return sung_vowel_evidence(audio,audio,full,block(150,'IY'),1,IDS['EY'],lambda _:next(views))
        self.assertEqual(check(block(150,'IY'),'IY','IY'),'shared delivery')
        self.assertEqual(check(block(150,'EY'),'EY','EY'),'guide supports correction')
        self.assertEqual(check(block(150,'EY'),'IY','EY'),'uncertain vowel')
        self.assertEqual(check(block(150,'EY','K'),'EY','EY'),'uncertain vowel')
        self.assertEqual(check([], 'IY','IY'),'uncertain vowel')

    def test_final_vowel_regression_cannot_clear_pending_warning(self):
        import sys
        from singing_phones import final_phone_checks,IDS
        from unittest.mock import MagicMock
        model=MagicMock()
        scan=dict(windows=[dict(start=0,end=1,status='ok')],pending=1,phoneEvents=[
            dict(start=.2,end=.28,heard='missing',target='N',status='review'),
            dict(start=.54,end=.76,heard='IY',target='EY',status='repaired')])
        marks=[Sound(IDS[k],i,.99) for i,k in [(6,'AE'),(12,'N'),(18,'D'),(25,'M'),(32,'EY'),(40,'D')]]
        bad=marks.copy()
        bad[4]=Sound(IDS['IY'],32,.99)
        lead=np.full(16000,.05,dtype='float32')
        with patch.dict(sys.modules,{'transformers':model}):
            with patch('singing_phones.recognize',side_effect=[bad,marks]):
                self.assertFalse(final_phone_checks(Path('.'),lead,lead,lead,16000,scan))
            self.assertEqual(scan['pending'],1)
            with patch('singing_phones.recognize',return_value=marks):
                self.assertTrue(final_phone_checks(Path('.'),lead,lead,lead,16000,scan))
            self.assertEqual(scan['pending'],0)
            self.assertEqual(scan['phoneEvents'][0]['status'],'confirmed')

    def test_confirm_missing_phone_only_with_reliable_guide_and_neighbors(self):
        from singing_phones import confirmed_voiced_phone,IDS
        marks=[Sound(IDS[k],t,.99) for k,t in [('AE',20),('N',30),('D',35)]]
        e=dict(start=1.6,end=1.68,heard='missing',target='N',status='review')
        self.assertTrue(confirmed_voiced_phone(e,1,marks,marks))
        for bad in [marks[1:],marks[:1]+marks[2:],marks+[marks[1]],
                    [marks[0],Sound(IDS['N'],30,.7),marks[2]],
                    [marks[0],marks[1],Sound(IDS['T'],35,.99)]]:
            self.assertFalse(confirmed_voiced_phone(e,1,marks,bad))
        self.assertFalse(confirmed_voiced_phone(e,0,marks,marks))

    def test_vowel_glide_is_local_and_rejects_unstable_notes(self):
        from singing_phones import vowel_glide
        t=np.arange(16000)/16000
        x=.1*np.sin(2*np.pi*330*t)+.04*np.sin(2*np.pi*660*t)
        f=np.full(100,330.)
        trials=list(vowel_glide(x,16000,(15,26),20,f))
        self.assertTrue(trials)
        for y in trials:
            np.testing.assert_array_equal(x[:4801],y[:4801])
            np.testing.assert_array_equal(x[8319:],y[8319:])
            self.assertTrue(np.isfinite(y).all())
        f[40]=0
        self.assertFalse(list(vowel_glide(x,16000,(15,26),20,f)))

    def setUp(self):
        self.rows = [(0.15,'we'),(.4,'she'),(.65,'sun')]
        self.dictionary = dict(we=('W','IY'),she=('SH','IY'),see=('S','IY'),sun=('S','AH','N'))
        self.expected = targets(self.rows,self.dictionary,[dict(pronunciationText='we see sun')])
        self.before = [Sound(p,i*5+10,.99) for i,p in enumerate([37,19,31,19,30,3,24])]
        self.after = self.before.copy()
        self.after[2] = Sound(30,20,.97)

    def test_written_word_overrides_incorrect_guide_only_with_context(self):
        self.assertEqual(list(candidates(self.expected,self.before,0)),[(2,30)])
        plain = targets(self.rows,self.dictionary,[dict(pronunciationText='we see rain')])
        self.assertEqual(plain[2][0],31)
        self.assertFalse(list(candidates(self.expected,self.before,4)))
        self.assertFalse(list(candidates(self.expected,self.after,0)))

    def test_skip_alternatives_and_uncertainty(self):
        self.dictionary['she(2)']=('S','IY')
        expected = targets(self.rows,self.dictionary,[])
        self.assertFalse(list(candidates(expected,self.after,0)))
        self.before[2]=Sound(31,20,.6)
        self.assertFalse(list(candidates(self.expected,self.before,0)))

    def test_protect_neighbors(self):
        self.assertTrue(verified(self.before,self.after,2,30))
        self.after[1] = Sound(14,15,.9)
        self.assertFalse(verified(self.before,self.after,2,30))
        self.assertFalse(verified(self.before,self.after[:-1],2,30))

    def test_voice_and_splice(self):
        x = np.random.default_rng(42).normal(0,.05,16000).astype('float32')
        rev = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                              refs=[],encoder=lambda a:1,f0=lambda a:np.zeros(100))
        metrics=dict(similarity=.68,guideSimilarity=.3,score=.63,medianCents=4,missing=.02,offNote=.03)
        for sim,accept in [(.59,False),(.68,True)]:
            with patch('singing_review.score',side_effect=[metrics,dict(metrics,similarity=sim)]):
                listen=iter([self.before,self.after])
                result,_,events=repair(rev,x,x,self.expected,0,lambda a:next(listen),lambda a:a)
                self.assertEqual(events[0]['status']=='repaired',accept)
                self.assertEqual(np.array_equal(x,result),not accept)
                np.testing.assert_array_equal(result[:18*320],x[:18*320])
                np.testing.assert_array_equal(result[23*320:],x[23*320:])


    def test_missing_consonant_requires_a_quiet_gap(self):
        from singing_phones import omissions
        heard = self.after[:2]+self.after[3:]
        audio = np.full(16000,.04,dtype=np.float32)
        def gaps():
            return list(omissions(self.expected,heard,0,audio,16000))
        self.assertFalse(gaps())
        audio[18*320:23*320]=0
        self.assertEqual(gaps(),[(2,30,(18,23))])
        heard[1] = Sound(19,15,.4)
        self.assertFalse(gaps())
        heard[1] = Sound(19,15,.99)
        heard[2] = Sound(19,42,.99)
        self.assertFalse(gaps())

    def test_insertion_needs_recognition_and_preserves_time(self):
        x = np.random.default_rng(9).normal(0,.05,16000).astype('float32')
        x[18*320:23*320]=0
        rev = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                              refs=[],encoder=lambda a:1,f0=lambda a:np.zeros(100))
        metrics=dict(similarity=.68,guideSimilarity=.3,score=.63,medianCents=4,missing=.02,offNote=.03)
        heard = self.after[:2]+self.after[3:]
        for result,accepted in [(heard,False),(self.after,True)]:
            with patch('singing_review.score',return_value=metrics):
                listen=iter([heard,result])
                out,_,events=repair(rev,x,x,self.expected,0,lambda a:next(listen),lambda a:a)
                self.assertEqual(events[0]['heard'],'missing')
                self.assertEqual(events[0]['status']=='repaired',accepted)
                self.assertEqual(np.array_equal(x,out),not accepted)
                np.testing.assert_array_equal(out[:18*320],x[:18*320])
                np.testing.assert_array_equal(out[23*320:],x[23*320:])

    def test_note_target_rejects_uncertain_melody(self):
        from singing_phones import note_target
        silence = np.zeros(100)
        pitch = np.full(100,220.)
        span = (20,26)
        np.testing.assert_allclose(note_target(pitch,silence,span,12),440)
        np.testing.assert_allclose(note_target(silence,pitch,span,0),220)
        pitch[52:] = 330
        self.assertIsNone(note_target(silence,pitch,span,0))
        self.assertIsNone(note_target(silence,silence,span,0))

    def test_pitch_synchronous_restore(self):
        from singing_phones import voiced_patch
        audio = (.1*np.sin(2*np.pi*200*np.arange(16000)/16000)).astype('float32')
        audio[3200:6400]=0
        args = (audio,16000,(10,20),(25,35),np.full(100,200.))
        self.assertIsNone(voiced_patch(*args,np.full(20,400.)))
        out = voiced_patch(*args,np.full(20,220.))
        section = out[3200:6400]
        self.assertAlmostEqual(np.argmax(abs(np.fft.rfft(section)))*5,220,delta=5)
        np.testing.assert_array_equal(out[:3200],audio[:3200])
        np.testing.assert_array_equal(out[6400:],audio[6400:])

    def test_missing_vowel_and_nasal_require_pitch_and_identity(self):
        for phone in (19,23):
            labels = [37,30,phone,29,phone,3,24]
            expected = [(p,.4,False) for p in labels]
            after = [Sound(p,i*5+10,.99) for i,p in enumerate(labels)]
            heard = after[:2]+after[3:]
            audio = (.1*np.sin(2*np.pi*220*np.arange(16000)/16000)).astype('float32')
            damaged = audio.copy()
            damaged[18*320:23*320]=0
            metrics=dict(similarity=.68,guideSimilarity=.3,score=.63,medianCents=4,missing=.02,offNote=.03)
            for hz,sim,accept in [(220,.68,True),(300,.68,False),(220,.60,False)]:
                def track(x):
                    notes = np.full(100,220.)
                    if x is not audio and x is not damaged:
                        notes[36:46]=hz
                    return notes
                rev = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                                      refs=[],encoder=lambda a:1,f0=track)
                with patch('singing_review.score',side_effect=[metrics,dict(metrics,similarity=sim)]):
                    listen=iter([heard,after])
                    out,_,events=repair(rev,audio,damaged,expected,0,lambda a:next(listen),lambda a:a)
                    self.assertEqual(events[0]['status']=='repaired',accept)
                    self.assertEqual(np.array_equal(out,damaged),not accept)

    def test_contextual_guess_in_digital_silence(self):
        from singing_phones import audible
        x = np.full(16000,.05,dtype='float32')
        phones = [Sound(19,20,.99), Sound(23,30,.99)]
        x[19*320:22*320]=0
        self.assertEqual(audible(phones,x,16000),phones[1:])
        x[20*320:21*320]=.05
        self.assertEqual(audible(phones,x,16000),phones)

    def test_unshifted_repeat_needs_matching_note(self):
        from singing_phones import natural_patch
        audio = np.full(16000,.05,dtype='float32')
        audio[3200:6400]=0
        args = (audio,16000,(10,20),(25,35),np.full(100,220.))
        self.assertIsNone(natural_patch(*args,np.full(20,300.)))
        out = natural_patch(*args,np.full(20,220.))
        self.assertEqual(out[4600],audio[8600])
        np.testing.assert_array_equal(out[:3200],audio[:3200])
        np.testing.assert_array_equal(out[6400:],audio[6400:])

    def test_timing_requires_continuous_voiced_neighbors(self):
        from singing_phones import crowded,make_room
        audio = (.1*np.sin(2*np.pi*200*np.arange(16000)/16000)).astype('float32')
        expected = [(p,.48,False) for p in [37,19,30,1,14,30,19]]
        heard = [Sound(p,i,.99) for p,i in zip([37,19,1,14,30,19],[5,14,34,38,42,46])]
        jobs = list(crowded(expected,heard,0,audio,16000))
        self.assertEqual(jobs,[(2,30,(22,26),(14,34))])
        pitch = np.full(100,200.)
        out = make_room(audio,16000,(14,34),(22,26),pitch)
        np.testing.assert_array_equal(out[:14*320],audio[:14*320])
        np.testing.assert_array_equal(out[34*320:],audio[34*320:])
        self.assertFalse(out[22*320:26*320].any())
        self.assertFalse(list(crowded(expected,heard,0,out,16000)))
        pitch[30:35]=300
        self.assertIsNone(make_room(audio,16000,(14,34),(22,26),pitch))
        self.assertFalse(list(crowded(expected,heard,2,audio,16000)))
        heard[1]=Sound(19,14,.6)
        self.assertFalse(list(crowded(expected,heard,0,audio,16000)))

    def test_crowded_repair_is_atomic(self):
        expected = [(p,.48,False) for p in [37,19,30,1,14,30,19]]
        heard = [Sound(p,i,.99) for p,i in zip([37,19,1,14,30,19],[5,14,34,38,42,46])]
        after = heard[:2]+[Sound(30,24,.99)]+heard[2:]
        audio = (.1*np.sin(2*np.pi*200*np.arange(16000)/16000)).astype('float32')
        audio[40*320:44*320] = np.random.default_rng(6).normal(0,.05,4*320)
        def track(x):
            notes=np.full(100,200.)
            if x is not audio:
                notes[44:52]=0
            return notes
        rev=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                            refs=[],encoder=lambda a:1,f0=track)
        metrics=dict(similarity=.68,guideSimilarity=.3,score=.63,medianCents=4,missing=.02,offNote=.03)
        for result,sim,accepted in [(heard,.68,False),(after,.58,False),(after,.68,True)]:
            with patch('singing_review.score',side_effect=[metrics,dict(metrics,similarity=sim)]):
                listen=iter([heard,result])
                out,_,events=repair(rev,audio,audio,expected,0,lambda a:next(listen),lambda a:a)
                self.assertEqual(events[0]['timingMs'],80)
                self.assertEqual(events[0]['status']=='repaired',accepted)
                self.assertEqual(np.array_equal(out,audio),not accepted)
                np.testing.assert_array_equal(out[:14*320],audio[:14*320])
                np.testing.assert_array_equal(out[34*320:],audio[34*320:])

class FastPhraseTests(unittest.TestCase):
    def setUp(self):
        self.labels = [5,30,21,29,19,23,5,30,21,29,19,23]
        self.expected = [(p,t/50,False) for p,t in zip(self.labels,[3,7,10,13,17,20,25,29,31,33,37,40])]
        self.full = [Sound(p,round(t*50),.99) for p,t,_ in self.expected]
        self.heard = self.full[:8]+self.full[9:]
        self.voice = (.08*np.sin(2*np.pi*200*np.arange(16000)/16000)).astype('float32')
        self.voice[9*320:11*320] += .03

    def test_cluster_requires_clear_repeat_and_order(self):
        from singing_phones import fast_groups
        def groups(heard):
            return list(fast_groups(self.expected,heard,0))
        self.assertEqual(groups(self.heard),[(6,9,[30,21,29],[(14,0,4)])])
        self.assertFalse(groups(self.full))
        wrong=self.heard.copy()
        wrong[7]=Sound(14,29,.99)
        self.assertFalse(groups(wrong))
        weak=self.heard.copy()
        weak[2]=Sound(21,10,.3)
        self.assertFalse(groups(weak))
        self.assertFalse(list(fast_groups(self.expected,self.heard,2)))

    def test_compression_preserves_release_and_length(self):
        from singing_phones import fit_group
        for trim in [True,False]:
            out=fit_group(self.voice,16000,(25,37),self.full[:5],trim)
            self.assertIsNotNone(out)
            np.testing.assert_array_equal(out[:25*320],self.voice[:25*320])
            np.testing.assert_array_equal(out[37*320:],self.voice[37*320:])
            self.assertGreater(np.max(out[25*320:37*320]),.10)
        self.assertIsNone(fit_group(self.voice,16000,(25,30),self.full[:5]))

    def test_verification_vetoes_late_vowel_and_missing_stop(self):
        from singing_phones import group_verified
        def check(after):
            return group_verified(self.heard,after,6,9,[30,21,29])
        self.assertTrue(check(self.full))
        self.assertFalse(check(self.heard))
        delayed=self.full.copy()
        delayed[10]=Sound(19,39,.99)
        self.assertFalse(check(delayed))

    def test_fast_phrase_keeps_voice_and_timing(self):
        from singing_phones import repair_groups
        rev = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                              refs=[],encoder=lambda a:1,f0=lambda a:np.full(100,200.))
        stats = dict(similarity=.68,guideSimilarity=.3,score=.63,medianCents=4,missing=.02,offNote=.03)
        for sim,accepted in [(.68,True),(.55,False)]:
            events=[]
            with patch('singing_review.score',side_effect=[stats]+[dict(stats,similarity=sim)]*4):
                result=repair_groups(rev,self.voice,self.voice,self.expected,0,
                                     lambda x:self.full,lambda x:x,self.heard,events)
            self.assertEqual(events[0]['status']=='repaired',accepted)
            self.assertEqual(events[0]['target'],'S K R')
            self.assertEqual(np.array_equal(result,self.voice),not accepted)
            np.testing.assert_array_equal(result[:25*320],self.voice[:25*320])
            np.testing.assert_array_equal(result[37*320:],self.voice[37*320:])

    def test_single_fast_consonant(self):
        from singing_phones import fast_groups
        expected=[(p,f/50,False) for p,f in [(5,4),(23,8),(19,12),(5,20),(23,24),(19,27)]]
        heard=[Sound(p,round(t*50),.99) for i,(p,t,_) in enumerate(expected) if i!=4]
        self.assertEqual(list(fast_groups(expected,heard,0)),[(3,4,[23],[(8,0,2)])])

class GeneratedPhoneTests(unittest.TestCase):
    def setUp(self):
        self.rev = SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,
                                   refs=[],encoder=lambda x:1,f0=lambda x:np.zeros(100))
        self.voice = np.full(16000,.05,dtype='float32')
        self.voice[18*320:23*320]=0
        self.seed = np.random.default_rng(8).normal(0,.05,16000).astype('float32')
        self.full = [Sound(p,10+i*5,.99) for i,p in enumerate([37,19,31,1,30,3,24])]
        self.heard = self.full[:2]+self.full[3:]
        self.expected = [(q.label,q.frame/50,False) for q in self.full]
        self.stats = dict(similarity=.68,guideSimilarity=.3,score=.63,medianCents=4,missing=.02,offNote=.03)

    def test_no_donor_in_song(self):
        for sim,accepted in [(.68,True),(.53,False)]:
            calls=[]
            def generate(pattern):
                calls.append(pattern)
                return [(self.seed,self.full[1:4])]
            with patch('singing_review.score',side_effect=[self.stats,dict(self.stats,similarity=sim)]*2):
                recognized=iter([self.heard,self.full,self.full])
                out,_,events=repair(self.rev,self.voice,self.voice,self.expected,0,
                                    lambda x:next(recognized),lambda x:x,generate)
            self.assertEqual(calls,[(19,31,1)])
            self.assertEqual(events[0].get('generated',False),accepted)
            self.assertEqual(np.array_equal(out,self.voice),not accepted)
            np.testing.assert_array_equal(out[:18*320],self.voice[:18*320])
            np.testing.assert_array_equal(out[23*320:],self.voice[23*320:])

    def test_failed_generation_stays_pending(self):
        out,_,events=repair(self.rev,self.voice,self.voice,self.expected,0,
                            lambda x:self.heard,lambda x:x,lambda pattern:[])
        np.testing.assert_array_equal(out,self.voice)
        self.assertEqual(events[0]['status'],'review')

    def test_no_generation_for_other_profiles_or_unavailable_speech(self):
        from singing_phones import generate_units
        with patch('singing_phones.speech_seed',side_effect=OSError) as seed:
            self.assertEqual(generate_units(self.rev,(19,31,1),None,None),[])
            seed.assert_not_called()
            self.rev.converter.profile={'profileId':'mousey-trained-v2'}
            self.assertEqual(generate_units(self.rev,(19,31,1),None,None),[])
            seed.assert_called_once()

    def test_generated_cluster_without_repeat(self):
        from singing_phones import repair_groups
        labels=[5,30,21,29,19,23]
        full=[Sound(p,f,.99) for p,f in zip(labels,[5,9,12,15,19,22])]
        expected=[(p.label,p.frame/50,False) for p in full]
        heard=full[:2]+full[3:]
        self.voice.fill(.05)
        self.rev.f0=lambda x:np.full(100,200.)
        events=[]
        with patch('singing_review.score',return_value=self.stats):
            out=repair_groups(self.rev,self.voice,self.voice,expected,0,lambda x:full,
                              lambda x:x,heard,events,lambda pattern:[(self.seed,full[:5])])
        self.assertTrue(events[0]['generated'])
        self.assertEqual(len(out),len(self.voice))
        np.testing.assert_array_equal(out[19*320:],self.voice[19*320:])
