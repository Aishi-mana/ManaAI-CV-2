"""Register complete generated drawings on the shared canvas; no pose synthesis."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,shutil,hashlib
root=Path(__file__).resolve().parent.parent
version=sys.argv[2] if len(sys.argv)>2 else 'v2'
review=root/f'work/town-events/coffee-templates-{version}';review.mkdir(parents=True,exist_ok=True)
jobs=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
poses=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play']
walk=['walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b']
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
manifests={};frames={}
for who,sources in jobs.items():
 out=root/f'public/companion-room/{who}-template-{version}';out.mkdir(parents=True,exist_ok=True)
 local=review/who;local.mkdir(parents=True,exist_ok=True)
 images={};assets={};metrics={}
 for kind,names,rows in [('poses',poses,3),('walk',walk,2)]:
  source=Path(sources[kind]);shutil.copy2(source,local/(kind+'-source.png'));sheet=Image.open(source).convert('RGBA')
  # Generated rows can drift a few pixels; split at the actual clear gutters,
  # so the next row's hair cannot leak into the previous pose's cell.
  columns=[]
  for col in range(4):
   column=sheet.crop((round(col*sheet.width/4),0,round((col+1)*sheet.width/4),sheet.height));alpha=column.getchannel('A');runs=[]
   for y in range(column.height):
    if sum(v>=160 for v in alpha.crop((0,y,column.width,y+1)).getdata())>5:
     if not runs or y>runs[-1][1]+1:runs.append([y,y])
     else:runs[-1][1]=y
   runs=[r for r in runs if r[1]-r[0]>25];assert len(runs)==rows,(who,kind,col,'unexpected row islands',runs)
   columns.append([column.crop((0,max(0,r[0]-3),column.width,min(column.height,r[1]+4))) for r in runs])
  cells=[columns[i%4][i//4] for i in range(len(names))]
  boxes=[bounds(c) for c in cells];assert all(boxes),(who,kind,'empty cell')
  scale=350/((boxes[0][3]-boxes[0][1]) if kind=='poses' else max(b[3]-b[1] for b in boxes))
  for name,cell,b in zip(names,cells,boxes):
   assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(who,name,'clipped source',b,cell.size)
   s=min(scale,350/max(b[2]-b[0],b[3]-b[1])) if name=='sleep' else scale
   cut=cell.crop(b).resize((round((b[2]-b[0])*s),round((b[3]-b[1])*s)),Image.Resampling.LANCZOS)
   if name=='sleep':x,y=round((443-cut.width)/2),round((443-cut.height)/2)
   else:
    head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.42))))
    x=round(221.5-((head[0]+head[2])/2-b[0])*s);y=435-cut.height
   assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(who,name,'output clipping')
   result=Image.new('RGBA',(443,443));result.alpha_composite(cut,(x,y));target=out/f'{who}-{name}.webp';result.save(target,'WEBP',lossless=True,exact=True)
   images[name]=result;assets[name]='./companion-room/'+out.name+'/'+target.name
   metrics[name]={'bounds':bounds(result),'scale':s,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
 names=poses+walk;atlas=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1000,1400),'#eee8df');d=ImageDraw.Draw(poster)
 for i,name in enumerate(names):
  atlas.alpha_composite(images[name],(443*(i%4),443*(i//4)));thumb=images[name].resize((250,250),Image.Resampling.LANCZOS);poster.paste(thumb,(250*(i%4),280*(i//4)),thumb);d.text((250*(i%4)+10,280*(i//4)+257),name,fill='#302442')
 atlas.save(out/f'{who}-full-template.webp','WEBP',lossless=True,exact=True);poster.save(local/'full-template.png')
 m={'version':2,'resident':who,'age':'9–10','status':'Rightmost older-child reference','canvas':443,'floor':435,'columns':4,'rows':5,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':90,'frames':[assets[n] for n in walk]},'atlas':'./companion-room/'+out.name+'/'+who+'-full-template.webp','proportions':{'heads':2.5,'standingHeight':350,'adultStandingHeight':420,'sharedCanvasWidth':160*443/420,'bakedRelativeHeight':True},'method':'Built-in ImageGen full-body cutouts; crop, uniform registration and lossless encoding only.'}
 m['artRevision']=version
 order=json.loads((root/'src/core/chibiWalkSequences.json').read_text()).get(who,list(range(8)))
 m['walk']['sourceFrameOrder']=order;m['walk']['frames']=[assets[walk[i]] for i in order]
 (local/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');manifests[who]=m;frames[who]=images
for who in ['git-coffee','office-coffee']:
 if who not in manifests:
  m=json.loads((root/f'docs/manaverse/{who}-full-template-v2.json').read_text());manifests[who]=m
  frames[who]={name:Image.open(root/'public'/file[2:]).convert('RGBA') for name,file in m['assets'].items()}
preview=[]
for i in range(8):
 bg=Image.new('RGB',(720,390),'#eee8df');d=ImageDraw.Draw(bg)
 for j,who in enumerate(['git-coffee','office-coffee']):
  im=Image.open(root/'public'/manifests[who]['walk']['frames'][i][2:]).convert('RGBA').resize((360,360),Image.Resampling.LANCZOS);bg.paste(im,(360*j,0),im);d.text((360*j+130,370),who.replace('-',' ').title(),fill='#302442')
 preview.append(bg)
pal=Image.new('RGB',(5760,390))
for i,im in enumerate(preview):pal.paste(im,(720*i,0))
palette=pal.quantize(colors=256);indexed=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in preview]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(review/file,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
comparison=Image.new('RGB',(1200,400),'#eee8df');d=ImageDraw.Draw(comparison)
for i,who in enumerate(['mana','git-coffee','office-coffee','luna']):
 file=manifests[who]['assets']['idle'] if who in manifests else f'./companion-room/{who}-template-'+('v1' if who=='luna' else 'v2')+f'/{who}-idle.webp'
 im=Image.open(root/'public'/file[2:]).convert('RGBA').resize((300,300),Image.Resampling.LANCZOS);comparison.paste(im,(i*300,50),im);d.text((i*300+100,370),who.replace('-',' ').title(),fill='#302442')
comparison.save(review/'age-comparison.png')
print('Packaged 20 complete frames per twin, normal/slow walks and age comparison. No live references changed.')
