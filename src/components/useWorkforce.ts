import type {ManaverseArea} from './ManaverseMap';
import {journalClock} from '../core/clock';
import {childEscortPlan,familyTogether,isChildResident,isFamiliarDaytimeArea,type ChildEscort} from '../core/townFamilies';
import {gardenJobPlan,type GardenJob} from '../core/communityGarden';
import {cafeGroupPlan} from '../core/cafeGatherings';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {mobileResidentIds,residentProfiles,type MobileResidentId,type ResidentActivity} from '../core/residentProfiles';
import {initialStaff,stepStaff,workforcePlan,residentEventPoint,workforceGatheringPlan,workforceGatheringArrived,isMobileResident,type GatheringPresence,type StaffActor,type StaffPlan} from '../core/workforce';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {AishiHangout} from '../core/aishiHangouts';
import {aishiHangoutKinds} from '../core/aishiHangouts';
import {coastApartmentAreaForResident,coastApartmentRoomSlots,coastApartmentTenantIds,type CoastApartmentTenantId} from '../core/coastResidents';
export function useWorkforce(timeZone:string,shelter:boolean,layout:OfficeLayout|undefined,hangout:AishiHangout|undefined,eventActive:boolean,onDone:(id:MobileResidentId,pose:string,area:import('./ManaverseMap').ManaverseArea)=>void,chooseHome?:(id:MobileResidentId,previous?:string)=>ResidentActivity,gathering?:import('../core/characterGatherings').CharacterGathering,onGathered?:(plan:import('../core/characterGatherings').CharacterGathering)=>void,originals?:()=>Partial<Record<import('../core/townCharacters').TownCharacter,GatheringPresence>>,cafeGroup?:import('../core/characterGatherings').CharacterGathering,gardenJob?:GardenJob,eventPlans?:Partial<Record<import('../core/townCharacters').TownCharacter,StaffPlan>>,managed:readonly import('../core/townCharacters').TownCharacter[]=[],family?:{guardian:()=>GatheringPresence|undefined;peer?:()=>GatheringPresence|undefined;eventOuting?:boolean;together:(area:ManaverseArea,withMana:boolean)=>void},managedActors?:Partial<Record<import('../core/townCharacters').TownCharacter,import('../core/workforce').TownWalkActor>>,apartmentMoveIns:readonly CoastApartmentTenantId[]=[],onApartmentMoveIn?:(id:CoastApartmentTenantId)=>void,foodDemand?:()=>Partial<Record<MobileResidentId,StaffPlan>>,restDemand?:()=>readonly MobileResidentId[],drinkDemand?:()=>readonly MobileResidentId[],room?:RefObject<RoomState>){
  const [actors,setActors]=useState(()=>{const now=new Date(),last=room?Date.parse(room.current.townSimulationAt??''):NaN;return Object.fromEntries(mobileResidentIds.map(id=>{const base=initialStaff(id,now,timeZone),saved=room?.current.workforceLocations?.[id];if(!saved)return [id,base];const plan=workforcePlan(id,now,timeZone,shelter,layout,saved.session);return [id,Number.isFinite(last)&&Date.now()-last>30_000?{...base,area:plan.area,point:plan.point,pose:plan.pose,status:plan.status,session:saved.session}:{...base,area:saved.area,point:saved.point,pose:saved.pose,status:saved.status||plan.status,session:saved.session}];})) as Record<MobileResidentId,StaffActor>});
 const homeChoices=useRef<Partial<Record<MobileResidentId,{session:number;activity:ResidentActivity}>>>({});
 const gatheringTime=useRef({id:'',elapsed:0,done:false});
 const escort=useRef<ChildEscort>({active:false}),familyTime=useRef({key:'',elapsed:0,done:false});
 const paused=useRef(new Set<MobileResidentId>()),restBreaks=useRef(new Map<MobileResidentId,number>());
 const needsRefreshAt=useRef(Number.NEGATIVE_INFINITY),needsCache=useRef<{food:Partial<Record<MobileResidentId,StaffPlan>>;rest:MobileResidentId[];drinks:MobileResidentId[]}>({food:{},rest:[],drinks:[]});
 const current=useRef(actors),arrivalsReported=useRef(new Set<CoastApartmentTenantId>()),latest=useRef({timeZone,shelter,layout,hangout,eventActive,onDone,chooseHome,gathering,onGathered,originals,cafeGroup,gardenJob,eventPlans,managed,family,managedActors,apartmentMoveIns,onApartmentMoveIn,foodDemand,restDemand,drinkDemand});latest.current={timeZone,shelter,layout,hangout,eventActive,onDone,chooseHome,gathering,onGathered,originals,cafeGroup,gardenJob,eventPlans,managed,family,managedActors,apartmentMoveIns,onApartmentMoveIn,foodDemand,restDemand,drinkDemand};
  useEffect(()=>{let last=performance.now(),lastPersist=last;const timer=window.setInterval(()=>{
  const now=performance.now(),gap=now-last,dt=gap>2500?0:Math.min(250,gap);last=now;const o=latest.current,next={...current.current};
  if(document.visibilityState!=='visible')return;
  // Room history and shop stock make need decisions costlier than a movement step.
  if(now-needsRefreshAt.current>=1000){needsRefreshAt.current=now;needsCache.current={food:o.foodDemand?.()??{},rest:[...(o.restDemand?.()??[])],drinks:[...(o.drinkDemand?.()??[])]};}
  const foodPlans=needsCache.current.food,restDemand=new Set(needsCache.current.rest),drinkDemand=new Set(needsCache.current.drinks);
  for(const id of restDemand)if(!restBreaks.current.has(id))restBreaks.current.set(id,now);
  for(const id of mobileResidentIds){if(o.managed.includes(id)){restBreaks.current.delete(id);const managed=o.managedActors?.[id];if(managed)next[id]={...managed,id,session:next[id].session,hold:0,planKey:undefined,companion:undefined,ambient:undefined};continue;}next[id]={...next[id],companion:undefined};let plan=workforcePlan(id,new Date(),o.timeZone,o.shelter,o.layout,next[id].session);
   if(plan.area===residentProfiles[id].home&&!plan.busy&&o.chooseHome){
    const old=homeChoices.current[id];
    const choice=old?.session===next[id].session?old:{session:next[id].session,activity:o.chooseHome(id,old?.activity.pose)};
    homeChoices.current[id]=choice;plan={...plan,...choice.activity,point:choice.activity.position};
   }
   const nativeHomePlan=plan;
   const gardening=gardenJobPlan(o.gardenJob,id);
   if(gardening&&!plan.busy&&!o.eventActive&&!o.shelter)plan=gardening;
   const group=cafeGroupPlan(o.cafeGroup,id);
   if(group&&!plan.busy&&!o.eventActive)plan=group;
   const shared=o.gathering&&workforceGatheringPlan(o.gathering,id);
   if(shared&&!plan.busy&&(!o.shelter||shared.area==='cafe')&&!o.eventActive)plan=shared;
   if(o.eventActive&&!o.shelter&&plan.pose!=='sleep')plan={area:'square',point:residentEventPoint(id),pose:'idle',status:`${residentProfiles[id].name} is attending the town event.`,busy:true};
   if(o.hangout?.owner===id&&!plan.busy&&!o.shelter){const area=aishiHangoutKinds[o.hangout.kind].area;plan={area,point:area==='park'?{x:44,y:78}:{x:49,y:75},pose:o.hangout.kind==='read'?'read':'idle',status:`${residentProfiles[id].name} is meeting Aishi.`,busy:false} satisfies StaffPlan;}
   const eventPlan=o.eventPlans?.[id];if(eventPlan&&!(o.shelter&&eventPlan.area==='square')&&plan.pose!=='sleep'&&(!plan.busy||o.eventActive||plan.area===eventPlan.area))plan=eventPlan;
    if(id==='mira'){const familyPlan=childEscortPlan(next[id],nativeHomePlan,o.family?.guardian(),escort.current,new Date(),o.timeZone,o.shelter,o.family?.eventOuting);escort.current=familyPlan.state;const guardian=o.family?.guardian(),supervisedActivity=escort.current.active&&guardian&&guardian.area===plan.area&&Math.hypot(plan.point.x-guardian.point.x,plan.point.y-guardian.point.y)<=15&&(shared||group||o.eventActive||eventPlan)&&nativeHomePlan.pose!=='sleep',peer=o.gathering?.host==='mira'?o.gathering.guest:o.gathering?.guest==='mira'?o.gathering.host:undefined,localDaytime=journalClock(new Date(),o.timeZone).time>='09:00'&&journalClock(new Date(),o.timeZone).time<'17:00',peerPark=!!peer&&isChildResident(peer)&&(o.gathering?.groupActivity==='park'||o.gathering?.groupActivity==='park-walk')&&plan.area==='park'&&!o.shelter&&localDaytime,aishiPark=o.hangout?.owner==='mira'&&o.hangout.kind!=='cafe'&&plan.area==='park'&&!o.shelter&&localDaytime,familiarDaytime=!o.family?.eventOuting&&localDaytime&&!o.shelter&&isFamiliarDaytimeArea(plan.area)&&(!plan.busy||o.eventActive);if(!supervisedActivity&&!peerPark&&!aishiPark&&!familiarDaytime)plan=familyPlan.plan;}
   const moveIn=o.apartmentMoveIns.find(resident=>String(resident)===String(id));
   if(moveIn&&!plan.busy&&!o.eventActive&&!eventPlan&&!shared&&!group&&!gardening&&!o.hangout&&!paused.current.has(id)){
    const slot=coastApartmentRoomSlots[coastApartmentTenantIds.indexOf(moveIn)];
    plan={area:coastApartmentAreaForResident(moveIn),point:{x:slot.x,y:79},pose:'idle',status:`${residentProfiles[id].name} has just arrived at Coast Lane Apartments.`,busy:false,ambient:true};
   }
   if(plan.pose==='sleep')restBreaks.current.delete(id);
   const restStarted=restBreaks.current.get(id),restingAtHome=next[id].area===residentProfiles[id].home&&!next[id].walking&&next[id].pose==='rest';
   if(restStarted!==undefined&&!plan.busy&&!o.eventActive&&!o.shelter&&!eventPlan&&!shared&&!group&&!gardening&&!o.hangout&&!paused.current.has(id)&&!moveIn&&plan.pose!=='sleep'){
    if(restDemand.has(id)||!restingAtHome||now-restStarted<600_000)plan={area:residentProfiles[id].home,point:residentProfiles[id].activities[0].position,pose:'rest',status:`${residentProfiles[id].name} is taking a quiet rest at home.`,busy:false};
    else restBreaks.current.delete(id);
   }
   const foodPlan=foodPlans[id];
   if(foodPlan&&plan.pose!=='sleep'&&!restDemand.has(id)&&!plan.busy&&!o.eventActive&&!o.shelter&&!eventPlan&&!shared&&!group&&!gardening&&!o.hangout&&!paused.current.has(id)&&!moveIn)plan=foodPlan;
   if(!foodPlan&&drinkDemand.has(id)&&!plan.busy&&!o.eventActive&&!o.shelter&&!eventPlan&&!shared&&!group&&!gardening&&!o.hangout&&!paused.current.has(id)&&!moveIn){
    plan={area:'market',point:{x:17,y:76},pose:'think',status:`${residentProfiles[id].name} is stopping at the produce stall for a drink.`,busy:false};
   }
   if(paused.current.has(id)&&!plan.busy&&!o.shelter&&!o.eventActive&&!next[id].walking)continue;
   const result=stepStaff(next[id],plan,dt,o.layout);next[id]=result.actor;
   if(moveIn&&next[id].area===coastApartmentAreaForResident(moveIn)&&!next[id].walking&&!next[id].blocked&&Math.hypot(next[id].point.x-coastApartmentRoomSlots[coastApartmentTenantIds.indexOf(moveIn)].x,next[id].point.y-79)<.15&&!arrivalsReported.current.has(moveIn)){
    arrivalsReported.current.add(moveIn);o.onApartmentMoveIn?.(moveIn);
   }
   if(group&&next[id].area==='cafe'&&!next[id].walking&&Math.hypot(next[id].point.x-group.point.x,next[id].point.y-group.point.y)<.3)next[id].facing=group.point.x<50?1:-1;
   if(id==='mira'&&next[id].pose!=='sleep'){const guardian=o.family?.guardian(),withMana=familyTogether(next[id],guardian)&&familyTogether(next[id],o.family?.peer?.()),key=`${journalClock(new Date(),o.timeZone).date}:${next[id].area}:${withMana?'mana':'luna'}`;if(familyTime.current.key!==key)familyTime.current={key,elapsed:0,done:false};if(familyTogether(next[id],guardian))next[id].companion=withMana?'mana':'luna';if(document.visibilityState==='visible'&&familyTogether(next[id],guardian)){familyTime.current.elapsed+=dt;if(!familyTime.current.done&&familyTime.current.elapsed>=40000){familyTime.current.done=true;o.family?.together(next[id].area,withMana);}}else familyTime.current.elapsed=0;}
   if(result.completed&&!(o.hangout?.owner===id)&&!shared&&!group&&!gardening&&!o.eventActive&&!eventPlan)o.onDone(id,result.completed,next[id].area);
  }
  for(const id of mobileResidentIds){const actor=next[id],partner=actor.companion;if(!actor.ambient||!partner||!isMobileResident(partner))continue;const other=next[partner];if(actor.area!=='coast-apartments'||actor.walking||actor.blocked||o.managed.includes(partner)||other.area!=='coast-apartments'||other.walking||other.blocked){actor.companion=undefined;if(!actor.blocked)actor.status=actor.walking?`${residentProfiles[id].name} is heading to a quiet pause in the apartment lobby.`:`${residentProfiles[id].name} is taking a quiet moment in the apartment lobby.`;}}
  const shared=o.gathering;
  if(shared){
   if(gatheringTime.current.id!==shared.id)gatheringTime.current={id:shared.id,elapsed:0,done:false};
   const progress=gatheringTime.current;
   const free=mobileResidentIds.filter(id=>id===shared.host||id===shared.guest).every(id=>!paused.current.has(id)&&!o.managed.includes(id)&&!workforcePlan(id,new Date(),o.timeZone,o.shelter,o.layout).busy);
   if(free&&(!o.shelter||shared.kind==='cafe')&&!o.eventActive&&document.visibilityState==='visible'&&workforceGatheringArrived(shared,next,o.originals?.())){
    progress.elapsed+=dt;
    const originals=o.originals?.();
    for(const id of mobileResidentIds)if(id===shared.host||id===shared.guest){
     const companion=id===shared.host?shared.guest:shared.host,partner=isMobileResident(companion)?next[companion]:originals?.[companion];
     next[id]={...next[id],companion,facing:partner?partner.point.x<next[id].point.x?-1:1:next[id].facing};
    }
   }else progress.elapsed=0;
   if(!progress.done&&progress.elapsed>=(shared.friendship?.mode==='lunch'?180_000:40_000)){progress.done=true;o.onGathered?.(shared);}
  }
   current.current=next;setActors(next);
   if(room&&now-lastPersist>=30_000){const workforceLocations=Object.fromEntries(mobileResidentIds.map(id=>{const actor=next[id];return [id,{area:actor.area,point:actor.point,session:actor.session,pose:actor.pose,status:actor.status}];}));room.current={...room.current,workforceLocations};saveRoom(room.current);lastPersist=now;}
 },150);return ()=>window.clearInterval(timer);},[]);
  function drop(id:MobileResidentId,point:{x:number;y:number}){const a=current.current[id];if(a.walking||a.pose==='sleep')return;current.current={...current.current,[id]:{...a,point,route:undefined,from:undefined,hold:0}};setActors(current.current);if(room){const workforceLocations={...(room.current.workforceLocations??{}),[id]:{area:a.area,point,session:a.session,pose:a.pose,status:a.status}};room.current={...room.current,workforceLocations};saveRoom(room.current);}}
 return {actors,drop,isPaused:(id:MobileResidentId)=>paused.current.has(id),pause:(id:MobileResidentId,value:boolean)=>{if(value)paused.current.add(id);else paused.current.delete(id);},free:(id:MobileResidentId)=>!paused.current.has(id)&&!workforcePlan(id,new Date(),timeZone,shelter,layout).busy&&!actors[id].walking};
}
