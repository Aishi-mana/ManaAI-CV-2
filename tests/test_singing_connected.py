import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import singing_phones as p
from singing_phrasing import shape_phrases


class ConnectedDelivery(unittest.TestCase):
    def setUp(self):
        self.line=dict(start=0,end=2,mood='hopeful',gesture='swell',pronunciationText='paper moon')
        self.dictionary={'paper':('P','EY','P','ER'),'moon':('M','UW','N')}
        self.marks=[p.Sound(p.IDS[k],t,.96) for k,t in
                    zip('P EY P ER M UW N'.split(),[6,14,24,33,44,56,68])]
        self.audio=(.2*np.sin(np.arange(32000)*2*np.pi*230/16000)).astype('float32')
        self.pitch=np.full(200,230.)

    def groups(self,changes=()):
        return list(p.phrase_groups([self.line],self.marks,0,self.dictionary,
                                    {'paper':(1,),'moon':(1,)},changes))

    def test_stress_and_word_order(self):
        group,=self.groups()
        self.assertEqual([w['word'] for w in group],['paper','moon'])
        self.assertEqual([u['strong'] for u in group[0]['vowels']],[True,False])
        self.assertFalse(self.groups([dict(start=.32,end=.4)]))
        self.marks[3]=p.Sound(p.IDS['ER'],33,.4)
        self.assertFalse(self.groups())

    def test_phrase_preserves_join_edges_and_unvoiced_gap(self):
        before=self.audio.copy()
        self.pitch[73:96]=0
        result,=shape_phrases(self.audio,16000,self.pitch,0,self.line,self.groups())
        self.assertEqual(result['action'],'build')
        self.assertEqual(len(result['vowels']),3)
        np.testing.assert_array_equal(before[:3200],self.audio[:3200])
        np.testing.assert_array_equal(before[73*160:96*160],self.audio[73*160:96*160])
        np.testing.assert_array_equal(before[20000:],self.audio[20000:])
        self.assertGreater(np.max(abs(self.audio-before)),.005)
        np.testing.assert_array_equal(np.signbit(before),np.signbit(self.audio))

    def test_silence_focus_and_peak_protection(self):
        for option in ('silence','focus','peak'):
            part=self.line.copy()
            pitch=self.pitch.copy()
            x=self.audio.copy()
            if option=='silence':
                pitch[70:110]=0
            if option=='focus':
                part['focusSpan']=(.35,.5,'emphasize')
            if option=='peak':
                x*=4.9
            before=x.copy()
            self.assertFalse(shape_phrases(x,16000,pitch,0,part,self.groups()))
            np.testing.assert_array_equal(before,x)

    def test_multisyllable_trial_requires_intact_rest_of_word(self):
        marks=[p.Sound(p.IDS['Z'],1,.9),*self.marks]
        marks[2]=p.Sound(p.IDS['IY'],14,.96)
        event=dict(start=.2,end=.36,heard='IY',target='EY',status='review',vowelEvidence='shared delivery')
        def job():
            return p.lyric_syllable(event,marks,0,[(.5,'paper')],self.dictionary,[self.line])
        word,i,goal,span=job()
        self.assertEqual((word,i),('paper',1))
        self.assertEqual(goal,tuple(p.IDS[k] for k in ('P','EY','P')))
        self.assertLess(span[1],marks[4].frame)
        marks[4]=p.Sound(p.IDS['AH'],33,.96)
        self.assertIsNone(job())
