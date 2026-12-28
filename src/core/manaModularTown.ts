import {resolveCharacterAppearance,type EquippedAppearance} from './characterAppearance';
import {sampleCharacterAnimation,type CharacterProject,type CharacterAnimation} from './characterBuilder';
import {sampleModularPose,type ModularCharacter,type CharacterLayer} from './modularCharacter';
import reading from './manaReadingAnimation.json';
import sleeping from './manaSleepAnimation.json';
import waving from './manaWaveAnimation.json';
import thinking from './manaThinkAnimation.json';
import watering from './manaWaterAnimation.json';
import sketching from './manaSketchAnimation.json';
import working from './manaWorkAnimation.json';
import resting from './manaRestAnimation.json';
import gazing from './manaWindowAnimation.json';
import playing from './manaPlayAnimation.json';
import dragging from './manaDragAnimation.json';
import napping from './manaNapAnimation.json';

/** Read-only composition: no fitted layers, keys, timing or wardrobe selections are changed. */
export function manaModularTownLook(project:CharacterProject,look:EquippedAppearance){
 let matches=project.appearanceMatches??{};
 // The first fitted X clip predates item linking; reuse its fitted default-hair set.
 if(!matches.accessory?.items.cross_hairclip){
  const preferred=matches.hair?.items.default;
  const source=project.character.outfits.find(o=>o.id===preferred&&o.layers.some(l=>l.slot==='hairClip'))??project.character.outfits.find(o=>o.id==='mana-layered-cardigan-v1'&&o.layers.some(l=>l.slot==='hairClip'));
  if(source)matches={...matches,accessory:{...matches.accessory,items:{...matches.accessory?.items,cross_hairclip:source.id},itemSlots:{...matches.accessory?.itemSlots,cross_hairclip:['hairClip']}}};
 }
 const result=resolveCharacterAppearance(project.character,matches,look);
 const layers=result.character.identity;
 // An incomplete link must never expose the underlayer-only builder base in town.
 if(!layers.some(l=>l.image&&['dress','top'].includes(l.slot))||!layers.some(l=>l.image&&l.slot==='frontHair'))return undefined;
 return {...result,character:{...result.character,identity:layers.map(l=>l.slot==='head'&&!l.blinkImage?{...l,blinkImage:sleeping.face}:l)}};
}
export function manaTownAction(project:CharacterProject,action:string):{clip?:CharacterAnimation;static?:boolean;builtin?:'read'|'sleep'|'wave'|'think'|'water'|'sketch'|'work'|'rest'|'window'|'play'|'drag'|'nap';frameMs?:number}|undefined{
 if(action==='idle'||action==='blink')return {static:true};
 const clip=project.animations.find(c=>c.townAction===action)??project.animations.find(c=>c.id===action);
 if(action==='walk')return clip?.base==='walk'?{clip}:undefined;
 // An action gets its own saved keys; a renamed empty idle clip is not an animation.
 if(clip&&clip.base==='idle'&&Object.keys(clip.keys).length)return {clip};
 return action==='read'?{builtin:'read',frameMs:reading.frameMs}:action==='sleep'?{builtin:'sleep',frameMs:sleeping.frameMs}:action==='wave'?{builtin:'wave',frameMs:waving.frameMs}:action==='think'?{builtin:'think',frameMs:thinking.frameMs}:action==='water'?{builtin:'water',frameMs:watering.frameMs}:action==='sketch'?{builtin:'sketch',frameMs:sketching.frameMs}:action==='work'?{builtin:'work',frameMs:working.frameMs}:action==='rest'?{builtin:'rest',frameMs:resting.frameMs}:action==='window'?{builtin:'window',frameMs:gazing.frameMs}:action==='play'?{builtin:'play',frameMs:playing.frameMs}:action==='drag'?{builtin:'drag',frameMs:dragging.frameMs}:action==='nap'?{builtin:'nap',frameMs:napping.frameMs}:undefined;
}
/** Approved action-only layering. Saved part pictures and attachments are reused untouched. */
export function manaTownActionCharacter(character:ModularCharacter,action:string,frame=0):ModularCharacter{
 if(action==='nap')return {...character,identity:character.identity.map(l=>l.slot==='nearArm'?{...l,order:napping.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:napping.nearSleeveOrder}:l)};
 if(action==='play'){
  const identity=character.identity.filter(l=>l.slot!=='heldProp').map(l=>l.slot==='nearArm'?{...l,order:playing.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:playing.nearSleeveOrder}:l);
  return {...character,identity:[...identity,{slot:'heldProp',...playing.console} as CharacterLayer]};
 }
 if(action==='rest')return {...character,identity:character.identity.map(l=>l.slot==='nearArm'?{...l,order:resting.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:resting.nearSleeveOrder}:l)};
 if(action==='work'){
  const identity=character.identity.filter(l=>l.slot!=='heldProp').map(l=>l.slot==='nearArm'?{...l,order:working.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:working.nearSleeveOrder}:l);
  return {...character,identity:[...identity,{slot:'heldProp',...working.laptop} as CharacterLayer]};
 }
 if(action==='sketch'){
  const stroke=Math.sin(frame/sketching.frames*Math.PI*2*2)*sketching.strokeDegrees;
  const identity=character.identity.filter(l=>l.slot!=='heldProp'&&l.slot!=='sketchPencil').map(l=>l.slot==='nearArm'?{...l,order:sketching.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:sketching.nearSleeveOrder}:l);
  identity.push({slot:'heldProp',...sketching.book} as CharacterLayer);
  const a=-stroke*Math.PI/180,dx=60*Math.cos(a)-28*Math.sin(a)-60,dy=60*Math.sin(a)+28*Math.cos(a)-28;
  identity.push({slot:'sketchPencil',image:'data:image/svg+xml,'+encodeURIComponent(sketching.pencilSvg),order:14.05,attachment:{bone:'root',x:249+dx,y:290+dy,width:36,height:54}});
  return {...character,identity};
 }
 if(action==='water'){
  const sway=Math.sin(frame/watering.frames*Math.PI*2);
  const identity=character.identity.filter(l=>l.slot!=='heldProp'&&l.slot!=='waterStream').map(l=>l.slot==='nearArm'?{...l,order:watering.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:watering.nearSleeveOrder}:l);
  identity.push({slot:'heldProp',...watering.can,attachment:{...watering.can.attachment,angle:watering.can.attachment.angle+sway*watering.armSway}} as CharacterLayer);
  const drops=Array.from({length:4},(_,i)=>{const y=(frame*3+i*13)%52;return `<ellipse cx="${8+y*.19}" cy="${y+3}" rx="1.2" ry="2.3" fill="#70bde6" opacity="${1-y/65}"/>`}).join('');
  identity.push({slot:'waterStream',image:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="60">${drops}</svg>`),order:14.2,attachment:{bone:'root',x:290,y:358,width:30,height:60}});
  return {...character,identity};
 }
 if(action==='think')return {...character,identity:character.identity.map(l=>l.slot==='nearArm'?{...l,order:thinking.nearArmOrder}:l.slot==='nearSleeve'?{...l,order:thinking.nearSleeveOrder}:l)};
 if(action==='wave')return {...character,identity:character.identity.map(l=>l.slot==='nearArm'?{...l,image:waving.armImage}:l)};
 if(action==='sleep')return {...character,identity:character.identity.map(l=>l.slot==='head'?{...l,image:l.blinkImage??sleeping.face,blinkImage:undefined}:l)};
 if(action!=='read')return character;
 const identity=character.identity.filter(l=>l.slot!=='heldProp').map(layer=>layer.slot==='nearArm'?{...layer,order:reading.nearArmOrder}:layer.slot==='nearSleeve'?{...layer,order:reading.nearSleeveOrder}:layer);
 return {...character,identity:[...identity,{slot:'heldProp',...reading.book} as CharacterLayer]};
}
export function manaTownActionTransform(project:CharacterProject,action:string,frame=0){
 const selected=manaTownAction(project,action);
 if(selected?.builtin==='nap')return napping.transform;
 if(selected?.builtin==='drag'){const sway=Math.sin(frame/dragging.frames*Math.PI*2);return `translate(0 ${dragging.lift+sway*dragging.liftSway}) rotate(${sway*dragging.bodySway} ${dragging.pivotX} ${dragging.pivotY})`;}
 return selected?.builtin==='sleep'?sleeping.transform:undefined;
}
export function manaTownActionBlink(project:CharacterProject,action:string,frame:number,blink=false){return blink||manaTownAction(project,action)?.builtin==='wave'&&frame===waving.blinkFrame||manaTownAction(project,action)?.builtin==='think'&&frame===thinking.blinkFrame||manaTownAction(project,action)?.builtin==='water'&&frame===watering.blinkFrame||manaTownAction(project,action)?.builtin==='sketch'&&frame===sketching.blinkFrame||manaTownAction(project,action)?.builtin==='work'&&frame===working.blinkFrame||manaTownAction(project,action)?.builtin==='rest'&&resting.blinkFrames.includes(frame)||manaTownAction(project,action)?.builtin==='window'&&frame===gazing.blinkFrame||manaTownAction(project,action)?.builtin==='play'&&frame===playing.blinkFrame||manaTownAction(project,action)?.builtin==='drag'&&frame===dragging.blinkFrame||manaTownAction(project,action)?.builtin==='nap';}
export function manaTownActionPose(project:CharacterProject,action:string,frame:number){
 const selected=manaTownAction(project,action);
 if(selected?.clip)return sampleCharacterAnimation(project.character,selected.clip,frame);
 const pose=sampleModularPose(project.character,false);
 if(selected?.builtin==='read'){
  const sway=Math.sin(frame/reading.frames*Math.PI*2);
  pose.nearArm={...pose.nearArm,angle:pose.nearArm.angle+reading.nearArmAngle+sway*reading.armSway};
  pose.farArm={...pose.farArm,angle:pose.farArm.angle+reading.farArmAngle+sway*reading.armSway};
  pose.head={...pose.head,angle:pose.head.angle+reading.headAngle+sway*reading.headSway};
 }
 if(selected?.builtin==='sleep'){
  const breath=Math.sin(frame/sleeping.frames*Math.PI*2);
  pose.root.y-=breath*sleeping.rootBreath;
  pose.head.angle+=sleeping.headAngle+breath*sleeping.headSway;
  pose.nearArm.angle+=sleeping.nearArmAngle+breath*sleeping.nearArmSway;
  pose.farArm.angle+=sleeping.farArmAngle+breath*sleeping.farArmSway;
 }
 if(selected?.builtin==='wave')pose.nearArm.angle+=waving.nearArmAngle+Math.sin(frame/waving.frames*Math.PI*2)*waving.swayDegrees;
 if(selected?.builtin==='think'){
  const sway=Math.sin(frame/thinking.frames*Math.PI*2);
  pose.nearArm.angle-=thinking.armAngle+sway*thinking.armSway;
  pose.head.angle+=thinking.headAngle+sway*thinking.headSway;
 }
 if(selected?.builtin==='water'){
  const sway=Math.sin(frame/watering.frames*Math.PI*2);
  pose.nearArm.angle-=watering.armAngle+sway*watering.armSway;
  pose.head.angle+=watering.headAngle+sway*watering.headSway;
 }
 if(selected?.builtin==='sketch'){
  const phase=frame/sketching.frames*Math.PI*2,stroke=Math.sin(phase*2)*sketching.strokeDegrees;
  pose.nearArm.angle-=sketching.armAngle+stroke;
  pose.head.angle+=sketching.headAngle+Math.sin(phase)*sketching.headSway;
 }
 if(selected?.builtin==='work'){
  const phase=frame/working.frames*Math.PI*2,tap=Math.sin(phase*2);
  pose.nearArm.angle-=working.armAngle+tap*working.tapDegrees;
  pose.head.angle+=working.headAngle+Math.sin(phase)*working.headSway;
 }
 if(selected?.builtin==='rest'){
  const breath=Math.sin(frame/resting.frames*Math.PI*2);
  pose.head.angle+=resting.headAngle+breath*resting.headSway;
  pose.nearArm.angle-=resting.nearArmAngle+breath*resting.nearArmSway;
  pose.farArm.angle-=breath*resting.farArmSway;
  pose.nearLeg.angle-=resting.legAngle;pose.farLeg.angle-=resting.legAngle;
 }
 if(selected?.builtin==='window'){
  const breath=Math.sin(frame/gazing.frames*Math.PI*2);
  pose.head.angle-=gazing.headAngle+breath*gazing.headSway;
  pose.nearArm.angle-=gazing.nearArmAngle+breath*gazing.nearArmSway;
  pose.farArm.angle+=gazing.farArmAngle;
 }
 if(selected?.builtin==='play'){
  const phase=frame/playing.frames*Math.PI*2,tap=Math.sin(phase*2);
  pose.nearArm.angle-=playing.armAngle+tap*playing.tapDegrees;
  pose.head.angle+=playing.headAngle+Math.sin(phase)*playing.headSway;
 }
 if(selected?.builtin==='drag'){
  const sway=Math.sin(frame/dragging.frames*Math.PI*2);
  pose.nearArm.angle+=dragging.nearArmAngle+sway*dragging.armSway;
  pose.farArm.angle-=dragging.farArmAngle-sway*dragging.armSway;
  pose.nearLeg.angle+=dragging.nearLegAngle+sway*dragging.legSway;
  pose.farLeg.angle-=dragging.farLegAngle-sway*dragging.legSway;
 }
 if(selected?.builtin==='nap'){
  const breath=Math.sin(frame/napping.frames*Math.PI*2);
  pose.head.angle+=napping.headAngle+breath*napping.headSway;
  pose.nearArm.angle-=napping.nearArmAngle+breath*napping.nearArmSway;
  pose.farArm.angle-=breath*napping.farArmSway;
  pose.nearLeg.angle-=napping.legAngle;pose.farLeg.angle-=napping.legAngle;
 }
 return pose;
}
