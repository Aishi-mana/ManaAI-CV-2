import sys
import unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import original_song_job
import singing_job
from singing_score import arrange,compile_score,parse_lines
from singing_phones import IDS,Sound


class IndependentScore(unittest.TestCase):
    lyrics='[Mana Score]\nSilver stars | 62:400 64:350 67:650 | tender'
    dictionary={'silver':('S','IH','L','V','ER'),'stars':('S','T','AA','R','Z')}

    def test_one_note_per_vowel(self):
        lines=parse_lines(self.lyrics)
        _,notes,vowels,mood=compile_score(lines,self.dictionary)[0]
        self.assertEqual(vowels,[IDS['IH'],IDS['ER'],IDS['AA']])
        self.assertEqual(mood,'tender')
        self.assertEqual(notes[-1],[67,650])
        lines[0]['notes'].pop()
        with self.assertRaises(ValueError):
            compile_score(lines,self.dictionary)

    def test_rejects_malformed_notes_unknown_words_and_ssml(self):
        for invalid in ('23:400','62:100','200:400','62:-400'):
            with self.assertRaises(ValueError):
                compile_score(parse_lines(self.lyrics.replace('62:400',invalid)),self.dictionary)
        for invalid in ('<voice/>','unknown'):
            with self.assertRaises(ValueError):
                compile_score(parse_lines(self.lyrics.replace('Silver',invalid)),self.dictionary)

    def test_pitch_tracks_notes_independently_of_seed_pitch(self):
        marks=[Sound(IDS[k],f,.9) for k,f in zip(['S','IH','ER','AA','Z'],[5,14,28,43,50])]
        _,notes,_,mood=compile_score(parse_lines(self.lyrics),self.dictionary)[0]
        for pitch in (110,191):
            seed=np.sin(2*np.pi*pitch*np.arange(20000)/16000).astype('float32')
            fitted,hz,beats=arrange(seed,marks,notes,mood)
            self.assertEqual(len(fitted),22400)
            self.assertTrue(np.isfinite(fitted).all())
            for beat,(midi,_) in zip(beats,notes):
                self.assertAlmostEqual(69+12*np.log2(hz[round(100*beat)]/440),midi,delta=.15)
        with self.assertRaises(ValueError):
            arrange(seed,marks[:3],notes,mood)

    def test_original_job_routes_only_explicit_scores(self):
        job=dict(lyrics=self.lyrics,prompt='Sing',style='jazz',duration=15,seed=0,instrumental=False)
        with patch('singing_score.render_score',return_value=dict(vocal='line.wav')) as render:
            result=original_song_job.run(job)
            self.assertEqual(result['mix'],'line.wav')
            self.assertEqual(result['generatedLyrics'],'Silver stars')
            self.assertNotIn('source',render.call_args.args[0])
            with self.assertRaises(ValueError):
                original_song_job.run(dict(job,instrumental=True))
            render.assert_called_once()

    def test_no_recording_or_unapproved_profile(self):
        for option in [dict(source='guide.wav'),dict(voice_profile='other')]:
            with self.assertRaises(ValueError):
                singing_job.run(dict(phraseScore=[],**option))
