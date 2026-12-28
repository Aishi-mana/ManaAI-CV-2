import {coastResidents,type CoastResidentId} from './coastResidents';
import {cafeKitchenCounter} from './cafeKitchen';
import {townCharacterIds,townCharacterName,type TownCharacter} from './townCharacters';
import {workforceIds,mobileResidentIds,residentProfiles,type MobileResidentId,type ResidentActivity} from './residentProfiles';
import {journalClock} from './clock';
import {manaversePassage,manaverseDoorways} from './manaversePassage';
import {hangoutNextDoor} from './aishiHangouts';
import {manaverseWalkRoute} from './manaverseNavigation';
import {sceneTravelMs,travelPoint} from './manaverseMovement';
import {officeWorkstation} from './officeWalk';
import {coastApartmentEveningMoment} from './coastApartmentLife';
import {isRecord} from './validation';
import type {ManaverseArea} from '../components/ManaverseMap';
import type {OfficeLayout,StreetPoint} from './manaverseStreet';
export const isMobileResident=(id:string):id is MobileResidentId=>(mobileResidentIds as readonly string[]).includes(id);
export function residentEventPoint(id:MobileResidentId){if(id in coastResidents){const i=Object.keys(coastResidents).indexOf(id);return {x:24+i*9,y:84};}if(id==='neri')return {x:25,y:86};if(id==='pax')return {x:75,y:86};return id==='mira'?{x:43,y:79}:[{x:18,y:65},{x:30,y:60},{x:44,y:66},{x:58,y:60},{x:18,y:86},{x:44,y:88},{x:78,y:86},{x:64,y:86},{x:70,y:65},{x:83,y:66},{x:32,y:88},{x:64,y:86}][mobileResidentIds.indexOf(id)];}
export type StaffPlan={area:ManaverseArea;point:StreetPoint;pose:string;status:string;busy:boolean;facing?:number;companion?:TownCharacter;ambient?:boolean};
export type TownWalkActor={id:TownCharacter;area:ManaverseArea;point:StreetPoint;facing:number;walking:boolean;pose:string;status:string;route?:StreetPoint[];routeKey?:string;transfer?:ManaverseArea;elapsed:number;from?:StreetPoint;hold:number;session:number;planKey?:string;blocked?:boolean;companion?:TownCharacter;ambient?:boolean};
export type StaffActor=TownWalkActor&{id:MobileResidentId};
export type WorkforceLocationSnapshot={area:ManaverseArea;point:StreetPoint;session:number;pose:string;status:string};
export type WorkforceLocationState=Partial<Record<MobileResidentId,WorkforceLocationSnapshot>>;
export function validateWorkforceLocations(raw:unknown):WorkforceLocationState{
 if(!isRecord(raw))return {};
 const result:WorkforceLocationState={};
 for(const id of mobileResidentIds){
  const value=raw[id];if(!isRecord(value)||typeof value.area!=='string'||value.area.length>48||!isRecord(value.point))continue;
  const {x,y}=value.point;
  if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>100||typeof y!=='number'||!Number.isFinite(y)||y<0||y>100)continue;
  const session=typeof value.session==='number'&&Number.isInteger(value.session)&&value.session>=0&&value.session<=1_000_000?value.session:0;
  result[id]={area:value.area as ManaverseArea,point:{x,y},session,pose:typeof value.pose==='string'?value.pose.slice(0,48):'idle',status:typeof value.status==='string'?value.status.slice(0,300):''};
 }
 return result;
}
// Office geometry changes only when its saved layout changes. Avoid a path search
// for every actor on every animation tick.
export function workforcePlan(id:MobileResidentId,now:Date,timeZone:string,shelter=false,layout?:OfficeLayout,session=0,clockOverride?:ReturnType<typeof journalClock>):StaffPlan{
 const p=residentProfiles[id],clock=clockOverride??journalClock(now,timeZone),hour=Number(clock.time.slice(0,2)),index=mobileResidentIds.indexOf(id);
 const home=p.home;
 if(id==='mira'){
  if(hour>=19||hour<7)return {area:home,point:p.sleep.activity.position,pose:'sleep',status:'Mira is asleep in her own bed.',busy:true};
  if(!shelter&&hour>=10&&hour<12)return {area:'park',point:{x:38,y:76},pose:'sketch',status:'Mira is drawing at the park pond.',busy:false};
  if(!shelter&&hour>=14&&hour<16)return {area:'park',point:{x:64,y:78},pose:'think',status:'Mira is exploring a familiar path through the park.',busy:false};
  const activity=p.activities[session%p.activities.length];return {area:home,point:activity.position,pose:activity.pose,status:activity.status,busy:false};
 }
 if((id==='git-coffee'||id==='office-coffee')&&!shelter&&hour>=15&&hour<17)return {area:'park',point:id==='git-coffee'?{x:40,y:76}:{x:60,y:77},pose:id==='git-coffee'?'think':'read',status:p.name+' is spending some free time in the park.',busy:false};
 if(hour>=((id==='git-coffee'||id==='office-coffee')?20:22)||hour<6)return {area:p.upstairs??home,point:p.sleep.activity.position,pose:'sleep',status:`${p.name} is asleep in bed.`,busy:true};
 const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(clock.date+'T12:00:00Z').getUTCDay()],workday=!['Sat','Sun'].includes(weekday);
 if(id in coastResidents){
  const c=coastResidents[id as CoastResidentId];
  if(weekday!==c.off&&hour>=c.start&&hour<c.end){
   if(hour===c.break)return {area:'cafe',point:{x:31+(index%3)*15,y:83},pose:'read',status:c.name+' is on a lunch break.',busy:false};
   if(id==='soren'&&shelter)return {area:home,point:p.activities[0].position,pose:'read',status:'Soren is sheltering at home with his equipment notes.',busy:false};
   return {area:c.work,point:c.point,pose:c.pose,status:c.name+' is '+(id==='soren'?'on lifeguard duty beside the cove boardwalk.':id==='ellis'?'sketching a town route from the park path.':id==='tavi'?'checking the resident ledger at the apartment front desk.':'tending '+c.role.replace(' owner','')+'.'),busy:true};
  }
  if(!shelter&&weekday===c.off&&hour>=10&&hour<12)return {area:'beach',point:{x:30+(index%5)*10,y:85},pose:'think',status:c.name+' is enjoying a quiet shore break.',busy:false};
 }
 if(id in coastResidents){
  const lobbyMoment=coastApartmentEveningMoment(id as CoastResidentId,weekday,hour);
  if(lobbyMoment)return lobbyMoment;
 }
 if(id==='edda'&&workday&&hour>=9&&hour<17&&hour!==12)return {area:'town-hall',point:{x:39,y:65},pose:'think',status:'Edda is organizing the town ledger at Town Hall.',busy:true};
 if(id==='bram'&&weekday!=='Mon'&&hour>=7&&hour<16)return {area:'cafe',point:cafeKitchenCounter,pose:'think',status:'Bram is tending the coffee station at the café.',busy:true};
 if(id==='tessa'&&weekday!=='Sun'&&hour>=9&&hour<18&&hour!==13)return {area:'workshop',point:{x:62,y:69},pose:'think',status:'Tessa is working on a small mechanism at the workshop.',busy:true};
 if(id==='neri'&&weekday==='Tue'&&hour===10&&!shelter)return {area:'swimming-cove',point:{x:55,y:66},pose:'idle',status:'Neri is taking a quiet swim on her day off.',busy:false};
 if(id==='nova'&&weekday==='Sat'&&hour===15&&!shelter)return {area:'beach',point:{x:65,y:83},pose:'sketch',status:'Nova is sketching the shoreline.',busy:false};
 if(id==='iris'&&weekday==='Sun'&&hour===15&&!shelter)return {area:'market',point:{x:68,y:80},pose:'read',status:'Iris is browsing the market book stall.',busy:false};
 if(id==='neri'&&!shelter&&weekday!=='Tue'&&hour>=8&&hour<16&&hour!==12)return {area:'beach',point:session%2?{x:60,y:77}:{x:40,y:76},pose:session%2?'sketch':'work',status:session%2?'Neri is sketching shore observations.':'Neri is checking a labeled shore sample at her workbench.',busy:true};
 if(id==='pax'&&weekday!=='Wed'&&hour>=9&&hour<18&&hour!==13)return {area:'market',point:{x:60,y:76},pose:'work',status:'Pax is checking a wrapping sample at the shared market bench.',busy:true};
 if(id==='neri'&&shelter&&hour>=8&&hour<16)return {area:home,point:p.activities[0].position,pose:'sketch',status:'Neri is sheltering at home with her shore notes.',busy:false};
 if(id==='pax'&&hour===13)return {area:'cafe',point:{x:63,y:83},pose:'read',status:'Pax is taking his café lunch break.',busy:false};
 if(id==='neri'&&hour===16&&!shelter)return {area:'market',point:{x:47,y:80},pose:'idle',status:'Neri is browsing the market after her shore shift.',busy:false};
 if(id==='pax'&&weekday==='Wed'&&hour>=10&&hour<12&&!shelter)return {area:'beach',point:{x:64,y:85},pose:'think',status:'Pax is enjoying the shore on his day off.',busy:false};
 if(id==='gem'&&hour===10)return {area:home,point:p.sleep.activity.position,pose:'sleep',status:'Gem is taking a late-morning nap at home.',busy:true};
 if((id==='git-coffee'||id==='office-coffee')&&hour>=12&&hour<15){const activity=p.activities[session%p.activities.length];return {area:'area' in activity&&activity.area?activity.area:home,point:activity.position,pose:activity.pose,status:activity.status??p.name+' is taking a quiet break at home before heading to the park.',busy:false};}
 const shift=id==='git-coffee'||id==='office-coffee'?hour<12:id==='gem'?hour>=13&&hour<16:id==='banan'?hour>=13:true;
 if((workforceIds as readonly string[]).includes(id)&&shift&&workday&&hour>=8&&hour<17&&hour!==12){
  if(id==='orion'&&hour>=14)return {area:'workshop',point:{x:47,y:69},pose:'think',status:'Orion is working on a small gadget at the Workshop.',busy:true};
  return {area:'office',point:officeWorkstation(id as typeof workforceIds[number],layout)??{x:55,y:83},pose:id==='atlas'?'read':'think',status:`${p.name} is ${id==='orion'?'implementing a small feature':id==='atlas'?'reviewing a design':id==='iris'?'writing documentation':id==='nova'?'reviewing a visual design':id==='git-coffee'?'thinking through an implementation':id==='office-coffee'?'organizing project notes':id==='gem'?'considering a generalist task':'reviewing a test plan'} at the office.`,busy:true};
 }
 if(!shelter&&hour===12)return {area:'cafe',point:index<4?{x:41+index*7,y:75}:index<8?{x:40+(index-4)*10,y:83}:[{x:25,y:70},{x:35,y:70},{x:65,y:70},{x:75,y:70},{x:31,y:83},{x:69,y:83}][(index-8)%6],pose:'idle',status:`${p.name} is taking a café break.`,busy:false};
 if(!shelter&&hour>=17&&hour<19&&id!=='git-coffee'&&id!=='office-coffee')return {area:'park',point:{x:34+(index%8)*5,y:index<8?74:82},pose:id==='nova'?'sketch':id==='orion'?'think':'read',status:`${p.name} is taking a quiet park break.`,busy:false};
 const activity:ResidentActivity=p.activities[session%p.activities.length];
 return {area:activity.area??home,point:activity.position,pose:activity.pose,status:activity.status,busy:false};
}
export function initialStaff(id:MobileResidentId,now:Date,timeZone:string):StaffActor{
 const plan=workforcePlan(id,now,timeZone),home=residentProfiles[id].home;
 // Restoring a routine starts at its shared entrance, then walks to the activity.
 const doorway=manaverseDoorways.find(([a,,b])=>a===plan.area||b===plan.area);
 const entry=doorway?(doorway[0]===plan.area?doorway[1]:doorway[3]):{x:50,y:80};
 const point=plan.pose==='sleep'?plan.point:entry;
 return {id,area:plan.area,point,facing:1,walking:false,pose:plan.pose==='sleep'?'sleep':'idle',status:plan.pose==='sleep'?plan.status:`${residentProfiles[id].name} is arriving.`,elapsed:0,hold:0,session:0,companion:plan.companion};
}
export function stepStaff<T extends TownWalkActor>(actor:T,plan:StaffPlan,dt:number,layout?:OfficeLayout,furniture?:readonly import('./companionRoom').RoomObject[]):{actor:T;completed?:string}{
 let a={...actor,point:{...actor.point},companion:plan.companion,ambient:plan.ambient};
 dt=Number.isFinite(dt)&&dt>0&&dt<=2500?Math.min(250,dt):0;
 const routeKey=JSON.stringify([plan.area,plan.point,layout,furniture]);
 // A cancelled destination or edited obstacle must invalidate the old walk before its next step.
 if(a.route?.length&&a.routeKey!==routeKey)a={...a,route:undefined,routeKey:undefined,from:undefined,transfer:undefined,walking:false,elapsed:0,hold:0};
 const blocked=(status:string)=>({actor:{...a,pose:'idle',route:undefined,routeKey:undefined,from:undefined,transfer:undefined,walking:false,elapsed:0,hold:0,blocked:true,status}});
 const beginWalk=(route:StreetPoint[],status:string,transfer?:ManaverseArea)=>{
  // Room paths can repeat their origin. Skip it and take the first step now so a moving target cannot starve progress.
  const remaining=route.slice(1);while(remaining.length&&Math.hypot(remaining[0].x-a.point.x,remaining[0].y-a.point.y)<.001)remaining.shift();
  if(!remaining.length)return blocked('Waiting for a clear activity spot.');
  return stepStaff({...a,walking:true,pose:'idle',route:remaining,routeKey,from:a.point,elapsed:0,transfer,hold:0,blocked:false,status},plan,dt,layout,furniture);
 };
 if(a.route?.length&&a.from){
  const to=a.route[0],duration=sceneTravelMs(a.area,a.from,to);a.elapsed+=dt;
  a.point=travelPoint(a.from,to,a.elapsed,duration);if(to.x!==a.from.x)a.facing=to.x<a.from.x?-1:1;
  if(a.elapsed>=duration){a.point=to;a.route=a.route.slice(1);a.from=to;a.elapsed=0;}
  if(a.route.length)return {actor:a};
  a.walking=false;a.route=undefined;a.routeKey=undefined;a.from=undefined;
  if(a.transfer){const destination=a.transfer,passage=manaversePassage(a.area,destination);a.transfer=undefined;if(passage){a.point={...passage.entry};a.area=destination;a.blocked=false;return {actor:a};}}
 }
 const key=JSON.stringify([plan.area,plan.point,plan.pose,plan.companion,plan.ambient]);
 if(a.area!==plan.area){
  const next=hangoutNextDoor(a.area,plan.area),door=next&&manaversePassage(a.area,next);
  if(!door)return blocked('Waiting for a clear route.');
  const route=manaverseWalkRoute(a.area,a.point,door.exit,furniture,layout);
  if(!route.length)return blocked('Waiting for a clear route.');
  if(route.length===1||Math.hypot(a.point.x-door.exit.x,a.point.y-door.exit.y)<.001){a.area=next!;a.point={...door.entry};a.blocked=false;return {actor:a};}
  return beginWalk(route,`${townCharacterName(a.id)} is walking to ${plan.area.replaceAll('-',' ')}.`,next);
 }
 if(Math.hypot(a.point.x-plan.point.x,a.point.y-plan.point.y)>.1){
  const route=manaverseWalkRoute(a.area,a.point,plan.point,furniture,layout);
  if(!route.length)return blocked('Waiting for a clear activity spot.');
  return beginWalk(route,`${townCharacterName(a.id)} is walking to an activity.`);
 }
 a.walking=false;a.pose=plan.pose;a.status=plan.status;a.blocked=false;
 if(plan.facing!==undefined)a.facing=plan.facing;
 if(plan.ambient){a.hold=0;a.planKey=key;return {actor:a};}
 a.hold=a.planKey===key?a.hold+dt:0;a.planKey=key;
 if(a.hold>=40_000&&plan.pose!=='sleep'){a.hold=0;a.session++;return {actor:a,completed:plan.pose};}
 return {actor:a};
}

