"""Local Japanese phone conditioning for Mousey v2's content encoder."""
from pathlib import Path


def load_adapter(path=None):
    import numpy as np
    with np.load(path or Path(__file__).with_name('ja_phones.npz'),allow_pickle=False) as data:
        labels=data['labels'].tolist()
        mean,weights,prior=data['mean'],data['weights'],data['prior']
    n=len(labels)+5
    if (weights.shape!=(n,12,768) or prior.shape!=(n,) or mean.shape!=(12,768)
            or not all(np.isfinite(a).all() for a in (weights,mean,prior))):
        raise ValueError('Invalid Japanese phone adapter')
    return labels,mean,weights,prior


def load_variation(path=None):
    import numpy as np
    basis=np.load(path or Path(__file__).with_name('ja_variation.npy'),allow_pickle=False)
    if (basis.shape!=(64,768) or basis.dtype!=np.float32
            or not np.allclose(basis@basis.T,np.eye(64),atol=1.e-5)):
        raise ValueError('Invalid Japanese variation basis')
    return basis


def preserve_variation(x,corrected,basis,rank,amount):
    """Restore within-syllable variation only where conditioning changed content."""
    import torch
    if x.shape!=corrected.shape or not 1<=rank<=len(basis) or not 0<amount<=1:
        raise ValueError('Invalid variation controls')
    b=torch.as_tensor(basis[:rank],dtype=x.dtype,device=x.device)
    return corrected+amount*((x-corrected)@b.T)@b


def condition(x,timing,units,adapter,strength,*,sustain=0.,focus=None):
    """Apply learned cues at Chiaki phone boundaries, preserving sustained tone."""
    import torch
    from svs_pilot import RATE
    if not 0<strength<=1 or not 0<=sustain<=1 or not timing or x.ndim!=3 or x.shape[-1]!=768:
        raise ValueError('Invalid phone guidance')
    labels,mean,weights,prior=adapter
    weights=torch.as_tensor(weights,device=x.device,dtype=x.dtype)
    core=torch.as_tensor(mean,device=x.device,dtype=x.dtype)-torch.einsum(
        'i,ijk->jk',torch.as_tensor(prior,device=x.device,dtype=x.dtype),weights)
    scale=51200/RATE
    total=sum(n for p,n in timing)
    if total*scale>x.shape[1] or any(n<1 for p,n in timing):
        raise ValueError('Unaligned phone timing')
    t=(torch.arange(x.shape[1],device=x.device)+.5-(x.shape[1]-total*scale)/2)/scale
    result=x.clone()
    cursor=k=0
    for index,unit in enumerate(units):
        if unit in ('AP','SP') and k<len(timing) and timing[k][0]==unit:
            cursor+=timing[k][1]
            k+=1
            continue
        n=1+int(len(unit)>1)
        group=timing[k:k+n]
        if (len(group)!=n or ''.join(p.removeprefix('ja/') for p,_ in group)!=unit
                or unit[-1] not in 'aiueo' or unit[:-1] not in labels):
            raise ValueError('Unknown Japanese syllable')
        length=sum(count for _,count in group)
        if focus is not None and index not in focus:
            cursor+=length
            k+=n
            continue
        onset=group[0][1] if n==2 else min(5,length//3)
        if not 0<onset<length:
            raise ValueError('Missing vowel')
        mask=(t>=cursor)&(t<cursor+length)
        local=t[mask]-cursor
        pos=torch.where(local<onset,5*local/onset,5+7*(local-onset)/(length-onset)).clamp(0,11)
        curve=core+weights[labels.index(unit[:-1])]+weights[len(labels)+'aiueo'.index(unit[-1])]
        target=torch.lerp(curve[pos.long()],curve[pos.ceil().long()],pos.frac()[:,None].to(x.dtype))
        # Ease into the attack, taper out before the sustained vowel.
        fade=torch.minimum((local+1)/2,(onset+7-local)/6).clamp(0,1)
        if sustain:
            fade=torch.maximum(fade,sustain*torch.minimum((local+1)/2,(length-local)/3).clamp(0,1))
        result[:,mask]=torch.lerp(x[:,mask],target[None],(strength*fade)[None,:,None].to(x.dtype))
        cursor+=length
        k+=n
    if k!=len(timing):
        raise ValueError('Extra guide phones')
    return result
