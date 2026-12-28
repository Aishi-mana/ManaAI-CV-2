"""Optional in-memory listener pass for Mousey v2 lead vocals."""
import json
import re
from pathlib import Path

import numpy as np
from scipy.signal import resample_poly

from svs_listener_transfer import read_score, signature, choose, marks_for
from svs_listener import apply_marks
from svs_realism import space


def preferences(root, feedback):
    marks=feedback.get('listening') if isinstance(feedback,dict) else None
    if not isinstance(marks,dict):
        marks={}
    space(root)
    library=Path(root)/'exports/singing'
    examples=[]
    for key,items in list(marks.items())[:80]:
        if not re.fullmatch(r'original-[0-9]+',key) or not isinstance(items,list):
            continue
        try:
            audio,sections=read_score(library/key)
            for notes,edges in sections:
                for j,label in marks_for(edges,items).items():
                    features=signature(audio[edges[j]:edges[j+1]],40000,notes[j])
                    if features is not None and np.isfinite(features).all():
                        examples.append((label,features))
        except (ValueError,TypeError,OSError,KeyError,IndexError,AttributeError,RuntimeError):
            continue
    # Retain the user's pre-Studio feedback locally until live marks cover each label.
    saved=Path(root)/'data/custom-voice/mousey-v2-rvc-trial-v1/listener-texture-v1.json'
    live={label for label,_ in examples}
    if saved.is_file():
        try:
            profile=json.loads(saved.read_text(encoding='utf8'))
            if profile.get('version')==1:
                for item in profile['examples'][:80]:
                    label=item['label']
                    values=np.asarray(item['features'],dtype=float)
                    if (label in ('robotic','natural','metallic') and label not in live
                            and values.shape==(5,) and np.isfinite(values).all()):
                        examples.append((label,values))
        except (OSError,ValueError,KeyError,TypeError,AttributeError):
            pass
    labels={k for k,_ in examples}
    return examples if 'natural' in labels and len(labels)>1 else []


def adjust(audio,notes,examples,protected=()):
    edges=np.cumsum([0]+[40*ms for _,ms in notes])
    if edges[-1]!=len(audio):
        return audio,[]
    marks={}
    for j,note in enumerate(notes):
        if j in protected or note[1]<440:
            continue
        match=choose(signature(audio[edges[j]:edges[j+1]],40000,note),examples)
        if match:
            marks[j]=match[0]
    if not marks:
        return audio,[]
    y,items=apply_marks(audio,40000,notes,marks)
    return y,[i for i in items if i['status']=='candidate']


def identity(before,after,encoder,refs):
    a,b=[encoder(resample_poly(x,16000,40000).astype('float32')) for x in (before,after)]
    old,new=[float(np.mean(refs@z)) for z in (a,b)]
    return bool(new>=max(.60,old-.01) and float(a@b)>=.98)


def score_pass(parts,lines,rows,examples,encoder,refs):
    candidate=list(parts)
    changes={}
    for i,(_,notes,_,_) in enumerate(lines):
        protected={m['syllable']-1 for m in rows[i].get('textureReview',{}).get('listener',[])}
        original=parts[2*i]
        edited,items=adjust(original,notes,examples,protected)
        if items and identity(original,edited,encoder,refs):
            candidate[2*i]=edited
            changes[i]=items
    return candidate,changes


def sustained(audio):
    """Estimate stable voiced regions without requiring a MIDI score."""
    from scipy.signal import stft
    step=800
    if len(audio)<17600:
        return
    f,_,z=stft(audio,40000,nperseg=2400,noverlap=1600,padded=False,boundary=None)
    power=abs(z)**2
    band=np.flatnonzero((f>=110)&(f<=800))
    k=band[power[band].argmax(axis=0)]
    energy=power.sum(0)
    peak=np.log(power[k[None,:]+np.arange(-1,2)[:,None],np.arange(len(k))]+1e-15)
    shift=.5*(peak[0]-peak[2])/np.minimum(-1e-8,peak[0]-2*peak[1]+peak[2])
    pitch=np.rint(69+12*np.log2(np.maximum(1,(k+shift)*f[1])/440)).astype(int)
    pitch[(energy<1e-5)|(np.exp(peak[1])<.08*energy)]=0
    boundaries=np.r_[0,np.flatnonzero(np.diff(pitch))+1,len(pitch)]
    for i,j in zip(boundaries,boundaries[1:]):
        if pitch[i] and j-i>=22:
            yield int(i*step+800),int(j*step+800),int(pitch[i])


def cover_pass(root,feedback,audio,sr):
    if sr!=40000 or audio.ndim!=1:
        return audio,[]
    examples=preferences(root,feedback)
    if not examples:
        return audio,[]
    from singing_review import Encoder,PIN
    from singing_quality import Diction
    import hashlib
    data=(Path(root)/'data/custom-voice/mousey-v2-rvc-trial-v1/approved-singing-v1.json').read_bytes()
    if hashlib.sha256(data).hexdigest()!=PIN:
        raise ValueError('Singing reference mismatch')
    refs=np.asarray(json.loads(data)['refs'])
    encoder=diction=None
    final=audio.copy()
    changes=[]
    for start in range(0,len(audio),sr*8):
        space(root)
        original=audio[start:start+sr*8]
        trial=original.copy()
        edits=[]
        for a,b,pitch in sustained(original):
            y,items=adjust(original[a:b],[(pitch,(b-a)//40)],examples)
            if items:
                trial[a:b]=y
                edits.append(dict(start=(start+a)/sr,end=(start+b)/sr,items=items))
        if not edits:
            continue
        if encoder is None:
            encoder=Encoder(root)
            diction=Diction(root)
        if not identity(original,trial,encoder,refs):
            continue
        def words(x):
            return [w for _,w in diction.transcribe(resample_poly(x,16000,sr))]
        old=words(original)
        if old and words(trial)==old:
            final[start:start+len(trial)]=trial
            changes.extend(edits)
    return final,changes
