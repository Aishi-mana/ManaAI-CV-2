from pathlib import Path
import sys, unittest
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from band_mix import master_cover,finish_master


class MasterTests(unittest.TestCase):
    def setUp(self):
        self.sr=16000
        t=np.arange(self.sr*6+17)/self.sr
        self.lead=(.05*np.sin(2*np.pi*310*t)+.008*np.sin(2*np.pi*2120*t)).astype('float32')
        self.music=np.column_stack([.12*np.sin(2*np.pi*f*t) for f in (2200,2210)]).astype('float32')
        self.parts=[dict(start=.3,end=5.7,mood='tender')]

    def test_stereo_timing_headroom_and_source_preservation(self):
        x,y=self.lead.copy(),self.music.copy()
        mix,stats=master_cover(x,y,self.sr,1,self.parts)
        self.assertEqual(mix.shape,y.shape)
        self.assertTrue(np.isfinite(mix).all())
        self.assertGreater(stats['presenceDipDb'],0)
        self.assertGreater(stats['leadGainDb'],0)
        self.assertGreater(stats['roomPercent'],0)
        self.assertLessEqual(stats['peakDbtp'],-1.19)
        np.testing.assert_array_equal(x,self.lead)
        np.testing.assert_array_equal(y,self.music)
        np.testing.assert_array_equal(mix,master_cover(x,y,self.sr,1,self.parts)[0])

    def test_near_silent_backing_does_not_pull_down_lead(self):
        mix,stats=master_cover(self.lead*3,self.music*.0001,self.sr,1,self.parts)
        self.assertTrue(stats['vocalOnly'])
        self.assertEqual(stats['leadGainDb'],0)
        self.assertEqual(stats['roomPercent'],0)
        self.assertEqual(stats['presenceDipDb'],0)
        self.assertAlmostEqual(stats['lufs'],-14,delta=.15)

    def test_quiet_recording_does_not_receive_unbounded_gain(self):
        _,stats=master_cover(self.lead,self.music*.0001,self.sr,1,self.parts)
        self.assertLess(stats['lufs'],-14)
        self.assertAlmostEqual(stats['lufs']-stats['beforeLufs'],9,delta=.02)

    def test_fader_and_backing_vocals(self):
        layers=self.music*1.2
        mix,stats=master_cover(self.lead,self.music,self.sr,1,self.parts,layers)
        self.assertLess(stats['supportTrimDb'],-3)
        def stereo_fraction(gain):
            y,_=master_cover(self.lead,self.music,self.sr,gain)
            return np.std(y[:,0]-y[:,1])/y.std()
        self.assertLess(stereo_fraction(.15),stereo_fraction(1))

    def test_boundary_peaks_stay_below_ceiling_and_limiter_is_bounded(self):
        x=self.music*.05
        x[self.sr*2-1,0]=1.
        x[self.sr*4,1]=-1.
        x[-1,1]=.99
        stats=finish_master(x,self.sr)
        from scipy.signal import resample_poly
        self.assertLessEqual(np.max(abs(resample_poly(x,4,1,axis=0))),10**(-1.19/20))
        self.assertLessEqual(stats['reductionDb'],3.)
        self.assertLess(stats['lufs'],-14)

    def test_muted_short_invalid_and_silent_fall_back(self):
        for x,y,gain in [(self.lead,self.music,0),(self.lead[:100],self.music[:100],1),
                         (self.lead,self.music[:-1],1),(self.lead*0,self.music,1),
                         (self.lead*np.nan,self.music,1)]:
            self.assertEqual(master_cover(x,y,self.sr,gain),(None,None))
