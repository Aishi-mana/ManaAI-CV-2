import {interestRoutineContext} from '../core/interestRoutines';
import {residentCommitmentContext} from '../core/residentCommitments';
import {useRef,useState,type RefObject} from 'react';
import type {RoomState} from '../core/companionRoom';
import {roomSleepNight,saveRoom} from '../core/companionRoom';
import {nextTownDecisionOwner,recordTownDecisionAttempt} from '../core/townDecisionFairness';
import {eveningWindDown} from '../core/eveningWindDown';
import {townCharacterIds,type TownCharacter} from '../core/townCharacters';
import {validateFreeTimeChoices,freeTimeContext,effectiveFreeTimeChoice,freeTimeSocialAllowed,type FreeTimeChoice,type FreeTimeContext} from '../core/freeTimeChoices';
import {useSceneTask} from './useSceneTask';

type Options={room:RefObject<RoomState>;enabled:boolean;ready:boolean;timeZone:string;lease:RefObject<AbortController|undefined>;core:(owner:TownCharacter)=>string[];preference?:(owner:TownCharacter)=>string;free:(owner:TownCharacter)=>boolean;choose:(owner:TownCharacter,context:FreeTimeContext,signal:AbortSignal)=>Promise<FreeTimeChoice|undefined>};
/** Short-lived saved intentions, never completion evidence or a second movement controller. */
export function useFreeTimeChoices(options:Options){
 const [choices,setChoices]=useState<Partial<Record<TownCharacter,FreeTimeChoice>>>(()=>validateFreeTimeChoices(options.room.current.freeTimeChoices));
 const latest=useRef(options);latest.current=options;
 const decisions=useRef(choices);decisions.current=choices;
 const context=(owner:TownCharacter)=>{const s=latest.current,preference=s.preference?.(owner),base=freeTimeContext(owner,s.core(owner),s.room.current.personalGoals??[],s.room.current.sharedMemories??[],s.timeZone,new Date(),s.room.current.energy),workload=residentCommitmentContext(s.room.current,owner,s.timeZone);return {...base,sources:[...base.sources,interestRoutineContext(s.room.current.residentAfternoons,owner,s.timeZone),workload].filter(Boolean),...(preference?{preference}:{})};};
 const get=(owner:TownCharacter)=>effectiveFreeTimeChoice(decisions.current[owner],context(owner));
 const awake=()=>!roomSleepNight(new Date(),latest.current.timeZone)&&!eveningWindDown(new Date(),latest.current.timeZone);
 useSceneTask(options.enabled,options.ready,120_000,options.lease,async signal=>{
  const s=latest.current;if(!s.enabled||!awake())return;
  const owner=nextTownDecisionOwner(s.room.current.townDecisionAttempts,'freeTime',townCharacterIds.filter(owner=>s.free(owner)&&!get(owner)));
  if(!owner)return;
  const before=context(owner);s.room.current={...s.room.current,townDecisionAttempts:recordTownDecisionAttempt(s.room.current.townDecisionAttempts,'freeTime',owner)};saveRoom(s.room.current);
  const choice=await s.choose(owner,before,signal);
  if(signal.aborted||!latest.current.enabled||!awake()||!latest.current.free(owner)||document.visibilityState!=='visible'||!choice)return;
  // A changed or forgotten source while thinking invalidates the proposed intention.
  const after=context(owner);
  if(JSON.stringify({sources:after.sources,project:after.project,preference:after.preference})!==JSON.stringify({sources:before.sources,project:before.project,preference:before.preference}))return;
  const valid=effectiveFreeTimeChoice(choice,before);if(!valid)return;
  decisions.current={...decisions.current,[owner]:valid};latest.current.room.current={...latest.current.room.current,freeTimeChoices:validateFreeTimeChoices(decisions.current)};saveRoom(latest.current.room.current);setChoices(decisions.current);
 });
 return {get,socialAllowed:(owner:TownCharacter)=>freeTimeSocialAllowed(get(owner))};
}
