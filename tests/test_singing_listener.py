import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_listener import audition, risk, tone_profile, preference_cost


class ListeningTests(unittest.TestCase):
    def setUp(self):
        self.x=.1*np.sin(2*np.pi*330*np.arange(12800)/16000)
        self.damaged=self.x.copy()
        self.damaged[6000:6600]=0

    def test_real_tree_weights_identify_gap(self):
        report={}
        candidates=list(audition(self.x,self.x,[(self.damaged,'gap'),(self.x,'clean')],
                                 2400,10400,report))
        self.assertEqual([c[1] for c in candidates],['clean'])
        self.assertEqual(report['rejected'],1)
        self.assertAlmostEqual(risk(self.x),risk(self.x*.5))

    def test_invalid_or_silent_audio(self):
        for x in [np.zeros(12800),np.full(12800,np.nan),np.ones(100)]:
            self.assertIsNone(risk(x))
            self.assertFalse(list(audition(self.x,self.x,[(x,0)],2400,10400,{})))

    def test_prefer_lower_risk_and_preserve_alternatives(self):
        with patch('singing_listener.risk',side_effect=[.4,.5,.3]):
            ranked=list(audition(self.x,self.x,[(self.x,'first'),(self.x,'second')],
                                 2400,10400,{}))
        self.assertEqual([r[1] for r in ranked],['second','first'])

    def test_contour_can_break_close_tie(self):
        accent=self.x.copy()
        accent[4000:8800]*=.05
        with patch('singing_listener.risk',return_value=.25):
            ranked=list(audition(self.x,self.x,[(accent,'changed'),(self.x,'preserved')],
                                 2400,10400,{}))
        self.assertEqual(ranked[0][1],'preserved')

    def test_vote_can_reverse_close_choice_but_cannot_rescue_damage(self):
        bright = self.x+.04*np.sin(2*np.pi*2300*np.arange(len(self.x))/16000)
        vote = dict(vote='more',sameGesture=True,tone=tone_profile(bright))
        options = [(self.x,'soft'),(bright,'bright')]
        def rank(examples,scores):
            with patch('singing_listener.risk',side_effect=scores):
                return [r[1] for r in audition(self.x,self.x,options,2400,10400,{},examples)]
        self.assertEqual(rank([], [.3,.3,.3])[0],'soft')
        self.assertEqual(rank([vote],[.3,.3,.3])[0],'bright')
        self.assertEqual(rank([vote],[.3,.3,.9]),['soft'])
        vote['vote']='less'
        self.assertEqual(rank([vote],[.3,.3,.3])[0],'soft')

    def test_profile_is_gain_independent_and_bad_feedback_is_ignored(self):
        self.assertEqual(tone_profile(self.x),tone_profile(.3*self.x))
        self.assertIsNone(tone_profile(np.zeros(12000)))
        self.assertEqual(preference_cost([1,2,3],[dict(vote='more',tone=[1,2,np.nan])]),0)