/** Supported extra pairs stay out of the original residents' specialized visit controller. */
export function workforceFriendshipPairs(){return townCharacterIds.flatMap((first,index)=>townCharacterIds.slice(index+1).filter(second=>isMobileResident(first)||isMobileResident(second)).map(second=>({first,second})));}
export function gatheringOriginal(plan:import('./characterGatherings').CharacterGathering|undefined){return plan?[plan.host,plan.guest].find((id):id is 'mana'|'luna'|'lyra'=>!isMobileResident(id)):undefined;}
export type GatheringPresence={area:ManaverseArea;point:StreetPoint;walking:boolean;ready?:boolean;blocked?:boolean;pose?:string};
export function workforceGatheringPlan(plan:import('./characterGatherings').CharacterGathering,id:MobileResidentId):StaffPlan|undefined{
 if(plan.host!==id&&plan.guest!==id)return;
 const partner=plan.host===id?plan.guest:plan.host,original=gatheringOriginal(plan),cafe=plan.kind==='cafe';
 const point=cafe?(original==='luna'?{x:37,y:68}:original==='lyra'?{x:72,y:68}:original==='mana'?{x:56,y:75}:{x:plan.host===id?49:56,y:75}):
  original==='luna'?{x:76,y:30}:original==='lyra'?{x:24,y:30}:original==='mana'?{x:29,y:52}:{x:plan.host===id?44:50,y:78};
 return {area:cafe?'cafe':'park',point,pose:cafe?'idle':plan.kind==='sketch'?'sketch':'read',status:`${townCharacterName(id)} is joining ${townCharacterName(partner)} for ${cafe?'a café break':plan.kind==='sketch'?'sketching':'reading'}.`,busy:false};
}
export function workforceGatheringArrived(plan:import('./characterGatherings').CharacterGathering,actors:Record<MobileResidentId,StaffActor>,originals:Partial<Record<TownCharacter,GatheringPresence>>={}){
 return [plan.host,plan.guest].every(id=>{
  if(!isMobileResident(id)){const actor=originals[id];return !!actor?.ready&&!actor.walking&&!actor.blocked&&actor.area===(plan.kind==='cafe'?'cafe':'park');}
  const target=workforceGatheringPlan(plan,id)!,actor=actors[id];return actor.area===target.area&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-target.point.x,actor.point.y-target.point.y)<.1;
 });
}
