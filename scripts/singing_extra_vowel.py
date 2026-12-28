"""Conservative removal of a repeated vowel attack before a scored stop."""
import io
import re
import numpy as np
import soundfile as sf
from scipy.signal import correlate, resample_poly
from singing_phones import IDS, VOWELS, recognize, RATE


def targets(text, dictionary):
    from singing_score import pronunciation
    words = re.findall("[a-z]+(?:'[a-z]+)?", text.lower())
    for word in words:
        phones = list(pronunciation(word, dictionary))
        for k, symbol in enumerate(phones):
            if IDS.get(symbol) in VOWELS:
                yield phones[k:k+4]


def detect(line, row, dictionary, first, second):
    text, notes, goals, _ = line
    edges = np.cumsum([0]+[ms for _, ms in notes])/1000
    protected = {m['syllable']-1 for m in row.get('textureReview', {}).get('listener', [])}
    protected.update(m['syllable']-1 for m in row.get('vowelContext', []))
    for j, pattern in enumerate(targets(text, dictionary)):
        if len(pattern)!=4 or j+1>=len(notes) or j in protected:
            continue
        vowel, stop, weak, release = pattern
        if (vowel not in ('EH','IH','AE','AH','AA') or stop not in ('T','D')
                or weak!='AH' or release not in ('L','N') or notes[j][1]<400
                or goals[j:j+2]!=[IDS[vowel],IDS[weak]]):
            continue
        def find(seq):
            for a, b, c, d, e, f in zip(seq,seq[1:],seq[2:],seq[3:],seq[4:],seq[5:]):
                if (a.label==IDS[vowel] and b.label==f.label==IDS[release]
                        and c.label in VOWELS and c.label!=a.label
                        and d.label in (IDS[stop],IDS['DX']) and e.label==IDS[weak]
                        and min(a.confidence,b.confidence,c.confidence,d.confidence,e.confidence,f.confidence)>=.55
                        and edges[j]<=a.frame/50 and a.frame+6<=b.frame
                        and b.frame+2<=c.frame and c.frame/50<edges[j+1]
                        and abs(d.frame/50-edges[j+1])<.09
                        and edges[j+1]<=e.frame/50<f.frame/50<edges[j+2]):
                    return (a,b,c,d,e,f)
        a,b=find(first),find(second)
        if a and b and all(m.label==n.label and abs(m.frame-n.frame)<=2 for m,n in zip(a,b)):
            yield j,a,edges


def candidates(audio,sr,marks,edges,j):
    peak,liquid,_,stop,*_=marks
    # Keep the original note boundaries, use the same note as donor.
    end=round(edges[j+1]*sr)
    for lead in (.16,.08,.05):
        start=round((liquid.frame/50-lead)*sr)
        if start<round(edges[j]*sr) or not .1<=(end-start)/sr<=.32:
            continue
        ref=audio[start:end]
        t=np.arange(len(ref))
        weight=np.sin(np.pi/2*np.clip(np.minimum(t,t[::-1])/(sr*.02875),0,1))**2
        for offset in (.01,-.025,-.06,.045):
            src=round((peak.frame/50+offset)*sr)
            if src<round(edges[j]*sr) or src+len(ref)+round(.006*sr)>end:
                continue
            donor=audio[src:src+len(ref)+round(.006*sr)]
            lag=correlate(donor,ref*weight*(1-weight),mode='valid').argmax()
            patch=donor[lag:lag+len(ref)]
            gain=np.linalg.norm(ref*weight)/max(np.linalg.norm(patch*weight),1e-8)
            if not .45<gain<2.25:
                continue
            y=audio.copy()
            y[start:end]=np.rint(32768*(ref+weight*(gain*patch-ref)))/32768
            if np.isfinite(y).all() and np.max(abs(y))<.97:
                yield y,start,end


def repair(stream,rows,result,parts,lines,diction,model,encoder,refs,sr):
    from singing_preferences import identity
    from singing_score import review_export, vowel_hits, texture_review
    import copy
    pcm,_=sf.read(io.BytesIO(stream.getvalue()))
    pieces=np.split(pcm,np.cumsum([len(p) for p in parts])[:-1])
    def hear(y,shift=False):
        down=resample_poly(y,RATE,sr)
        if not shift:
            return recognize(model,down)
        return [m._replace(frame=m.frame-6.5) for m in recognize(model,np.pad(down,(2080,1920)))]
    for i,line in enumerate(lines):
        y=pieces[2*i]
        first=hear(y)
        if not list(detect(line,rows[i],diction.dictionary,first,first)):
            continue
        second=hear(y,True)
        for j,marks,edges in detect(line,rows[i],diction.dictionary,first,second):
            _,notes,goals,_=line
            beats=edges[:-1]+.43*np.diff(edges)
            def clear(seq,prior):
                local=[m.label for m in seq if edges[j]<=m.frame/50<edges[j+2] and m.confidence>=.35]
                expected=[marks[k].label for k in (0,3,4,5)]
                return (local.count(expected[0])==1 and
                        [k for k in local if k in VOWELS]==[expected[0],expected[2]]
                        and any(local[p:p+4]==expected for p in range(len(local)-3))
                        and vowel_hits(seq,goals,beats,edges)>=vowel_hits(prior,goals,beats,edges))
            for candidate,start,end in candidates(y,sr,marks,edges,j):
                if not clear(hear(candidate),first) or not clear(hear(candidate,True),second):
                    continue
                if not identity(y,candidate,encoder,refs):
                    continue
                def tone(z):
                    return texture_review(z,sr,notes,{j},listener={j:'metallic'}).get(j,{}).get('ring',0.)
                if tone(candidate)>tone(y)+.025:
                    continue
                trial=list(pieces)
                trial[2*i]=candidate
                buf=io.BytesIO()
                sf.write(buf,np.concatenate(trial),sr,format='WAV',subtype='PCM_16')
                buf.seek(0)
                checks=copy.deepcopy(rows)
                review=review_export(buf,sr,lines,trial,checks,diction,model)
                if review[1] and all(b['matched']>=a['matched'] and
                        set(b['uncertainSyllables'])<=set(a['uncertainSyllables']) for a,b in zip(rows,checks)):
                    checks[i]['extraVowelRepair']=dict(syllable=j+1,start=start,end=end)
                    stream,rows,result,pieces=buf,checks,review,trial
                    break
            break
    return stream,rows,result
