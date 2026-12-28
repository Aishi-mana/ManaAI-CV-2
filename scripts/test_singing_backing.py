import unittest,tempfile
from pathlib import Path
import numpy as np
import soundfile as sf
from singing_backing import render_cover

class CoverTest(unittest.TestCase):
    def test_cues(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            backing=folder/'back.wav'
            stem=folder/'stem.wav'
            sf.write(backing,np.tile([.03,-.03],(44100*4,1)),44100)
            sf.write(stem,np.r_[np.full(48000,.2),np.zeros(9600),np.full(48000,-.2)],40000)
            job=dict(output=tmp,coverBacking=str(backing),phraseScore=[dict(notes=[[60,1200]])]*2,
                     lineStartsMs=[200,2000])
            def render(p):
                self.assertTrue(p['fullySung'] and p['uninterrupted'])
                return dict(vocal=str(stem),exportVerified=True)
            for starts in ([0,100],[0,3000],[-1,2000]):
                with self.assertRaises(ValueError):
                    render_cover(dict(job,lineStartsMs=starts),render)
            with self.assertRaises(ValueError):
                render_cover(job,lambda _:dict(exportVerified=False))
            y,sr=sf.read(render_cover(job,render)['mix'])
            self.assertEqual(y.shape,(160000,2))
            np.testing.assert_allclose(y[[4000,8000,70000,80000]].mean(1),[0,.2,0,-.2],atol=.001)
            with self.assertRaises(FileExistsError):
                render_cover(job,render)
