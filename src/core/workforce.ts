import {townCharacterIds,townCharacterName,type TownCharacter} from './townCharacters';
import {workforceIds,residentProfiles,type WorkforceId} from './residentProfiles';
import {journalClock} from './clock';
import {manaversePassage} from './manaversePassage';
import {hangoutNextDoor} from './aishiHangouts';
import {manaverseWalkRoute} from './manaverseNavigation';
import {sceneTravelMs,travelPoint} from './manaverseMovement';
import {officeWorkApproach} from './officeWalk';
import type {ManaverseArea} from '../components/ManaverseMap';
import type {OfficeLayout,StreetPoint} from './manaverseStreet';
export const isWorkforce=(id:string):id is WorkforceId=>(workforceIds as readonly string[]).includes(id);
export type StaffPlan={area:ManaverseArea;point:StreetPoint;pose:string;status:string;busy:boolean};
export type StaffActor={id:WorkforceId;area:ManaverseArea;point:StreetPoint;facing:number;walking:boolean;pose:string;status:string;route?:StreetPoint[];transfer?:ManaverseArea;elapsed:number;from?:StreetPoint;hold:number;session:number;planKey?:string;blocked?:boolean;companion?:TownCharacter};
// Office geometry changes only when its saved layout changes. Avoid a path search
// for every actor on every animation tick.
const officeSpots=new WeakMap<OfficeLayout,StreetPoint[]>();
let defaultOfficeSpots:StreetPoint[]|undefined;
function workforceOfficeSpots(layout?:OfficeLayout){
 const cached=layout?officeSpots.get(layout):defaultOfficeSpots;if(cached)return cached;
 const from={x:55,y:83},approach=officeWorkApproach(from,layout)??from;
 const spots=workforceIds.map((_,index)=>{
  const desired={x:approach.x+(index%2)*8,y:approach.y+(index>=2?14:0)-(index%2)*5.6};
  return manaverseWalkRoute('office',from,desired,undefined,layout).length?desired:approach;
 });
 if(layout)officeSpots.set(layout,spots);else defaultOfficeSpots=spots;return spots;
}
export function workforcePlan(id:WorkforceId,now:Date,timeZone:string,shelter=false,layout?:OfficeLayout,session=0):StaffPlan{
 const p=residentProfiles[id],clock=journalClock(now,timeZone),hour=Number(clock.time.slice(0,2)),index=workforceIds.indexOf(id);
 const home=p.home;
 if(hour>=22||hour<6)return {area:home,point:{x:65,y:54},pose:'sleep',status:`${p.name} is asleep in bed.`,busy:true};
 const weekday=new Intl.DateTimeFormat('en-US',{timeZone,weekday:'short'}).format(now),workday=!['Sat','Sun'].includes(weekday);
 if(workday&&hour>=8&&hour<17&&hour!==12){
  if(id==='orion'&&hour>=14)return {area:'workshop',point:{x:47,y:69},pose:'think',status:'Orion is working on a small gadget at the Workshop.',busy:true};
  return {area:'office',point:workforceOfficeSpots(layout)[index],pose:id==='atlas'?'read':'think',status:`${p.name} is ${id==='orion'?'implementing a small feature':id==='atlas'?'reviewing a design':id==='iris'?'writing documentation':'reviewing a visual design'} at the office.`,busy:true};
 }
 if(!shelter&&hour===12)return {area:'cafe',point:{x:41+index*7,y:75},pose:'idle',status:`${p.name} is taking a café break.`,busy:false};
 if(!shelter&&hour>=17&&hour<19)return {area:'park',point:{x:30+index*12,y:78},pose:id==='nova'?'sketch':id==='orion'?'think':'read',status:`${p.name} is taking a quiet park break.`,busy:false};
 const activity=p.activities[session%p.activities.length];
 return {area:home,point:activity.position,pose:activity.pose,status:activity.status,busy:false};
}
export function initialStaff(id:WorkforceId,now:Date,timeZone:string):StaffActor{
 const plan=workforcePlan(id,now,timeZone),home=residentProfiles[id].home;
 // Restoring a routine starts at its shared entrance, then walks to the activity.
 const parent=plan.area===home?'residential-lane':plan.area==='office'||plan.area==='workshop'||plan.area==='cafe'?'district':'street';
 const point=plan.pose==='sleep'?plan.point:manaversePassage(parent,plan.area)?.entry??{x:50,y:80};
 return {id,area:plan.area,point,facing:1,walking:false,pose:plan.pose==='sleep'?'sleep':'idle',status:plan.pose==='sleep'?plan.status:`${residentProfiles[id].name} is arriving.`,elapsed:0,hold:0,session:0};
}
export function stepStaff(actor:StaffActor,plan:StaffPlan,dt:number,layout?:OfficeLayout):{actor:StaffActor;completed?:string}{
 let a={...actor,point:{...actor.point}};
 if(a.route?.length&&a.from){
  const to=a.route[0],duration=sceneTravelMs(a.area,a.from,to);a.elapsed+=dt;
  a.point=travelPoint(a.from,to,a.elapsed,duration);if(to.x!==a.from.x)a.facing=to.x<a.from.x?-1:1;
  if(a.elapsed>=duration){a.point=to;a.route=a.route.slice(1);a.from=to;a.elapsed=0;}
  if(a.route.length)return {actor:a};
  a.walking=false;a.route=undefined;a.from=undefined;
  if(a.transfer){const passage=manaversePassage(a.area,a.transfer);if(passage){a.point={...passage.entry};a.area=a.transfer;}a.transfer=undefined;}
 }
 const key=JSON.stringify([plan.area,plan.point,plan.pose]);
 if(a.area!==plan.area){
  const next=hangoutNextDoor(a.area,plan.area),door=next&&manaversePassage(a.area,next);
  if(!door)return {actor:{...a,blocked:true,status:'Waiting for a clear route.'}};
  const route=manaverseWalkRoute(a.area,a.point,door.exit,undefined,layout);
  if(!route.length)return {actor:{...a,blocked:true,status:'Waiting for a clear route.'}};
  if(route.length===1||Math.hypot(a.point.x-door.exit.x,a.point.y-door.exit.y)<.001){a.area=next!;a.point={...door.entry};return {actor:a};}
  return {actor:{...a,walking:true,pose:'idle',route:route.slice(1),from:a.point,elapsed:0,transfer:next,hold:0,blocked:false,status:`${residentProfiles[a.id].name} is walking to ${plan.area.replaceAll('-',' ')}.`}};
 }
 if(Math.hypot(a.point.x-plan.point.x,a.point.y-plan.point.y)>.1){
  const route=manaverseWalkRoute(a.area,a.point,plan.point,undefined,layout);
  if(!route.length)return {actor:{...a,blocked:true,status:'Waiting for a clear activity spot.'}};
  return {actor:{...a,walking:true,pose:'idle',route:route.slice(1),from:a.point,elapsed:0,hold:0,blocked:false,status:`${residentProfiles[a.id].name} is walking to an activity.`}};
 }
 a.walking=false;a.pose=plan.pose;a.status=plan.status;a.blocked=false;
 a.hold=a.planKey===key?a.hold+dt:0;a.planKey=key;
 if(a.hold>=40_000&&plan.pose!=='sleep'){a.hold=0;a.session++;return {actor:a,completed:plan.pose};}
 return {actor:a};
}

