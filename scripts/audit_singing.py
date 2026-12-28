"""Read-only, full-duration regression audit of saved Mousey v2 lead/guide pairs."""
import argparse
import json
from pathlib import Path
import numpy as np
from singing_quality import spans, reliable_pitch, vocal_context, drift
from singing_review import RATE, Review, score


def audit_window(review,source,take,start,guide_pitch,take_pitch):
    from singing_phrasing import run_target
    raw=guide_pitch
    pitch=reliable_pitch(source,raw)
    row=dict(start=start,end=start+len(source)/RATE,guideFrames=int((pitch>50).sum()),
             uncertainFrames=int(np.count_nonzero((raw>50)&(pitch==0))))
    if row['guideFrames']<50:
        return dict(row,status='sparse')
    context=vocal_context(source,pitch)
    if context.start is not None:
        row['voiceContext']=[start+context.start/RATE,start+context.stop/RATE]
    target=run_target(pitch,start,review.events) if review.events else pitch
    n=min(len(take_pitch),len(target))
    voiced=target[:n]>50
    both=voiced&(take_pitch[:n]>50)
    cents=abs(1200*np.log2(take_pitch[:n][both]/target[:n][both])-review.shift*100)
    row.update(matched=int(both.sum()),offFrames=int((cents>100).sum()))
    if not np.isfinite(take).all() or np.std(take)<1e-6:
        return dict(row,status='unscored')
    try:
        metrics=score(review.refs,review.encoder(take[context]),review.encoder(source[context]),
                      target,take_pitch,review.shift)
    except ValueError:
        return dict(row,status='unscored')
    return dict(row,status='review' if drift(metrics) else 'ok',**metrics)


def summarize(rows):
    measured=[r for r in rows if r['status']!='sparse']
    frames=sum(r['guideFrames'] for r in measured)
    matched=sum(r['matched'] for r in measured)
    return dict(windows=len(rows),scored=sum(r['status'] in ('ok','review') for r in rows),
                sparse=len(rows)-len(measured),unscored=sum(r['status']=='unscored' for r in rows),
                flagged=sum(r['status']=='review' for r in rows),
                uncertainSeconds=sum(r['uncertainFrames'] for r in rows)/100,
                missingPct=round(100*(frames-matched)/frames,2) if frames else None,
                offNotePct=round(100*sum(r['offFrames'] for r in measured)/matched,2) if matched else None)


def read_audio(path):
    import librosa,soundfile as sf
    x,sr=sf.read(path,always_2d=True,dtype='float32')
    return librosa.resample(x.mean(axis=1),orig_sr=sr,target_sr=RATE)


def audit(folder,converter,tracker=None):
    meta=json.loads((folder/'result.json').read_text(encoding='utf-8-sig'))
    profile=meta['voiceProfile']
    if not meta.get('wholeSong') or profile['profileId']!='mousey-trained-v2':
        raise ValueError('Expected a whole-song Mousey v2 export')
    guide=read_audio(folder/'guide-vocals.wav')
    lead=read_audio(folder/'vc_mousey-trained-v2.wav')
    if abs(len(guide)-len(lead))>RATE*.1:
        raise ValueError('Lead and guide lengths differ by over 100 ms')
    review=Review(converter,guide,profile['pitchShiftSemitones'])
    review.events=[p['ornament'] for p in profile.get('review',{}).get('passages',[])
                   if p.get('ornament',{}).get('kind')=='run']
    rows=[]
    for a,b in spans(len(guide),RATE):
        source,x=guide[a:b],lead[a:b]
        f,v=tracker(a,source,x) if tracker else (review.f0(source),review.f0(x))
        rows.append(audit_window(review,source,x,a/RATE,f,v))
    return dict(name=folder.name,seconds=len(guide)/RATE,shift=review.shift,
                summary=summarize(rows),windows=rows)


if __name__=='__main__':
    import torch
    from trained_voice import TrainedVoice
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders',nargs='+',type=Path)
    parser.add_argument('--output',type=Path,required=True,help='New JSON report path')
    args=parser.parse_args()
    folders=[d.resolve() for d in args.folders]
    output=args.output.resolve()
    torch.set_num_threads(4)
    converter=TrainedVoice(Path(__file__).resolve().parents[1],'mousey-trained-v2')
    converter.profile['register']=dict(medianHz=300)  # review bucket only, no learning
    with torch.inference_mode(),output.open('x',encoding='utf8') as stream:
        results=[]
        for folder in folders:
            print('Auditing',folder.name,flush=True)
            results.append(audit(folder,converter))
        json.dump(results,stream,indent=2,allow_nan=False)
