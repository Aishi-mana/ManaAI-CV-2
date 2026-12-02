import {residentArtRoot,residentProfiles,newWorkforceIds,type AllResidentId,type MobileResidentId,mobileResidentIds} from './residentProfiles';

/** One asset policy for ordinary routines, visits, lessons and furniture use. */
export function residentActivityArt(id:AllResidentId,pose:string,walking=false,frame=0){
 const p=residentProfiles[id];
 if(!(mobileResidentIds as readonly string[]).includes(id)){
  if(walking)return frame%2?p.step:p.avatar;
  const actions=id==='luna'?{sketch:'sketch',write:'write',read:'write',window:'window',sleep:'sleep'}:{read:'read',bottle:'bottle',think:'think',sketch:'think',sleep:'sleep'};
  const action=actions[pose as keyof typeof actions];
  return action?`./companion-room/${id}-${action}.webp`:p.avatar;
 }
 const action=walking?`walk-${frame%2+1}`:pose==='sleep'?'sleep':pose==='read'||pose==='write'?'read':pose==='sketch'?(id==='mira'?'sketch':'think'):pose==='play'&&id==='mira'?'wave':pose==='think'?'think':pose==='blink'?'blink':'idle';
 return `${residentArtRoot(id as MobileResidentId)}/${id}-${action}.${(newWorkforceIds as readonly string[]).includes(id)?'png':'webp'}`;
}
