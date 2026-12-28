"""Package complete ImageGen figures using the approved adult chibi canvas."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,shutil,hashlib
root=Path(__file__).resolve().parent.parent;review=root/'work/town-events/lyra-iris-templates-v2';review.mkdir(parents=True,exist_ok=True)
jobs=json.loads(Path(sys.argv[1]).read_text());poses=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play'];walk=['walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b'];manifests={};images={}
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
def main_figure(im):
 # Find the main cutout's crop, excluding a neighboring sprite in the gutter.
 alpha=im.getchannel('A');points={(x,y) for y in range(im.height) for x in range(im.width) if alpha.getpixel((x,y))>=160};best=[]
 while points:
  start=points.pop();group=[start];queue=[start]
  while queue:
   x,y=queue.pop()
   for point in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
    if point in points:points.remove(point);queue.append(point);group.append(point)
  if len(group)>len(best):best=group
 return (min(p[0] for p in best),min(p[1] for p in best),max(p[0] for p in best)+1,max(p[1] for p in best)+1)
def split(sheet,cols,rows):
 columns=[]
 for col in range(cols):
  im=sheet.crop((round(col*sheet.width/cols),0,round((col+1)*sheet.width/cols),sheet.height));alpha=im.getchannel('A');runs=[]
  for y in range(im.height):
   if sum(v>=160 for v in alpha.crop((0,y,im.width,y+1)).getdata())>5:
    if not runs or y>runs[-1][1]+1:runs.append([y,y])
    else:runs[-1][1]=y
  runs=[r for r in runs if r[1]-r[0]>25];assert len(runs)==rows,('row gutters',col,runs)
  columns.append([im.crop((0,max(0,r[0]-3),im.width,min(im.height,r[1]+4))) for r in runs])
 return [columns[i%cols][i//cols] for i in range(cols*rows)]
for who,sources in jobs.items():
 out=root/f'public/companion-room/{who}-template-v2';out.mkdir(parents=True,exist_ok=True);local=review/who;local.mkdir(parents=True,exist_ok=True);assets={};metrics={};images[who]={}
 for kind,names,cols,rows in [('poses',poses,4,3),('walk-a',walk[:4],2,2),('walk-b',walk[4:],2,2)]:
  source=Path(sources[kind]);shutil.copy2(source,local/(kind+'-source.png'));sheet=Image.open(source).convert('RGBA');cells=split(sheet,cols,rows)
  if kind=='poses' and bounds(cells[8])[2]>=cells[8].width-1:
   # The horizontal sleeping cutout can extend into its clear neighboring gutter.
   cells[8]=sheet.crop((0,round(sheet.height*2/3),round(sheet.width*.30),sheet.height))
  for i,cell in enumerate(cells):
   b=bounds(cell)
   if b[0]==0 or b[2]==cell.width:
    main=main_figure(cell);cells[i]=cell.crop((max(0,main[0]-3),0,min(cell.width,main[2]+3),cell.height))
  boxes=[bounds(c) for c in cells];assert all(boxes)
  scale=420/((boxes[0][3]-boxes[0][1]) if kind=='poses' else max(b[3]-b[1] for b in boxes))
  for n,cell,b in zip(names,cells,boxes):
   assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(who,n,'source clipping',b,cell.size)
   s=min(scale,420/max(b[2]-b[0],b[3]-b[1])) if n=='sleep' else min(scale,420/(b[3]-b[1]))
   cut=cell.crop(b).resize((round((b[2]-b[0])*s),round((b[3]-b[1])*s)),Image.Resampling.LANCZOS)
   if n=='sleep':x,y=round((443-cut.width)/2),round((443-cut.height)/2)
   else:
    head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))));x=round(221.5-((head[0]+head[2])/2-b[0])*s);y=435-cut.height
   assert x>=0 and y>=0 and x+cut.width<=443 and y+cut.height<=443,(who,n,'output clipping',cut.size)
   im=Image.new('RGBA',(443,443));im.alpha_composite(cut,(x,y));file=out/f'{who}-{n}.webp';im.save(file,'WEBP',lossless=True,exact=True);images[who][n]=im;assets[n]='./companion-room/'+out.name+'/'+file.name;metrics[n]={'bounds':bounds(im),'scale':s,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
 names=poses+walk;atlas=Image.new('RGBA',(1772,2215));poster=Image.new('RGB',(1000,1400),'#eee8df');d=ImageDraw.Draw(poster)
 for i,n in enumerate(names):
  atlas.alpha_composite(images[who][n],(i%4*443,i//4*443));im=images[who][n].resize((250,250),Image.Resampling.LANCZOS);poster.paste(im,(i%4*250,i//4*280),im);d.text((i%4*250+10,i//4*280+257),n,fill='#302442')
 atlas.save(out/f'{who}-full-template.webp','WEBP',lossless=True,exact=True);poster.save(local/'full-template.png')
 m={'version':2,'resident':who,'age':'adult','status':'Shared adult chibi template','canvas':443,'floor':435,'columns':4,'rows':5,'slots':names,'assets':assets,'metrics':metrics,'walk':{'frameMs':90,'frames':[assets[n] for n in walk]},'atlas':'./companion-room/'+out.name+'/'+who+'-full-template.webp','proportions':{'heads':3.25,'standingHeight':420,'adultStandingHeight':420,'sharedCanvasWidth':160*443/420,'bakedRelativeHeight':True},'method':'Built-in ImageGen complete figures; crop, uniform scale, head registration and lossless WebP only.'}
 order=json.loads((root/'src/core/chibiWalkSequences.json').read_text()).get(who,list(range(8)))
 m['walk'].update({'sourceFrameOrder':order,'halfOrder':[2,3,4,1],'frames':[assets[walk[i]] for i in order]})
 ordered=Image.new('RGB',(1000,580),'#eee8df');od=ImageDraw.Draw(ordered)
 for i,index in enumerate(order):
  im=images[who][walk[index]].resize((250,250),Image.Resampling.LANCZOS);ordered.paste(im,(i%4*250,i//4*290),im)
  od.text((i%4*250+25,i//4*290+260),f'{i+1}: '+('A' if index<4 else 'B')+str(index%4+1),fill='#302442')
 ordered.save(local/'walk-order-v3.png')
 (local/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');manifests[who]=m
 pair=Image.new('RGB',(700,390),'#eee8df');d=ImageDraw.Draw(pair)
 for col,n in enumerate(['walk-pass-a','walk-pass-b']):
  im=images[who][n].resize((350,350),Image.Resampling.LANCZOS);pair.paste(im,(col*350,0),im);d.text((col*350+80,365),'Left lift' if col==0 else 'Right lift',fill='#302442')
 pair.save(local/'opposite-legs.png')
frames=[]
for i in range(8):
 bg=Image.new('RGB',(720,390),'#eee8df');d=ImageDraw.Draw(bg)
 for col,who in enumerate(jobs):
  index=manifests[who]['walk']['sourceFrameOrder'][i]
  im=images[who][walk[index]].resize((360,360),Image.Resampling.LANCZOS);bg.paste(im,(360*col,0),im);d.text((360*col+150,370),who.title(),fill='#302442')
 frames.append(bg)
palette=Image.new('RGB',(5760,390))
for i,im in enumerate(frames):palette.paste(im,(720*i,0))
pal=palette.quantize(colors=256);indexed=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:indexed[0].save(review/file,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
for file,ms in [('walk-order-v3.gif',90),('walk-order-v3-slow.gif',180)]:indexed[0].save(review/file,save_all=True,append_images=indexed[1:],duration=ms,loop=0,disposal=2,optimize=False)
for who in jobs:
 single=[im.crop((list(jobs).index(who)*360,0,(list(jobs).index(who)+1)*360,390)) for im in frames]
 pal=Image.new('RGB',(2880,390))
 for i,im in enumerate(single):pal.paste(im,(360*i,0))
 pal=pal.quantize(colors=256);ix=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in single]
 for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:ix[0].save(review/who/file,save_all=True,append_images=ix[1:],duration=ms,loop=0,disposal=2,optimize=False)
comparison=Image.new('RGB',(1200,370),'#eee8df');d=ImageDraw.Draw(comparison)
for col,who in enumerate(['mana','lyra','iris','luna']):
 file=manifests[who]['assets']['idle'] if who in manifests else f'./companion-room/{who}-template-'+('v1' if who=='luna' else 'v2')+f'/{who}-idle.webp'
 im=Image.open(root/'public'/file[2:]).convert('RGBA').resize((300,300),Image.Resampling.LANCZOS);comparison.paste(im,(col*300,30),im);d.text((col*300+120,345),who.title(),fill='#302442')
comparison.save(review/'age-comparison.png')
if '--activate' in sys.argv:
 actions=root/'src/core/chibiActionsManifest.json';a=json.loads(actions.read_text());aliases=root/'src/core/chibiArtManifest.json';b=json.loads(aliases.read_text());metrics=root/'src/core/chibiArtMetrics.json';c=json.loads(metrics.read_text())
 for who,m in manifests.items():
  assets=m['assets'];replacements={}
  for key,value in list(b.items()):
   if not isinstance(value,str) or f'/{who}/' not in value:continue
   pose=Path(value).stem.removeprefix(who+'-');pose='play' if who=='lyra' and pose=='bottle' else pose
   if pose in assets:replacements[value]=assets[pose]
  for key,value in list(b.items()):
   if isinstance(value,str) and value in replacements:b[key]=replacements[value]
  b.update(replacements)
  a[who]={**{n:assets[n] for n in poses},'walk':m['walk']['frames']}
  if who=='lyra':a[who]['bottle']=assets['play']
  c[who]={'canvasWidth':443,'standingHeight':420,'standingBounds':m['metrics']['idle']['bounds'],'heads':3.25,'sharedCanvasWidth':160*443/420,'proportionReference':'luna-adult-v2'}
  (root/f'docs/manaverse/{who}-full-template-v2.json').write_text(json.dumps(m,indent=2)+'\n')
 actions.write_text(json.dumps(a,indent=2)+'\n');aliases.write_text(json.dumps(b,indent=2)+'\n');metrics.write_text(json.dumps(c,indent=2)+'\n')
 print('Activated Lyra and Iris shared adult templates.')
else:print('Staged two adult full templates with normal/slow walks and opposite-leg comparisons.')
