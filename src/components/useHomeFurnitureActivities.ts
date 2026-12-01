import {commitmentWindowAvailable} from '../core/residentCommitments';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState,type RoomObject} from '../core/companionRoom';
import {homeFurnitureChoicePrompt,homeFurnitureDue,homeFurnitureOptions,homeFurnitureSessionPlan,homeFurnitureWindow,readHomeFurnitureChoice,startHomeFurnitureSession,validateHomeFurnitureActivities,type HomeFurnitureApproach,type HomeFurnitureOption,type HomeFurnitureSession,type HomeFurnitureUse} from '../core/homeFurnitureActivities';
import {atImprovementHome} from '../core/homeImprovements';
import {roomEconomy} from '../core/townEconomy';
import {townCharacterIds,type TownCharacter} from '../core/townCharacters';
import {stepStaff,type GatheringPresence} from '../core/workforce';
import {journalClock} from '../core/clock';
import {manaverseWalkRoute} from '../core/manaverseNavigation';
import type {FreeTimeMode} from '../core/freeTimeChoices';
import type {CustomTownEvent} from '../core/townEvents';
import type {OfficeLayout} from '../core/manaverseStreet';
import {useSceneTask} from './useSceneTask';
import {returnActivitySpot} from '../core/returnActivitySpot';

