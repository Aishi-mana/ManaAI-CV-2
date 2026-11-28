import {useEffect,useRef,useState} from 'react';
import {workforceIds,residentProfiles,type WorkforceId} from '../core/residentProfiles';
import {initialStaff,stepStaff,workforcePlan,type StaffActor,type StaffPlan} from '../core/workforce';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {AishiHangout} from '../core/aishiHangouts';
import {aishiHangoutKinds} from '../core/aishiHangouts';
export function useWorkforce(timeZone:string,shelter:boolean,layout:OfficeLayout|undefined,hangout:AishiHangout|undefined,eventActive:boolean,onDone:(id:WorkforceId,pose:string)=>void){
 const [actors,setActors]=useState(()=>Object.fromEntries(workforceIds.map(id=>[id,initialStaff(id,new Date(),timeZone)])) as Record<WorkforceId,StaffActor>);
 const current=useRef(actors),latest=useRef({timeZone,shelter,layout,hangout,eventActive,onDone});latest.current={timeZone,shelter,layout,hangout,eventActive,onDone};
 useEffect(()=>{let last=performance.now();const timer=window.setInterval(()=>{
  const now=performance.now(),dt=Math.min(250,now-last);last=now;const o=latest.current,next={...current.current};
  for(const id of workforceIds){let plan=workforcePlan(id,new Date(),o.timeZone,o.shelter,o.layout,next[id].session);
   if(o.eventActive&&!o.shelter&&plan.pose!=='sleep')plan={area:'square',point:{x:18+workforceIds.indexOf(id)*12,y:76},pose:'idle',status:`${residentProfiles[id].name} is attending the town event.`,busy:true};
   if(o.hangout?.owner===id&&!plan.busy&&!o.shelter){const area=aishiHangoutKinds[o.hangout.kind].area;plan={area,point:area==='park'?{x:44,y:78}:{x:49,y:75},pose:o.hangout.kind==='read'?'read':'idle',status:`${residentProfiles[id].name} is meeting Aishi.`,busy:false} satisfies StaffPlan;}
   const result=stepStaff(next[id],plan,dt,o.layout);next[id]=result.actor;
   if(result.completed&&!plan.busy&&!(o.hangout?.owner===id))o.onDone(id,result.completed);
  }
  current.current=next;setActors(next);
 },150);return ()=>clearInterval(timer);},[]);
 function drop(id:WorkforceId,point:{x:number;y:number}){const a=current.current[id];if(a.walking||a.pose==='sleep')return;current.current={...current.current,[id]:{...a,point,route:undefined,from:undefined,hold:0}};setActors(current.current);}
 return {actors,drop,free:(id:WorkforceId)=>!workforcePlan(id,new Date(),timeZone,shelter,layout).busy&&!actors[id].walking};
}
