"""Rebuild the local listener from Mousey takes. Run offline with music-tools."""
import json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from sklearn.ensemble import ExtraTreesClassifier
from singing_listener import features,risk,forest

ROOT = Path(__file__).resolve().parents[1]
SONGS = dict(Memory='memory-replaced-mousey-v2-20261220',Octave='memory-replaced-octave-up',
             Trails='mana-auto-register/Trails',Persona='mana-auto-register/Persona',
             Scarborough='mana-auto-register/Scarborough')


def examples(name,n=220):
    rng = np.random.default_rng(712+list(SONGS).index(name))
    samples,sr = sf.read(ROOT/'exports/singing'/SONGS[name]/'vc_mousey-trained-v2.wav',dtype='float32')
    x = resample_poly(samples,16000,sr)
    count = 0
    for _ in range(n*15):
        size = int(rng.integers(6000,13000))
        start = int(rng.integers(0,len(x)-size))
        original = x[start:start+size].copy()
        k = int(rng.integers(1600,size-2000))
        level = np.std(original[k-300:k+300])
        if level<.015 or np.std(original)<.02:
            continue
        yield 'original',original
        for kind in ('click','drop','clip','flutter'):
            y = original.copy()
            if kind=='click':
                y[k] += rng.choice([-1,1])*rng.uniform(3,7)*level
            elif kind=='drop':
                y[k:k+int(rng.integers(300,1400))] = 0
            elif kind=='clip':
                limit = rng.uniform(.65,1.45)*level
                y[k-1000:k+1600] = np.clip(y[k-1000:k+1600],-limit,limit)
            else:
                t = np.arange(3200)/16000
                y[k-1500:k+1700] *= 1+.9*np.sin(2*np.pi*rng.uniform(32,85)*t)*np.hanning(len(t))
            yield kind,y
        count += 1
        if count==n:
            return


def train():
    data = [(features(x),kind!='original') for name in ('Memory','Octave','Trails')
            for kind,x in examples(name)]
    X,y = zip(*data)
    model = ExtraTreesClassifier(n_estimators=48,max_depth=9,min_samples_leaf=4,
                                 random_state=52,class_weight='balanced').fit(X,y)
    trees = []
    for estimator in model.estimators_:
        t = estimator.tree_
        tree = []
        for i in range(t.node_count):
            if t.children_left[i]<0:
                tree.append([round(float(t.value[i,0,1]/t.value[i].sum()),7)])
            else:
                tree.append([int(t.feature[i]),float(t.threshold[i]),int(t.children_left[i]),int(t.children_right[i])])
        trees.append(tree)
    Path(__file__).with_name('singing_listener.json').write_text(json.dumps(trees,separators=(',',':')),encoding='utf8')
    forest.cache_clear()


def validate():
    for name in ('Persona','Scarborough'):
        scores = {}
        for kind,x in examples(name,160):
            scores.setdefault(kind,[]).append(risk(x))
        for kind,values in scores.items():
            v = np.asarray(values)
            prior = np.array(scores['original'])
            print(name,kind,len(v),'higher risk',int(sum(v>prior)),
                  'flagged',int(sum((v>=.8)|(v>prior+.18))),flush=True)


if __name__=='__main__':
    train()
    validate()
