import {useEffect,useRef,useState} from 'react';
import {advanceCafeGroup,type CafeGroupProgress} from '../core/cafeGatherings';
import type {CharacterGathering} from '../core/characterGatherings';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
export function useCafeGroupSession(options:{plan?:CharacterGathering;enabled:boolean;presence:()=>Partial<Record<TownCharacter,GatheringPresence>>;aishiPresent:()=>boolean;onComplete:(plan:CharacterGathering,attendees:(TownCharacter|'aishi')[])=>void}){
 const latest=useRef(options);latest.current=options;
 const progress=useRef<CafeGroupProgress|undefined>(undefined);const [arrived,setArrived]=useState<TownCharacter[]>([]);const [together,setTogether]=useState(false);
 useEffect(()=>{
  progress.current=undefined;setArrived([]);setTogether(false);
  if(!options.plan||!options.enabled)return;
  let last=performance.now();
  const tick=()=>{
   const now=performance.now(),dt=now-last;last=now;const s=latest.current;if(!s.plan||!s.enabled)return;
   const result=advanceCafeGroup(progress.current,s.plan,s.presence(),dt,document.visibilityState==='visible',s.aishiPresent());progress.current=result.state;
   setArrived(old=>old.join(':')===result.arrived.join(':')?old:result.arrived);setTogether(result.state.elapsed>0);
   if(result.completed)s.onComplete(s.plan,result.attendees);
  };
  const timer=window.setInterval(tick,200);return ()=>window.clearInterval(timer);
 },[options.plan?.id,options.enabled]);
 return {arrived,together};
}
