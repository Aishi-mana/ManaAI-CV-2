import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_phones import targets, resolve_spelling, name_resolver, IDS
from singing_quality import describe


class NameTests(unittest.TestCase):
    def setUp(self):
        self.dictionary = dict(we=('W','IY'),saw=('S','AO'),her=('HH','ER'),
                               today=('T','AH','D','EY'),shaw=('SH','AO'))
        self.lookup = Mock(return_value=(('S','AO'),'name'))

    def test_written_name_beats_wrong_transcript(self):
        rows = [(0,'we'),(.5,'shaw'),(1,'her')]
        evidence=[]
        expected=targets(rows,self.dictionary,[dict(pronunciationText='we Sawh her')],
                         self.lookup,evidence)
        self.assertEqual(expected[2],(IDS['S'],.5,False))
        self.assertEqual(evidence,[dict(time=.5,source='name')])
        self.assertNotIn('sawh',self.dictionary)

    def test_split_name_is_one_target(self):
        rows = [(0,'we'),(.4,'so'),(.6,'ah'),(1,'her')]
        expected=targets(rows,self.dictionary,[dict(pronunciationText='we Sawh her')],
                         self.lookup)
        self.assertEqual(len(expected),6)
        self.assertEqual(expected[2],(IDS['S'],.5,False))

    def test_start_and_end_require_two_matching_neighbors(self):
        for heard,text in [('shaw her today','Sawh her today'),('today we shaw','today we Sawh')]:
            targets(list(enumerate(heard.split())),self.dictionary,
                    [dict(pronunciationText=text)],self.lookup)
        self.assertEqual(self.lookup.call_count,2)

    def test_reject_time_mismatch_or_unanchored_guess(self):
        rows = [(0,'we'),(.5,'shaw'),(1,'her')]
        for part in [dict(pronunciationText='we Sawh today'),
                     dict(start=7,end=9,pronunciationText='we Sawh her'),{}]:
            self.assertEqual(targets(rows,self.dictionary,[part],self.lookup)[2][0],IDS['SH'])
        self.lookup.assert_not_called()

    def test_missing_models_keep_unknown_ambiguous(self):
        with TemporaryDirectory() as temp:
            resolve=name_resolver(Path(temp),self.dictionary)
            self.assertEqual(resolve('lunara'),((),'unresolved'))

    def test_spelling_needs_independent_support(self):
        guess=lambda word: ('S','K','AA','R','B','R','AW')
        original=('S','K','AA','R','B','ER','OW')
        dictionary={'scarborough':original}
        self.assertEqual(resolve_spelling('skarborough',dictionary,{},guess),(original,'variant'))
        self.assertEqual(resolve_spelling('lunara',dictionary,{},guess),((),'unresolved'))
        dictionary['skarborouge']=('S','K','AA','R','B','ER','AH')
        self.assertEqual(resolve_spelling('skarborough',dictionary,{},guess),((),'unresolved'))

    def test_names_do_not_need_spelling_model(self):
        predict=Mock(side_effect=AssertionError)
        names={'sora':[['S','AO1','R','AH0']]}
        self.assertEqual(resolve_spelling('sora',{},names,predict),(('S','AO','R','AH'),'name'))

    def test_quality_notes_explain_unknown(self):
        scan=dict(windows=[],repairs=0,pronunciationSources=[dict(time=4.3,source='unresolved')])
        self.assertIn('4.30s',describe(scan))
