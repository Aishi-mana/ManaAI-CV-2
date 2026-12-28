"""Extract complete generated cutouts; uniformly register/encode, never synthesize poses.

Usage: package-child-templates.py jobs.json mana|mira
jobs.json maps resident -> kind -> source PNG path.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json,sys,shutil,hashlib
ROOT=Path(__file__).resolve().parent.parent
id=sys.argv[2];assert id in ('mana','mira')
version=sys.argv[3] if len(sys.argv)>3 else 'v1';assert version in ('v1','v2')
height=300 if version=='v2' else 420
jobs=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))[id]
OUT=ROOT/'public/companion-room'/f'{id}-template-{version}';REVIEW=ROOT/'work/town-events'/f'child-templates-{version}'/id
OUT.mkdir(parents=True,exist_ok=True);REVIEW.mkdir(parents=True,exist_ok=True)
groups={'expressions':['idle','blink','think','wave'],'activities':['read','sketch','work','window'],
        'special':['sleep','drag','rest','play'],'walk':['walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']}
if id=='mana':groups['extras']=['water-a','water-b','nap-a','nap-b']
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
images={};assets={};metrics={}
for kind,names in groups.items():
    source=Path(jobs[kind]);shutil.copy2(source,REVIEW/(kind+'-source.png'));sheet=Image.open(source).convert('RGBA')
    cols=4 if kind=='walk' else 2
    cells=[sheet.crop((round(i%cols*sheet.width/cols),round(i//cols*sheet.height/2),round((i%cols+1)*sheet.width/cols),round((i//cols+1)*sheet.height/2))) for i in range(len(names))]
    if kind=='special' and bounds(cells[0])[2]>=cells[0].width-2:
        split=round(sheet.width*.56);cells[0]=sheet.crop((0,0,split,round(sheet.height/2)));cells[1]=sheet.crop((split,0,sheet.width,round(sheet.height/2)))
    boxes=[bounds(c) for c in cells];assert all(boxes)
    heights=[b[3]-b[1] for b in boxes]
    ref=max(heights[1],heights[3]) if kind=='special' else max(heights[:2]) if kind=='extras' else max(heights)
    if version=='v2' and kind=='expressions':ref=heights[0]
    scale=height/ref
    for name,cell,b in zip(names,cells,boxes):
        assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(id,kind,name,'source touches cell edge',b,cell.size)
        s=min(scale,height/max(b[2]-b[0],b[3]-b[1])) if name=='sleep' else scale
        cut=cell.crop(b);cut=cut.resize((max(1,round(cut.width*s)),max(1,round(cut.height*s))),Image.Resampling.LANCZOS)
        if name=='sleep':x,y=round((443-cut.width)/2),round((443-cut.height)/2)
        else:
            head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
            x=round(221.5-((head[0]+head[2])/2-b[0])*s);y=435-cut.height
        assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(id,name,'registration clipped',x,y,cut.size)
        result=Image.new('RGBA',(443,443));result.alpha_composite(cut,(x,y));target=OUT/f'{id}-{name}.webp';result.save(target,'WEBP',lossless=True,exact=True)
        images[name]=result;assets[name]='./companion-room/'+OUT.name+'/'+target.name
        metrics[name]={'bounds':bounds(result),'scale':s,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
if jobs.get('window'):
    source=Path(jobs['window']);shutil.copy2(source,REVIEW/'window-source.png');cell=Image.open(source).convert('RGBA');b=bounds(cell)
    s=height/(b[3]-b[1]);cut=cell.crop(b).resize((round((b[2]-b[0])*s),height),Image.Resampling.LANCZOS)
    head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
    x=round(221.5-((head[0]+head[2])/2-b[0])*s);y=435-height
    assert x>=0 and x+cut.width<=443
    result=Image.new('RGBA',(443,443));result.alpha_composite(cut,(x,y));target=OUT/f'{id}-window.webp';result.save(target,'WEBP',lossless=True,exact=True)
    images['window']=result;metrics['window']={'bounds':bounds(result),'scale':s,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
names=sum(groups.values(),[]);rows=(len(names)+3)//4
atlas=Image.new('RGBA',(443*4,443*rows));poster=Image.new('RGB',(1000,280*rows),'#eee8df');draw=ImageDraw.Draw(poster)
for i,name in enumerate(names):
    atlas.alpha_composite(images[name],(443*(i%4),443*(i//4)));thumb=images[name].resize((250,250),Image.Resampling.LANCZOS)
    poster.paste(thumb,(250*(i%4),280*(i//4)),thumb);draw.text((250*(i%4)+12,280*(i//4)+258),name,fill='#302442')
atlas.save(OUT/f'{id}-full-template.webp','WEBP',lossless=True,exact=True);poster.save(REVIEW/'full-template.png')
def gif(names,file,duration):
    frames=[]
    for n in names:
        bg=Image.new('RGB',(443,443),'#eee8df');bg.paste(images[n],(0,0),images[n]);frames.append(bg)
    frames[0].save(REVIEW/file,save_all=True,append_images=frames[1:],duration=duration,loop=0,disposal=2)
gif(groups['walk'],'walk.gif',90);gif(['idle','blink'],'blink.gif',[2800,145])
gif(groups['walk'],'walk-slow.gif',180)
manifest={'version':1,'resident':id,'status':'First child batch review','age':'7–8','canvas':443,'floor':435,'columns':4,'rows':rows,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':90,'frames':[assets[n] for n in groups['walk']]},'atlas':'./companion-room/'+OUT.name+'/'+id+'-full-template.webp','method':'Built-in ImageGen whole-figure cutouts, crop/registration/uniform resize/padding/lossless encoding only.'}
if version=='v2':manifest.update({'version':2,'status':'Middle-child proportion reference review','proportions':{'heads':2,'standingHeight':300,'adultStandingHeight':420,'sharedCanvasWidth':160*443/420,'bakedRelativeHeight':True}})
(REVIEW/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print(id,':',len(names),'complete frames packaged')
