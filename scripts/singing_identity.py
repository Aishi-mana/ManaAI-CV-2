"""Rebuild musical preferences from local performance evidence and reversible votes."""
from collections import Counter
import json
import re


IMAGES={
    'weather and changing seasons':'rain raindrops sky storms storm sun snow wind winter summer downpour',
    'everyday sounds':'ring bells song hum voice sound footsteps laugh music click radio',
    'small domestic details':'room kitchen cup tea door window table bed home pane',
    'light and shadow':'morning dawn light lights glow moon stars night dark shadow bright',
    'travel and distance':'road streets street train bus ride miles pavement station ticket',
}
PRESETS=('clear','gentle')
STYLES=('jazz','rock','pop','country','piano-trio','guitar-electric','gentle-piano','acoustic-guitar','synth-pop')
DEVICES=('a question that returns in the chorus','a refrain addressed to someone',
         'a first-person refrain','a scene told through an object or action')


def refrain_style(line):
    if line.strip().endswith('?'):
        return DEVICES[0]
    words=set(re.findall("[a-z]+",line.lower()))
    if words.intersection(('you','your','yours')):
        return DEVICES[1]
    if words.intersection(('i','my','me','mine')):
        return DEVICES[2]
    return DEVICES[3]


def favorite(tally,threshold):
    return next((key for key,value in tally.most_common() if value>=threshold),None)


def identity(root,feedback):
    """No transcript or file name is sent to the lyric writer."""
    data=feedback if isinstance(feedback,dict) else {}
    votes=data.get('songs',{})
    votes=votes if isinstance(votes,dict) else {}
    sounds,styles,images,shapes,rhythms=[Counter() for _ in range(5)]
    devices=Counter()
    covers=data.get('covers',[])
    for row in covers[:40] if isinstance(covers,list) else []:
        if not isinstance(row,dict) or row.get('vote') not in ('more','less'):
            continue
        weight=1 if row['vote']=='more' else -1
        if row.get('preset') in PRESETS:
            sounds[row['preset']]+=weight
        if row.get('style') in STYLES:
            styles[row['style']]+=weight
    seen=set()
    files=sorted((root/'exports/singing').glob('original-*/result.json'),
                 key=lambda p:(p.parent.name in votes,p.parent.name),reverse=True)
    for path in files[:80]:
        try:
            if path.stat().st_size>2_000_000:
                continue
            r=json.loads(path.read_text(encoding='utf8'))
            if (r.get('exportVerified',True) is not True
                    or any(row.get('uncertainSyllables') for row in r.get('scoreReview',[]))
                    or r.get('error') or r.get('wordsMatched') is not True or r.get('kind')!='original'
                    or r['voiceProfile']['profileId']!='mousey-trained-v2'):
                continue
            lines=r['phraseScore']
            checks=r['scoreReview']
            key=tuple(line['lyrics'].strip().lower() for line in lines)
            if key in seen or not key or len(lines)!=len(checks):
                continue
            presets,patterns,ratios=Counter(),Counter(),Counter()
            for line,check in zip(lines,checks):
                m=check['metrics']
                notes=line['notes']
                if (line.get('reprise') or check['lyrics']!=line['lyrics'] or
                        not 2<=len(notes)==check['syllables']<=20 or
                        not all(type(n)==type(t)==int and 50<=n<=79 and 140<=t<=1600 for n,t in notes)
                        or not (.7<=check['matched']/len(notes)<=1 and .55<=m['similarity']<=1
                                and 0<=m['medianCents']<=30 and 0<=m['offNote']<=.12
                                and 0<=m['missing']<=.15 and m['guideSimilarity']+.05<=m['similarity'])):
                    continue
                if check['selected'] in PRESETS:
                    presets[check['selected']]+=1
                if len(notes)>=4:
                    steps=[b[0]-a[0] for a,b in zip(notes,notes[1:]) if a[0]!=b[0]]
                    if len(steps)>=2:
                        patterns[tuple(1 if s>0 else -1 for s in steps[:2])]+=1
                    lengths=[t for _,t in notes[:-1]]
                    ratios['lilting' if max(lengths)>1.5*min(lengths) else 'even']+=1
            if not presets:
                continue
            seen.add(key)
            vote=votes.get(path.parent.name)
            weight=3 if vote=='more' else -3 if vote=='less' else 1
            hook=next((line['lyrics'] for line in lines if line.get('section')=='hook'),None)
            if hook:
                devices[refrain_style(hook)]+=weight
            for source,target in ((presets,sounds),(patterns,shapes),(ratios,rhythms)):
                if source:
                    target[source.most_common(1)[0][0]]+=weight
            words=set(re.findall('[a-z]+',' '.join(key)))
            for image,terms in IMAGES.items():
                if words.intersection(terms.split()):
                    images[image]+=weight
        except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError):
            continue
    return dict(songs=len(seen),sound=favorite(sounds,2),influence=favorite(styles,1),
                imagery=favorite(images,2),motion=favorite(shapes,2),rhythm=favorite(rhythms,2),
                writing=favorite(devices,2),
                avoidWriting=favorite(Counter({k:-v for k,v in devices.items()}),1),
                avoidSound=favorite(Counter({k:-v for k,v in sounds.items()}),1),
                avoidImagery=favorite(Counter({k:-v for k,v in images.items()}),1))


def writing_direction(profile):
    hints=[]
    if profile.get('writing') in DEVICES:
        hints.append('When it serves the story, try '+profile['writing']+'.')
    if profile.get('avoidWriting') in DEVICES:
        hints.append('Try a different point of view from '+profile['avoidWriting']+'.')
    if profile.get('imagery') in IMAGES:
        hints.append('When it fits the story, use a new image drawn from '+profile['imagery']+'.')
    if profile.get('avoidImagery') in IMAGES:
        hints.append('Avoid overusing '+profile['avoidImagery']+'.')
    if profile.get('influence') in STYLES:
        hints.append('Draw rhythmic inspiration from '+profile['influence']+' without naming artists.')
    if profile.get('sound') in PRESETS:
        hints.append('Write for a '+profile['sound']+' vocal delivery.')
    return ' '.join(hints)
