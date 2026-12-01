import {useRef,useState,type RefObject} from 'react';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {activityPreferenceSourceKey,effectiveActivityPreference,preferenceMemories,preferenceOwners,preferenceOptions,defaultActivityLikes,validateActivityPreferences,validateActivityPreferenceAttempts,type ActivityPreference} from '../core/activityPreferences';
import type {TownCharacter} from '../core/residentRelationships';
import {useSceneTask} from './useSceneTask';

export function useActivityPreferences(room:RefObject<RoomState>,enabled:boolean,ready:boolean,timeZone:string,lease:RefObject<AbortController|undefined>,core:(owner:TownCharacter)=>string[],choose:(owner:TownCharacter,memories:string[],signal:AbortSignal)=>Promise<ActivityPreference|undefined>){
 const [preferences,setPreferences]=useState(()=>room.current.activityPreferences??{});
 const current=useRef({enabled,timeZone,core});current.current={enabled,timeZone,core};
 useSceneTask(enabled,ready,90_000,lease,async signal=>{
  if(roomSleepNight(new Date(),timeZone))return;
  const attempts=validateActivityPreferenceAttempts(room.current.activityPreferenceAttempts);
  const owner=preferenceOwners.filter(owner=>{
   const memories=preferenceMemories(core(owner)),key=activityPreferenceSourceKey(memories),attempt=attempts[owner];
   if(!memories.length||attempt?.key===key&&Date.now()-Date.parse(attempt.at)<6*60*60_000)return false;
   const saved=effectiveActivityPreference(owner,room.current.activityPreferences??{},memories);
   // Keep a supported preference steady. New evidence can reopen the choice;
   // old saves without a source key get one refresh rather than a daily reroll.
   return !saved||(attempt?attempt.key!==key:Date.now()-Date.parse(saved.updatedAt)>24*60*60_000);
  }).sort((a,b)=>(Date.parse(attempts[a]?.at??'')||0)-(Date.parse(attempts[b]?.at??'')||0))[0];
  if(!owner)return;
  const memories=preferenceMemories(core(owner)),key=activityPreferenceSourceKey(memories);
  room.current={...room.current,activityPreferenceAttempts:{...attempts,[owner]:{at:new Date().toISOString(),key}}};saveRoom(room.current);
  const suggestion=await choose(owner,memories,signal);
  if(signal.aborted||!suggestion||!current.current.enabled||document.visibilityState!=='visible'||roomSleepNight(new Date(),current.current.timeZone)||activityPreferenceSourceKey(current.current.core(owner))!==key)return;
  const next=validateActivityPreferences({...room.current.activityPreferences,[owner]:suggestion});
  if(!effectiveActivityPreference(owner,next,memories))return;
  room.current={...room.current,activityPreferences:next};saveRoom(room.current);setPreferences(next);
 });
 const summaries=preferenceOwners.map(owner=>{
  const saved=effectiveActivityPreference(owner,preferences,core(owner)),likes=saved?.likes??defaultActivityLikes[owner];
  return {owner,likes:preferenceOptions(owner).filter(option=>likes.includes(option.id)).map(option=>option.label),reason:saved?.reason};
 });
 return {preferences,summaries};
}
