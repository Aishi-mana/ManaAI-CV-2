import io
import tempfile
import unittest
from contextlib import nullcontext,redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np
import soundfile as sf
import singing_ja_full as full


class FullCover(unittest.TestCase):
    def test_desktop_gpu_mask_is_local_to_voice_worker(self):
        with tempfile.TemporaryDirectory() as tmp, patch.dict(full.os.environ,CUDA_VISIBLE_DEVICES=''):
            path=Path(tmp)
            data=np.zeros((44100,2))
            for name in ('lead-extracted.wav','backing-extracted.wav'):
                sf.write(path/name,data,44100)
            with patch.object(full.subprocess,'run') as child:
                full.separate(path,path,data)
            self.assertNotIn('CUDA_VISIBLE_DEVICES',child.call_args.kwargs['env'])
            self.assertEqual(full.os.environ['CUDA_VISIBLE_DEVICES'],'')

    def test_space_guard(self):
        with patch.object(full.shutil,'disk_usage',return_value=SimpleNamespace(free=full.RESERVE+100*2**20)):
            with self.assertRaises(RuntimeError):
                full.check_space('.',full.RATE*180)

    def test_correction_is_scoped(self):
        with tempfile.TemporaryDirectory() as tmp:
            src=Path(tmp)/'a.wav'
            src.with_suffix('.ja-kana.txt').write_text('# comment\n1.250|うたう\n8.5|\n',encoding='utf8')
            self.assertEqual(full.corrections(src),{1.25:'うたう'})

    def test_three_minutes_streamed(self):
        # Real resampling, window selection, WAV writing and assembly, mock neural inference.
        with tempfile.TemporaryDirectory() as tmp:
            src=Path(tmp)/'fixture.wav'
            duration=181.37
            sr=16000
            total=round(sr*duration)
            full.check_space(tmp,int(duration*full.RATE)+2000000)
            x=.09*np.sin(np.arange(total)*2*np.pi*220/sr)
            sf.write(src,x,sr)
            out=Path(tmp)/'test'
            def separate(root,folder,block):
                return block[:,0],block
            def sing(root,temp,voice,z,x,seed,offset,override,review):
                return np.full(len(x)*5//2,.04),dict(start=offset,mode='CHiAKi + Mousey')
            with patch('trained_voice.TrainedVoice',return_value=SimpleNamespace(sample_rate=40000,profile={})), patch('svs_pilot.bank',return_value=nullcontext()), patch.object(full,'separate',side_effect=separate) as split, patch.object(full,'perform_line',side_effect=sing), redirect_stdout(io.StringIO()):
                with patch('singing_ja_review.review_window',return_value={}):
                    result=full.run(dict(output=out,data_root=tmp,source=src,voice_profile='mousey-trained-v2'))
            self.assertGreater(split.call_count,4)
            for name in [result['mix'],result['vocal'],out/'instrumental.wav']:
                self.assertEqual(sf.info(name).frames,round(duration*full.RATE))
            self.assertFalse(any(p.is_dir() for p in out.iterdir()))
            with self.assertRaises(FileExistsError):
                full.run(dict(output=out,data_root=tmp,source=src,voice_profile='mousey-trained-v2'))
