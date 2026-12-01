import {useEffect,useRef,useState} from 'react';
import {advanceFamilyEventEscort,type FamilyEventEscort} from '../core/townFamilies';
import type {GatheringPresence} from '../core/workforce';
type Runtime={enabled:boolean;key?:string;guardian?:GatheringPresence;child?:GatheringPresence;available:boolean;shelter:boolean};
/** Coordinate existing walkers: collect at home, accompany, and return before the child's bedtime. */
export function useFamilyEventEscort(zone:string,runtime:()=>Runtime){
 const [state,setState]=useState<FamilyEventEscort>();const current=useRef(state),latest=useRef({zone,runtime});latest.current={zone,runtime};
 useEffect(()=>{
  const tick=()=>{const s=latest.current.runtime();if(!s.enabled||document.visibilityState!=='visible')return;
   const next=advanceFamilyEventEscort(current.current,s.key,s.guardian,s.child,new Date(),latest.current.zone,s.available,s.shelter);
   if(next!==current.current){current.current=next;setState(next);}
  };
  tick();const timer=window.setInterval(tick,250);return ()=>window.clearInterval(timer);
 },[]);
 return {comingHome:!!state&&state.phase!=='outing',outing:state?.phase==='collect'||state?.phase==='outing'};
}
