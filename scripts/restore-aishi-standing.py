"""Restore the approved complete drawing and its review scale; never alter walk assets."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,shutil
root=Path(__file__).resolve().parent.parent
review=root/'work/town-events/aishi-standing-restoration-v1';review.mkdir(exist_ok=True)
out=root/'public/companion-room/aishi-standing-v15';out.mkdir(exist_ok=True)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=160 else 0).getbbox()
source=root/'work/town-events/aishi-standing-v15/aishi-standing.png'
master=Image.open(source).convert('RGBA');b=bounds(master)
prev=Image.open(root/'work/town-events/aishi-standing-v12/aishi-standing.png').convert('RGBA')
# Reproduce compare-aishi-midpoint.py's scale ratio, rather than normalize the ahoge.
referenceScale=380/(bounds(prev)[3]-190)
lyra=Image.open(root/'public/companion-room/lyra-template-v3/lyra-idle.webp').convert('RGBA');lb=bounds(lyra)
reviewLyraHeight=(lb[3]-lb[1])*380/(lb[3]-19)
metricsPath=root/'src/core/chibiArtMetrics.json';metrics=json.loads(metricsPath.read_text());width=metrics['aishi']['sharedCanvasWidth']
worldLyraHeight=metrics['lyra']['sharedCanvasWidth']*metrics['lyra']['standingHeight']/443
scale=referenceScale*worldLyraHeight/reviewLyraHeight*443/width
walks=list((root/'public/companion-room/aishi-template-v2').glob('aishi-walk-*.webp'));walkHashes={p.name:digest(p)for p in walks}
# Preserve the complete source file, including transparent margin, as provenance.
shutil.copyfile(source,out/'approved-original.png')
resized=master.resize((round(master.width*scale),round(master.height*scale)),Image.Resampling.LANCZOS)
canvas=Image.new('RGBA',(443,443));canvas.alpha_composite(resized,(round(221.5-(b[0]+b[2])/2*scale),round(435-b[3]*scale)))
canvas.save(out/'aishi-idle.webp','WEBP',lossless=True,exact=True)
asset='./companion-room/aishi-standing-v15/aishi-idle.webp'
manifestPath=root/'src/core/chibiActionsManifest.json';actions=json.loads(manifestPath.read_text());actions['aishi']['idle']=asset;actions['aishi']['blink']=asset;manifestPath.write_text(json.dumps(actions,indent=2)+'\n')
p=root/'src/core/chibiArtManifest.json';aliases=json.loads(p.read_text())
for key,value in list(aliases.items()):
 if value.endswith('/aishi-template-v2/aishi-idle.webp') or value.endswith('/aishi-template-v2/aishi-blink.webp'):aliases[key]=asset
aliases['./companion-room/aishi-template-v2/aishi-idle.webp']=asset
aliases['./companion-room/aishi-template-v2/aishi-blink.webp']=asset
p.write_text(json.dumps(aliases,indent=2)+'\n')
bb=bounds(canvas);metrics['aishi'].update(standingHeight=bb[3]-bb[1],standingBounds=list(bb),proportionReference='exact-approved-standing-v15-restored-at-review-scale');metricsPath.write_text(json.dumps(metrics,indent=2)+'\n')
p=root/'docs/manaverse/aishi-full-template-v2.json';m=json.loads(p.read_text())
for pose in ['idle','blink']:
 m['assets'][pose]=asset;m['metrics'][pose]={'bounds':list(bb),'uniformSourceScale':scale,'source':'work/town-events/aishi-standing-v15/aishi-standing.png','sha256':digest(out/'aishi-idle.webp')}
m['standingRestoration']={'sourceSha256':digest(source),'referenceScale':referenceScale,'worldHeight':width*(bb[3]-bb[1])/443,'walkUnchanged':True,'blink':'Standing fallback until a matching blink is reviewed','remainingPoses':'Existing separate full-sheet drawings, not verified matches to v15. No new approval implied.'};p.write_text(json.dumps(m,indent=2)+'\n')
assert walkHashes=={p.name:digest(p)for p in walks}
# App-scale comparison: never normalize the restored figure back to the old total height.
font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',18)
items=[('Luna',root/'public/companion-room/luna-template-v1/luna-idle.webp',160*443/metrics['luna']['standingHeight']),('Lyra',root/'public/companion-room/lyra-template-v3/lyra-idle.webp',metrics['lyra']['sharedCanvasWidth']),('Restored exact Aishi',out/'aishi-idle.webp',width),('Previous full-sheet idle',root/'public/companion-room/aishi-template-v2/aishi-idle.webp',width)]
comparison=Image.new('RGBA',(1120,480),'#fff6fa');d=ImageDraw.Draw(comparison)
for i,(label,p,w)in enumerate(items):
 im=Image.open(p).convert('RGBA');factor=2*w/443;im=im.resize((round(im.width*factor),round(im.height*factor)),Image.Resampling.LANCZOS);comparison.alpha_composite(im,(round(i*280+140-im.width/2),round(400-435*factor)));d.text((i*280+10,425),label,font=font,fill='#3b3048')
d.line((0,400,1120,400),fill='#b7a5c8');comparison.save(review/'restored-comparison.png')
# Explicitly inspect every remaining whole drawing; show them at unchanged runtime scale.
poses=['blink','think','wave','read','sketch','work','window','sleep','drag','rest','play']
board=Image.new('RGBA',(1400,1500),'#fff6fa');d=ImageDraw.Draw(board)
for i,pose in enumerate(['RESTORED MASTER']+poses+['SWIMWEAR','SWIM 1']):
 p=out/'aishi-idle.webp' if pose=='RESTORED MASTER' else root/'public/companion-room/aishi-swimming-v1'/('aishi-swimwear.png'if pose=='SWIMWEAR'else'swim-1.png')if pose.startswith('SWIM')else root/f'public/companion-room/aishi-template-v2/aishi-{pose}.webp'
 im=Image.open(p).convert('RGBA').resize((250,250),Image.Resampling.LANCZOS);x=i%4*350;y=i//4*375;board.alpha_composite(im,(x+50,y+35));d.text((x+12,y+300),pose,font=font,fill='#3b3048')
board.save(review/'remaining-pose-review.png')
record={'source':str(source),'sourceSha256':digest(source),'installed':asset,'installedSha256':digest(out/'aishi-idle.webp'),'packaging':'One whole-source uniform resize and translation only. No redraw, limb edits or ahoge normalization.','sourceScale':scale,'restoredBounds':bb,'walkHashes':walkHashes,'walkUnchanged':True,'previousAssetsPreserved':True,'remainingPosesRequireReview':poses+['swimwear','swim cycle']}
(review/'restoration.json').write_text(json.dumps(record,indent=2)+'\n');print(json.dumps({'sourceScale':scale,'bounds':bb,'worldHeight':m['standingRestoration']['worldHeight'],'walkHashesUnchanged':True}))

