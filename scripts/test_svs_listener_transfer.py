import unittest
from svs_listener_transfer import *


class TransferTests(unittest.TestCase):
    def test_veto(self):
        a=np.zeros(5)
        b=np.ones(5)
        examples=[('natural',a),('robotic',b)]
        self.assertIsNone(choose(a,examples))
        self.assertIsNone(choose(.5*b,examples))
        self.assertIsNone(choose(4*b,examples))
        self.assertIsNone(choose(b,examples[1:]))
        self.assertEqual(choose(b,examples)[0],'robotic')

    def test_held_out(self):
        folder=ROOT/'exports/singing/feedback-qa-1224'
        votes=json.loads((ROOT/'work/listener-desktop/reopened-feedback.json').read_text())
        self.assertEqual([k for k,_ in learn(folder,votes,folder/'original-2')],['metallic'])
        self.assertEqual(learn(folder,{'listening':{}},folder/'original-2'),[])

    def test_direct_mark(self):
        marks=[dict(at=.2,issue='robotic'),dict(at=.21,issue='natural')]
        self.assertEqual(marks_for(np.array([0,20000,40000]),marks),{0:'natural'})

    def test_short_note(self):
        self.assertIsNone(signature(np.zeros(4000),40000,(60,100)))


if __name__=='__main__':
    unittest.main()
