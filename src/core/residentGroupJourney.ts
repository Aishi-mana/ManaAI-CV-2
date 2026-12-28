import {gatheringParticipants,type CharacterGathering} from './characterGatherings';
import {residentGroupArea,residentGroupPoint} from './residentGroupPlans';
import {stepStaff,type TownWalkActor,type GatheringPresence} from './workforce';
import {returnActivitySpot} from './returnActivitySpot';
import type {TownCharacter} from './townCharacters';
import type {RoomObject} from './companionRoom';
import type {OfficeLayout} from './manaverseStreet';
import {destinationEscorts,isDestinationGroup,requiresGroupAdultSupervision} from './destinationGroupSafety';
import type {GroupGardenWork} from './communityGarden';
export type ResidentGroupJourney={plan:CharacterGathering;actors:Partial<Record<TownCharacter,TownWalkActor>>;origins:Partial<Record<TownCharacter,GatheringPresence>>;gardenWork?:GroupGardenWork;phase:'walking'|'together'|'working'|'returning';elapsed:number;completed:boolean;ending?:boolean;collected?:boolean;collectedChildren?:TownCharacter[];walkStep?:number;walkStepElapsed?:number};
function parkWalkPoint(j:ResidentGroupJourney,id:TownCharacter){const ids=gatheringParticipants(j.plan),index=ids.indexOf(id),lane=index-(ids.length-1)/2,step=Math.min(3,j.walkStep??0),path=[{x:38,y:76},{x:46,y:77},{x:55,y:78},{x:64,y:78}],center=path[step]!;return {x:center.x+lane*2,y:center.y+(index%2?1:-1)};}
export function startResidentGroupJourney(plan:CharacterGathering,people:Partial<Record<TownCharacter,GatheringPresence>>,gardenWork?:GroupGardenWork):ResidentGroupJourney|undefined{
 const ids=gatheringParticipants(plan),localChildPlan=plan.groupActivity==='park'||plan.groupActivity==='park-walk'||plan.groupActivity==='garden'||plan.groupActivity==='garden-work'||plan.groupActivity==='creative'||!!plan.interestInvite&&plan.kind!=='cafe',validGardenWork=plan.groupActivity!=='garden-work'||!!gardenWork&&gardenWork.assignments.length===3&&new Set(gardenWork.assignments.map(a=>a.actor)).size===3&&new Set(gardenWork.assignments.map(a=>a.task.bed)).size===3&&gardenWork.assignments.every(a=>ids.includes(a.actor));if(!plan.groupActivity&&!plan.interestInvite||plan.status!=='going'||ids.length<(plan.interestInvite&&!plan.group?2:3)||ids.length>4||!validGardenWork||!ids.every(id=>people[id]&&!people[id]!.walking&&!people[id]!.blocked)||ids.includes('mira')&&!ids.includes('luna')&&!localChildPlan&&!isDestinationGroup(plan))return;
 if(requiresGroupAdultSupervision(plan)&&!destinationEscorts(ids))return;
 return {plan,...(gardenWork?{gardenWork}:{}),actors:Object.fromEntries(ids.map(id=>[id,{...people[id]!,id,point:{...people[id]!.point},walking:false,facing:1,pose:'idle',status:'Getting ready to meet friends.',elapsed:0,hold:0,session:0}])),origins:Object.fromEntries(ids.map(id=>[id,{...people[id]!,point:{...people[id]!.point}}])),phase:'walking',elapsed:0,completed:false};
}
const at=(a:TownWalkActor,p:GatheringPresence)=>a.area===p.area&&!a.walking&&!a.blocked&&Math.hypot(a.point.x-p.point.x,a.point.y-p.point.y)<.2;
export function returnResidentGroup(j:ResidentGroupJourney):ResidentGroupJourney{return {...j,phase:'returning',elapsed:0,ending:!j.completed,actors:Object.fromEntries(Object.entries(j.actors).map(([id,a])=>[id,{...a!,route:undefined,from:undefined,transfer:undefined,walking:false,elapsed:0}]))};}
export function stepResidentGroup(j:ResidentGroupJourney,dt:number,layout?:OfficeLayout,objects?:readonly RoomObject[]):{journey?:ResidentGroupJourney;finished?:true}{
 if(!Number.isFinite(dt)||dt<=0||dt>2500)return {journey:returnResidentGroup(j)};
 if(requiresGroupAdultSupervision(j.plan))return stepDestinationGroup(j,dt,layout,objects);
 const ids=gatheringParticipants(j.plan),area=residentGroupArea(j.plan),actors={...j.actors},origins={...j.origins};
 if(j.phase==='returning')for(const id of ids){const origin=origins[id]!;origins[id]={...origin,point:returnActivitySpot(actors[id]!,origin,layout,actors[id]!.area==='bedroom'?objects:undefined)};}
 const child=actors.mira,guardian=actors.luna,escort=!!child&&!!guardian;
 if(escort&&!j.collected&&child.area===guardian.area&&!child.walking&&!guardian.walking&&Math.hypot(child.point.x-guardian.point.x,child.point.y-guardian.point.y)<=8)j={...j,collected:true};
 const order:TownCharacter[]=[...ids.filter(id=>id!=='mira'),...(ids.includes('mira')?['mira' as const]:[])];
 for(const id of order){
  const a=actors[id]!,origin=origins[id]!,target=j.phase==='returning'?origin:j.phase==='together'&&j.plan.groupActivity==='park-walk'?{area:'park' as const,point:parkWalkPoint(j,id),walking:false}:{area,point:residentGroupPoint(j.plan,id,j.gardenWork),walking:false};let destination=target;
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
  actors[id]=stepStaff(a,{area:destination.area,point:destination.point,pose:j.phase==='working'?'think':j.phase==='together'?(j.plan.interestInvite&&j.plan.kind==='read'||j.plan.groupActivity==='park'&&j.plan.kind==='read'?'read':j.plan.groupActivity==='garden'?'idle':j.plan.kind==='sketch'?'sketch':'idle'):'idle',busy:false,status:j.phase==='returning'?'Returning after time with friends.':j.phase==='working'?'Working on one garden bed task.':j.phase==='together'?j.plan.title:'Walking to meet friends.'},Math.min(250,dt),layout,a.area==='bedroom'?objects:undefined).actor;
 }
 const arrived=ids.every(id=>at(actors[id]!,j.phase==='returning'?origins[id]!:j.phase==='together'&&j.plan.groupActivity==='park-walk'?{area:'park',point:parkWalkPoint(j,id),walking:false}:{area,point:residentGroupPoint(j.plan,id,j.gardenWork),walking:false}));
 if(j.phase==='returning')return arrived?{}:{journey:{...j,actors,origins}};
 if(!arrived)return {journey:{...j,actors,origins,elapsed:j.phase==='together'&&j.plan.groupActivity==='park-walk'?j.elapsed+Math.min(250,dt):0}};
 if(j.phase==='walking')return {journey:{...j,actors,origins,phase:j.plan.groupActivity==='garden-work'?'working':'together',elapsed:0}};
 if(j.phase==='working'){const elapsed=j.elapsed+Math.min(250,dt);return elapsed>=15_000?{journey:{...j,actors,origins,phase:'returning',completed:true,elapsed:0},finished:true}:{journey:{...j,actors,origins,elapsed}};}
 if(j.plan.groupActivity==='park-walk'){
  const delta=Math.min(250,dt),elapsed=j.elapsed+delta,walkStep=j.walkStep??0,walkStepElapsed=(j.walkStepElapsed??0)+delta;
  if(walkStepElapsed>=12_000&&walkStep<3)return {journey:{...j,actors,origins,elapsed,walkStep:walkStep+1,walkStepElapsed:0}};
  if(walkStep===3&&elapsed>=48_000)return {journey:{...j,actors,origins,phase:'returning',completed:true,elapsed:0},finished:true};
  return {journey:{...j,actors,origins,elapsed,walkStep,walkStepElapsed}};
 }
 const elapsed=j.elapsed+Math.min(250,dt);if(elapsed>=(j.plan.groupActivity==='creative'?90000:60000))return {journey:{...j,actors,origins,phase:'returning',completed:true,elapsed:0},finished:true};
 return {journey:{...j,actors,origins,elapsed}};
}

