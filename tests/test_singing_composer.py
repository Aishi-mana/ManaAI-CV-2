import sys,unittest,tempfile,json
from unittest.mock import patch
from pathlib import Path
from types import SimpleNamespace
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_composer import compose,feeling
from singing_score import compile_score
from singing_story import history,write_story
from original_song_job import run


class ComposeTests(unittest.TestCase):
    def setUp(self):
        self.job=dict(prompt='lonely rain turns into joy',duration=15,style='jazz',seed=27,
                      instrumental=False,lyrics='[Mana Compose]')
        self.words='Silver stars are calling me\nSilver stars are calling me'
        self.d=SimpleNamespace(dictionary={'silver':['S','IH','L','V','ER'],'stars':['S','T','AA','R','Z'],
              'are':['AA','R'],'calling':['K','AA','L','IH','NG'],'me':['M','IY']},
              stress={'silver':(1,),'stars':(2,),'calling':(1,),'me':(1,)})

    def test_emotion_seed_and_syllables(self):
        score=compose(self.job,self.words,self.d)
        self.assertEqual(score,compose(self.job,self.words,self.d))
        self.assertNotEqual(score,compose(dict(self.job,seed=19),self.words,self.d))
        self.assertEqual([row['mood'] for row in score],['tender','bright'])
        self.assertEqual([len(row['notes']) for row in score],[7,7])
        self.assertGreater(score[0]['notes'][0][1],score[0]['notes'][1][1])
        self.assertEqual(score[-1]['notes'][-1][0],62)
        self.assertEqual(len(compile_score(score,self.d.dictionary)),2)
        self.assertLess(feeling('no joy'),0)

    def test_short_preview_and_bad_lyrics(self):
        text=(self.words+'\n')*9
        with self.assertRaises(ValueError):
            compose(self.job,text,self.d)
        with self.assertRaises(ValueError):
            compose(self.job,'unknown words',self.d)
        score=compose(self.job,text,self.d,True)
        self.assertLessEqual(sum(ms for row in score for _,ms in row['notes'])+240*(len(score)-1),15000)

    def test_local_story_returns_to_same_hook_after_turn(self):
        data={section:[dict(lyrics=text,mood=mood)] for section,text,mood in [
            ('opening','Silver stars','tender'),('hook','Calling me','bright'),('turn','Stars are calling','warm')]}
        payload=json.dumps(dict(choices=[dict(message=dict(content=json.dumps(data)))]))
        with patch('singing_story.HTTPConnection') as connection:
            response=connection.return_value.getresponse.return_value
            response.status=200
            response.read.return_value=payload
            story=write_story(self.job,self.d)
            connection.assert_called_once_with('127.0.0.1',8080,timeout=90)
        result=compose(self.job,'\n'.join(line['lyrics'] for line in story),self.d,True,story)
        self.assertEqual([line['section'] for line in result],['opening','hook','turn','hook'])
        self.assertEqual(result[1]['notes'],result[3]['notes'])
        self.assertTrue(result[3]['reprise'])
        self.assertEqual(result[2]['mood'],'warm')

    def test_user_chorus_keeps_words_and_melody(self):
        lyrics='[Verse]\nSilver stars\n[Chorus]\nCalling me\n[Verse]\nStars are calling\n[Chorus]\nCalling me'
        result=compose(self.job,lyrics,self.d)
        self.assertEqual(result[1]['notes'],result[3]['notes'])
        self.assertEqual(result[2]['section'],'verse')

    def test_history_ignores_repeated_and_uncertain_performances(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            def save(i,lyrics,matched=True):
                folder=root/'exports/singing'/f'original-{i}'
                folder.mkdir(parents=True)
                line=dict(lyrics=lyrics,mood='tender',notes=[[62,300],[64,450],[66,700]])
                metrics=dict(similarity=.65,guideSimilarity=.23,medianCents=3,offNote=.01,missing=.02)
                result=dict(kind='original',wordsMatched=matched,voiceProfile=dict(profileId='mousey-trained-v2'),
                            phraseScore=[line],scoreReview=[dict(lyrics=lyrics,syllables=3,matched=3,metrics=metrics)])
                (folder/'result.json').write_text(json.dumps(result))
            save(1,'Silver stars')
            save(2,'Silver stars')
            save(3,'Calling me',False)
            self.assertEqual(history(root),{})
            save(4,'Stars are calling')
            preferences=history(root)
            self.assertEqual(preferences['tender'],dict(center=64,step=2,songs=2))
            result=compose(self.job,self.words,self.d,preferences=preferences)
            self.assertEqual(result[0]['melodicPreference']['songs'],2)
            self.assertNotIn('melodicPreference',result[1])

    def test_automatic_and_explicit_lyrics_use_same_singing_worker(self):
        with tempfile.TemporaryDirectory() as tmp, patch('singing_quality.Diction',return_value=self.d),\
                patch('singing_score.render_score',return_value=dict(vocal='test.wav')) as sing,\
                patch('singing_story.write_story',side_effect=OSError),patch('original_song_job.subprocess.run') as planner:
            job=dict(self.job,output=tmp)
            Path(tmp,'mana-lyrics0.json').write_text(json.dumps(dict(lyrics=self.words)))
            result=run(job)
            self.assertEqual(result['generatedLyrics'],self.words)
            self.assertNotIn('source',sing.call_args.args[0])
            with patch('singing_story.ask_writer',return_value={'moods':['warm','tender']}):
                directed=run(dict(job,lyrics=job['lyrics']+'\n'+self.words))
            self.assertEqual([line['mood'] for line in directed['phraseScore']],['warm','tender'])
            self.assertEqual(directed['generatedLyrics'],self.words)
            self.assertEqual(sing.call_count,2)
            planner.assert_called_once()

    def test_memory_failure_never_substitutes_an_unrelated_song(self):
        with patch('singing_quality.Diction',return_value=self.d),\
                patch('singing_story.write_story',side_effect=ValueError) as writer,\
                patch('original_song_job.subprocess.run') as planner:
            with self.assertRaisesRegex(ValueError,'shared-moment'):
                run(dict(self.job,prompt='Shared song themes. Making art together.'))
            self.assertEqual(writer.call_count,2)
            planner.assert_not_called()