/** Supported extra pairs stay out of the original residents' specialized visit controller. */
export function workforceFriendshipPairs(){return townCharacterIds.flatMap((first,index)=>townCharacterIds.slice(index+1).filter(second=>isWorkforce(first)||isWorkforce(second)).map(second=>({first,second})));}
export function gatheringOriginal(plan:import('./characterGatherings').CharacterGathering|undefined){return plan?[plan.host,plan.guest].find((id):id is 'mana'|'luna'|'lyra'=>!isWorkforce(id)):undefined;}
export type GatheringPresence={area:ManaverseArea;point:StreetPoint;walking:boolean;ready?:boolean;blocked?:boolean};
export function workforceGatheringPlan(plan:import('./characterGatherings').CharacterGathering,id:WorkforceId):StaffPlan|undefined{
 if(plan.host!==id&&plan.guest!==id)return;
 const partner=plan.host===id?plan.guest:plan.host,original=gatheringOriginal(plan),cafe=plan.kind==='cafe';
 const point=cafe?(original==='luna'?{x:37,y:68}:original==='lyra'?{x:72,y:68}:original==='mana'?{x:56,y:75}:{x:plan.host===id?49:56,y:75}):
  original==='luna'?{x:76,y:30}:original==='lyra'?{x:24,y:30}:original==='mana'?{x:29,y:52}:{x:plan.host===id?44:50,y:78};
 return {area:cafe?'cafe':'park',point,pose:cafe?'idle':plan.kind==='sketch'?'sketch':'read',status:`${townCharacterName(id)} is joining ${townCharacterName(partner)} for ${cafe?'a café break':plan.kind==='sketch'?'sketching':'reading'}.`,busy:false};
}
export function workforceGatheringArrived(plan:import('./characterGatherings').CharacterGathering,actors:Record<WorkforceId,StaffActor>,originals:Partial<Record<TownCharacter,GatheringPresence>>={}){
 return [plan.host,plan.guest].every(id=>{
  if(!isWorkforce(id)){const actor=originals[id];return !!actor?.ready&&!actor.walking&&!actor.blocked&&actor.area===(plan.kind==='cafe'?'cafe':'park');}
  const target=workforceGatheringPlan(plan,id)!,actor=actors[id];return actor.area===target.area&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-target.point.x,actor.point.y-target.point.y)<.1;
 });
}
