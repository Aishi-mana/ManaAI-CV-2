"""Learn time-varying Japanese phone cues from isolated singing exercises."""
from pathlib import Path
import numpy as np


def fit(units,features):
    # Separate the shared consonant and vowel effects with a ridge penalty.
    labels=sorted({u[:-1] for u in units})
    vowels=list('aiueo')
    design=np.array([[u[:-1]==c for c in labels]+[u[-1]==v for v in vowels] for u in units],float)
    x=design-design.mean(axis=0)
    y=features.reshape(len(units),-1)
    weights=np.linalg.solve(x.T@x+2*np.eye(x.shape[1]),x.T@(y-y.mean(axis=0)))
    return dict(labels=np.array(labels),mean=features.mean(axis=0),
                weights=weights.reshape(-1,12,768).astype('float32'),
                prior=design.mean(axis=0).astype('float32'))


def evaluate(model,units,features):
    labels=list(model['labels'])
    weights=model['weights']
    bank=model['mean']-np.einsum('i,ijk->jk',model['prior'],weights)
    for names,offset,portion,target in [(labels,0,slice(0,6),[u[:-1] for u in units]),
            (list('aiueo'),len(labels),slice(6,11),[u[-1] for u in units])]:
        prototypes=bank+weights[offset:offset+len(names)]
        distance=np.array([np.mean((features[:,portion]-p[portion])**2,axis=(1,2)) for p in prototypes])
        predicted=np.array(names)[distance.argmin(0)]
        print(len(names),'classes',int((predicted==target).sum()),'/',len(target),
              [(u,p) for u,p,t in zip(units,predicted,target) if t!=p])


if __name__=='__main__':
    import sys
    folder=Path(sys.argv[1])
    with np.load(folder/'practice.npz',allow_pickle=False) as data:
        units,features,rep=data['units'],data['features'],data['rep']
    assert features.shape==(268,12,768) and np.isfinite(features).all()
    assert all(len(set(units[rep==i]))==67 for i in range(4))
    test=rep==3
    model=fit(units[~test],features[~test])
    evaluate(model,units[test],features[test])
    np.savez(folder/'ja_phones.npz',**model)
