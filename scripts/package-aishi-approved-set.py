"""Install approved complete drawings; never splice or deform anatomy."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib
root=Path(__file__).resolve().parent.parent
if (root/'public/companion-room/aishi-standing-v15/approved-original.png').exists():
    raise SystemExit('Stopped: Aishi now uses his exact approved v15 standing master. This legacy sheet packager would overwrite that restoration. Do not rerun it.')
review=root/'work/town-events/aishi-full-set-v2'
out=root/'public/companion-room/aishi-template-v2';out.mkdir(parents=True,exist_ok=True)
names=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play','walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
sheet=Image.open(review/'action-sheet-source.png').convert('RGBA')
columns=[]
for col in range(4):
    cell=sheet.crop((round(col*sheet.width/4),0,round((col+1)*sheet.width/4),sheet.height));a=cell.getchannel('A');runs=[]
    for y in range(cell.height):
        if sum(v>=160 for v in a.crop((0,y,cell.width,y+1)).getdata())>5:
            if not runs or y>runs[-1][1]+1:runs.append([y,y])
            else:runs[-1][1]=y
    runs=[r for r in runs if r[1]-r[0]>25];assert len(runs)==5,(col,runs)
    figures=[sheet.crop((max(0,round(col*sheet.width/4)-20),max(0,r[0]-2),min(sheet.width,round((col+1)*sheet.width/4)+20),min(sheet.height,r[1]+3))) for r in runs]
    columns.append(figures)
cells={n:columns[i%4][i//4] for i,n in enumerate(names[:12]) if n not in ['sleep','drag']}
base=bounds(cells['idle']);action_scale=380/(base[3]-base[1])
walksheet=Image.open(review/'corrected-source.png').convert('RGBA');walks=[]
for i in range(8):
    im=walksheet.crop((round(i%4*walksheet.width/4),round(i//4*walksheet.height/2),round((i%4+1)*walksheet.width/4),round((i//4+1)*walksheet.height/2)))
    walks.append(im.crop(bounds(im)))
# Same extraction, single common scale, horizontal centering and foot baseline as accepted GIF.
walk_scale=380/max(im.height for im in walks)
poses=Image.open(review/'sleep-carry-v2.png').convert('RGBA')
sleep=poses.crop((0,0,round(poses.width*.65),poses.height));sleep=sleep.crop(bounds(sleep))
carry=poses.crop((round(poses.width*.65),0,poses.width,poses.height));carry=carry.crop(bounds(carry))
pose_scale=380/carry.height
images={};assets={};metrics={}
for n in names:
    if n.startswith('walk-'):cut=walks[names.index(n)-12];scale=walk_scale;source='corrected-source.png'
    elif n in ['sleep','drag']:cut=sleep if n=='sleep' else carry;scale=pose_scale;source='sleep-carry-v2.png'
    else:cut=cells[n].crop(bounds(cells[n]));scale=action_scale;source='action-sheet-source.png'
    cut=cut.resize((round(cut.width*scale),round(cut.height*scale)),Image.Resampling.LANCZOS)
    x=(443-cut.width)//2;y=(443-cut.height)//2 if n=='sleep' else 435-cut.height
    assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(n,cut.size,x,y)
    im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));images[n]=im
    file=out/f'aishi-{n}.webp';im.save(file,'WEBP',lossless=True,exact=True)
    assets[n]='./companion-room/'+out.name+'/'+file.name
    metrics[n]={'bounds':bounds(im),'uniformSourceScale':scale,'source':source,'sha256':digest(file)}
atlas=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1120,1600),'#eee8df');d=ImageDraw.Draw(poster)
for i,n in enumerate(names):
    atlas.alpha_composite(images[n],(i%4*443,i//4*443));q=images[n].resize((280,280),Image.Resampling.LANCZOS);poster.paste(q,(i%4*280,i//4*320),q);d.text((i%4*280+12,i//4*320+292),n,fill='#302442')
atlas.save(out/'aishi-full-template.webp','WEBP',lossless=True,exact=True);poster.save(review/'installed-full-template.png')
m={'version':2,'resident':'aishi','age':'adult','canvas':443,'floor':435,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':120,'frames':[assets[n] for n in names[12:]],'sourceFrameOrder':list(range(8)),'sourceSha256':digest(review/'corrected-source.png'),'acceptedPreviewSha256':digest(review/'walk.gif'),'method':'Unchanged accepted whole drawings, order and timing; uniform whole-figure packaging only'},'approvedCorrections':'sleep-carry-v2.png','sourceHashes':{n:digest(review/n) for n in ['action-sheet-source.png','corrected-source.png','sleep-carry-v2.png']}}
(review/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');(root/'docs/manaverse/aishi-full-template-v2.json').write_text(json.dumps(m,indent=2)+'\n')
def update(file,change):
    p=root/file;a=json.loads(p.read_text());change(a);p.write_text(json.dumps(a,indent=2)+'\n')
update('src/core/chibiActionsManifest.json',lambda a:a.update(aishi={**{n:assets[n] for n in names[:12]},'walk':m['walk']['frames'],'walkFrameMs':120}))
def aliases(a):
    for key,value in list(a.items()):
        if not isinstance(value,str):continue
        stem=Path(value).stem
        if stem=='aishi-sprites':a[key]=assets['idle']
        elif stem.startswith('aishi-') and stem[6:] in assets:a[key]=assets[stem[6:]]
    a['./companion-room/chibi-template-v1/aishi-sprites.webp']=assets['idle']
update('src/core/chibiArtManifest.json',aliases)
update('src/core/chibiArtMetrics.json',lambda a:a.update(aishi={'canvasWidth':443,'standingHeight':380,'standingBounds':metrics['idle']['bounds'],'heads':3.25,'sharedCanvasWidth':160*443/380,'proportionReference':'approved-aishi-v15-full-set'}))
update('src/core/chibiWalkSequences.json',lambda a:a.update(aishi=list(range(8))))
print('Installed twenty approved Aishi poses, unchanged eight-frame walk at 120 ms.')
