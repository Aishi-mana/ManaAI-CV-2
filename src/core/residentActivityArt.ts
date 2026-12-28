import {residentSpriteArt,residentRestArt,residentProfiles,newWorkforceIds,type AllResidentId,type MobileResidentId,mobileResidentIds} from './residentProfiles';
import {chibiActionArt,chibiWalkArt} from './spriteTemplate';

/** One asset policy for ordinary routines, visits, lessons and furniture use. */
export function residentActivityArt(id:AllResidentId,pose:string,walking=false,frame=0){
 const p=residentProfiles[id];
 const sharedWalk=walking&&chibiWalkArt(id);if(sharedWalk)return sharedWalk[frame%sharedWalk.length];
 const sharedAction=!walking&&chibiActionArt(id,pose);if(sharedAction)return sharedAction;
 if(!walking&&pose==='rest')return residentRestArt(id);
 if(!(mobileResidentIds as readonly string[]).includes(id)){
  if(walking)return frame%2?p.step:p.avatar;
  const actions=id==='luna'?{sketch:'sketch',write:'write',read:'write',window:'window',sleep:'sleep'}:{read:'read',bottle:'bottle',think:'think',sketch:'think',sleep:'sleep'};
  const action=actions[pose as keyof typeof actions];
  return action?`./companion-room/${id}-${action}.webp`:p.avatar;
 }
 const frames=id==='office-coffee'?8:(newWorkforceIds as readonly string[]).includes(id)?4:2;
 const action=walking?`walk-${frame%frames+1}`:pose==='sleep'?'sleep':pose==='read'||pose==='write'?'read':pose==='sketch'?(id==='mira'?'sketch':'think'):pose==='play'&&id==='mira'?'wave':pose==='think'?'think':pose==='blink'?'blink':'idle';
 return residentSpriteArt(id as MobileResidentId,action);
}
