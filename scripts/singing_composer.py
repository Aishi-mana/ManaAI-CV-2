"""Compose a repeatable vocal score from English prosody and a requested emotional arc."""
import random
import re
from singing_phones import IDS,VOWELS
from singing_score import pronunciation


def feeling(text):
    words=re.findall('[a-z]+',text.lower())
    light=set('joy joyful happy bright dance dancing day sun sunrise dawn smile shining shine lights light hope hoping hopeful rise laugh alive free brave home love warm playful energetic uplifting'.split())
    dark=set('cry tears miss lost sad lonely empty alone goodbye rain rainy cold dark night broken ache wistful sorrow fear afraid quiet gentle tender longing nostalgic melancholic intimate peaceful'.split())
    return sum((1 if w in light else -1 if w in dark else 0)*
               (-1 if i and words[i-1] in ('no','not','never') else 1) for i,w in enumerate(words))


def syllables(text,diction):
    result=[]
    for word in re.findall("[a-z]+(?:'[a-z]+)?",text.lower()):
        sounds=pronunciation(word,diction.dictionary)
        indices=[i for i,s in enumerate(sounds) if IDS.get(s) in VOWELS]
        if not indices:
            raise ValueError(f'No local pronunciation for {word}.')
        for i in indices:
            result.append(i in diction.stress.get(word,()) and word not in
                          ('a','the','to','of','in','and','my','is','it','are','on','at','for','was','i','but'))
    return result


def melody(rng,stress,mood,previous,theme,final,preference=None,hook=False,identity=None):
    scale=[57,59,62,64,65 if mood=='tender' else 66,67,69,71,74]
    center={'tender':3,'warm':4,'bright':5}[mood]+int(hook)
    # Score alternative contours for singable intervals, stress and motif recall.
    def candidate():
        path=[]
        cost=0.
        for i,strong in enumerate(stress):
            prev=path[-1] if path else previous
            j=min(8,max(0,prev+rng.choice([-2,-1,-1,0,1,1,2])))
            if i==len(stress)-1:
                j=2 if final else rng.choice([2,4,6])
            step=j-prev
            desired=center+int(strong)
            cost+=.4*abs(j-desired)+max(0,abs(scale[j]-scale[prev])-5)*3
            if preference:
                influence=min(.16,.04*preference['songs'])
                cost+=influence*(min(6,abs(scale[j]-preference['center']))+
                                 min(4,abs(abs(scale[j]-scale[prev])-preference['step'])))
            if i and strong and not stress[i-1] and step<=0:
                cost+=1
            if i>=2 and path[-2]==prev==j:
                cost+=3
            if 0<i<len(theme):
                cost+=.65*abs(step-(theme[i]-theme[i-1]))
            path.append(j)
        if identity and identity.get('motion'):
            directions=[1 if b>a else -1 for a,b in zip(path,path[1:]) if a!=b]
            cost+=sum(.85 for x,y in zip(directions,identity['motion']) if x!=y)
        return cost+rng.random(),path
    _,path=min(candidate() for _ in range(96))
    return [scale[j] for j in path],path


def compose(job,text,diction,automatic=False,story=None,preferences=None):
    from singing_ja_voice import japanese,morae
    rng=random.Random(job['seed'])
    prompt=job['prompt']
    identity=job.get('identity',{})
    arc=re.split(r'\b(?:then|into|turns to|becomes|but|finally)\b',prompt.lower())
    tempo=re.findall(r'(?im)^Tempo: (\d+) BPM',prompt)
    bpm=int(tempo[-1]) if tempo else {'rock':120,'synth-pop':116,'gentle-piano':86}.get(job['style'],98)
    beat=max(340,min(800,60000/max(1,bpm)))
    rows=[]
    hooks=set()
    section=''
    for row in text.replace('’',"'").splitlines():
        tag=re.match(r'^\s*\[([^\]]+)\]',row)
        if tag:
            section=tag[1].lower()
        row=re.sub(r'\[[^\]]*\]','',row).strip()
        if not row:
            continue
        if automatic and not japanese(row):
            row=re.sub("[^a-zA-Z ',.!?-]"," ",row).strip(" ,.!?-")
        try:
            stress=([i%4==0 and m not in ('N','SP') for i,m in enumerate(morae(row))]
                    if japanese(row) else syllables(row,diction))
        except ValueError:
            if automatic:
                continue
            raise
        if not 2<=len(stress)<=20:
            if automatic:
                continue
            raise ValueError('Use 2–20 syllables per lyric line.')
        rows.append((row,stress))
        if section.startswith(('chorus','hook','refrain')):
            hooks.add(row)
    if not rows:
        raise ValueError('No singable English lines. Try another seed or provide lyrics.')
    if automatic and not story:
        rows=rows[:min(16,max(2,int(job['duration']/3.1)))]
    if len(rows)>16:
        raise ValueError('Use at most sixteen lines per composition.')
    while True:
        budget=job['duration']-.24*(len(rows)-1)
        if sum(max(1.2,.25*len(s)) for _,s in rows)<=budget:
            break
        if not automatic or story or len(rows)==1:
            raise ValueError('Choose a longer preview for these lyrics.')
        rows.pop(-2)
    result=[]
    theme=[]
    refrains={}
    previous=2
    for i,(row,stress) in enumerate(rows):
        intent=story[i] if story else {}
        hook=intent.get('section')=='hook' or row in hooks
        if hook and row in refrains:
            first,previous=refrains[row]
            result.append(dict(first,reprise=True))
            continue
        section=arc[round(i*(len(arc)-1)/max(1,len(rows)-1))]
        emotion=feeling(section)+feeling(row)
        mood=intent.get('mood','bright' if emotion>0 else 'tender' if emotion<0 else 'warm')
        preference=(preferences or {}).get(mood)
        pitches,path=melody(rng,stress,mood,previous,theme,i==len(rows)-1 or (hook and row==rows[-1][0]),preference,hook,identity)
        if not theme:
            theme=path[:4]
        previous=path[-1]
        spans=[beat*(.88 if strong else .52) for strong in stress]
        swing={'even':-.09,'lilting':.055}.get(identity.get('rhythm'),0.)
        if identity.get('influence') in ('jazz','piano-trio'):
            swing+=.035
        spans=[value+beat*(swing if strong else -swing) for value,strong in zip(spans,stress)]
        spans[-1]=beat*(1.35 if i==len(rows)-1 or hook else 1.1)
        if mood=='tender':
            spans=[ms*1.08 for ms in spans]
        result.append(dict(lyrics=row,mood=mood,notes=list(zip(pitches,spans)),
                           section=intent.get('section','hook' if hook else 'verse')))
        if preference:
            result[-1]['melodicPreference']=dict(preference)
        if hook:
            refrains[row]=(result[-1],previous)
    # Fit the whole score without cutting a word or shortening the final line alone.
    def durations(line,scale):
        ms=[max(150,min(1550,round(t*scale))) for _,t in line['notes']]
        if sum(ms)<1200:
            ms[-1]+=1200-sum(ms)
        return ms
    scale=1.
    while sum(sum(durations(line,scale)) for line in result)>round(budget*1000):
        scale*=.98
        if scale<.1:
            raise ValueError('Lyrics exceed available time.')
    for line in result:
        line['notes']=[[note,t] for (note,_),t in zip(line['notes'],durations(line,scale))]
    return result
