import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import IDS,Sound,word_cues,articulation_preserved
from singing_phrasing import express_words,articulate


class WordExpressionTests(unittest.TestCase):
    def test_lyric_stress_and_note_movement_choose_boundary_direction(self):
        event=dict(center=.6,releaseAt=.76,vowel='AY',release='S',stressed=True)
        cues=[dict(word='slice',ending=False,syllables=[event])]
        part=dict(start=0,end=2,mood='tender')
        audio=self.audio.copy()
        audio[11000:]=np.random.default_rng(7).normal(0,.04,len(audio)-11000)
        for stress,movement,hold in [(True,0,True),(False,0,False),(True,14,False)]:
            event['stressed']=stress
            pitch=self.pitch.copy()
            pitch[63]+=movement
            x=audio.copy()
            choice,=articulate(x,16000,pitch,0,part,cues)
            self.assertEqual(choice['vowelMs']>0,hold)
            self.assertLess(abs(choice['vowelMs']),17)
            np.testing.assert_array_equal(x[:9200],audio[:9200])
            np.testing.assert_array_equal(x[12500:],audio[12500:])
            self.assertFalse(np.array_equal(x,audio))
        self.assertFalse(articulate(audio,16000,self.pitch*0,0,part,cues))
        part['focusSpan']=(.7,.9,'soften')
        self.assertFalse(articulate(audio,16000,self.pitch,0,part,cues))

    def test_release_must_stay_adjacent_and_recognizable(self):
        event=dict(center=.6,releaseAt=.76,vowel='AY',release='S')
        marks=[Sound(IDS['AY'],30,.95),Sound(IDS['S'],38,.92)]
        self.assertTrue(articulation_preserved(event,marks,0))
        for label,frame in [('F',38),('S',47)]:
            self.assertFalse(articulation_preserved(event,[marks[0],Sound(IDS[label],frame,.9)],0))
        self.assertFalse(articulation_preserved(event,marks[:1],0))

    def test_timing_requires_continuous_consonant_and_clear_context(self):
        def plan(release):
            dictionary={'test':('T','EH',release,'T')}
            marks=[Sound(IDS[k],n,.95) for k,n in zip(dictionary['test'],[8,16,24,31])]
            return list(word_cues([(.32,'test')],dictionary,{'test':(1,)},
                       [dict(start=0,end=1,pronunciationText='test')],marks,0,[]))[0]
        self.assertEqual(plan('S')['syllables'][0]['release'],'S')
        self.assertNotIn('syllables',plan('K'))

    def setUp(self):
        self.dictionary={'before':('B','IH','F','AO','R')}
        self.stress={'before':(3,)}
        self.plan=[dict(start=0,end=2,pronunciationText='Just before!')]
        self.marks=[Sound(IDS[p],frame,.94) for p,frame in zip(self.dictionary['before'],[10,16,24,36,50])]
        self.pitch=np.full(200,230.)
        self.audio=(.2*np.cos(np.arange(32000)*2*np.pi*230/16000)).astype('float32')

    def cues(self,changes=()):
        return list(word_cues([(.66,'before')],self.dictionary,self.stress,self.plan,self.marks,0,changes))

    def test_matches_primary_stress_and_avoids_pending_or_repaired_audio(self):
        cue,=self.cues()
        self.assertTrue(cue['ending'])
        self.assertLess(cue['start'],.72)
        self.assertGreater(cue['end'],.72)
        self.assertFalse(self.cues([dict(start=.8,end=.92)]))
        self.stress['before']=()
        self.assertFalse(self.cues())

    def test_ambiguous_missing_and_unwritten_words_are_untouched(self):
        self.dictionary['before(2)']=()
        self.assertFalse(self.cues())
        del self.dictionary['before(2)']
        self.plan[0]['pronunciationText']='After'
        self.assertFalse(self.cues())
        self.plan[0]['pronunciationText']='Before'
        self.marks[3]=Sound(IDS['IY'],36,.99)
        self.assertFalse(self.cues())

    def test_mood_changes_delivery_only_inside_vowel(self):
        cue,=self.cues()
        a,b=[round(cue[k]*16000) for k in ('start','end')]
        for mood,action in [('tender','taper'),('defiant','accent')]:
            x=self.audio.copy()
            result=express_words(x,16000,self.pitch,0,dict(start=0,end=2,mood=mood),[cue])
            self.assertEqual(result[0]['action'],action)
            np.testing.assert_array_equal(x[:a],self.audio[:a])
            np.testing.assert_array_equal(x[b:],self.audio[b:])
            np.testing.assert_array_equal(np.signbit(x),np.signbit(self.audio))
            self.assertGreater(np.max(abs(x-self.audio)),.005)

    def test_respects_focus_unvoiced_frames_and_peak_limit(self):
        part=dict(start=0,end=2,mood='defiant',focusSpan=(.5,.9,'soften'))
        for mode in ('focus','silence','peak'):
            if mode!='focus':
                part.pop('focusSpan',None)
            x=self.audio.copy()
            pitch=self.pitch.copy()
            if mode=='silence':
                pitch[72]=0
            if mode=='peak':
                x[:]=.98
            before=x.copy()
            self.assertFalse(express_words(x,16000,pitch,0,part,self.cues()))
            np.testing.assert_array_equal(x,before)
