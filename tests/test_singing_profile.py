import sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from singing_job import conversion_profile
class VoiceProfileTests(unittest.TestCase):
 def test_trained_pitch_is_explicit_and_defaults_to_zero(self):
  from unittest.mock import patch
  from trained_voice import TrainedVoice
  with patch('trained_voice.trained_voice_profile',return_value={'profileId':'mousey-trained-v2','pitchShiftSemitones':0}):
   request={'trained_voice':True,'voice_profile':'mousey-trained-v2'}
   self.assertEqual(conversion_profile(request)['pitchShiftSemitones'],0)
   self.assertEqual(conversion_profile(dict(request,semi_tone_shift=12))['pitchShiftSemitones'],12)
  for bad in (True,12.5,-13,13):
   with self.assertRaises(ValueError):
    TrainedVoice.convert(None,None,None,pitch_shift=bad)
 def test_mana_register_matches_approved_low_guide_and_preserves_already_high_songs(self):
  from singing_pitch import singing_register
  for center,expected in [(164.51,12),(200,12),(230,0),(329,0),(349,0),(530,-12)]:
   with self.subTest(center=center):
    self.assertEqual(singing_register([0]*200+[center]*300)['pitchShiftSemitones'],expected)
  for data in [[float('nan')]*200,[0]*1500+[130]*101,[165]*200+[420]*20,[120]*20+[520]*200]:
   self.assertEqual(singing_register(data)['pitchShiftSemitones'],0)

 def test_register_sampling_is_bounded(self):
  import numpy as np
  from singing_pitch import sample_singing_guide
  long=np.arange(120*16000)
  selected=sample_singing_guide(long)
  self.assertEqual((selected[0],selected[-1],len(selected)),(0,len(long)-1,56*16000))
  np.testing.assert_array_equal(sample_singing_guide(long[:16000]),long[:16000])

 def test_reproducible_profile_identifies_file_contents(self):
  with tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parents[1]/'work') as folder:
   ref=Path(folder)/'ref.wav';ref.write_bytes(b'voice-a');a=conversion_profile({'reference':str(ref)});b=conversion_profile({'reference':str(ref)});self.assertEqual(a,b);self.assertEqual(a['seed'],42);ref.write_bytes(b'voice-b');self.assertNotEqual(a['referenceSha256'],conversion_profile({'reference':str(ref)})['referenceSha256']);self.assertFalse(a['autoPitchAdjust'])
 def test_rejects_invalid_settings_before_conversion(self):
  for key,value in [('seed',True),('seed',-1),('diffusion_steps',9),('guidance',float('nan')),('guidance',2)]:
   with self.subTest(key=key,value=value),self.assertRaises(ValueError):conversion_profile({'reference':'missing.wav',key:value})
if __name__=='__main__':unittest.main()
