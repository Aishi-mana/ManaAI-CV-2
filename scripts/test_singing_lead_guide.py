import unittest
import numpy as np
from singing_lead_guide import consonants


class Transfer(unittest.TestCase):
    def setUp(self):
        t=np.arange(40000)/40000
        self.x=(.05*np.sin(2*np.pi*220*t)).astype('float32')
        self.ref=(.013,.65)

    def test_stable_vowels_and_silence(self):
        for x in (self.x,self.x*0):
            y,events=consonants(x,x,self.ref)
            self.assertFalse(events)
            np.testing.assert_array_equal(y,x)

    def test_local_tilt(self):
        src=self.x.copy()
        y=self.x.copy()
        t=np.arange(3200)/40000
        mid=np.sin(t*2*np.pi*3500)
        high=np.sin(t*2*np.pi*8000)
        src[18000:21200]+=.1*mid+.03*high
        y[18000:21200]+=.03*mid+.1*high
        out,events=consonants(src,y,self.ref)
        self.assertTrue(events)
        self.assertTrue(all(-6<=row['tiltDb']<0 for row in events))
        self.assertLess(np.linalg.norm(out-src),np.linalg.norm(y-src))
        np.testing.assert_array_equal(y[:16000],out[:16000])
        np.testing.assert_array_equal(y[24000:],out[24000:])

    def test_mismatched_length(self):
        out,events=consonants(self.x[:-1],self.x,self.ref)
        self.assertIs(out,self.x)
        self.assertFalse(events)


class Correction(unittest.TestCase):
    def test_anchor(self):
        from singing_lead_guide import lyric_evidence
        rows=[(.3,'a'),(.8,'sip'),(1.4,'away')]
        plan=[dict(start=12,end=14,pronunciationText='a ship away')]
        corrected,proof=lyric_evidence(rows,plan,12,[])
        self.assertEqual(corrected[1],(.8,'ship'))
        self.assertEqual(proof[1],'timed lyrics')
        self.assertNotIn(1,lyric_evidence(rows,plan,10,[])[1])
        self.assertFalse(lyric_evidence(rows,None,0,[])[1])
        self.assertNotIn(1,lyric_evidence(rows,None,0,[(.9,'ship')])[1])

    def test_word_guard(self):
        from singing_lead_guide import improves
        words=['a','ship','away']
        old=['a','sip','away']
        self.assertTrue(improves(words,old,words,1))
        self.assertFalse(improves(words,old,['a','ship','array'],1))
        self.assertFalse(improves(words,old,old,1))

    def test_confidence(self):
        from singing_lead_guide import release_jobs
        from singing_phones import IDS,Sound
        expected=[(IDS[p],.6,False) for p in ['IH','JH','M']]
        sounds=[Sound(IDS[p],30+i,.95) for i,p in enumerate(['IY','Z','M'])]
        self.assertEqual(list(release_jobs(expected,sounds)),[(1,1)])
        sounds[1]=sounds[1]._replace(confidence=.3)
        self.assertFalse(list(release_jobs(expected,sounds)))

    def test_fixed_duration(self):
        from singing_lead_guide import reshape_release
        x=np.zeros(40000,dtype='float32')
        self.assertIsNone(reshape_release(x,25,True,20))
        x[19200:22000]=.15*np.sin(np.arange(2800)*1.5)
        y,a,b=reshape_release(x,25,True,20)
        self.assertEqual(len(x),len(y))
        np.testing.assert_array_equal(x[b:],y[b:])
        self.assertGreater(np.std(y[a:b]-x[a:b]),.01)

    def test_unclear_source_uses_written_word_and_voice_gate(self):
        from singing_lead_guide import lyric_evidence,repair_release
        from singing_phones import IDS,Sound
        from types import SimpleNamespace
        rows,confirmed=lyric_evidence([(.2,'my'),(.6,'sip'),(.9,'left')],
            [dict(start=0,end=2,pronunciationText='my ship left')],0,[])
        dictionary={'my':['M','AY'],'ship':['SH','IH','P'],'left':['L','EH','F','T']}
        phones='M AY S IH P L EH F T'.split()
        sounds=[Sound(IDS[p],20+5*i,.99) for i,p in enumerate(phones)]
        x=np.zeros(80000,dtype='float32')
        x[23200:26000]=.12*np.sin(np.arange(2800)*1.6)
        for approve in (False,True):
            answers=iter(['my sip left','my ship left'])
            d=SimpleNamespace(dictionary=dictionary,transcribe=lambda _:list(enumerate(next(answers).split())))
            y,events=repair_release(x,rows,confirmed,d,lambda _:sounds,lambda a,b:approve,lambda:None)
            self.assertEqual(bool(events),approve)
            self.assertEqual(np.array_equal(x,y),not approve)


