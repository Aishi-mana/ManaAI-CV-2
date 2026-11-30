import {useEffect,useRef,useState} from 'react';
import {residentOfficeHours} from '../core/manaverseRoutine';
import {journalClock} from '../core/clock';
import {officeWorkstation} from '../core/officeWalk';
import {stepStaff,type TownWalkActor,type GatheringPresence} from '../core/workforce';
import type {OfficeLayout} from '../core/manaverseStreet';

type Session={actor:TownWalkActor;origin:GatheringPresence;returning:boolean};
type Runtime={enabled:boolean;available:boolean;interrupted:boolean;presence:()=>GatheringPresence|undefined;layout?:OfficeLayout};
/** Scheduled work uses the common walker and hands back at the exact paused home feet. */
export function useResidentOffice(timeZone:string,runtime:()=>Runtime){
 const latest=useRef({timeZone,runtime});latest.current={timeZone,runtime};
 const active=useRef<Session|undefined>(undefined),[session,setSession]=useState<Session>();
 useEffect(()=>{let previous=performance.now();const timer=window.setInterval(()=>{
  const stamp=performance.now(),gap=stamp-previous;previous=stamp;const r=latest.current.runtime();
  if(!r.enabled||document.visibilityState!=='visible')return;
  const due=residentOfficeHours('lyra',journalClock(new Date(),latest.current.timeZone));let s=active.current;
  if(!s){const p=r.presence();if(!due||!r.available||r.interrupted||!p||p.area!=='library'&&p.area!=='lyra-room'||p.walking||p.blocked)return;
   s={origin:{...p,point:{...p.point}},returning:false,actor:{id:'lyra',area:p.area,point:{...p.point},facing:1,walking:false,pose:'idle',status:'Lyra is going to review work with the workforce.',elapsed:0,hold:0,session:0}};
  }
  if(!due||r.interrupted)s={...s,returning:true};
  const point=s.returning?s.origin.point:officeWorkstation('lyra',r.layout);if(!point)return;
  const plan={area:s.returning?s.origin.area:'office' as const,point,pose:s.returning?'idle':'read',busy:true,status:s.returning?'Lyra is walking back to her library.':'Lyra is reviewing designs and guiding the workforce at her own desk.'};
  const actor=stepStaff(s.actor,plan,gap>2500?0:Math.max(0,Math.min(250,gap)),r.layout).actor;s={...s,actor};
  if(s.returning&&actor.area===s.origin.area&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-s.origin.point.x,actor.point.y-s.origin.point.y)<.1)s=undefined;
  active.current=s;setSession(s);
 },150);return ()=>window.clearInterval(timer);},[]);
 const actor=session?.actor,working=!!actor&&!session!.returning&&actor.area==='office'&&!actor.walking&&!actor.blocked&&actor.pose==='read';
 return {session,actor,working};
}
