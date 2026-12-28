import unittest
from unittest.mock import patch
import numpy as np
from singing_ja_review import choose, same, signature, clean


class Review(unittest.TestCase):
    def test_carry_identity_preserves_gaps_and_unselected_lines(self):
        import torch
        from singing_ja_voice import carry_identity
        h=torch.zeros(1,4,94)
        f=torch.full((1,94),200.)
        ref=(torch.ones(1,4,34),torch.zeros(1,34))
        features,pitch=carry_identity((h,f),{1:ref},[(0,400),(500,800)],2,{1:(.98,.95)})
        self.assertTrue(torch.equal(features[...,:53],h[...,:53]))
        self.assertTrue(torch.equal(features[...,82:],h[...,82:]))
        self.assertGreater(features[...,64].min(),.9)
        self.assertFalse(((pitch>0)&(pitch<200)).any())
        self.assertFalse(h.any())
        self.assertEqual(f.min(),200)

    def test_capture_releases_hook_after_failure(self):
        import torch
        from types import SimpleNamespace
        from singing_ja_voice import capture_line
        layer=torch.nn.Identity()
        voice=SimpleNamespace(net=SimpleNamespace(dec=layer))
        with patch('singing_ja_voice.sing_line',side_effect=ValueError),self.assertRaises(ValueError):
            capture_line(None,voice,{},0,{},0)
        self.assertFalse(layer._forward_pre_hooks)

    def test_continuous_controls_carry_through_link(self):
        from svs_pilot import verse_controls
        from singing_ja_voice import continuous_score,verse_plan
        lines=[dict(notes=[[65,300]]*12,ja_morae=['a']*12)]*3
        reports=[dict(verse=dict(v,scale=1.),guidedMorae=[0]) for v in verse_plan(lines)]
        score,focus,spans=continuous_score(lines,reports)
        self.assertEqual(focus,[0,13,26])
        self.assertEqual(score['ja_morae'][12::13],['SP','AP'])
        controls=verse_controls(score['_sections'],1024,24)
        self.assertTrue(np.isfinite(controls).all())
        self.assertGreater(controls[2,0,338],0)
        self.assertLess(controls[2,0,664],0)
        self.assertEqual(spans[-1][1],sum(d for p,d in score['notes']))

    def test_continuous_rejects_local_identity_drift(self):
        from singing_ja_voice import reviewed_flow,verse_plan
        lines=[dict(notes=[[65,300]]*5,ja_morae=['a']*5)]*2
        reports=[dict(verse=dict(v,scale=1.),connected=dict(accepted=True)) for v in verse_plan(lines)]
        clips=[np.zeros(60000),np.zeros(3400),np.zeros(60000)]
        with patch('singing_ja_voice.continuous_take',return_value=np.ones(123400)*.1), \
             patch('singing_ja_full.check_space'),patch('singing_ja_full.identity_ok',side_effect=[True,True,False]):
            reviewed_flow(None,None,None,None,lines,clips,reports,42,40000)
        self.assertFalse(reports[0]['continuous']['accepted'])
        self.assertEqual(len(clips),3)

    def test_inhale_only_occupies_long_rest(self):
        from singing_ja_voice import verse_air
        line=np.linspace(-.12,.12,40000,dtype='float32')
        clips=[line,np.zeros(3400),line,np.zeros(13800),line]
        with patch('svs_pilot.sing',return_value=np.sin(np.arange(11466)*.3)) as sing:
            trial,joins=verse_air(None,[dict(notes=[[65,230]])]*3,clips,
                                  [dict(verse=dict(intent='joy'))]*3,42,40000)
        self.assertEqual(sing.call_count,1)
        self.assertEqual([j['inhaleMs'] for j in joins],[0,260])
        self.assertEqual(list(map(len,trial)),list(map(len,clips)))
        self.assertFalse(trial[1].any())
        self.assertTrue(trial[3].any())
        self.assertFalse(trial[3][-1800:].any())
        self.assertFalse(clips[3].any())

    def test_unverified_breath_keeps_original(self):
        from singing_ja_voice import reviewed_air
        clips=[np.zeros(4000)]*3
        reports=[dict(connected=dict(accepted=True))]
        with patch('singing_ja_voice.verse_air',return_value=([np.ones(4000)*.1]*3,[])), \
             patch('singing_ja_full.check_space'),patch('singing_ja_full.identity_ok',return_value=True), \
             patch('singing_ja_review.review_window',return_value={}):
            reviewed_air(None,None,None,None,[dict(ja_morae=['a'])]*2,clips,reports,42,40000)
        self.assertFalse(reports[0]['breathing']['accepted'])
        self.assertFalse(np.concatenate(clips).any())

    def test_connected_dictionary_does_not_accept_changed_words(self):
        from pathlib import Path
        from singing_ja_voice import written_match,morae
        root=Path(__file__).resolve().parents[1]
        if not (root/'data/ja-cover-packages').exists():
            self.skipTest('local Japanese dictionary unavailable')
        units=morae('ひかりのなかできみとわらうほしがひとつそらにまたたく')
        self.assertTrue(written_match(root,'光の中で君と笑う 星が一つ空に瞬く',units))
        self.assertFalse(written_match(root,'光の中で君と笑おう星が一つ空に瞬く',units))
        self.assertFalse(written_match(root,'こうの中で君と笑う星が一つ空にしばたく',units))

    def test_verse_links_then_breathes_and_releases(self):
        from singing_ja_voice import verse_plan
        line=dict(notes=[[65,300]]*12)
        plan=verse_plan([line]*3)
        self.assertEqual([p['intent'] for p in plan],['intimacy','joy','relief'])
        self.assertLess(plan[0]['rest_ms'],100)
        self.assertGreater(plan[1]['rest_ms'],250)
        self.assertEqual(plan[2]['rest_ms'],0)

    def test_verse_rejects_voice_drift_and_unclear_words(self):
        from singing_ja_voice import expressive_take
        from types import SimpleNamespace
        base=np.linspace(-.2,.2,16000)
        row={}
        with patch('singing_ja_full.check_space'), \
             patch('singing_ja_full.identity_ok',side_effect=[False,True,True]), \
             patch('singing_ja_voice.sing_line',return_value=-base), \
             patch('singing_ja_review.review_window',return_value={0:['ア','ア'],1:['カ','ア']}) as review:
            y=expressive_take(None,None,None,SimpleNamespace(),dict(ja_morae=['a']),0,base,row,
                              dict(intent='joy',strength=.1,release=.02))
        self.assertIs(y,base)
        self.assertEqual(review.call_count,2)
        self.assertFalse(row['verse']['accepted'])

    def test_long_focus_requires_exact_readings_and_identity(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        goal='かぜにゆれるあかいはなびら'
        miss=goal.replace('ゆ','よ')
        voice=SimpleNamespace(profile={'profileId':'mousey-trained-v2'},hubert=object())
        line=dict(ja_morae=morae(goal),notes=[[62,220]]*len(goal))
        base=np.linspace(-.2,.2,40000)
        def review(root,temp,views,**kwargs):
            if len(views)==1:
                return {0:[miss,miss]}
            return {0:[goal,goal],1:[next(last),goal]}
        row={}
        last=iter([miss,goal])
        with patch('singing_ja_review.review_window',side_effect=review), \
             patch('singing_ja_voice.sing_line',return_value=-base) as sing, \
             patch('singing_ja_full.identity_ok',side_effect=[False,True,True]), \
             patch('singing_ja_full.shutil.disk_usage',return_value=SimpleNamespace(free=40*2**30)):
            result=adaptive_retry(None,'.',voice,object(),line,1,base,row)
        self.assertEqual(sing.call_count,3)
        self.assertEqual(row['longPhoneFocus'],[3])
        np.testing.assert_array_equal(result,-base)

    def test_phone_focus_leaves_surrounding_encoder_frames_untouched(self):
        import torch
        from singing_ja_phones import condition
        from svs_pilot import RATE
        x=torch.zeros(1,100,768)
        adapter=([''],np.ones((12,768),np.float32),
                 np.zeros((6,12,768),np.float32),np.zeros(6,np.float32))
        timing=[('ja/a',12)]*3
        result=condition(x,timing,['a']*3,adapter,.85,focus={1})
        t=(torch.arange(100)+.5-50)*RATE/51200
        self.assertTrue(torch.equal(result[:,t.abs()>=6],x[:,t.abs()>=6]))
        self.assertGreater(result.max().item(),0)
        self.assertEqual(x.max().item(),0)

    def test_reinforcement_reuses_score_and_releases_hooks(self):
        from types import SimpleNamespace
        import torch
        from singing_ja_voice import sing_line
        enc,layer=torch.nn.Identity(),torch.nn.Identity()
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),
                              net=SimpleNamespace(enc_p=enc,dec=SimpleNamespace(conv_pre=layer)))
        line=dict(notes=[[62,180],[64,200]],ja_morae=['a','sa'],
                  _formed_cache={'guide':None,'phones':[]},_trained_phones=(.85,0.,False),
                  _reinforce_phones=True)
        def fail(*args):
            torch.testing.assert_close(layer(torch.ones(1)),torch.tensor([1.08]))
            raise RuntimeError('render')
        with patch('singing_ja_voice.convert_guide',side_effect=fail),self.assertRaises(RuntimeError):
            sing_line(None,voice,line,1)
        self.assertFalse(enc._forward_pre_hooks)
        self.assertFalse(layer._forward_pre_hooks)

    def test_variation_retry_rechecks_changed_consonant(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        goal='つきがかくれる'
        line=dict(ja_morae=morae(goal),notes=[[64,230]]*7)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),
                              hubert=object(),net=SimpleNamespace(enc_p=object()))
        x=np.sin(np.arange(64400))*.1
        y=x.copy()
        for final in (goal,'すきだかくれる'):
            row={}
            def render(bank,v,score,seed):
                if not score.get('_trained_phones'):
                    raise ValueError('End trial')
                return y if score.get('_retain_variation') else x.copy()
            def verify(v,original,candidate,report):
                passed=candidate is y
                report.setdefault('identityChecks',[]).append(dict(accepted=passed))
                return passed
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',side_effect=render),
                  patch('singing_ja_review.sung_phone_review',return_value=[]),
                  patch('singing_ja_full.identity_ok',side_effect=verify),
                  patch('singing_ja_review.review_window',side_effect=[
                      {0:['すきだかくれる']*2},{0:[goal]*2,1:[goal,final]}])):
                space.return_value.free=24*2**30
                result=adaptive_retry(None,None,voice,object(),line,1,x,row)
                self.assertIs(result,y if final==goal else x)
                self.assertEqual(len(row['identityChecks']),2)

    def test_variation_restores_only_learned_directions(self):
        import torch
        from singing_ja_phones import preserve_variation,load_variation
        basis=load_variation()
        x=torch.tensor(basis[:2].sum(0))[None,None]
        y=torch.zeros_like(x)
        z=preserve_variation(x,y,basis,1,.5)
        torch.testing.assert_close(z[0,0],torch.tensor(basis[0])*.5)
        torch.testing.assert_close(preserve_variation(x,x,basis,64,1.),x)
        with self.assertRaises(ValueError):
            preserve_variation(x,y,basis,65,1.)
        with self.assertRaises(ValueError):
            preserve_variation(x,y,basis,4,1.1)

    def test_learned_phones_keep_padding_and_sustained_vowels(self):
        from singing_ja_phones import condition,load_adapter
        import torch
        x=torch.zeros(1,80,768)
        adapter=load_adapter()
        timing=[('ja/u',17),('ja/g',5),('ja/a',13)]
        y=condition(x,timing,['u','ga'],adapter,.85)
        self.assertTrue(torch.isfinite(y).all())
        self.assertTrue(y[:,22:26].any())
        self.assertTrue(y[:,41:45].any())
        for span in (slice(0,18),slice(35,39),slice(56,None)):
            self.assertFalse(y[:,span].any())
        self.assertFalse(x.any())
        for units in (['u','da'],['u'],['u','ga','a']):
            with self.assertRaises(ValueError):
                condition(x,timing,units,adapter,.85)

    def test_trained_retry_keeps_both_gates(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='いろがかわる'
        line=dict(ja_morae=morae(target),notes=[[64,230]]*6)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),
                              hubert=object(),net=SimpleNamespace(enc_p=object()))
        x=np.sin(np.arange(55200))*.1
        y=x.copy()
        for identity,last in [(False,target),(True,'いどがかわる'),(True,target)]:
            row={}
            def render(bank,v,score,seed):
                if not score.get('_trained_phones'):
                    raise ValueError('End trial')
                return y
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',side_effect=render),
                  patch('singing_ja_review.sung_phone_review',return_value=[]),
                  patch('singing_ja_full.identity_ok',return_value=identity),
                  patch('singing_ja_review.review_window',side_effect=[
                      {0:['いぞがかわる']*2},{0:[target]*2,1:[target,last]}])):
                space.return_value.free=24*2**30
                result=adaptive_retry(None,None,voice,object(),line,1,x,row)
                self.assertIs(result,y if identity and last==target else x)

    def test_aligned_opening_restores_normal_context_after_vowel(self):
        import torch
        from types import SimpleNamespace
        from singing_ja_voice import guided_conversion
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),
                              pipeline=SimpleNamespace(t_pad=16000),
                              hubert=torch.nn.Identity(),net=SimpleNamespace(enc_p=torch.nn.Identity()))
        line=dict(notes=[[64,200]]*5,_aligned_phones=('compact',True,'entry'))
        phones=[('ja/a',17)]*5
        base=torch.ones(1,300,2)
        cache={'guide':None,'phones':phones,('compact',True):(base,phones)}
        def convert(*args):
            x=voice.hubert(torch.ones(1,48000))
            return voice.net.enc_p(base*x[0,0])
        with patch('singing_ja_voice.convert_guide',side_effect=convert):
            y=guided_conversion(None,voice,line,1,cache)
        self.assertTrue(torch.all(y[:,:100]==0))
        self.assertTrue(torch.all(y[:,120:]==1))
        self.assertFalse(voice.net.enc_p._forward_pre_hooks)
        self.assertFalse(voice.hubert._forward_pre_hooks)

    def test_aligned_retry_requires_voice_and_every_reading(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='えきでまちあう'
        units=morae(target)
        line=dict(ja_morae=units,notes=[[64,230]]*len(units))
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),hubert=object())
        x=np.sin(np.arange(64400))*.1
        y=x.copy()
        bad={0:['えきてまちやん','']}
        for final in (target,'えきてまちやん'):
            row={}
            votes={0:[target,target],1:[target,final]}
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',return_value=y) as render,
                  patch('singing_ja_full.identity_ok',side_effect=[False,True]),
                  patch('singing_ja_review.review_window',side_effect=[bad,bad,votes])):
                space.return_value.free=23*2**30
                result=adaptive_retry(None,None,voice,object(),line,1,x,row)
                self.assertIs(result,y if final==target else x)
                self.assertEqual(render.call_count,3)
                self.assertEqual([v['accepted'] for v in row['alignedReviews']],[False,final==target])

    def test_aligned_hooks_restore_on_failure(self):
        from types import SimpleNamespace
        from singing_ja_voice import guided_conversion
        import torch
        enc=torch.nn.Identity()
        hub=torch.nn.Identity()
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),
                              hubert=hub,net=SimpleNamespace(enc_p=enc))
        score=dict(notes=[[64,200]]*5,ja_morae=['a']*5,_aligned_phones=('compact',True,True))
        with (patch('svs_pilot.sing',return_value=np.ones(10)),
              patch('singing_ja_voice.convert_guide',side_effect=RuntimeError('failed')),
              self.assertRaises(RuntimeError)):
            guided_conversion(None,voice,score,4,dict(guide=None,phones=[]))
        self.assertFalse(enc._forward_pre_hooks)
        self.assertFalse(hub._forward_pre_hooks)

    def test_aligned_content_uses_phone_clock_and_keeps_padding(self):
        import torch
        from singing_ja_voice import align_sung_content
        a=[('ja/a',20),('ja/g',5),('ja/a',15)]
        b=[('ja/a',15),('ja/g',8),('ja/a',17)]
        x=torch.zeros(1,66,2)
        ref=torch.ones_like(x)
        y=align_sung_content(x,ref,a,b,1.)
        self.assertEqual(y.shape,x.shape)
        self.assertTrue(torch.all(y[:, :9]==0))
        self.assertTrue(torch.all(y[:, -9:]==0))
        self.assertEqual(y[0,18,0],1.)
        self.assertEqual(y[0,35,0],1.)
        self.assertEqual(y[0,49,0],.25)
        self.assertFalse(torch.any(x))
        ramp=torch.arange(66.).view(1,-1,1).expand_as(x)
        moved=align_sung_content(x,ramp,a,b,1.)
        self.assertLess(moved[0,34,0],31)
        shorter=align_sung_content(x,ref[:,:60],a,b[:2]+[('ja/a',12)],1.)
        self.assertEqual(shorter.shape,x.shape)
        for bad in (b[:-1],b[:2]+[('ja/a',0)],b[:2]+[('ja/i',17)],b[:2]+[('ja/a',23)]):
            with self.assertRaises(ValueError):
                align_sung_content(x,ref,a,bad,1.)

    def test_entry_retry_rechecks_identity_and_releases_hook(self):
        from types import SimpleNamespace
        import torch
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        enc=torch.nn.Identity()
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),net=SimpleNamespace(enc_p=enc))
        target='えきでまちあう'
        line=dict(ja_morae=morae(target),notes=[[64,230]]*7)
        x=np.sin(np.arange(64400))*.1
        y=x.copy()
        def render(bank,voice,score,seed):
            if score.get('lead_onsets'):
                if score.get('native_retry'):
                    self.assertEqual(score['reflection_ms'],(0,1000))
                    self.assertFalse(enc._forward_pre_hooks)
                    return y
                enc(torch.ones(1,170,4))
                return x.copy()
            self.assertFalse(enc._forward_pre_hooks)
            self.assertTrue(torch.all(score['_entry_features']==1))
            return y
        exact={0:[target]*2,1:[target]*2}
        for passed in (True,False):
            row={}
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',side_effect=render),
                  patch('singing_ja_full.identity_ok',side_effect=[False,passed]),
                  patch('singing_ja_review.review_window',side_effect=[{0:['えきてまちやん','']},exact,exact])):
                space.return_value.free=23*2**30
                self.assertIs(adaptive_retry(None,None,voice,object(),line,1,x,row),y if passed else x)
                self.assertEqual(bool(row.get('entryAccepted')),passed)
                self.assertFalse(enc._forward_pre_hooks)
        inserted={0:['れきでまちあう']*2,1:['れきでまちあう']*2}
        row={}
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',side_effect=render),
              patch('singing_ja_full.identity_ok',return_value=True),
              patch('singing_ja_review.review_window',side_effect=[
                  {0:['えきてまちやん','']},inserted,inserted,exact])):
            space.return_value.free=23*2**30
            self.assertIs(adaptive_retry(None,None,voice,object(),line,1,x,row),y)
            self.assertTrue(row['unmirroredAccepted'])

    def test_entry_blend_preserves_release_and_clock(self):
        import torch
        from singing_ja_voice import blend_entry
        notes=[[62,200]]*6
        x=torch.zeros(1,140,4)
        y=blend_entry(x,torch.ones_like(x),notes)
        self.assertEqual(y.shape,x.shape)
        self.assertTrue(torch.all(y[:,:85]==1))
        self.assertTrue(torch.all(y[:,90:]==0))
        self.assertTrue(torch.all(y[:,85:90]<y[:,84:89]))
        self.assertFalse(torch.any(x))
        with self.assertRaises(ValueError):
            blend_entry(x,x[:,:120],notes)

    def test_blank_reading_needs_independent_exact_retry_and_identity(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        target='えきでまちあう'
        line=dict(ja_morae=morae(target),notes=[[64,230]]*7)
        x=np.sin(np.arange(64400))*.1
        y=x.copy()
        for accepted in (False,True):
            row={}
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',return_value=y) as sing,
                  patch('singing_ja_review.sung_phone_review') as phone,
                  patch('singing_ja_full.identity_ok',return_value=accepted),
                  patch('singing_ja_review.review_window',side_effect=[
                      {0:['えきてまちやん','']},{0:[target]*2,1:[target]*2}])):
                space.return_value.free=23*2**30
                self.assertIs(adaptive_retry(None,None,voice,object(),line,1,x,row),y if accepted else x)
                self.assertTrue(sing.call_args.args[2]['lead_onsets'])
                phone.assert_not_called()

    def test_prebeat_consonants_keep_clock_and_pauses(self):
        from singing_ja_voice import lead_onsets
        groups=[['SP'],['ja/a'],['ja/s','ja/a'],['ja/r','ja/i'],['SP'],['ja/k','ja/i'],['SP']]
        frames=[24,19,9,11,7,14,10,6,12,24]
        total=sum(frames)
        lead_onsets(groups,frames)
        self.assertEqual(frames,[24,16,7,15,3,19,10,6,12,24])
        self.assertEqual(sum(frames),total)

    def test_converted_reference_breaks_only_ambiguous_votes(self):
        from singing_ja_review import compare_sung_phones
        a=np.tile([1.,0.],(30,1))
        b=np.tile([0.,1.],(30,1))
        for part,other in [('vowel','se'),('onset','ka')]:
            def vote(sample,want,alt):
                return compare_sung_phones([sample,want,alt],[[64,260]],['sa'],
                    {0:(part,other)},converted={0:a,1:b})[0]['evidence']
            self.assertEqual(vote(a,b,b),'target')
            self.assertEqual(vote(b,b,b),'alternate')
            self.assertEqual(vote(a,b,a),'alternate')
            self.assertEqual(vote((a+b)/2,b,b),'uncertain')

    def test_decoder_smoothing_is_local_and_bounded(self):
        import torch
        from singing_ja_voice import smooth_decoder_input
        x=torch.zeros(1,2,40)
        x[0,0,[6,27]]=1
        y=smooth_decoder_input(x,[[64,180],[67,180]])
        self.assertEqual(x.count_nonzero(),2)
        self.assertEqual(y.count_nonzero(),4)
        torch.testing.assert_close(y[:,:,:14],x[:,:,:14])
        torch.testing.assert_close(y[0,0,26:29],torch.tensor([.15,.7,.15]))
        with self.assertRaises(ValueError):
            smooth_decoder_input(x,[[64,500]])

    def test_opening_cannot_override_identity_rejection(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='あかりがきえる'
        line=dict(ja_morae=morae(target),notes=[[64,220]]*7)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        x=np.sin(np.arange(61600))*.1
        row={}
        def evidence(*args,reference_cache,voice):
            reference_cache.update(changes={},guides=[])
            return [dict(index=4,part='onset',target='ki',alternative='chi',evidence='alternate')]
        def render(bank,voice,score,seed):
            if score.get('contrast_phones'):
                score['_formed_cache']['content']=True
                return x.copy()
            return np.zeros_like(x)
        def votes(s):
            return {0:[s]*2,1:[s]*2}
        miss=votes('ともりがちれる')
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('svs_pilot.sing',return_value=x),
              patch('singing_ja_voice.sing_line',side_effect=render),
              patch('singing_ja_review.sung_phone_review',side_effect=evidence),
              patch('singing_ja_review.compare_sung_phones',return_value=[dict(index=4,evidence='target')]),
              patch('singing_ja_review.review_window',side_effect=[
                  miss,miss,miss,votes(target),votes('ともりがきえる'),votes(target),votes(target),votes(target)]),
              patch('singing_ja_full.voice_similarity',side_effect=[[.69,.68],[.67,.68]]*4)):
            space.return_value.free=23*2**30
            self.assertIs(adaptive_retry(None,None,voice,object(),line,1,x,row),x)
            self.assertEqual([r['accepted'] for r in row['openingReviews']],[False]*3)
            self.assertEqual([r['smoothing'] for r in row['openingReviews']],[False,False,True])

    def test_opening_requires_consistent_loss(self):
        from singing_ja_full import opening_span
        from singing_ja_voice import morae
        line=dict(ja_morae=morae('あかりがきえる'))
        missed={0:['ともりがきえる']*2,1:['ともりがきえる']*2}
        self.assertEqual(opening_span(line,{4:'chi'},missed),3)
        self.assertEqual(opening_span(line,{1:'ga'},missed),0)
        self.assertEqual(opening_span(dict(ja_morae=morae('すずがなる')),{4:'nu'},missed),0)
        missed[1][0]='あかりがきえる'
        self.assertEqual(opening_span(line,{4:'chi'},missed),0)

    def test_opening_return_before_consonant_and_unchanged_tail(self):
        import torch
        from singing_ja_voice import preserve_opening
        notes=[[64,200]]*7
        x=torch.zeros(1,180,2)
        y=preserve_opening(x,torch.ones_like(x),notes,[4],3)
        self.assertEqual(y[0,20,0],1)
        self.assertAlmostEqual(float(y[0,77,0]),.5)
        self.assertEqual(y[0,80:96].count_nonzero(),0)
        self.assertEqual(y[0,105,0],1)
        self.assertEqual(y[0,118:].count_nonzero(),0)
        self.assertEqual(x.count_nonzero(),0)
        with self.assertRaises(ValueError):
            preserve_opening(x,torch.ones_like(x),notes,[2],3)

    def test_identity_retry_preserves_other_content(self):
        import torch
        from singing_ja_voice import preserve_content
        a=torch.randn(1,140,8)
        b=a+1
        y=preserve_content(a,b,[[62,300]]*4,[2])
        torch.testing.assert_close(y[:,:67],a[:,:67])
        torch.testing.assert_close(y[:,70:85],b[:,70:85])
        torch.testing.assert_close(y[:,88:],a[:,88:])
        with self.assertRaises(ValueError):
            preserve_content(a,b[:,:139],[[62,300]]*4,[2])

    def test_tap_needs_closure_and_release(self):
        from singing_ja_review import tap_vote
        a=np.tile([1.,0.],(40,1))
        b=np.tile([0.,1.],(40,1))
        for x,want in [(a,'target'),(b,'alternate'),((a+b)/2,'uncertain')]:
            self.assertEqual(tap_vote([x,a,b],4,24),want)
        self.assertEqual(tap_vote([a,a,a],4,24),'uncertain')
        self.assertEqual(tap_vote([a,a,b],4,12),'uncertain')
        self.assertEqual(tap_vote([a,a,b],35,24),'uncertain')

    def test_contrast_requires_both_corrected_and_protected_phones(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='すずがなる'
        line=dict(ja_morae=morae(target),notes=[[64,240]]*5)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        x=np.sin(np.arange(48000))*.1
        def evidence(*args,reference_cache,voice):
            reference_cache.update(changes={},guides=[])
            return [dict(index=2,part='onset',target='ga',alternative='ka',evidence='target'),
                    dict(index=4,part='onset',target='ru',alternative='nu',evidence='alternate')]
        row={}
        passed=[dict(index=i,evidence='target') for i in (2,4)]
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',return_value=x.copy()) as sing,
              patch('singing_ja_review.sung_phone_review',side_effect=evidence),
              patch('singing_ja_review.compare_sung_phones',side_effect=[passed[1:],passed]),
              patch('singing_ja_review.review_window',side_effect=[
                  {0:['すずかなぬ']*2},{0:[target]*2,1:[target]*2}]),
              patch('singing_ja_full.identity_ok',return_value=True) as identity):
            space.return_value.free=23*2**30
            self.assertIsNot(adaptive_retry(None,None,voice,object(),line,1,x,row),x)
            self.assertEqual(sing.call_count,2)
            self.assertEqual(sing.call_args.args[2]['contrast_phones'],{4:'nu'})
            self.assertEqual(row['correctedOnsets'],[4])
            identity.assert_called_once()

    def test_content_contrast_is_local_and_bounded(self):
        import torch
        from singing_ja_voice import apply_onset_contrast
        x=torch.randn(1,120,4)
        delta=torch.zeros(1,80,4)
        delta[:,42:50]=1
        copy=x.clone()
        y=apply_onset_contrast(x,delta,.35)
        torch.testing.assert_close(x,copy)
        torch.testing.assert_close(y[:,:62],x[:,:62])
        torch.testing.assert_close(y[:,62:70],x[:,62:70]+.35)
        torch.testing.assert_close(y[:,70:],x[:,70:])
        with self.assertRaises(ValueError):
            apply_onset_contrast(x,delta,1.1)

    def test_contrast_hook_removed_after_failed_conversion(self):
        import torch
        from types import SimpleNamespace
        from singing_ja_voice import native_retry
        enc=torch.nn.Identity()
        voice=SimpleNamespace(pipeline=SimpleNamespace(t_pad=16000),net=SimpleNamespace(enc_p=enc))
        def fail(*args,**kwargs):
            self.assertEqual(enc(torch.zeros(1,20,1))[0,10,0],.5)
            raise RuntimeError('failed')
        with patch('singing_ja_voice.convert_guide',side_effect=fail),self.assertRaises(RuntimeError):
            native_retry(None,voice,1,1000,contrast=(torch.ones(1,10,1),.5))
        self.assertFalse(enc._forward_pre_hooks)

    def test_acoustic_contrast_and_ambiguity(self):
        from singing_ja_review import acoustic_vote,sung_contrasts
        from singing_ja_voice import morae
        a=np.tile([1.,0.],(20,1))
        b=np.tile([0.,1.],(20,1))
        for sample,expected in [(a,'target'),(b,'alternate'),((a+b)/2,'uncertain')]:
            self.assertEqual(acoustic_vote([sample,a,b],2,15),expected)
        self.assertEqual(acoustic_vote([a,a,a],2,15),'uncertain')
        self.assertEqual(sung_contrasts(morae('ゆきがふる'),['ゆちがふる']*2),{1:('onset','chi')})
        self.assertEqual(sung_contrasts(morae('ゆきがふる'),['ゆちがふる','ゆしがふる']),{})
        self.assertEqual(sung_contrasts(morae('ゆきがふる'),['ゆけがふる']*2),{1:('vowel','ke')})

    def test_unstable_silence_and_acoustic_veto_keep_original(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        line=dict(ja_morae=morae('ゆきがふる'),notes=[[64,240]]*5)
        x=np.sin(np.arange(48000))*.1
        good,bad='ゆきがふる','ゆちがふる'
        for views,decision in [([{0:[good,bad]},{0:[good,good]}],'unstable reading'),
                               ([{0:[bad,bad]}],'likely recognition error')]:
            row={}
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line') as sing,
                  patch('singing_ja_review.sung_phone_review',return_value=[dict(evidence='target')]),
                  patch('singing_ja_review.review_window',side_effect=views)):
                space.return_value.free=23*2**30
                self.assertIs(adaptive_retry(None,None,voice,object(),line,1,x,row),x)
                self.assertEqual(row['phoneDecision'],decision)
                sing.assert_not_called()

    def test_only_acoustically_supported_onset_is_targeted(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        line=dict(ja_morae=morae('すずがなる'),notes=[[64,240]]*5)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        evidence=[dict(index=2,part='onset',evidence='target'),
                  dict(index=4,part='onset',evidence='alternate')]
        x=np.sin(np.arange(48000))*.1
        row={}
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',return_value=x.copy()) as sing,
              patch('singing_ja_review.sung_phone_review',return_value=evidence),
              patch('singing_ja_review.review_window',return_value={0:['すずかなぬ']*2})):
            space.return_value.free=23*2**30
            self.assertIs(adaptive_retry(None,None,voice,object(),line,1,x,row),x)
            self.assertEqual(sing.call_args.args[2]['phone_focus'],[4])
            self.assertEqual(row['phoneDecision'],'retry supported')

    def test_targeted_timing_preserves_unmarked_morae(self):
        from singing_ja_voice import consonant_frames
        line=dict(ja_morae=['ko','ga','hi'],notes=[[64,240]]*3,phone_focus=[1,2])
        frames=[24,9,12,8,13,5,16,24]
        groups=[['SP'],['ja/k','ja/o'],['ja/g','ja/a'],['ja/h','ja/i'],['SP']]
        changed=consonant_frames(line,groups,frames)
        self.assertEqual([c[0] for c in changed],[1,2])
        self.assertEqual(frames,[24,9,12,4,17,9,12,24])

    def test_unfamiliar_reading_can_retry_but_cannot_pass(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='かぎをかける'
        notes=[[64,240]]*6
        line=dict(ja_morae=morae(target),notes=notes)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        x=np.sin(np.arange(57600))*.1
        row={}
        bad='カウンジーヲガチェル'
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',return_value=x.copy()) as sing,
              patch('singing_ja_review.review_window',return_value={0:[bad]*2,1:[bad]*2})):
            space.return_value.free=23*2**30
            self.assertIs(adaptive_retry(None,None,voice,None,line,1,x,row),x)
            self.assertEqual(sing.call_args.args[2]['phone_focus'],[1,3,4])
            self.assertEqual(len(row['targetedReviews']),2)
            self.assertIs(line['notes'],notes)

    def test_recognition_only_loanwords_and_shared_errors(self):
        from singing_ja_voice import morae
        from singing_ja_review import heard_morae,shared_phone_errors
        self.assertEqual(heard_morae('カウンジーヲガチェル')[-2:],['che','ru'])
        self.assertFalse(clean('ガチェル'))
        self.assertEqual(shared_phone_errors(morae('あかりがきえる'),
                         ['アカリガチエル','アカリガチエルー']),[(4,'onset')])
        self.assertEqual(shared_phone_errors(morae('すずがなる'),
                         ['スズカナル','スズカノル']),[(2,'onset')])
        self.assertEqual(shared_phone_errors(morae('すずがなる'),['','スズカナル']),[])

    def test_identity_retry_preserves_clear_onset_and_score(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='ゆきがふる'
        notes=[[62,280],[64,280],[66,280],[64,280],[62,360]]
        line=dict(ja_morae=morae(target),notes=notes)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        x=np.sin(np.arange(58400))*.1
        y=x.copy()
        row={}
        miss='ゆちがふる'
        clear={0:[target]*2,1:[target]*2}
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',return_value=y) as sing,
              patch('singing_ja_full.voice_similarity',side_effect=[
                  [.65,.68],[.64,.69],[.65,.68],[.65,.69]]),
              patch('singing_ja_review.review_window') as review):
            space.return_value.free=23*2**30
            review.side_effect=[{0:[miss]*2},{0:[miss]*2},{0:[target,miss]},clear,clear]
            self.assertIs(adaptive_retry(None,None,voice,None,line,1,x,row,free_tempo=True),y)
            self.assertEqual(sing.call_args.args[2]['reflection_ms'],(120,400))
            self.assertEqual([c['accepted'] for c in row['identityChecks']],[False,True])
            self.assertIs(line['notes'],notes)

    def test_independent_content_edges_leave_guide_intact(self):
        import torch
        from singing_ja_voice import limit_reflection
        x=torch.ones(1,40000)
        for left,right in [(120,0),(80,240),(0,950),(950,0)]:
            y=limit_reflection(x,950,(left,right))
            a,b=(950-left)*16,40000-(950-right)*16
            self.assertEqual(y[:,:a].count_nonzero(),0)
            self.assertEqual(y[:,b:].count_nonzero(),0)
            torch.testing.assert_close(y[:,a:b],x[:,a:b])
        self.assertEqual(x.min(),1)
        for edges in ((-1,120),(120,951)):
            with self.assertRaises(ValueError):
                limit_reflection(x,950,edges)

    def test_repeated_stop_uses_only_matching_release(self):
        from singing_ja_voice import repeated_k_window,reinforce_k
        import torch
        timing=[('ja/k',6),('ja/a',18),('ja/z',8),('ja/e',16),
                ('ja/g',7),('ja/a',17),('ja/f',10),('ja/u',14),('ja/k',12),('ja/u',19)]
        self.assertIsNone(repeated_k_window(timing[:-2],44100,60))
        self.assertIsNone(repeated_k_window(timing[1:],44100,60))
        window=repeated_k_window(timing,44100,60)
        self.assertEqual(window,(117,6))
        x=torch.arange(348,dtype=torch.float32)[None,:,None]
        y=reinforce_k(x,148,window)
        torch.testing.assert_close(y[:,:100],x[:,:100])
        torch.testing.assert_close(y[:,106:],x[:,106:])
        torch.testing.assert_close(y[:,100:106],x[:,100:106]+117*.65)

    def test_native_retry_removes_both_hooks_on_error(self):
        from singing_ja_voice import native_retry
        from types import SimpleNamespace
        import torch
        enc=torch.nn.Identity()
        voice=SimpleNamespace(hubert=torch.nn.Identity(),pipeline=SimpleNamespace(t_pad=16000),
                              net=SimpleNamespace(enc_p=enc))
        with patch('singing_ja_voice.convert_guide',side_effect=RuntimeError),self.assertRaises(RuntimeError):
            native_retry(np.zeros(44100),voice,1,120,(40,6))
        self.assertFalse(enc._forward_pre_hooks)
        self.assertFalse(voice.hubert._forward_pre_hooks)

    def test_content_padding_preserves_guide_and_input(self):
        import torch
        from singing_ja_voice import limit_reflection
        x=torch.ones(1,40000)
        y=limit_reflection(x,950,160)
        self.assertEqual(y[:,:12640].count_nonzero(),0)
        self.assertEqual(y[:,-12640:].count_nonzero(),0)
        torch.testing.assert_close(y[:,12640:-12640],x[:,12640:-12640])
        self.assertEqual(x.min(),1)
        with self.assertRaises(ValueError):
            limit_reflection(x[:,:500],950,0)

    def test_japanese_acoustics_are_local_to_attacks(self):
        from svs_pilot import japanese_attacks
        phones=['SP','ja/g','ja/a','ja/s','ja/u','en/k','SP']
        speed=np.ones((1,35),np.float32)
        air=np.zeros_like(speed)
        tension=np.zeros_like(speed)
        japanese_attacks(phones,[5]*7,speed,air,tension)
        for start in (0,10,20,25,30):
            np.testing.assert_array_equal(speed[:,start:start+5],1)
            np.testing.assert_array_equal(air[:,start:start+5],0)
            np.testing.assert_array_equal(tension[:,start:start+5],0)
        self.assertLess(air[0,7],0)
        self.assertGreater(air[0,17],0)
        self.assertGreater(speed[0,7],1)
        self.assertLess(speed[0,17],1)

    def test_internal_timing_preserves_note_frames(self):
        from singing_ja_voice import consonant_frames
        groups=[['SP'],['ja/k','ja/a'],['ja/s','ja/u'],['SP']]
        line=dict(ja_morae=['ka','su'],notes=[[60,200],[61,200]])
        frames=[24,8,12,8,12,24]
        consonant_frames(line,groups,frames)
        self.assertEqual(frames,[24,5,15,7,13,24])
        line['notes'][1][0]=66
        consonant_frames(line,groups,frames)
        self.assertEqual(frames,[24,5,15,7,13,24])
        frames=[24,8,16,8,16,24]
        consonant_frames(line,groups,frames)
        self.assertEqual(frames,[24,6,18,8,16,24])

    def test_identity_requires_both_boundaries(self):
        from singing_ja_full import identity_ok
        for after in ([.64,.60],[.60,.65],[.64,float('nan')],[]):
            with patch('singing_ja_full.voice_similarity',side_effect=[[.64,.65],after]):
                self.assertFalse(identity_ok(None,None,None,{}))
        with patch('singing_ja_full.voice_similarity',side_effect=FileNotFoundError):
            self.assertFalse(identity_ok(None,None,None,{}))

    def test_free_tempo_tries_locked_then_rejects_voice_loss(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='かぜがふく'
        notes=[[62,280],[64,280],[66,280],[64,280],[62,360]]
        line=dict(ja_morae=morae(target),notes=notes)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        x=np.sin(np.arange(56000))*.1
        row={}
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',return_value=x.copy()) as sing,
              patch('singing_ja_full.voice_similarity',side_effect=[[.64,.65],[.62,.65]]),
              patch('singing_ja_review.review_window') as review):
            space.return_value.free=23*2**30
            review.side_effect=[{0:['たぜがふく']*2}]*4+[{0:[target]*2,1:[target]*2}]
            self.assertIs(adaptive_retry(None,None,voice,None,line,1,x,row,free_tempo=True),x)
            self.assertIs(sing.call_args_list[0].args[2]['notes'],notes)
            self.assertTrue(sing.call_args_list[0].args[2]['form_attacks'])
            self.assertIs(sing.call_args_list[1].args[2]['notes'],notes)
            self.assertNotEqual(sing.call_args_list[3].args[2]['notes'],notes)
            self.assertFalse(row['identityChecks'][0]['accepted'])
            self.assertIs(line['notes'],notes)

    def test_compact_transfer_is_phonetic_and_respects_fixed_timing(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry,compact_attacks
        from singing_ja_voice import morae
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        for text in ('はながさく','ゆきがふる','あさがくる','ほしがひかる','みずがひかる'):
            units=morae(text)
            notes=[[62,280] for _ in units]
            line=dict(lyrics=text,ja_morae=units,notes=notes)
            self.assertTrue(compact_attacks(line))
            self.assertIsNone(compact_attacks(dict(line,short_z=[1])))
            x=np.sin(np.arange(40000))*.08
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',return_value=x.copy()) as sing,
                  patch('singing_ja_review.review_window') as listen):
                space.return_value.free=23*2**30
                listen.return_value={0:[text,text]}
                self.assertIs(adaptive_retry(None,None,voice,None,line,1,x,{}),x)
                sing.assert_not_called()
                miss=text.replace('が','か')
                listen.side_effect=[{0:[miss,miss]}]+[{0:[text,text],1:[text,miss]}]*4
                self.assertIs(adaptive_retry(None,None,voice,None,line,1,x,{}),x)
                trial=sing.call_args.args[2]
                self.assertTrue(trial['compact_attacks'])
                self.assertIs(trial['notes'],notes)
                self.assertIs(line['notes'],notes)

    def test_compact_identity_only_changes_decoder_during_retry(self):
        import torch
        from types import SimpleNamespace
        from singing_ja_voice import short_voice_retry
        class Encoder(torch.nn.Module):
            def forward(self,x):
                return x,torch.zeros_like(x),x
        dec=SimpleNamespace(cond=torch.nn.Identity(),conv_pre=torch.nn.Identity())
        enc=Encoder()
        pipe=SimpleNamespace(t_pad=16000,t_pad2=32000,t_pad_tgt=40000)
        voice=SimpleNamespace(net=SimpleNamespace(enc_p=enc,dec=dec),pipeline=pipe,
                              profile=dict(profileId='mousey-trained-v2'),sample_rate=40000)
        x=torch.ones(1,8)
        def render(*args,**kwargs):
            torch.testing.assert_close(dec.conv_pre(x),x*1.12)
            torch.testing.assert_close(dec.cond(x),x*1.87)
            torch.testing.assert_close(enc(x)[1].exp(),x*.99)
            return x
        with patch('singing_ja_voice.convert_guide',side_effect=render):
            self.assertIs(short_voice_retry(None,voice,126,{},compact_attacks=True),x)
        voice.hubert=torch.nn.Identity()
        def fail(*args,**kwargs):
            self.assertEqual(voice.hubert(torch.ones(1,40000))[0,0],0)
            raise RuntimeError('conversion failed')
        with patch('singing_ja_voice.convert_guide',side_effect=fail),self.assertRaises(RuntimeError):
            short_voice_retry(None,voice,126,{},compact_attacks=True,keep_ms=160)
        self.assertEqual(voice.hubert(torch.ones(1,40000))[0,0],1)
        self.assertEqual(pipe.t_pad,16000)
        self.assertIs(dec.conv_pre(x),x)
        self.assertIs(dec.cond(x),x)
        torch.testing.assert_close(enc(x)[1],torch.zeros_like(x))

    def test_compact_consonants_preserve_pitch_and_restore_context(self):
        from singing_ja_full import compact_attacks
        from singing_ja_voice import morae,short_voice_retry
        from types import SimpleNamespace
        from unittest.mock import Mock
        notes=[[p,t] for p,t in zip([62,64,66,64,62],[280]*4+[360])]
        line=dict(ja_morae=morae('かぜがふく'),notes=notes)
        result=compact_attacks(line)
        self.assertEqual([p for p,_ in result],[p for p,_ in notes])
        self.assertEqual([t for _,t in result],[220,200,180,220,420])
        self.assertEqual(notes[-1][1],360)
        self.assertIsNone(compact_attacks(dict(line,ja_morae=morae('ゆめをみる'))))
        pipe=SimpleNamespace(t_pad=16000,t_pad2=32000,t_pad_tgt=40000)
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'),pipeline=pipe,
                              sample_rate=40000,net=SimpleNamespace(dec=SimpleNamespace(cond=Mock())))
        def render(*args,**kwargs):
            self.assertEqual((pipe.t_pad,pipe.t_pad2,pipe.t_pad_tgt),(15200,30400,38000))
            raise RuntimeError('interrupted')
        with patch('singing_ja_voice.convert_guide',side_effect=render):
            with self.assertRaises(RuntimeError):
                short_voice_retry(None,voice,1,{},compact_attacks=True)
        self.assertEqual((pipe.t_pad,pipe.t_pad2,pipe.t_pad_tgt),(16000,32000,40000))

    def test_new_short_vowel_uses_matching_neighbor_in_either_direction(self):
        from singing_ja_full import short_vowel_window
        from singing_ja_voice import morae
        line=dict(ja_morae=morae('はなさく'),notes=[[63,260]]*4)
        self.assertEqual(short_vowel_window(line,['はなせく']*2),(64,38,14,.5))
        self.assertEqual(short_vowel_window(line,['へなさく']*2),(12,38,14,.5))
        self.assertIsNone(short_vowel_window(line,['へなさく','はなさく']))
        self.assertIsNone(short_vowel_window(line,['はなかく']*2))
        self.assertIsNone(short_vowel_window(line,['はなさけ']*2))
        line['notes'][1]=[75,260]
        self.assertIsNone(short_vowel_window(line,['はなせく']*2))

    @patch('singing_ja_full.voice_similarity',new=lambda voice,x:[.65,.65])
    def test_short_conversion_can_retry_without_rhythm_change(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        voice=SimpleNamespace(profile=dict(profileId='mousey-trained-v2'))
        for target,miss in [('ゆめをみる','ゆめをみろ'),('まどべでゆれる','まどけでゆれる')]:
            units=morae(target)
            notes=[[64,280] for _ in units]
            line=dict(lyrics=target,ja_morae=units,notes=notes)
            x=np.sin(np.arange(40000))*.08
            y=x.copy()
            row={}
            with (patch('singing_ja_full.shutil.disk_usage') as space,
                  patch('singing_ja_voice.sing_line',return_value=y) as sing,
                  patch('singing_ja_review.review_window') as review):
                space.return_value.free=23*2**30
                review.side_effect=[{0:[target,miss]},{0:[target]*2,1:[target]*2}]
                self.assertIs(adaptive_retry(None,None,voice,None,line,1,x,row),y)
                self.assertTrue(row['conversionOnly'])
                self.assertIs(sing.call_args.args[2]['notes'],notes)
                self.assertTrue(sing.call_args.args[2]['review_short_voice'])

    def test_short_vowel_conditioning_restores_model_after_failure(self):
        import torch
        from types import SimpleNamespace
        from singing_ja_voice import short_voice_retry
        class Encoder(torch.nn.Module):
            def forward(self,x):
                return x,torch.zeros_like(x),torch.ones_like(x)
        encoder=Encoder()
        cond=torch.nn.Identity()
        voice=SimpleNamespace(net=SimpleNamespace(enc_p=encoder,dec=SimpleNamespace(cond=cond)),
                              profile=dict(profileId='mousey-trained-v2'))
        x=torch.ones(1,100,1)
        def render(*args,**kwargs):
            mean,logs,mask=encoder(x)
            torch.testing.assert_close(mean,x)
            torch.testing.assert_close(mask,x)
            torch.testing.assert_close(logs.exp(),1.1*x)
            torch.testing.assert_close(cond(x),1.7*x)
            raise RuntimeError('interrupted')
        with patch('singing_ja_voice.convert_guide',side_effect=render):
            for window in (None,(10,50,16,.5)):
                with self.assertRaisesRegex(RuntimeError,'interrupted'):
                    short_voice_retry(np.zeros(44100),voice,42,{},window)
                self.assertIs(cond(x),x)
        self.assertIs(cond(x),x)
        self.assertIs(encoder(x)[0],x)
        torch.testing.assert_close(encoder(x)[1],torch.zeros_like(x))

    def test_internal_su_uses_only_confirmed_neighbor(self):
        from singing_ja_full import short_vowel_window
        from singing_ja_voice import morae,transfer_vowel
        import torch
        line=dict(ja_morae=morae('りぼんをむすぶ'),notes=[[62,t] for t in [280,280,160,260,280,280,360]])
        bad='りぼんをむせぶ'
        self.assertIsNone(short_vowel_window(line,[bad,'りぼんをむすぶ']))
        self.assertIsNone(short_vowel_window(line,[bad,'りぼんのむせぶ']))
        window=short_vowel_window(line,[bad,bad])
        self.assertEqual(window,(138,166,16,.5))
        features=torch.zeros(1,210,2)
        features[:,176:192]=1
        y=transfer_vowel(features,190,window)
        self.assertTrue(torch.equal(features[:,:149],y[:,:149]))
        self.assertTrue(torch.equal(features[:,163:],y[:,163:]))
        self.assertEqual(y[0,155,0].item(),.5)
        self.assertEqual(features[0,155,0].item(),0)

    def test_short_voice_hook_is_scoped_to_mousey_retry(self):
        from types import SimpleNamespace
        from unittest.mock import Mock
        from singing_ja_voice import short_voice_retry
        layer=Mock()
        voice=SimpleNamespace(net=SimpleNamespace(dec=SimpleNamespace(cond=layer)),
                              profile=dict(profileId='mousey-trained-v2'))
        with patch('singing_ja_voice.convert_guide',side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                short_voice_retry(None,voice,42,{})
        hook=layer.register_forward_hook.call_args.args[0]
        self.assertAlmostEqual(hook(None,(),2.),2.8)
        layer.register_forward_hook.return_value.remove.assert_called_once()
        voice.profile['profileId']='mana-trained-v1'
        with patch('singing_ja_voice.convert_guide',return_value=1):
            self.assertEqual(short_voice_retry(None,voice,42,{}),1)
        layer.register_forward_hook.assert_called_once()

    def test_short_nasal_phrase_retains_continuous_voice(self):
        from singing_ja_full import nasal_particle_trial
        from singing_ja_voice import morae
        units=morae('りぼんをむすぶ')
        line=dict(ja_morae=units)
        notes=[[62,280] for _ in units]
        score,plan,sounds,rest=nasal_particle_trial(line,notes,['りぼんのむすぶ'])
        self.assertIsNone(rest)
        self.assertEqual(sounds,units)
        self.assertEqual(plan,score)
        self.assertEqual(plan[2:4],[[62,160],[65,260]])
        self.assertEqual(notes,[[62,280] for _ in units])
        self.assertIsNone(nasal_particle_trial(line,notes,['りぼんをむせぶ']))

    def test_nasal_transition_uses_internal_rest_only_for_missed_vowel(self):
        from singing_ja_full import nasal_particle_trial
        from singing_ja_voice import morae
        text='あおいりぼんをむすぶ'
        units=morae(text)
        line=dict(ja_morae=units)
        notes=[[61,280] for _ in units]
        self.assertIsNone(nasal_particle_trial(line,notes,[text]))
        self.assertIsNone(nasal_particle_trial(line,notes,['あおいりぼんをむせぶ']))
        score,expanded,sounds,k=nasal_particle_trial(line,notes,['あおいりぼんのむすぶ'])
        self.assertEqual(sounds[k-1:k+2],['N','SP','o'])
        self.assertEqual(expanded[k-1:k+2],[[61,160],[61,140],[63,280]])
        self.assertEqual(len(score),len(units))
        self.assertEqual(len(sounds),len(expanded))
        self.assertEqual(sum(t for _,t in score),sum(t for _,t in expanded))
        self.assertEqual(notes,[[61,280] for _ in units])

    def test_adaptation_preserves_cover_clock_and_respects_stops(self):
        from singing_ja_full import adaptive_notes
        from singing_ja_voice import morae
        line=dict(ja_morae=morae('ひがしのそら'),notes=[[p,300] for p in (62,65,64,67,65,64)])
        trial=adaptive_notes(line)
        self.assertEqual(trial[:2],[[62,240],[64,360]])
        self.assertEqual(sum(t for _,t in trial),1800)
        self.assertEqual(line['notes'][1],[65,300])
        self.assertIsNone(adaptive_notes(dict(line,short_z=[2])))
        self.assertIsNone(adaptive_notes(dict(line,ja_morae=morae('ひがっのそら'))))

    @patch('singing_ja_full.voice_similarity',new=lambda voice,x:[.65,.65])
    def test_retry_accepts_only_full_agreement(self):
        from types import SimpleNamespace
        from singing_ja_full import adaptive_retry
        from singing_ja_voice import morae
        target='まどべでゆれる'
        line=dict(ja_morae=morae(target),notes=[[64,200]]*7)
        voice=SimpleNamespace(profile={'profileId':'mousey-trained-v2'})
        x=np.sin(np.arange(56000))*.1
        y=x.copy()
        row=dict(phrasingReview={i:['まどべてゆれる',target] for i in range(2)})
        def run():
            return adaptive_retry(None,None,voice,None,line,1,x,row)
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_voice.sing_line',return_value=y) as sing,
              patch('singing_ja_review.review_window') as review):
            space.return_value.free=20*2**30
            self.assertIs(run(),x)
            sing.assert_not_called()
            space.return_value.free=23*2**30
            review.return_value={0:[target,target],1:['まどべてゆれる',target]}
            self.assertIs(run(),x)
            self.assertNotIn('beforeAdaptation',row)
            review.return_value={0:[target,target],1:[target,target]}
            self.assertIs(run(),y)
            self.assertIn('beforeAdaptation',row)

    def test_multiple_transitions_are_verified_together(self):
        from singing_ja_full import verify_release
        from singing_ja_voice import morae
        target='まどべでゆれる'
        line=dict(ja_morae=morae(target),notes=[[60,200]]*7)
        prior={i:['','まぞべてゆれる'] for i in range(2)}
        def tone(rate):
            return .08*np.sin(2*np.pi*500*np.arange(rate*2)/rate)
        x=tone(40000).astype('float32')
        guide=tone(44100)
        guide[10000:32000]*=1.5
        row={}
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_review.review_window') as listen):
            space.return_value.free=23*2**30
            listen.return_value={0:[target]*2,1:[target,'まどべてゆれる']}
            self.assertIs(verify_release(None,None,line,guide,x,row,prior),x)
            self.assertNotIn('releaseIndices',row)
            listen.return_value={0:[target]*2,1:[target]*2}
            y=verify_release(None,None,line,guide,x,row,prior)
        self.assertEqual(row['releaseIndices'],[1,3])
        self.assertEqual(len(row['releaseWindowsMs']),2)
        for start,end in row['releaseWindowsMs']:
            self.assertGreater(np.std((x-y)[start*40:end*40]),.0001)
        np.testing.assert_array_equal(x[40000:],y[40000:])

    def test_single_take_repair_uses_captured_guide_and_rechecks_line(self):
        from singing_ja_full import connected_take
        from singing_ja_voice import morae
        from types import SimpleNamespace
        target='まどべでゆれる'
        line=dict(lyrics=target,ja_morae=morae(target),notes=[[60,200]]*7)
        voice=SimpleNamespace(profile={'profileId':'mousey-trained-v2'})
        def tone(rate):
            return .08*np.sin(2*np.pi*500*np.arange(rate*2)/rate)
        x=tone(40000).astype('float32')
        guide=tone(44100)
        guide[27000:32000]*=1.5
        row={}
        with (patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_review.review_window') as listen):
            space.return_value.free=23*2**30
            listen.side_effect=[{0:['まどべてゆれる']*2},{0:[target]*2,1:[target]*2}]
            y=connected_take(None,None,voice,None,line,1,x,row,guide)
        self.assertEqual(row['releaseIndex'],3)
        self.assertGreater(np.std(x-y),.0001)
        np.testing.assert_array_equal(x[:24000],y[:24000])
        np.testing.assert_array_equal(x[40000:],y[40000:])

    def test_release_finds_shared_errors_without_lyric_or_position_rules(self):
        from singing_ja_full import release_index
        from singing_ja_voice import morae
        for text,heard,index in [('まどべでゆれるあおい','まどべてゆれるあおい',3),
                                 ('がらすのまど','からすのまど',0),
                                 ('よぞらにひびく','よそらにひびく',1)]:
            units=morae(text)
            pair=['',heard]
            self.assertEqual(release_index(units,{0:pair,1:pair}),index)
            self.assertIsNone(release_index(units,{0:pair}))
            self.assertIsNone(release_index(units,{0:pair,1:['',text]}))
            self.assertIsNone(release_index(units,{0:pair,1:['','']}))

    def test_release_keeps_voice_outside_edit_and_limits_level(self):
        from singing_ja_full import release_candidate
        line=dict(ja_morae=['a','ki','ka'],notes=[(60,200)]*3)
        def tone(rate,freq):
            return np.sin(2*np.pi*freq*np.arange(rate)/rate)
        vocal=(.08*tone(40000,2000)+.02*tone(40000,500)).astype('float32')
        guide=.02*tone(44100,2000)+.08*tone(44100,500)
        self.assertIsNone(release_candidate(line,guide,np.zeros_like(vocal),1))
        fixed,(start,end)=release_candidate(line,guide,vocal,1)
        a,b=(start-20)*40,(end+20)*40
        np.testing.assert_array_equal(vocal[:a],fixed[:a])
        np.testing.assert_array_equal(vocal[b:],fixed[b:])
        self.assertLessEqual(fixed[a:b].std(),1.4*vocal[a:b].std())
        self.assertGreater(np.std(fixed-vocal),.001)
        self.assertGreater(np.dot(fixed[a:b],tone(40000,2000)[a:b]),
                           .8*np.dot(vocal[a:b],tone(40000,2000)[a:b]))

    def test_release_requires_full_agreement_and_unclear_input(self):
        from singing_ja_full import verify_release
        from singing_ja_voice import morae
        target='ゆきかぜ'
        line=dict(ja_morae=morae(target))
        original=np.ones(40000,dtype=np.float32)*.1
        fixed=original.copy()
        prior={0:['ゆき','ゆちかぜ'],1:['ゆき','ゆちかぜ']}
        with (patch('singing_ja_full.release_candidate',return_value=(fixed,(40,340))) as repair,
              patch('singing_ja_full.shutil.disk_usage') as space,
              patch('singing_ja_review.review_window') as listen):
            space.return_value.free=23*2**30
            def run(readings):
                return verify_release(None,None,line,None,original,{},readings)
            self.assertIs(run({0:['ゆき',target]}),original)
            repair.assert_not_called()
            listen.return_value={0:[target,target],1:['ゆちかぜ',target]}
            self.assertIs(run(prior),original)
            listen.return_value={0:[target,target],1:[target,target]}
            self.assertIs(run(prior),fixed)
            space.return_value.free=19*2**30
            self.assertIs(run(prior),original)

    def test_connected_group_preserves_clock_and_skips_short_z(self):
        from singing_ja_voice import connected_notes
        line=dict(ja_morae=['a','me','no','na','ka','o','yu','ku'],
                  notes=[[65+i,220] for i in range(8)])
        trial=connected_notes(line)
        self.assertEqual([n for n,t in trial],list(range(65,73)))
        self.assertEqual([t for n,t in trial],[180,180,300,200,200,260,220,220])
        self.assertTrue(all(ms==220 for _,ms in line['notes']))
        self.assertIsNone(connected_notes(dict(line,short_z=[3])))
        self.assertIsNone(connected_notes(dict(line,compact_voiced=[2])))

    def test_connected_take_requires_two_complete_checks(self):
        from singing_ja_review import prefer_connected
        target='あめのなかをゆく'
        old='かぜになみをゆく'
        good={0:[old,target],1:[old,target]}
        self.assertTrue(prefer_connected(target,good))
        self.assertFalse(prefer_connected(target,{0:good[0]}))
        self.assertFalse(prefer_connected(target,{0:good[0],1:[target,old]}))
        self.assertFalse(prefer_connected(target,{0:good[0],1:[old,'']}))

    def test_voicing_is_scoped_to_confirmed_edits(self):
        from singing_ja_voice import conversion_plan
        line=dict(ja_morae=['do','ga','bo','za'],notes=[[60,200]]*4)
        self.assertFalse(conversion_plan(line))
        line['confirmed_voicing']=[0,1]
        self.assertEqual(conversion_plan(line)['stop_onsets'],[0])
        self.assertEqual(line['compact_voiced'],[])
        line['confirmed_voicing']=[2,3]
        self.assertEqual(conversion_plan(line)['stop_onsets'],[])
        self.assertEqual(line['compact_voiced'],[1,2,3])
        line['short_z']=[3]
        self.assertFalse(conversion_plan(line))

    def test_b_requires_dictionary_entry(self):
        from singing_ja_review import phonetic_options
        words={('ながれぼし','し')}
        self.assertEqual(phonetic_options('ながれほしをみる',words),{3:'ぼ'})
        self.assertEqual(phonetic_options('ながれぽしをみる',words),{3:'ぼ'})
        self.assertFalse(phonetic_options('ながれほしをみる',set()))

    def test_pitch_bridge_leaves_unrelated_silence_alone(self):
        from trained_voice import bridge_voicing
        f=np.full(80,300.,dtype=np.float32)
        f[:8]=f[18:22]=f[35:47]=f[60:64]=0
        f[22:25]=330
        got=bridge_voicing(f,[10,28],64)
        self.assertTrue(np.all((got[18:22]>300)&(got[18:22]<330)))
        self.assertTrue(np.all(f[18:22]==0))
        np.testing.assert_array_equal(got[22:],f[22:])
        np.testing.assert_array_equal(got[:18],f[:18])
        f[22:25]=600
        np.testing.assert_array_equal(bridge_voicing(f,[10],64),f)

    def test_short_z_preserves_vowel_and_note_duration(self):
        from singing_ja_voice import voiced_frames
        line=dict(ja_morae=['kyo','zu','N'],notes=[[62,240],[64,200],[65,180]],short_z=[1])
        timing=[('ja/ky',4),('ja/o',17),('ja/z',7),('ja/u',10),('ja/N',16)]
        (_,counts),windows=voiced_frames(line,timing)
        self.assertEqual(counts,[4,17,2,15,16])
        self.assertEqual(windows,[(140,440)])
        timing[2]=('ja/s',7)
        self.assertEqual(voiced_frames(line,timing)[1],[])

    def test_voiced_timing_preserves_phrase_and_pitch(self):
        from singing_ja_review import voiced_timing
        notes=[[64,340],[67,180],[70,140],[71,150]]
        check=dict(index=2,accepted=True,candidate='ず')
        result=voiced_timing(notes,[check])
        self.assertEqual(result,[[64,220],[67,240],[70,200],[71,150]])
        self.assertEqual(sum(t for _,t in result),sum(t for _,t in notes))
        for edit in (dict(accepted=False),dict(index=1),dict(candidate='わ')):
            self.assertEqual(voiced_timing(notes,[dict(check,**edit)]),notes)
        self.assertEqual(voiced_timing(result,[check]),result)

    def test_dictionary_proposals_are_bounded(self):
        from singing_ja_review import phonetic_options
        words={('かざぐるま','ま'),('わたる','る')}
        self.assertEqual(phonetic_options('かさぐるまをみてもたる',words),{1:'ざ',8:'わ'})
        self.assertFalse(phonetic_options('かさぐるまをみてもたる',set()))
        self.assertFalse(phonetic_options('かさぐるまきもたる',words))

    def test_local_phone_distance(self):
        from singing_ja_review import local_distance
        source=np.eye(80)
        self.assertAlmostEqual(local_distance(source,np.roll(source,4,axis=0),40),0)
        self.assertGreater(local_distance(source,source[::-1],40),.8)
        self.assertEqual(local_distance(source,source,0),1)

    def test_nonrepeating_tempo_correction_needs_both_votes(self):
        lead='まどのそとにあさひがのぼるのをみていた'
        raw=lead.replace('あさひ','あした')
        votes=[lead,lead[:-1]+'ら','','',lead,lead]
        self.assertEqual(choose(raw,votes,[],370),(lead,'tempo partial'))
        self.assertEqual(choose(raw,votes,[],120)[0],raw)
        votes[-1]=raw
        self.assertEqual(choose(raw,votes,[],370)[0],raw)
        votes[-1]=lead
        votes[1]=raw
        self.assertEqual(choose(raw,votes,[],370)[0],raw)

    def test_fast_views_require_matching_opening_and_ending(self):
        left='ひかりをさがしてあるけ'
        tail='まだみぬせかいえふみこめ'
        raw=left+'まだみんなせかいえふめこま'
        votes=[raw,left+'まだみんなせかいえふめこんだ',left,left,
               left+tail[:-4]+'ふめこま',raw,tail]
        self.assertEqual(choose(raw,votes,[],510),(left+tail,'tempo + grammar'))
        votes[-1]=''
        self.assertEqual(choose(raw,votes,[left+tail],510),(left+tail,'tempo + repeat'))
        self.assertEqual(choose('1000'+raw,votes,[left+tail],510),(left+tail,'tempo + repeat'))
        self.assertEqual(choose('1000'+raw,votes,[],510)[1],'uncertain')
        self.assertEqual(choose(raw,votes,[],510)[0],raw)
        votes[4:6]=[left+'まだみんなせかいえすすもう']*2
        self.assertEqual(choose(raw,votes,[left+tail],510)[0],raw)
        votes[3]=''
        self.assertEqual(choose(raw,votes,[left+tail],510)[0],raw)

    def test_conservative_choice(self):
        raw='とおくのゆみおみて'
        better='とおくのうみおみて'
        self.assertEqual(choose(raw,[better,better],[],300),(better,'lead + mix'))
        self.assertEqual(choose(raw,[better,raw],[],300),(raw,'uncertain'))
        self.assertEqual(choose(raw,[better,raw],[better],300),(better,'repeat'))
        self.assertEqual(choose(raw,[raw,raw],[better],300)[0],raw)
        self.assertEqual(choose(raw,[raw,raw,better],[],300)[0],raw)
        self.assertEqual(choose(raw,[raw,raw,better],[better],300),(better,'repeat + padding'))
        self.assertEqual(choose(raw,[raw,raw,better],[raw,better],300)[0],raw)
        self.assertEqual(choose(raw,[better,better],[],90)[0],raw)
        self.assertEqual(choose(raw,['こんなにときめく']*2,[],300)[0],raw)
        self.assertEqual(choose(raw,[],[],300),(raw,'single pass'))
        self.assertEqual(clean('キョウ　モ。'),'きょうも')
        self.assertFalse(clean('♪ABC'))

    def test_prefix_keeps_ending_and_needs_anchor(self):
        raw='かなたをめざすぜひかりをこえて'
        first='かなたをめざせ'
        votes=[raw,first+'ひかりをもとめ',first,first]
        self.assertEqual(choose(raw,votes,[],420),(first+'ひかりをこえて','prefix only'))
        votes[1]=first+'みらいにむかう'
        self.assertEqual(choose(raw,votes,[],420)[0],raw)

    def test_audio_match(self):
        x=np.random.default_rng(9).normal(size=32000)
        self.assertTrue(same(signature(x),signature(np.pad(.7*x,1600))))
        self.assertFalse(same(signature(x),signature(x[::-1])))
        self.assertFalse(same(signature(x),signature(np.zeros_like(x))))

    def test_manual_reading_wins(self):
        import singing_ja_full as full
        x=np.sin(np.arange(32000)*.1).astype(np.float32)
        with (patch('singing_ja_cover.phrases',return_value=[(0,200)]),
              patch('singing_ja_cover.transcribe') as decoder,
              patch('singing_learn.align',return_value=[[64,1000],[66,1000]]),
              patch('singing_ja_voice.sing_line',return_value=np.ones(80000))):
            _,row=full.perform_line(None,None,None,None,x,0,0,'ゆめ',(['うみ','うみ'],[]))
        decoder.assert_not_called()
        self.assertEqual(row['kana'],'ゆめ')
        self.assertFalse(row['autoCorrected'])


