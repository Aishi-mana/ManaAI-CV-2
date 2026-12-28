"""Generate local Japanese practice features. Run from the Mana project root."""
import os,sys,shutil
from pathlib import Path

def main():
    root=Path.cwd()
    os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',CUDA_VISIBLE_DEVICES='')
    out=Path(sys.argv[1]).resolve()
    def guard():
     if shutil.disk_usage(root).free < 20*2**30+96*2**20:raise RuntimeError('Disk stop')
    guard()
    import numpy as np,torch
    from singing_ja_voice import morae
    from svs_pilot import DIGEST,CREDIT
    import hashlib,zipfile,threading,time
    def monitor():
     while True:
      if shutil.disk_usage(root).free<20*2**30:
       print('Disk stop',flush=True)
       os._exit(2)
      time.sleep(.5)
    threading.Thread(target=monitor,daemon=True).start()
    def bank(root):
     guard()
     path=root/'data/svs-pilot/Chiaki.zip'
     h=hashlib.sha256()
     with path.open('rb') as f:
      for chunk in iter(lambda:f.read(1048576),b''):h.update(chunk)
     if h.hexdigest()!=DIGEST:raise ValueError('Unexpected voicebank archive')
     return zipfile.ZipFile(path)
    from svs_pilot import sing,RATE
    from trained_voice import TrainedVoice

    torch.set_num_threads(4)
    out.mkdir(parents=True,exist_ok=False)
    (out/'credits.txt').write_text(CREDIT,encoding='utf8')
    from scipy.signal import resample_poly
    rng=np.random.default_rng(350)
    vocab=morae('あいうえおかきくけこがぎぐげごさしすせそたちつてとだでどなにぬねのはひふへほばびぶべぼぱぴぷぺぽまみむめもやゆよらりるれろわざじずぜぞ')
    records=[]
    with bank(root) as z,torch.inference_mode():
     voice=TrainedVoice(root,'mousey-trained-v2')
     for rep in range(4):
      units=list(rng.permutation(vocab))
      for start in range(0,len(units),24):
       guard()
       seq=units[start:start+24]
       notes=[[int(rng.integers(57+rep%2*5,66+rep%2*5)),int(rng.choice([200,240,280]))] for u in seq]
       timing=[]
       g=sing(z,dict(ja_morae=seq,notes=notes),{},seed=3500+rep*100+start,timing=timing,contour=(notes,'warm',0,.6))
       x=resample_poly(g,16000,RATE).astype('float32')
       x*=min(.9/max(abs(x)),.1/x.std())
       pad=voice.pipeline.t_pad
       h=voice.hubert(torch.from_numpy(np.pad(x,pad,mode='reflect'))[None,:])['last_hidden_state'][0].numpy()
       t=(np.arange(len(h))*320+200-pad)*RATE/(16000*512)
       cursor=k=0
       for unit in seq:
        n=1+(len(unit)>1)
        group=timing[k:k+n]
        assert ''.join(p[3:] for p,_ in group)==unit
        dur=sum(v for _,v in group)
        c=group[0][1] if n==2 else min(5,dur//3)
        pos=cursor+np.r_[np.linspace(0,c,5,endpoint=False),np.linspace(c,dur,7,endpoint=False)]
        idx=np.interp(pos,t,np.arange(len(h)))
        feat=h[idx.astype(int)]+(h[np.ceil(idx).astype(int)]-h[idx.astype(int)])*(idx%1)[:,None]
        records.append((rep,str(unit),feat.astype('float32')))
        cursor+=dur;k+=n
       print('batch',rep,start,len(records),shutil.disk_usage(root).free/2**30,flush=True)
       np.savez(out/'practice.npz',rep=[r[0] for r in records],units=[r[1] for r in records],features=[r[2] for r in records])


if __name__=="__main__":
    main()
