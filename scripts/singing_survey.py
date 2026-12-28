"""Run with --collect --generate to measure local takes. Writes only survey outputs."""
from pathlib import Path
import csv
import sys
import numpy as np
import soundfile as sf
import librosa
import torch
from transformers import Wav2Vec2ForCTC
from trained_voice import TrainedVoice
from singing_phones import (recognize, audible, VOWELS, LABELS, Sound, IDS,
                            match_vowel, vowel_color, note_target)

root = Path(__file__).resolve().parents[1]
out = root/'work/singing-survey'
out.mkdir(exist_ok=True)
songs = dict(Memory='memory-replaced-mousey-v2-20261220',Octave='memory-replaced-octave-up',
             Persona='mana-auto-register/Persona',Trails='mana-auto-register/Trails',
             Scarborough='mana-auto-register/Scarborough')

def examples():
    for name,folder in songs.items():
        path=root/'exports/singing'/folder/'vc_mousey-trained-v2.wav'
        for pos in (.18,.41,.64,.83):
            start=int((sf.info(path).duration-8)*pos)
            cache=out/f'{name}-{start}.npz'
            if not cache.exists() or cache.stat().st_mtime<path.stat().st_mtime:
                raise RuntimeError('Missing or stale detections. Run with --collect.')
            x,sr=sf.read(path,start=start*40000,frames=320000,dtype='float32')
            with np.load(cache) as data:
                f=data['f']
                marks=[Sound(int(p),int(t),c) for p,t,c in data['marks']]
            for m in marks:
                t=m.frame
                if m.label not in VOWELS or m.confidence<.8 or not 12<=t<=386:
                    continue
                if np.count_nonzero(f[2*t-4:2*t+6]>50)<9:
                    continue
                span=(t-12,t+14)
                target=note_target(f,f,span,0)
                if target is None:
                    continue
                original=x[(t-12)*800:(t+14)*800]
                if np.std(original[8000:12000])<.003:
                    continue
                yield name,start,m,original,x,sr,marks,span,f,target

def evaluate(ex,unit,kind):
    name,start,m,original,x,sr,marks,span,f,target=ex
    matched=match_vowel(unit,x,sr,marks,m.label,span,m.frame,f,target)
    def color(y):
        return vowel_color(y[8000:12000],sr)
    truth=color(original)
    before=np.linalg.norm(color(unit)-truth)
    after=np.linalg.norm(color(matched)-truth) if matched is not None else before
    return [name,start,m.frame,LABELS[m.label],round(target[24]),kind,matched is not None,round(before,3),round(after,3)]

def save(rows,label):
    with (out/(label+'.csv')).open('w',newline='') as h:
        writer=csv.writer(h)
        writer.writerow(['take','start','frame','vowel','hz','case','adjusted','before','after'])
        writer.writerows(rows)
    for name in songs:
        group=[r for r in rows if r[0]==name]
        delta=[r[-1]-r[-2] for r in group if r[-3]]
        print(name,len(group),len(delta),sum(d<0 for d in delta),sum(d>0 for d in delta),round(sum(delta),2))

def probe():
    rows=[]
    for ex in examples():
        original=ex[3]
        freqs=np.fft.rfftfreq(len(original),1/ex[5])
        for tilt in (-1,1):
            curve=np.interp(freqs,[0,500,4000,9500],[-4,-4,4,4])
            unit=np.fft.irfft(np.fft.rfft(original)*10**(tilt*curve/20)).astype('float32')
            unit*=np.std(original)/np.std(unit)
            rows.append(evaluate(ex,unit,'bright' if tilt==1 else 'dark'))
    save(rows,'perturbed')

def collect():
    torch.set_num_threads(4)
    voice = TrainedVoice(root,'mousey-trained-v2')
    model = Wav2Vec2ForCTC.from_pretrained(root/'data/english-phones-v1',local_files_only=True,use_safetensors=True).eval()
    with torch.inference_mode():
        for name,folder in songs.items():
            path=root/'exports/singing'/folder/'vc_mousey-trained-v2.wav'
            info=sf.info(path)
            assert info.samplerate==40000 and info.channels==1
            print(name,info.duration,flush=True)
            for pos in (.18,.41,.64,.83):
                start=int((info.duration-8)*pos)
                x,sr=sf.read(path,start=start*40000,frames=320000,dtype='float32')
                y=librosa.resample(x,orig_sr=sr,target_sr=16000)
                f=np.asarray(voice.pipeline.get_f0(y,len(y)//160,'rmvpe')[1])
                marks=audible(recognize(model,y),x,sr)
                print(name,start,int(np.median(f[f>50])) if np.any(f>50) else 0,
                      ' '.join(LABELS[m.label]+str(m.frame) for m in marks if m.label in VOWELS and m.confidence>=.8),flush=True)
                np.savez(out/f'{name}-{start}.npz',f=f,marks=np.asarray(marks).reshape(-1,3))

def generated():
    from types import SimpleNamespace
    from unittest.mock import patch
    from singing_phones import sing_units
    torch.set_num_threads(4)
    voice=TrainedVoice(root,'mousey-trained-v2')
    model=Wav2Vec2ForCTC.from_pretrained(root/'data/english-phones-v1',local_files_only=True,use_safetensors=True).eval()
    pattern=tuple(IDS[p] for p in ('M','R','IY','HH'))
    saved=root/'work/generated-cv/M-seed.wav'
    if saved.exists():
        seed,sr=sf.read(saved,dtype='float32')
        assert sr==16000
    else:
        from singing_phones import speech_seed
        seed=speech_seed(pattern)
    rows=[]
    with torch.inference_mode(),patch('singing_phones.speech_seed',return_value=seed):
        heard=recognize(model,seed)
        for ex in examples():
            if ex[2].label!=IDS['IY']:
                continue
            unit=next(sing_units(SimpleNamespace(converter=voice),pattern,ex[-1],lambda y:heard),None)
            if unit is None:
                print('No render',ex[:3])
                continue
            row=evaluate(ex,unit,'generated')
            print(row,flush=True)
            rows.append(row)
            np.save(out/('%s-%s-%s.npy'%tuple(row[:3])),unit)
    save(rows,'generated')

if __name__=='__main__':
    if '--collect' in sys.argv:
        collect()
    probe()

    if '--generate' in sys.argv:
        generated()
