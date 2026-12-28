import sys,unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from vocal_harmony import backing_choice,harmony_notes,arrange_backing,backing_take


class BackingTests(unittest.TestCase):
    def setUp(self):
        self.part=dict(start=1,end=4,mood='joyful',gesture='swell',arc=dict(section='chorus',intensity=5))
        self.chroma=np.zeros((12,200))
        self.chroma[[0,4,9]]=1
        self.music=dict(scale={0,2,4,5,7,9,11},beats=np.arange(0,401,50),chroma=self.chroma)
        self.lead=(.1*np.sin(np.arange(80000)*440*2*np.pi/16000)).astype('float32')
        self.scan=dict(windows=[dict(start=0,end=5,status='ok')])
        self.review=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),
            f0=lambda x:np.full(len(x)//160,440.),encoder=lambda x:np.array([1.]),refs=np.array([[.7]]))

    def test_arrangement_choices(self):
        p=self.part
        self.assertEqual(backing_choice(p,{}),'layer')
        self.assertEqual(backing_choice(dict(p,arc=dict(section='chorus',intensity=3)),{}),'harmony')
        self.assertEqual(backing_choice(dict(p,arc=dict(section='build',intensity=4)),{}),'double')
        for part in (dict(p,mood='tender'),dict(p,arc=dict(section='outro',intensity=5)),
                     dict(p,ornament=dict(kind='run')),dict(p,arc=dict(section='verse',intensity=2))):
            self.assertEqual(backing_choice(part,{}),'solo')
        self.assertEqual(backing_choice(p,dict(cue='drop')),'solo')

    def test_harmony_uses_chord_and_key_and_skips_ambiguous_notes(self):
        f=np.full(300,440.)
        # For A4 over A minor the lower E4 is nearer Mana's center than C5.
        self.assertTrue(np.all(harmony_notes(f,50,self.music)==-5))
        self.chroma[:,50:75]=1
        f[100:150]=0
        f[150:200]=466.16
        steps=harmony_notes(f,50,self.music)
        self.assertFalse(steps[50:200].any())
        self.assertFalse(harmony_notes(f,0,None).any())
        self.assertFalse(harmony_notes(f,0,dict(self.music,scale={0,4})).any())

    def test_review_or_leak_keeps_solo(self):
        for scan in (dict(windows=[dict(start=0,end=5,status='review')]),
                     dict(self.scan,leaks=[dict(start=2,end=3,repaired=False)]),{}):
            self.assertEqual(arrange_backing(None,self.lead,16000,None,dict(passages=[self.part]),scan),(None,[]))

    def test_bad_pitch_or_voice_rejected(self):
        r=self.review
        r.converter.settings=lambda name:None
        r.converter.render=lambda *args,**kwargs:self.lead
        f=r.f0(self.lead)
        self.assertIsNone(backing_take(r,self.lead,f,0,100,400,'harmony',self.music,42))
        r.encoder=lambda x:np.array([.2])
        self.assertIsNone(backing_take(r,self.lead,f,0,100,400,'double',None,42))

    def test_layer_falls_back_to_double_and_preserves_lead_and_rests(self):
        x=self.lead.copy()
        with patch('singing_phrasing.accompaniment_map',return_value=None):
            self.review.converter.settings=lambda name:None
            self.review.converter.render=lambda source,*args,**kwargs:source
            stem,events=arrange_backing(self.review,x,16000,None,dict(passages=[self.part]),self.scan)
        np.testing.assert_array_equal(x,self.lead)
        self.assertEqual([v['kind'] for v in events[0]['voices']],['double'])
        self.assertFalse(stem[:16000].any() or stem[64000:].any())
        self.assertGreater(stem.std(),0)
        self.assertLess(stem.std(),x.std()*.21)

    def test_reject_blend_if_layers_mask_the_lead(self):
        x=self.lead.copy()
        self.review.converter.settings=lambda name:None
        self.review.converter.render=lambda source,*args,**kwargs:source
        self.review.encoder=lambda y:np.array([1. if len(y)==48000 and np.allclose(y,x[16000:64000]) else .1])
        with patch('singing_phrasing.accompaniment_map',return_value=None):
            stem,events=arrange_backing(self.review,x,16000,None,dict(passages=[self.part]),self.scan)
        self.assertIsNone(stem)
        self.assertFalse(events)
        np.testing.assert_array_equal(x,self.lead)

    def test_full_preview_keeps_layers_without_learning_and_excerpt_stays_solo(self):
        import singing_job,soundfile as sf,os,tempfile,torch
        from contextlib import ExitStack
        sr=44100
        vocal=.1*np.sin(2*np.pi*330*np.arange(2*sr)/sr)
        stereo=np.column_stack([vocal,vocal])
        stem=stereo*.15
        metrics=dict(score=.7,similarity=.7,guideSimilarity=.3,offNote=.01,missing=.02,medianCents=4)
        with tempfile.TemporaryDirectory() as folder,ExitStack() as ctx:
            root=Path(folder)
            ctx.enter_context(patch.dict(os.environ))
            ctx.enter_context(patch.object(torch,'set_num_threads'))
            ctx.enter_context(patch('subprocess.run'))
            ctx.enter_context(patch('singing_quality.clean_backing',return_value=(np.zeros_like(stereo.T),[])))
            ctx.enter_context(patch('singing_job.conversion_profile',return_value=dict(profileId='mousey-trained-v2')))
            c=ctx.enter_context(patch('trained_voice.TrainedVoice')).return_value
            c.convert.return_value=(vocal,sr)
            render=ctx.enter_context(patch('vocal_harmony.arrange_backing'))
            render.return_value=(stem,[dict(start=0,end=2,voices=[dict(kind='double')])])
            for preview,whole in ((False,True),(True,True),(True,False)):
                out=root/(str(preview)+str(whole))
                out.mkdir()
                c.profile=dict(profileId='mousey-trained-v2',pitchSmoothing=True,
                    review=dict(final=metrics,selected='clear',status='checked',bucket='mid',previews={}),
                    quality=dict(windows=[dict(start=0,end=2,status='ok')],repairs=0,pending=0))
                sf.write(out/'lead-extracted.wav',stereo,sr)
                sf.write(out/'backing-extracted.wav',stereo*0,sr)
                result=singing_job.run(dict(trained_voice=True,whole_song=whole,separate=True,previewOnly=preview,
                    start=0,seconds=2,
                    extractor='mega-lead',output=str(out),data_root=str(root),source=str(out/'lead-extracted.wav')))
                dry=sf.read(result['vocal'])[0]
                mix=sf.read(result['mix'])[0]
                np.testing.assert_allclose(dry,vocal,atol=.00004)
                np.testing.assert_allclose(mix,stereo+(stem if whole else 0),atol=.0001)
                self.assertEqual((out/'Mana-backing-vocals.wav').exists(),whole)
                self.assertEqual('double' in result['qualityNotes'],whole)
            self.assertEqual(render.call_count,2)
            c.remember_performance.assert_called_once()
