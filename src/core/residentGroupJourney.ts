import {gatheringParticipants,type CharacterGathering} from './characterGatherings';
import {residentGroupArea,residentGroupPoint} from './residentGroupPlans';
import {stepStaff,type TownWalkActor,type GatheringPresence} from './workforce';
import {returnActivitySpot} from './returnActivitySpot';
import type {TownCharacter} from './townCharacters';
import type {RoomObject} from './companionRoom';
import type {OfficeLayout} from './manaverseStreet';
export type ResidentGroupJourney={plan:CharacterGathering;actors:Partial<Record<TownCharacter,TownWalkActor>>;origins:Partial<Record<TownCharacter,GatheringPresence>>;phase:'walking'|'together'|'returning';elapsed:number;completed:boolean;ending?:boolean;collected?:boolean};
export function startResidentGroupJourney(plan:CharacterGathering,people:Partial<Record<TownCharacter,GatheringPresence>>):ResidentGroupJourney|undefined{
 const ids=gatheringParticipants(plan);if(!plan.groupActivity&&!plan.interestInvite||plan.status!=='going'||ids.length<(plan.interestInvite&&!plan.group?2:3)||ids.length>4||!ids.every(id=>people[id]&&!people[id]!.walking&&!people[id]!.blocked)||ids.includes('mira')&&!ids.includes('luna'))return;
 return {plan,actors:Object.fromEntries(ids.map(id=>[id,{...people[id]!,id,point:{...people[id]!.point},walking:false,facing:1,pose:'idle',status:'Getting ready to meet friends.',elapsed:0,hold:0,session:0}])),origins:Object.fromEntries(ids.map(id=>[id,{...people[id]!,point:{...people[id]!.point}}])),phase:'walking',elapsed:0,completed:false};
}
const at=(a:TownWalkActor,p:GatheringPresence)=>a.area===p.area&&!a.walking&&!a.blocked&&Math.hypot(a.point.x-p.point.x,a.point.y-p.point.y)<.2;
export function returnResidentGroup(j:ResidentGroupJourney):ResidentGroupJourney{return {...j,phase:'returning',elapsed:0,ending:!j.completed,actors:Object.fromEntries(Object.entries(j.actors).map(([id,a])=>[id,{...a!,route:undefined,from:undefined,transfer:undefined,walking:false,elapsed:0}]))};}
export function stepResidentGroup(j:ResidentGroupJourney,dt:number,layout?:OfficeLayout,objects?:readonly RoomObject[]):{journey?:ResidentGroupJourney;finished?:true}{
 if(!Number.isFinite(dt)||dt<=0||dt>2500)return {journey:returnResidentGroup(j)};
 const ids=gatheringParticipants(j.plan),area=residentGroupArea(j.plan),actors={...j.actors},origins={...j.origins};
 if(j.phase==='returning')for(const id of ids){const origin=origins[id]!;origins[id]={...origin,point:returnActivitySpot(actors[id]!,origin,layout,actors[id]!.area==='bedroom'?objects:undefined)};}
 const child=actors.mira,guardian=actors.luna,escort=!!child&&!!guardian;
 if(escort&&!j.collected&&child.area===guardian.area&&!child.walking&&!guardian.walking&&Math.hypot(child.point.x-guardian.point.x,child.point.y-guardian.point.y)<=8)j={...j,collected:true};
 const order:TownCharacter[]=[...ids.filter(id=>id!=='mira'),...(ids.includes('mira')?['mira' as const]:[])];
 for(const id of order){
  const a=actors[id]!,origin=origins[id]!,target=j.phase==='returning'?origin:{area,point:residentGroupPoint(j.plan,id),walking:false};let destination=target;
  if(escort&&id==='luna'){
   if(j.phase==='returning'&&!at(actors.mira!,origins.mira!))destination=a.area!==actors.mira!.area||Math.hypot(a.point.x-actors.mira!.point.x,a.point.y-actors.mira!.point.y)>10?{...a,walking:false}:origins.mira!;
   else if(!j.collected&&j.phase!=='returning')destination={...actors.mira!,walking:false};
   else if(j.phase!=='returning'&&(a.area!==actors.mira!.area||Math.hypot(a.point.x-actors.mira!.point.x,a.point.y-actors.mira!.point.y)>10))destination={...a,walking:false};
  }
  if(escort&&id==='mira'){
   const parent=actors.luna!;
   if(!j.collected)destination={...a,walking:false};
   else if(j.phase==='returning')destination=at(a,origin)||parent.area===origin.area&&!parent.walking?origin:{...parent,walking:false};
   else destination=parent.area===area&&!parent.walking?target:{...parent,walking:false};
  }
  actors[id]=stepStaff(a,{area:destination.area,point:destination.point,pose:j.phase==='together'?(j.plan.interestInvite&&j.plan.kind==='read'?'read':j.plan.groupActivity==='park'?'idle':j.plan.kind==='sketch'?'sketch':'idle'):'idle',busy:false,status:j.phase==='returning'?'Returning after time with friends.':j.phase==='together'?j.plan.title:'Walking to meet friends.'},Math.min(250,dt),layout,a.area==='bedroom'?objects:undefined).actor;
 }
 const arrived=ids.every(id=>at(actors[id]!,j.phase==='returning'?origins[id]!:{area,point:residentGroupPoint(j.plan,id),walking:false}));
 if(j.phase==='returning')return arrived?{}:{journey:{...j,actors,origins}};
 if(!arrived)return {journey:{...j,actors,origins,elapsed:0}};
 if(j.phase==='walking')return {journey:{...j,actors,origins,phase:'together',elapsed:0}};
 const elapsed=j.elapsed+Math.min(250,dt);if(elapsed>=(j.plan.groupActivity==='creative'?90000:60000))return {journey:{...j,actors,origins,phase:'returning',completed:true,elapsed:0},finished:true};
 return {journey:{...j,actors,origins,elapsed}};
}
