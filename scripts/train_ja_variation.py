"""Learn directions of variation across repetitions of identical Japanese morae."""
import numpy as np


def fit_variation(features, units, rounds):
    rows=[]
    for unit in sorted(set(units)):
        samples=features[(units==unit)&(rounds<3)]
        if len(samples)!=3:
            raise ValueError('Need three training repetitions per mora')
        rows.append(samples-samples.mean(0))
    x=np.concatenate(rows).reshape(-1,features.shape[-1]).astype('float64')
    _,vectors=np.linalg.eigh(x.T@x)
    return vectors[:,-64:][:,::-1].T.copy().astype('float32')


if __name__=='__main__':
    import sys
    with np.load(sys.argv[1],allow_pickle=False) as data:
        basis=fit_variation(data['features'],data['units'],data['rep'])
    np.save(sys.argv[2],basis,allow_pickle=False)
