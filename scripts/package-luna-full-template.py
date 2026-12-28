"""Package generated Luna cutouts and the already approved walk, without repainting.

Arguments: expressions.png activities.png special.png
Only cell extraction, uniform scaling, registration, padding and encoding.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json, sys, shutil, hashlib

ROOT=Path(__file__).resolve().parent.parent
PUBLIC=ROOT/'public/companion-room/luna-template-v1'
REVIEW=ROOT/'work/town-events/luna-full-template-v1'
PUBLIC.mkdir(parents=True,exist_ok=True);REVIEW.mkdir(parents=True,exist_ok=True)
groups=[['idle','blink','think','wave'],['read','sketch','work','window'],['sleep','drag','rest','play']]
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
images={};assets={};metrics={}
for names,src in zip(groups,sys.argv[1:]):
    source=Path(src);shutil.copy2(source,REVIEW/(names[0]+'-source.png'))
    sheet=Image.open(source).convert('RGBA')
    cells=[sheet.crop((round(i%2*sheet.width/2),round(i//2*sheet.height/2),round((i%2+1)*sheet.width/2),round((i//2+1)*sheet.height/2))) for i in range(4)]
    if 'sleep' in names:
        # The reclining figure crosses the nominal half-width guide. Extract its
        # complete toes, and exclude that spill from the neighbouring drag cell.
        split=round(sheet.width*.56)
        cells[0]=sheet.crop((0,0,split,round(sheet.height/2)))
        cells[1]=sheet.crop((split,0,sheet.width,round(sheet.height/2)))
    boxes=[bounds(im) for im in cells];assert all(boxes)
    heights=[b[3]-b[1] for b in boxes]
    scale=420/(max(heights[1],heights[3]) if 'sleep' in names else max(heights))
    for name,cell,b in zip(names,cells,boxes):
        pose_scale=min(scale,420/max(b[2]-b[0],b[3]-b[1])) if name=='sleep' else scale
        cut=cell.crop(b);cut=cut.resize((max(1,round(cut.width*pose_scale)),max(1,round(cut.height*pose_scale))),Image.Resampling.LANCZOS)
        result=Image.new('RGBA',(443,443))
        if name=='sleep':x,y=round((443-cut.width)/2),round((443-cut.height)/2)
        else:
            head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
            x=round(221.5-((head[0]+head[2])/2-b[0])*pose_scale);y=435-cut.height
        assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(name,x,y,cut.size)
        result.alpha_composite(cut,(x,y));target=PUBLIC/('luna-'+name+'.webp');result.save(target,'WEBP',lossless=True,exact=True)
        images[name]=result;assets[name]='./companion-room/luna-template-v1/'+target.name
        metrics[name]={'bounds':bounds(result),'scale':pose_scale,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
walk=json.loads((ROOT/'src/core/chibiActionsManifest.json').read_text(encoding='utf-8'))['luna']['walk']
assert len(walk)==8 and all('luna-walk-review-v3' in p for p in walk),'Preserve the approved walk.'
names=sum(groups,[])+['walk-'+str(i+1) for i in range(8)]
for name,path in zip(names[12:],walk):images[name]=Image.open(ROOT/'public'/path.removeprefix('./')).convert('RGBA');assets[name]=path
atlas=Image.new('RGBA',(443*4,443*5));poster=Image.new('RGB',(1000,1400),'#eee8df');draw=ImageDraw.Draw(poster)
for i,name in enumerate(names):
    atlas.alpha_composite(images[name],(443*(i%4),443*(i//4)))
    thumb=images[name].resize((250,250),Image.Resampling.LANCZOS);poster.paste(thumb,(250*(i%4),280*(i//4)),thumb)
    draw.text((250*(i%4)+12,280*(i//4)+258),name,fill='#302442')
atlas.save(PUBLIC/'luna-full-template.webp','WEBP',lossless=True,exact=True);poster.save(REVIEW/'full-template.png')
blink=[]
for name in ['idle','blink']:
    bg=Image.new('RGB',(443,443),'#eee8df');bg.paste(images[name],(0,0),images[name]);blink.append(bg)
blink[0].save(REVIEW/'blink.gif',save_all=True,append_images=blink[1:],duration=[2800,140],loop=0,disposal=2)
manifest={'version':1,'resident':'luna','status':'Luna-only full-template review','canvas':443,'floor':435,'columns':4,'rows':5,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':90,'frames':walk},'atlas':'./companion-room/luna-template-v1/luna-full-template.webp','method':'Built-in ImageGen cutouts; extraction, uniform scaling, registration and encoding only; approved walk reused unchanged.'}
(REVIEW/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print('Packaged Luna: twelve stationary poses plus eight approved walk frames.')
