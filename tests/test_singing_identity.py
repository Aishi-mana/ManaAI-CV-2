import json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_identity import identity,writing_direction
from singing_score import syllable_anchors
from singing_phones import IDS,Sound,VOWELS


class IdentityTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name)

    def song(self,n,text,ok=True):
        folder=self.root/'exports/singing'/f'original-{n}'
        folder.mkdir(parents=True)
        line=dict(lyrics=text,section='hook',notes=[[62,380],[64,600],[67,300],[62,550]])
        metrics=dict(similarity=.64,guideSimilarity=.22,medianCents=5,offNote=.04,missing=.05)
        check=dict(selected='gentle',lyrics=text,syllables=4,matched=3,metrics=metrics)
        result=dict(kind='original',wordsMatched=ok,voiceProfile=dict(profileId='mousey-trained-v2'),
                    phraseScore=[line],scoreReview=[check])
        (folder/'result.json').write_text(json.dumps(result))

    def test_distinct_qualified_songs_and_no_private_text(self):
        self.song(1,'My old kitchen')
        self.song(2,'My old kitchen')
        self.song(3,'An empty room',False)
        profile=identity(self.root,{})
        self.assertEqual(profile['songs'],1)
        self.assertIsNone(profile['sound'])
        self.song(4,'The door swings wide')
        profile=identity(self.root,{})
        self.assertEqual(profile['sound'],'gentle')
        self.assertEqual(profile['motion'],(1,1))
        self.assertEqual(profile['rhythm'],'lilting')
        self.assertEqual(profile['imagery'],'small domestic details')
        self.assertNotIn('kitchen',writing_direction(profile))

    def test_feedback_reversible_without_writing_reports(self):
        self.song(1,'Rain on the road')
        original=identity(self.root,{})
        positive=identity(self.root,dict(songs={'original-1':'more'}))
        self.assertEqual(positive['sound'],'gentle')
        negative=identity(self.root,dict(songs={'original-1':'less'}))
        self.assertIsNone(negative['sound'])
        self.assertEqual(negative['avoidSound'],'gentle')
        self.assertEqual(identity(self.root,{}),original)

    def test_lyric_device_without_quoting_the_hook(self):
        self.song(1,'Will the kettle sing for you?')
        profile=identity(self.root,dict(songs={'original-1':'more'}))
        direction=writing_direction(profile)
        self.assertIn('a question',direction)
        self.assertNotIn('kettle',direction)

    def test_cover_genre_and_invalid_values(self):
        profile=identity(self.root,dict(covers=[dict(style='jazz',vote='more'),
            dict(style='not a genre',vote='more',preset='bad')]))
        self.assertEqual(profile['influence'],'jazz')
        self.assertNotIn('not a genre',writing_direction(profile))
        self.assertIsNone(profile['sound'])

    def test_seed_alignment_only_changes_dictionary_supported_boundaries(self):
        def count(heard,expected):
            marks=[Sound(IDS[k],i*5,.95) for i,k in enumerate(heard.split())]
            aligned=syllable_anchors(marks,'word',{'word':expected.split()})
            return sum(m.label in VOWELS for m in aligned)
        self.assertEqual(count('K EH DX L K','K EH T AH L'),2)
        self.assertEqual(count('HH IY ER Y','HH IY R'),1)
        self.assertEqual(count('HH IY ER Y','HH IY K'),2)
        self.assertEqual(count('R IH IH S','R IH T S'),1)
        self.assertEqual(count('R IH IH S','M IH T S'),2)
        self.assertEqual(count('R IH IH S','R IH IH S'),2)
