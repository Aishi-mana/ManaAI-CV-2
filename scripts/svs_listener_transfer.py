"""Transfer listener marks using measured vowel texture, without lyrics or pitch matching."""
from pathlib import Path
import argparse
import json
import re
import numpy as np
import soundfile as sf
from scipy.signal import stft
from singing_score import texture_review
from svs_listener import ROOT, apply_marks, space


def signature(x,sr,note):
    if note[1]<440:
        return None
    scores=[]
    for issue,key in [('robotic','rigid'),('metallic','ring')]:
        measured=set()
        result=texture_review(x,sr,[note],{0},measured,{0:issue})
        if not measured:
            return None
        scores.append(result.get(0,{}).get(key,0.))
    f,_,z=stft(x[int(.19*len(x)):int(.76*len(x))],sr,nperseg=2400,noverlap=1800,
               boundary=None,padded=False)
    power=abs(z)**2
    upper=power[(f>=2700)&(f<4800)]
    total=power.sum(axis=0)+1e-12
    band=upper.sum(axis=0)+1e-12
    scores.extend([np.median(upper.max(axis=0)/band),np.std(10*np.log10(total)),
                   np.std(10*np.log10(band/total))])
    return np.array(scores)/np.array([.18,.30,.18,2.,5.])


def choose(features,examples):
    if features is None:
        return None
    distances={}
    for issue,ref in examples:
        delta=float(np.linalg.norm(features-ref)/np.sqrt(len(features)))
        distances[issue]=min(distances.get(issue,np.inf),delta)
    if 'natural' not in distances or len(distances)<2:
        return None
    best,runner=sorted(distances,key=distances.get)[:2]
    if best=='natural' or distances[best]>.75 or distances[runner]-distances[best]<.12:
        return None
    return best,distances


def read_score(folder):
    report=folder/'result.json'
    if not report.exists():
        report=folder/'report.json'
    data=json.loads(report.read_text(encoding='utf-8-sig'))
    if data['voiceProfile']['profileId']!='mousey-trained-v2':
        raise ValueError('Expected Mousey v2')
    x,sr=sf.read(folder/'Mana-score.wav')
    if sr!=40000 or x.ndim!=1:
        raise ValueError('Expected mono 40 kHz')
    sections=[]
    start=0
    for i,line in enumerate(data['phraseScore']):
        notes=line['notes']
        edges=start+40*np.cumsum([0]+[ms for _,ms in notes])
        sections.append((notes,edges))
        start=edges[-1]+40*data['scoreReview'][i].get('delivery',{}).get('pauseMs',240)
    if not sections or edges[-1]!=len(x):
        raise ValueError('Check score timing')
    return x,sections


def marks_for(edges,marks):
    labels={}
    for m in marks[-32:]:
        if m.get('issue') not in ('natural','robotic','metallic') or type(m.get('at')) not in (int,float):
            continue
        sample=round(m['at']*40000)
        if edges[0]<=sample<edges[-1]:
            labels[int(np.searchsorted(edges,sample,side='right')-1)]=m['issue']
    return labels


def learn(library,feedback,exclude):
    examples=[]
    for job,marks in feedback['listening'].items():
        if not re.fullmatch('original-[0-9]+',job) or not isinstance(marks,list):
            continue
        source=library/job
        if source.resolve()==exclude.resolve() or not (source/'Mana-score.wav').exists():
            continue
        x,sections=read_score(source)
        for notes,edges in sections:
            for j,label in marks_for(edges,marks).items():
                features=signature(x[edges[j]:edges[j+1]],40000,notes[j])
                if features is not None:
                    examples.append((label,features))
    return examples


def transfer(folder,library,feedback):
    examples=learn(library,feedback,folder)
    x,sections=read_score(folder)
    y=x.copy()
    audit=[]
    local=feedback['listening'].get(folder.name,[]) if folder.parent.resolve()==library.resolve() else []
    for i,(notes,edges) in enumerate(sections):
        direct=marks_for(edges,local)
        a,b=int(edges[0]),int(edges[-1])
        records=[]
        for j,note in enumerate(notes):
            if j in direct:
                continue
            lo,hi=int(edges[j]),int(edges[j+1])
            match=choose(signature(x[lo:hi],40000,note),examples)
            if not match:
                continue
            label,distances=match
            edited,items=apply_marks(x[lo:hi],40000,[note],{0:label})
            item=items[0]
            if item['status']!='candidate':
                continue
            y[lo:hi]=edited
            item.update(note=j+1,startSeconds=lo/40000,endSeconds=hi/40000,distances=distances)
            records.append(item)
        if records:
            audit.append(dict(line=i+1,start=a,end=b,items=records))
    return x,y,audit


if __name__=='__main__':
    from svs_listener import review
    parser=argparse.ArgumentParser()
    parser.add_argument('library',type=Path)
    parser.add_argument('feedback',type=Path)
    parser.add_argument('targets',type=Path,nargs='+')
    args=parser.parse_args()
    if len({p.name.casefold() for p in args.targets})!=len(args.targets):
        parser.error('Use distinct target folder names')
    review(args.library,json.loads(args.feedback.read_text(encoding='utf-8-sig')),
           args.targets,transfer=transfer)
