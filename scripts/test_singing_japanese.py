import unittest
from unittest.mock import patch
from singing_ja_voice import morae, write
from singing_composer import compose


class JapaneseSinging(unittest.TestCase):
    def test_readings(self):
        self.assertEqual(morae('きょう、シューズ！'), ['kyo','u','shu','u','zu'])
        self.assertEqual(morae('ぎゅっと しんじて'), ['gyu','SP','to','shi','N','ji','te'])
        with self.assertRaises(ValueError):
            morae('走る')

    def test_new_score(self):
        job = dict(seed=92, prompt='Japanese lyrics', duration=12, style='rock')
        with patch('singing_story.ask_writer', side_effect=[
                {'lines':['空','星']}, {'lines':['きょうもまた','そらをみる']}]):
            text = write(job)
        lines = compose(job,text,None)
        self.assertEqual([len(line['notes']) for line in lines], [5,5])
        self.assertEqual([line['lyrics'] for line in lines], text.splitlines())
        self.assertTrue(all(140<=ms<=1600 for line in lines for _,ms in line['notes']))