type Runtime={enabled:boolean;ready:boolean;busy:boolean;events:readonly CustomTownEvent[];objects:readonly RoomObject[];layout?:OfficeLayout;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;mode:(id:TownCharacter)=>FreeTimeMode|undefined;approach:(choice:HomeFurnitureOption)=>HomeFurnitureApproach|undefined;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(use:HomeFurnitureUse,choice:HomeFurnitureOption)=>void};
export function useHomeFurnitureActivities(room:RefObject<RoomState>,timeZone:string,lease:RefObject<AbortController|undefined>,runtime:()=>Runtime){
 const latest=useRef({runtime,timeZone});latest.current={runtime,timeZone};const active=useRef<HomeFurnitureSession|undefined>(undefined),epoch=useRef(0),[session,setSession]=useState<HomeFurnitureSession>();
 const move=(s:HomeFurnitureSession|undefined)=>{active.current=s;setSession(s);};
 function choices(owner:TownCharacter){const s=latest.current.runtime();return homeFurnitureOptions(room.current.homeImprovements?.goals??[],roomEconomy(room.current).processed,validateHomeFurnitureActivities(room.current.homeFurnitureActivities),owner,latest.current.timeZone,new Date(),s.mode(owner));}
 function windowOkay(owner:TownCharacter){if(!commitmentWindowAvailable(room.current,[owner],Date.now(),Date.now()+2*60000))return false;const s=latest.current.runtime();return homeFurnitureWindow(owner,new Date(),latest.current.timeZone,s.events);}
 useSceneTask(true,true,120_000,lease,async signal=>{
  const s=latest.current.runtime(),state=validateHomeFurnitureActivities(room.current.homeFurnitureActivities);if(!s.enabled||!s.ready||s.busy||active.current||document.visibilityState!=='visible')return;
  const owner=townCharacterIds.filter(id=>s.free(id)&&atImprovementHome(id,s.presence()[id])&&homeFurnitureDue(state,id)&&choices(id).length&&windowOkay(id)).sort((a,b)=>(state.attempts[a]??'').localeCompare(state.attempts[b]??''))[0];if(!owner)return;
  const available=choices(owner).filter(c=>{const target=s.approach(c),p=s.presence()[owner]!;return target&&manaverseWalkRoute(p.area,p.point,target,p.area==='bedroom'?s.objects:undefined,s.layout).length;});if(!available.length)return;
  room.current={...room.current,homeFurnitureActivities:{...state,attempts:{...state.attempts,[owner]:new Date().toISOString()}}};saveRoom(room.current);const requestEpoch=epoch.current;
  const choice=readHomeFurnitureChoice(await s.decide(owner,homeFurnitureChoicePrompt(owner,available,s.mode(owner)),signal),available),live=latest.current.runtime();
  if(!choice||signal.aborted||requestEpoch!==epoch.current||!live.enabled||live.busy||active.current||document.visibilityState!=='visible'||!live.free(owner)||!atImprovementHome(owner,live.presence()[owner])||!choices(owner).some(c=>c.id===choice.id&&c.goal.installedAt===choice.goal.installedAt&&c.goal.reason===choice.goal.reason&&c.goal.spot===choice.goal.spot)||!windowOkay(owner))return;
  const target=live.approach(choice),p=live.presence()[owner]!;if(!target||!manaverseWalkRoute(p.area,p.point,target,p.area==='bedroom'?live.objects:undefined,live.layout).length)return;
  move(startHomeFurnitureSession(choice,p,target));
 });
 const schedule=useRef({key:'',okay:false});
 useEffect(()=>{
  const interrupt=()=>{if(document.visibilityState!=='visible'){epoch.current++;if(active.current)move({...active.current,phase:'returning',elapsed:0});}};
  document.addEventListener('visibilitychange',interrupt);let previous=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now(),dt=now-previous;previous=now;let s=active.current;if(!s)return;const live=latest.current.runtime();
   if(!live.enabled||document.visibilityState!=='visible'){if(s.phase!=='returning')move({...s,phase:'returning',elapsed:0});return;}
   const key=JSON.stringify([s.actor.id,Math.floor(Date.now()/30000),latest.current.timeZone,live.events]);if(schedule.current.key!==key)schedule.current={key,okay:windowOkay(s.actor.id)};
   const source=choices(s.actor.id).find(c=>c.id===s!.choice.id),validSource=source&&source.goal.item===s.choice.goal.item&&source.goal.installedAt===s.choice.goal.installedAt&&source.goal.spot===s.choice.goal.spot&&source.goal.reason===s.choice.goal.reason;
   const approach=source&&live.approach(source),sameSpot=approach&&Math.hypot(approach.x-s.target.x,approach.y-s.target.y)<.1&&(approach.facing===undefined||approach.facing===s.facing);
   if(s.phase!=='returning'&&(live.busy||!schedule.current.okay||!validSource||!sameSpot||Date.now()>=s.deadline||!Number.isFinite(dt)||dt<=0||dt>2500))s={...s,phase:'returning',elapsed:0};
   const delta=Number.isFinite(dt)?Math.max(0,Math.min(250,dt)):0;
   if(s.phase==='returning')s={...s,origin:{...s.origin,point:returnActivitySpot(s.actor,s.origin,live.layout,s.actor.area==='bedroom'?live.objects:undefined)}};
   const actor=stepStaff(s.actor,homeFurnitureSessionPlan(s),delta,live.layout,s.actor.area==='bedroom'?live.objects:undefined).actor;s={...s,actor};
   const target=homeFurnitureSessionPlan(s).point,arrived=!actor.walking&&!actor.blocked&&actor.area===s.origin.area&&Math.hypot(actor.point.x-target.x,actor.point.y-target.y)<.1;
   if(!arrived){s.elapsed=0;move(s);return;}
   if(s.phase==='returning'){move(undefined);return;}
   if(s.phase==='walking'){move({...s,actor:{...actor,facing:s.facing},phase:'using',elapsed:0});return;}
   s={...s,actor:{...s.actor,facing:s.facing}};
   s.elapsed+=delta;const duration=s.choice.goal.item==='lamp'?30_000:12_000;
   if(s.elapsed>=duration){
    const state=validateHomeFurnitureActivities(room.current.homeFurnitureActivities),day=journalClock(new Date(),latest.current.timeZone).date,use:HomeFurnitureUse={id:`home-use:${s.choice.goal.id}:${day}`,goalId:s.choice.goal.id,owner:s.actor.id,kind:s.choice.kind,at:new Date().toISOString(),day};
    if(!state.uses.some(u=>u.id===use.id)){room.current={...room.current,homeFurnitureActivities:{...state,uses:[...state.uses,use].slice(-120)}};saveRoom(room.current);move({...s,phase:'returning',completed:true,elapsed:0});live.done(use,s.choice);return;}
    s={...s,phase:'returning',elapsed:0};
   }
   move(s);
  },150);
  return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',interrupt);};
 },[room]);
 return {session,managed:(id:TownCharacter)=>session?.actor.id===id};
}
