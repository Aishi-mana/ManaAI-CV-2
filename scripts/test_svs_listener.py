import unittest
from svs_listener import *
from singing_quality import Diction


class ListenerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder=ROOT/'exports/singing/feedback-qa-1224'
        cls.feedback=json.loads((ROOT/'work/listener-desktop/reopened-feedback.json').read_text())
        cls.dictionary=Diction(ROOT).dictionary

    def replay(self,job,feedback=None):
        return analyze(self.folder,self.feedback if feedback is None else feedback,self.dictionary,job)

    def test_removed_votes(self):
        x,y,rows=self.replay('original-2',{})
        self.assertFalse(rows)
        np.testing.assert_array_equal(x,y)

    def test_protected_tune(self):
        x,y,rows=self.replay('original-2')
        self.assertEqual(rows[0]['items'][1]['status'],'protected')
        self.assertFalse(np.array_equal(x,y))
        np.testing.assert_array_equal(x[:60320],y[:60320])
        np.testing.assert_array_equal(x[83600:],y[83600:])

    def test_reprise(self):
        x,y,rows=self.replay('original-1')
        self.assertEqual([r['items'][0]['source'] for r in rows],['direct','learned'])
        for row in rows:
            item=row['items'][0]
            self.assertEqual(item['automatic']['ring'],0)
            self.assertLess(item['after']['ring'],item['before']['ring'])

    def test_local_mark_overrides_inference(self):
        votes={'listening':{'original-1':[{'at':5.4,'issue':'metallic'},{'at':13.1,'issue':'natural'}]}}
        x,y,rows=self.replay('original-1',votes)
        self.assertEqual(rows[-1]['items'][0]['status'],'protected')
        np.testing.assert_array_equal(x[466120:],y[466120:])


if __name__=='__main__':
    unittest.main()
