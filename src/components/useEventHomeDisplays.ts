import {useMemo,useRef,useState,type RefObject} from 'react';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {chooseEventDisplay,eventDisplayDue,eventDisplayHome,eventDisplayOptions,eventDisplayPrompt,readEventDisplay,eventDisplayKeepsakes,validateEventHomeDisplays} from '../core/eventHomeDisplays';
import {townCharacterIds,type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import {useSceneTask} from './useSceneTask';
type Options={busy?:()=>boolean;room:RefObject<RoomState>;enabled:boolean;ready:boolean;timeZone:string;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>};
export function useEventHomeDisplays(options:Options){
 const latest=useRef(options);latest.current=options;const [,refresh]=useState(0);
 function save(state:ReturnType<typeof validateEventHomeDisplays>){const s=latest.current;s.room.current={...s.room.current,eventHomeDisplays:state};saveRoom(s.room.current);refresh(n=>n+1);}
 useSceneTask(options.enabled,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!s.enabled||s.busy?.()||document.visibilityState!=='visible'||roomSleepNight(new Date(),s.timeZone))return;
  const now=Date.now(),state=validateEventHomeDisplays(s.room.current.eventHomeDisplays),events=s.room.current.sharedTownEvents??[];
  const owner=townCharacterIds.filter(id=>s.free(id)&&eventDisplayHome(id,s.presence()[id])&&eventDisplayDue(state,events,id,now)).sort((a,b)=>Date.parse(state.checked[a]??'1970-01-01')-Date.parse(state.checked[b]??'1970-01-01'))[0];if(!owner)return;
  const choices=eventDisplayOptions(events,owner,now);save({...state,checked:{...state.checked,[owner]:new Date(now).toISOString()}});
  try{
   const reply=readEventDisplay(await s.decide(owner,eventDisplayPrompt(owner,choices,state.current[owner]),signal),choices);
   const current=latest.current;if(!reply||signal.aborted||!current.enabled||current.busy?.()||document.visibilityState!=='visible'||roomSleepNight(new Date(),current.timeZone)||!current.free(owner)||!eventDisplayHome(owner,current.presence()[owner]))return;
   const next=chooseEventDisplay(validateEventHomeDisplays(current.room.current.eventHomeDisplays),owner,reply.id,reply.reason,current.room.current.sharedTownEvents??[]);if(next)save(next);
  }catch{/* A failed choice keeps only its attempt timing. */}
 });
 return useMemo(()=>{const state=validateEventHomeDisplays(options.room.current.eventHomeDisplays),collection=eventDisplayKeepsakes(state,options.room.current.sharedTownEvents??[]);return {displayed:collection.filter(k=>state.current[k.owner]===k.id),collection};},[options.room.current.eventHomeDisplays,options.room.current.sharedTownEvents]);
}