class Connected(unittest.TestCase):
    def test_connected_evidence(self):
        from singing_lead_guide import connected_jobs
        from singing_phones import IDS,Sound
        rows=[(.7,'fountains'),(1.9,'shine')]
        dictionary={'fountains':'F AW N T AH N Z'.split()}
        sounds=[Sound(IDS[p],35+9*i,.9) for i,p in enumerate('M T IY N S AY'.split())]
        self.assertEqual(len(list(connected_jobs(rows,{0:'timed lyrics'},dictionary,sounds))),1)
        self.assertFalse(list(connected_jobs(rows,{},dictionary,sounds)))
        sounds[4]=Sound(IDS['Z'],71,.1)
        self.assertFalse(list(connected_jobs(rows,{0:'timed lyrics'},dictionary,sounds)))

    def test_shared_noise_only(self):
        from singing_lead_guide import split_ending
        x=np.zeros(100000,dtype='float32')
        times=np.arange(6)*.2+.7
        self.assertIsNone(split_ending(x,times))
        x[56000:64000]=.12*np.sin(np.arange(8000)*1.6)
        z,a,b=split_ending(x,times)
        self.assertEqual(len(x),len(z))
        np.testing.assert_array_equal(x[:a],z[:a])
        np.testing.assert_array_equal(x[b:],z[b:])
        self.assertGreater(np.std(x-z),0.)

    def test_connected_word_and_voice_guard(self):
        from singing_lead_guide import repair_connected
        from singing_phones import IDS,Sound
        from types import SimpleNamespace
        x=np.zeros(100000,dtype='float32')
        x[56000:64000]=.12*np.sin(np.arange(8000)*1.6)
        rows=[(.7,'fountains'),(1.9,'shine')]
        sounds=[Sound(IDS[p],35+10*i,.9) for i,p in enumerate('M T IY N S AY'.split())]
        for accept,text in [(True,'fountains shine'),(False,'fountains shine'),(True,'fountains sign')]:
            answers=iter(['fountain shine',text])
            d=SimpleNamespace(dictionary={'fountains':'F AW N T AH N Z'.split()},
                              transcribe=lambda _:list(enumerate(next(answers).split())))
            z,events=repair_connected(x,rows,{0:'timed lyrics'},d,lambda _:sounds,
                                      lambda _:accept,lambda:None)
            self.assertEqual(bool(events),accept and text=='fountains shine')
            self.assertEqual(len(x),len(z))
            if not events:
                np.testing.assert_array_equal(x,z)


class Vowels(unittest.TestCase):
    def test_group_retry_and_guard(self):
        from singing_lead_guide import review_vowels
        from unittest.mock import patch
        x=np.zeros(120000,dtype='float32')
        spans=[dict(startMs=a,endMs=a+200) for a in (100,500,1500,1800)]
        with patch('singing_lead_guide.vowel_motion',return_value=(x+.1,spans)):
            for passed in [True,False]:
                readings=iter([['ends'],['end'],['ends']])
                y,events=review_vowels(x,None,[],None,[spans[0]],lambda _:next(readings),
                                       lambda a,b:passed,lambda:None)
                self.assertEqual(len(events),2 if passed else 0)
                np.testing.assert_array_equal(x[:60000],y[:60000])
                np.testing.assert_array_equal(x[80000:],y[80000:])

    def test_sustain(self):
        from singing_lead_guide import vowel_motion
        from singing_phones import Sound,IDS
        t=np.arange(80000)/40000
        x=(.1*np.sin(2*np.pi*350*t)+.03*np.sin(2*np.pi*3150*t)).astype('float32')
        y,spans=vowel_motion(x,np.interp(np.arange(32000)*2.5,np.arange(len(x)),x),[Sound(IDS['S'],50,.9)],(.013,.65))
        self.assertTrue(spans)
        self.assertGreater(np.std(x-y),0)
        np.testing.assert_array_equal(x[37000:43000],y[37000:43000])



class DecoderMotion(unittest.TestCase):
    def test_voiced_arc_and_consonant_margin(self):
        from singing_lead_guide import controls
        t=np.arange(32000)/16000
        x=(.25+.1*np.sin(7*t))*np.sin(2*np.pi*320*t)
        pitch=np.full(200,320.)
        pitch[90:101]=0
        opts=(x,pitch,(.013,.65))
        a,p=controls(*opts,motion=0)
        b,q=controls(*opts)
        for old,new in zip([*a,p],[*b,q]):
            self.assertTrue(np.isfinite(new).all())
            self.assertGreater(np.max(abs(old-new)),.001)
            np.testing.assert_array_equal(old[90:101],new[90:101])
