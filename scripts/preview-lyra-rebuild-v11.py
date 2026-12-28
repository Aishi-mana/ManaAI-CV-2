"""Review-only export of one eight-frame whole-body sheet. No app assets/manifests."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,shutil,hashlib
root=Path(__file__).resolve().parent.parent;version=sys.argv[2] if len(sys.argv)>2 else 'v11';out=root/('work/town-events/lyra-walk-rebuild-'+version);out.mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[1]);shutil.copy2(source,out/'whole-walk-source.png');sheet=Image.open(source).convert('RGBA')
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
cells=[sheet.crop((round(i%4*sheet.width/4),round(i//4*sheet.height/2),round((i%4+1)*sheet.width/4),round((i//4+1)*sheet.height/2))) for i in range(8)];boxes=[bounds(c) for c in cells];assert all(boxes)
scale=420/max(b[3]-b[1] for b in boxes);poster=Image.new('RGB',(1120,640),'#eee8df');d=ImageDraw.Draw(poster);frames=[];metrics=[];complete=[]
for i,(cell,b) in enumerate(zip(cells,boxes)):
 assert b[0]>0 and b[1]>0 and b[2]<cell.width and b[3]<cell.height,(i+1,'source clipped',b)
 cut=cell.crop(b).resize((round((b[2]-b[0])*scale),round((b[3]-b[1])*scale)),Image.Resampling.LANCZOS)
 head=bounds(cell.crop((0,0,cell.width,b[1]+round((b[3]-b[1])*.4))))
 x=round(221.5-((head[0]+head[2])/2-b[0])*scale);y=435-cut.height;assert x>=0 and y>=0 and x+cut.width<=443
 frame=Image.new('RGBA',(443,443));frame.alpha_composite(cut,(x,y));file=out/f'lyra-walk-{i+1}.webp';frame.save(file,'WEBP',lossless=True,exact=True);complete.append(frame)
 metrics.append({'frame':i+1,'file':str(file),'bounds':bounds(frame),'uniformSheetScale':scale,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()})
 thumb=frame.resize((280,280),Image.Resampling.LANCZOS);poster.paste(thumb,(i%4*280,i//4*320),thumb);d.text((i%4*280+125,i//4*320+292),str(i+1),fill='#302442')
 bg=Image.new('RGB',(360,390),'#eee8df');thumb=frame.resize((360,360),Image.Resampling.LANCZOS);bg.paste(thumb,(0,0),thumb);ImageDraw.Draw(bg).text((125,370),'Lyra - review',fill='#302442');frames.append(bg)
poster.save(out/'all-eight-frames.png');pal=Image.new('RGB',(2880,390))
for i,im in enumerate(frames):pal.paste(im,(i*360,0))
pal=pal.quantize(colors=256);ix=[im.quantize(palette=pal,dither=Image.Dither.NONE) for im in frames]
for file,ms in [('walk.gif',90),('walk-slow.gif',180)]:ix[0].save(out/file,save_all=True,append_images=ix[1:],duration=ms,loop=0,disposal=2,optimize=False)
comparison=Image.new('RGB',(886,480),'#eee8df');d=ImageDraw.Draw(comparison)
for col,im in enumerate([Image.open(root/'public/companion-room/lyra-template-v2/lyra-idle.webp').convert('RGBA'),complete[0]]):comparison.paste(im,(col*443,0),im)
d.text((150,455),'Accepted idle',fill='#302442');d.text((590,455),'New whole walk frame',fill='#302442');comparison.save(out/'style-comparison.png')
(out/'review.json').write_text(json.dumps({'status':'review only - not installed','source':str(source),'frameMs':90,'frames':metrics,'method':'one generated eight-frame full-body sheet; one common scale; whole-figure registration only'},indent=2)+'\n')
print('Exported review-only eight-frame sheet, normal/slow loops and style comparison. App assets unchanged.')