/** Children have their own walkers; adults collect, wait at crossings and return them. */
function stepDestinationGroup(j:ResidentGroupJourney,dt:number,layout?:OfficeLayout,objects?:readonly RoomObject[]):{journey?:ResidentGroupJourney;finished?:true}{
 const ids=gatheringParticipants(j.plan),escorts=destinationEscorts(ids);
 if(!escorts)return {journey:returnResidentGroup(j)};
 const area=residentGroupArea(j.plan),actors={...j.actors},origins={...j.origins},collected=new Set(j.collectedChildren??[]);
 if(j.phase==='returning')for(const id of ids){const origin=origins[id]!;origins[id]={...origin,point:returnActivitySpot(actors[id]!,origin,layout,actors[id]!.area==='bedroom'?objects:undefined)};}
 const close=(a:TownWalkActor,b:TownWalkActor)=>a.area===b.area&&Math.hypot(a.point.x-b.point.x,a.point.y-b.point.y)<=10;
 for(const child of ids.filter(id=>escorts[id])){const a=actors[child]!,adult=actors[escorts[child]!]!;if(!a.walking&&!adult.walking&&close(a,adult))collected.add(child);}
 const order=[...ids.filter(id=>!escorts[id]),...ids.filter(id=>escorts[id])];
 for(const id of order){
  const a=actors[id]!,origin=origins[id]!,target=j.phase==='returning'?origin:{area,point:residentGroupPoint(j.plan,id),walking:false};let destination:GatheringPresence=target;
  const children=ids.filter(child=>escorts[child]===id),guardian=escorts[id];
  if(children.length){
   if(j.phase==='returning'){
    const pending=children.filter(child=>!at(actors[child]!,origins[child]!));
    if(pending.length)destination=pending.some(child=>!close(a,actors[child]!))?{...a,walking:false}:origins[pending[0]]!;
   }else{
    const waiting=children.find(child=>collected.has(child)&&!close(a,actors[child]!)),collect=children.find(child=>!collected.has(child));
    if(waiting)destination={...a,walking:false};else if(collect)destination={...actors[collect]!,walking:false};
   }
  }
  if(guardian){const adult=actors[guardian]!;
   if(j.phase==='returning')destination=at(a,origin)||adult.area===origin.area&&!adult.walking?origin:{...adult,walking:false};
   else destination=!collected.has(id)?{...a,walking:false}:adult.area===area&&!adult.walking?target:{...adult,walking:false};
  }
  actors[id]=stepStaff(a,{area:destination.area,point:destination.point,pose:j.phase==='together'?(j.plan.groupActivity==='beach-care'?'work':j.plan.kind==='sketch'?'sketch':'read'):'idle',busy:false,status:j.phase==='returning'?'Returning with the outing group.':j.phase==='together'?j.plan.title:children.length?'Accompanying the children on our outing.':guardian?'Walking with my accompanying adult.':'On my way to the group outing.'},Math.min(250,dt),layout,a.area==='bedroom'?objects:undefined).actor;
 }
 const next={...j,actors,origins,collectedChildren:[...collected]},arrived=ids.every(id=>at(actors[id]!,j.phase==='returning'?origins[id]!:{area,point:residentGroupPoint(j.plan,id),walking:false}));
 if(j.phase==='returning')return arrived?{}:{journey:next};
 if(!arrived)return {journey:{...next,elapsed:0}};
 if(j.phase==='walking')return {journey:{...next,phase:'together',elapsed:0}};
  const elapsed=j.elapsed+Math.min(250,dt),duration=j.plan.groupActivity==='creative'?90000:60000;return elapsed>=duration?{journey:{...next,phase:'returning',completed:true,elapsed:0},finished:true}:{journey:{...next,elapsed}};
}
