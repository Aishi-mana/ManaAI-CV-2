import type {ManaverseArea} from './ManaverseMap';
import {journalClock} from '../core/clock';
import {childEscortPlan,familyTogether,type ChildEscort} from '../core/townFamilies';
import {gardenJobPlan,type GardenJob} from '../core/communityGarden';
import {cafeGroupPlan} from '../core/cafeGatherings';
import {useEffect,useRef,useState} from 'react';
import {mobileResidentIds,residentProfiles,type MobileResidentId,type ResidentActivity} from '../core/residentProfiles';
import {initialStaff,stepStaff,workforcePlan,residentEventPoint,workforceGatheringPlan,workforceGatheringArrived,isMobileResident,type GatheringPresence,type StaffActor,type StaffPlan} from '../core/workforce';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {AishiHangout} from '../core/aishiHangouts';
import {aishiHangoutKinds} from '../core/aishiHangouts';
export function useWorkforce(timeZone:string,shelter:boolean,layout:OfficeLayout|undefined,hangout:AishiHangout|undefined,eventActive:boolean,onDone:(id:MobileResidentId,pose:string,area:import('./ManaverseMap').ManaverseArea)=>void,chooseHome?:(id:MobileResidentId,previous?:string)=>ResidentActivity,gathering?:import('../core/characterGatherings').CharacterGathering,onGathered?:(plan:import('../core/characterGatherings').CharacterGathering)=>void,originals?:()=>Partial<Record<import('../core/townCharacters').TownCharacter,GatheringPresence>>,cafeGroup?:import('../core/characterGatherings').CharacterGathering,gardenJob?:GardenJob,eventPlans?:Partial<Record<import('../core/townCharacters').TownCharacter,StaffPlan>>,managed:readonly import('../core/townCharacters').TownCharacter[]=[],family?:{guardian:()=>GatheringPresence|undefined;peer?:()=>GatheringPresence|undefined;eventOuting?:boolean;together:(area:ManaverseArea,withMana:boolean)=>void},managedActors?:Partial<Record<import('../core/townCharacters').TownCharacter,import('../core/workforce').TownWalkActor>>){
 const [actors,setActors]=useState(()=>Object.fromEntries(mobileResidentIds.map(id=>[id,initialStaff(id,new Date(),timeZone)])) as Record<MobileResidentId,StaffActor>);
 const homeChoices=useRef<Partial<Record<MobileResidentId,{session:number;activity:ResidentActivity}>>>({});
 const gatheringTime=useRef({id:'',elapsed:0,done:false});
 const escort=useRef<ChildEscort>({active:false}),familyTime=useRef({key:'',elapsed:0,done:false});
 const paused=useRef(new Set<MobileResidentId>());
 const current=useRef(actors),latest=useRef({timeZone,shelter,layout,hangout,eventActive,onDone,chooseHome,gathering,onGathered,originals,cafeGroup,gardenJob,eventPlans,managed,family,managedActors});latest.current={timeZone,shelter,layout,hangout,eventActive,onDone,chooseHome,gathering,onGathered,originals,cafeGroup,gardenJob,eventPlans,managed,family,managedActors};
 useEffect(()=>{let last=performance.now();const timer=window.setInterval(()=>{
  const now=performance.now(),gap=now-last,dt=gap>2500?0:Math.min(250,gap);last=now;const o=latest.current,next={...current.current};
  if(document.visibilityState!=='visible')return;
  for(const id of mobileResidentIds){if(o.managed.includes(id)){const managed=o.managedActors?.[id];if(managed)next[id]={...managed,id,session:next[id].session,hold:0,planKey:undefined,companion:undefined};continue;}next[id]={...next[id],companion:undefined};let plan=workforcePlan(id,new Date(),o.timeZone,o.shelter,o.layout,next[id].session);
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
   if(id==='mira'){const familyPlan=childEscortPlan(next[id],nativeHomePlan,o.family?.guardian(),escort.current,new Date(),o.timeZone,o.shelter,o.family?.eventOuting);escort.current=familyPlan.state;const guardian=o.family?.guardian();const supervisedActivity=escort.current.active&&guardian&&guardian.area===plan.area&&Math.hypot(plan.point.x-guardian.point.x,plan.point.y-guardian.point.y)<=15&&(shared||group||o.eventActive||eventPlan)&&nativeHomePlan.pose!=='sleep';if(!supervisedActivity)plan=familyPlan.plan;}
   if(paused.current.has(id)&&!plan.busy&&!o.shelter&&!o.eventActive&&!next[id].walking)continue;
   const result=stepStaff(next[id],plan,dt,o.layout);next[id]=result.actor;
   if(group&&next[id].area==='cafe'&&!next[id].walking&&Math.hypot(next[id].point.x-group.point.x,next[id].point.y-group.point.y)<.3)next[id].facing=group.point.x<50?1:-1;
   if(id==='mira'&&next[id].pose!=='sleep'){const guardian=o.family?.guardian(),withMana=familyTogether(next[id],guardian)&&familyTogether(next[id],o.family?.peer?.()),key=`${journalClock(new Date(),o.timeZone).date}:${next[id].area}:${withMana?'mana':'luna'}`;if(familyTime.current.key!==key)familyTime.current={key,elapsed:0,done:false};if(familyTogether(next[id],guardian))next[id].companion=withMana?'mana':'luna';if(document.visibilityState==='visible'&&familyTogether(next[id],guardian)){familyTime.current.elapsed+=dt;if(!familyTime.current.done&&familyTime.current.elapsed>=40000){familyTime.current.done=true;o.family?.together(next[id].area,withMana);}}else familyTime.current.elapsed=0;}
   if(result.completed&&!(o.hangout?.owner===id)&&!shared&&!group&&!gardening&&!o.eventActive&&!eventPlan)o.onDone(id,result.completed,next[id].area);
  }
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
 },150);return ()=>window.clearInterval(timer);},[]);
 function drop(id:MobileResidentId,point:{x:number;y:number}){const a=current.current[id];if(a.walking||a.pose==='sleep')return;current.current={...current.current,[id]:{...a,point,route:undefined,from:undefined,hold:0}};setActors(current.current);}
 return {actors,drop,isPaused:(id:MobileResidentId)=>paused.current.has(id),pause:(id:MobileResidentId,value:boolean)=>{if(value)paused.current.add(id);else paused.current.delete(id);},free:(id:MobileResidentId)=>!paused.current.has(id)&&!workforcePlan(id,new Date(),timeZone,shelter,layout).busy&&!actors[id].walking};
}
