"""Crop generated cutouts and record attachments. No semantic drawing or background removal."""
from pathlib import Path
import json,shutil
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent;WORK=ROOT/'work/town-events/luna-template-review';OUT=ROOT/'public/companion-room/modular-v1/luna'
job=json.loads((WORK/'modular-cutout-job.json').read_text());source=Image.open(job['output']).convert('RGBA')
names=['head','beret','body','near-arm','far-arm','near-leg','far-leg','dress','cardigan','near-sleeve','far-sleeve','near-boot','far-boot','blink','guide']
OUT.mkdir(parents=True,exist_ok=True);sizes={}
def cut(im):
 b=im.getchannel('A').point(lambda a:255 if a>=64 else 0).getbbox();assert b,'Empty cutout'
 b=(max(0,b[0]-3),max(0,b[1]-3),min(im.width,b[2]+3),min(im.height,b[3]+3));return im.crop(b)
for i,name in enumerate(names):
 im=source.crop((round(i%4*source.width/4),round(i//4*source.height/4),round((i%4+1)*source.width/4),round((i//4+1)*source.height/4)))
 if name=='cardigan' and (WORK/'cardigan-cutout-job.json').exists():
  im=Image.open(json.loads((WORK/'cardigan-cutout-job.json').read_text())['output']).convert('RGBA')
 im=cut(im);im.save(OUT/f'{name}.webp',lossless=True,exact=True);sizes[name]=im.size
def image(name):return f'./companion-room/modular-v1/luna/{name}.webp'
def layer(slot,name,bone,x,y,height,order,**extra):
 w,h=sizes[name];return {'slot':slot,'image':image(name),'attachment':{'bone':bone,'x':x,'y':y,'width':round(height*w/h,4),'height':height},'order':order,**extra}
identity=[layer('body','body','root',186,185,144,3),layer('head','head','head',-82,-73,153,9,blinkImage=image('blink')),
 layer('farArm','far-arm','farArm',-11,-2,118,0),layer('nearArm','near-arm','nearArm',-34,-2,118,7),
 layer('farLeg','far-leg','farLeg',-14,0,109,1),layer('nearLeg','near-leg','nearLeg',-14,0,109,2)]
clothes=[layer('dress','dress','root',169,192,145,4),layer('top','cardigan','root',168,192,133,5),
 layer('farSleeve','far-sleeve','farArm',-12,-2,92,1),layer('nearSleeve','near-sleeve','nearArm',-35,-2,92,8),
 layer('farShoe','far-boot','farLeg',-19,47,62,2),layer('nearShoe','near-boot','nearLeg',-19,47,62,3),
 layer('headwear','beret','head',-84,-105,112,10)]
order=['farArm','farSleeve','farLeg','farShoe','nearLeg','nearShoe','body','dress','top','nearArm','nearSleeve','head','headwear']
for item in identity+clothes:item['order']=order.index(item['slot'])
rig={'id':'luna','name':'Luna','version':1,'release':'review','canvas':443,'floor':435,'standingHeight':420,
 'bones':{'root':{'x':0,'y':0},'head':{'x':221.5,'y':120},'nearArm':{'x':185,'y':207},'farArm':{'x':260,'y':207},'nearLeg':{'x':202,'y':326},'farLeg':{'x':240,'y':326}},
 'identity':identity,'outfits':[{'id':'usual','name':'Usual outfit','layers':clothes},{'id':'dress-only','name':'Without cardigan','layers':[l for l in clothes if l['slot'] not in ['top','nearSleeve','farSleeve']]}],
 'defaultOutfit':'usual','supportedPoses':['idle','blink','walk']}
(ROOT/'src/core/lunaModularCharacter.json').write_text(json.dumps(rig,indent=2)+'\n')
(WORK/'modular-part-sizes.json').write_text(json.dumps(sizes,indent=2)+'\n')
print(f'{len(sizes)} independent Luna cutouts packaged for review.')

