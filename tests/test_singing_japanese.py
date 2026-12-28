import sys
from pathlib import Path
import unittest
from unittest.mock import patch
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_japanese import morae, difference, written, passages, timing_grid, timing_faults, recover_level
from singing_quality import japanese_review


class JapaneseTests(unittest.TestCase):
    def test_phrase_repair_only_replaces_wrong_vowel_and_checks_identity(self):
        from types import SimpleNamespace
        g=np.sin(np.arange(16000)*np.pi/40)*.1
        grid=[('ア',10,20),('オ',20,30),('イ',30,40)]
        info=dict(error=0,grid=grid,confirmed=True,reference='アオイ',accents=[[0,'onset'],[1,'drop']])
        metrics=dict(similarity=.7,guideSimilarity=.4,score=.6,offNote=.01,missing=.01,medianCents=8)
        x=g.copy()
        def pitch(audio):
            f=np.full(100,250.)
            if audio is x:
                f[20:30]=220
            return f
        review=SimpleNamespace(converter=SimpleNamespace(sample_rate=16000),shift=0,f0=pitch)
        for similarity in (.4,.7):
            row={}
            with patch('singing_quality.alternate',return_value=g), \
                 patch('singing_phones.aligned_splice',return_value=g) as splice, \
                 patch('singing_japanese.run',return_value=[dict(error=0)]):
                fixed=japanese_review(review,g,x,0,len(g),{},info,metrics,
                                      lambda _:dict(metrics,similarity=similarity),lambda y:y,row)
                self.assertEqual(splice.call_args.args[3],[20,30])
                self.assertIs(fixed,g if similarity==.7 else None)
                self.assertEqual(row['status'],'repaired' if similarity==.7 else 'review')

    def test_accent_labels_respect_phrase_edges_and_unvoiced_units(self):
        from singing_japanese import accent_pairs
        labels=['x-a+b=x/A:-1+1+3','x-o+b=x/A:0+2+2','x-i+b=x/A:1+3+1',
                'x-e+b=x/A:0+1+2','x-cl+b=x/A:1+2+1']
        self.assertEqual(accent_pairs(labels,[None]*5),[[0,'onset'],[1,'drop']])
        self.assertFalse(accent_pairs(labels,[None]*4))

    def test_melody_overrides_spoken_drop_and_respects_key_change(self):
        from singing_japanese import accent_errors
        grid=[('ア',10,20),('オ',20,30)]
        guide=np.repeat([200.,300.],20)
        take=guide*2**(3/12)
        def measure():
            return accent_errors(grid,[[0,'drop']],guide,take,3)
        self.assertLess(max(measure()[0]),.01)
        take[20:]*=2**(-1/12)
        self.assertAlmostEqual(measure()[0][0],100)
        take[20:]=0
        self.assertFalse(measure())

    def stop_example(self):
        guide=.1*np.sin(np.arange(16000)*np.pi/40)
        take=.1*np.sin(np.arange(40000)*np.pi/100)
        guide[6400:8320]=0
        take[19200:20800]=0
        return guide,take,[('マ',25,40),('ッ',40,52),('テ',52,65)]

    def test_stop_repair_preserves_release_and_is_idempotent(self):
        from singing_japanese import restore_closures
        g,x,grid=self.stop_example()
        y,events=restore_closures(g,x,40000,grid)
        self.assertEqual(events,[(40,52,8)])
        np.testing.assert_array_equal(x[:16000],y[:16000])
        np.testing.assert_array_equal(x[20800:],y[20800:])
        self.assertLess(y[16400:19200].std(),.002)
        self.assertIs(restore_closures(g,y,40000,grid)[0],y)

    def test_stop_skips_frication_noise_and_ambiguous_rest(self):
        from singing_japanese import restore_closures,stop_closures
        g,x,grid=self.stop_example()
        self.assertFalse(stop_closures(g,grid[:2]+[('ショ',52,65)]))
        x[16000:19200]=np.random.default_rng(42).normal(0,.07,3200)
        self.assertIs(restore_closures(g,x,40000,grid)[0],x)
        g[60*160:66*160]=0
        grid[1]=('ッ',44,56)
        self.assertFalse(stop_closures(g,grid))

    def test_stop_rejects_worse_reading(self):
        from types import SimpleNamespace
        g,x,grid=self.stop_example()
        review=SimpleNamespace(converter=SimpleNamespace(sample_rate=40000))
        metrics=dict(similarity=.7,guideSimilarity=.4,score=.6,offNote=.01,missing=.01,medianCents=8)
        info=dict(error=.05,grid=grid,confirmed=True,reference='マッテ')
        row={}
        with patch('singing_japanese.run',return_value=[dict(error=.15)]) as read:
            self.assertIsNone(japanese_review(review,g,x,0,len(g),{},info,metrics,
                                              lambda _:metrics,lambda y:y,row))
            read.assert_called_once()
        self.assertEqual(row['status'],'review')

    def test_level_recovery_keeps_cycles_and_refuses_noise_or_silence(self):
        rate=40000
        original=.15*np.sin(2*np.pi*300*np.arange(rate)/rate)
        damaged=original.copy()
        segment=slice(16000,20000)
        damaged[segment]*=.02
        faults=[(40,50,'ー')]
        np.testing.assert_allclose(recover_level(damaged,rate,faults),original,atol=1e-10)
        damaged[segment]=0
        self.assertIsNone(recover_level(damaged,rate,faults))
        damaged[segment]=np.random.default_rng(2).normal(0,.003,4000)
        self.assertIsNone(recover_level(damaged,rate,faults))

    def test_grid_estimates_only_shared_word_boundaries(self):
        active=np.ones(180,dtype=bool)
        active[:40]=False
        tokens=[('今日','キョー'),('は','ワ'),('一緒','イッショ')]
        grid=timing_grid(tokens,[('今日は',0,1),('一',1,1.2),('緒',1.2,1.6)],active)
        self.assertEqual(grid,[['キョ',40,60],['ー',60,80],['ワ',80,100],
                               ['イ',100,120],['ッ',120,140],['ショ',140,160]])
        self.assertFalse(timing_grid(tokens,[('昨日は',0,1)],active))

    def test_shortened_long_vowel_and_closure_guard(self):
        x=.1*np.sin(2*np.pi*300*np.arange(32000)/16000)
        short=x.copy()
        short[160*60:160*70]*=.01
        self.assertEqual(timing_faults(x,short,16000,[['ー',56,73]]),[(60,70,'ー')])
        self.assertFalse(timing_faults(x,short,16000,[['ッ',56,73]]))
        self.assertFalse(timing_faults(x,short,16000,[]))
        self.assertFalse(timing_faults(x,x*.3,16000,[['ー',56,73]]))
        self.assertFalse(timing_faults(short,short,16000,[['ー',56,73]]))

    def test_mora_timing(self):
        self.assertEqual(morae('きょー、いっしょに'),['キョ','ー','イ','ッ','ショ','ニ'])
        self.assertEqual(morae('ﾁｬﾝｽ'),['チャ','ン','ス'])
        self.assertIsNone(difference(['ア']*8,['ア']*8))
        self.assertEqual(difference(morae('きょーいっしょに'),morae('キョーイッショニ')),0)

    def test_mixed_partial_and_name(self):
        def check(text,end=6):
            return written([dict(start=0,end=end,pronunciationText=text)],0,8)
        self.assertEqual(check('君と歌いたい'),(True,'君と歌いたい'))
        self.assertEqual(check('君と歌いたい tonight'),(True,''))
        self.assertEqual(check('君と歌いたい',10),(True,''))
        self.assertFalse(check('my サクラ now')[0])

    def test_unavailable_runtime_guards_only_marked_windows(self):
        p=[dict(start=9,end=12,pronunciationText='今日は晴れです')]
        results=passages(None,None,[(0,128000),(128000,256000)],p,False)
        self.assertEqual(list(results),[128000])
        self.assertFalse(results[128000]['confirmed'])

    def test_requires_independent_confirmation_and_better_voice_safe_render(self):
        old=dict(similarity=.7,guideSimilarity=.2,medianCents=5,offNote=.01,
                 missing=.01,score=.69)
        audio=np.ones(32000)*.1
        for confirmed,after,voice,accepted in [(False,.1,.7,False),(True,.32,.7,False),
                                                (True,.1,.5,False),(True,.1,.7,True)]:
            analysis=dict(error=.46,confirmed=confirmed,reference=['カ']*8)
            with (patch('singing_quality.alternate',return_value=audio) as render,
                  patch('singing_japanese.run',return_value=[dict(error=after)])):
                result=japanese_review(None,audio,audio,0,len(audio),{},analysis,old,
                                       lambda x:dict(old,similarity=voice),lambda x:x,{})
            self.assertEqual(result is not None,accepted)
            if not confirmed:
                render.assert_not_called()
