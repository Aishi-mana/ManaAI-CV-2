import {knownSupportPreferences,supportPreferenceContext} from '../core/supportPreferences';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {quietChoices,quietWindow,quietChoicePrompt,readQuietChoice,startQuietSession,returnQuietSession,stepQuietSession,validateQuietCompany,quietCompanyFact,type QuietSession} from '../core/quietCompany';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import type {CustomTownEvent} from '../core/townEvents';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {FreeTimeMode} from '../core/freeTimeChoices';
import {useSceneTask} from './useSceneTask';
type Runtime={enabled:boolean;ready:boolean;busy:boolean;speechBusy?:boolean;sheltering:boolean;area:ManaverseArea;layout?:OfficeLayout;events:readonly CustomTownEvent[];presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;mode:(id:TownCharacter)=>FreeTimeMode|undefined;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export function useQuietCompany(room:RefObject<RoomState>,zone:string,lease:RefObject<AbortController|undefined>,runtime:()=>Runtime){
 const latest=useRef({runtime,zone});latest.current={runtime,zone};const schedule=useRef({key:'',okay:false});const active=useRef<QuietSession|undefined>(undefined),epoch=useRef(0),[session,setSession]=useState<QuietSession>();
 function move(next:QuietSession|undefined){active.current=next;setSession(next);}
 function available(){const s=latest.current.runtime();return s.enabled&&s.ready&&!s.busy&&!s.speechBusy&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&(!s.sheltering||s.area!=='park');}
 function save(records:ReturnType<typeof validateQuietCompany>){room.current={...room.current,quietCompany:records.slice(-120)};saveRoom(room.current);}
 function options(){const s=latest.current.runtime();return quietChoices(room.current.sharedMemories??[],[],s.presence(),s.free,s.mode,s.area,latest.current.zone,s.events,new Date(),s.layout);}
 useSceneTask(true,true,180000,lease,async signal=>{
  const s=latest.current.runtime(),records=validateQuietCompany(room.current.quietCompany);if(active.current||!available())return;
  const choices=quietChoices(room.current.sharedMemories??[],records,s.presence(),s.free,s.mode,s.area,latest.current.zone,s.events,new Date(),s.layout);if(!choices.length)return;
  const eligible=choices.filter(c=>!knownSupportPreferences(room.current).some(p=>p.owner===c.second&&p.knownBy===c.first&&p.kind==='ask-first'));if(!eligible.length)return;
  const c=eligible[Math.floor(Math.random()*eligible.length)],preference=supportPreferenceContext(room.current,c.first,c.second),id=`quiet-company-${c.first}-${c.second}-${new Date().toISOString()}`,before=epoch.current;
  save([...records,{id,first:c.first,second:c.second,area:c.area,attemptedAt:new Date().toISOString(),result:'considered'}]);
  const valid=()=>!signal.aborted&&before===epoch.current&&!active.current&&available()&&supportPreferenceContext(room.current,c.first,c.second)===preference&&!knownSupportPreferences(room.current).some(p=>p.owner===c.second&&p.knownBy===c.first&&p.kind==='ask-first')&&options().some(v=>JSON.stringify(v)===JSON.stringify(c));
  const mark=(result:'alone'|'space')=>save(validateQuietCompany(room.current.quietCompany).map(r=>r.id===id?{...r,result}:r));
  try{const choice=readQuietChoice(await s.decide(c.first,quietChoicePrompt(c)+preference+' This path has no spoken request. If an explicit ask-first preference applies, choose alone. Never join merely because they once said quiet company helps; the other person still chooses freshly.',signal));if(!choice||!valid())return;if(choice==='alone'){mark('alone');return;}
   const reply=readQuietChoice(await latest.current.runtime().decide(c.second,quietChoicePrompt(c,true),signal),true);if(!reply||!valid())return;if(reply==='space'){mark('space');return;}move(startQuietSession(id,c));
  }catch{/* A failed choice does not imply company or agreement. */}
 });
 useEffect(()=>{
  const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;if(active.current)move(returnQuietSession(active.current));}};document.addEventListener('visibilitychange',hidden);let previous=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now(),dt=now-previous;previous=now;let s=active.current;if(!s)return;const live=latest.current.runtime();
   if(!live.enabled||document.visibilityState!=='visible'){if(s.phase!=='returning')move(returnQuietSession(s));return;}
   const c=s.choice,key=JSON.stringify([c.first,c.second,latest.current.zone,Math.floor(Date.now()/15000),live.events]);if(schedule.current.key!==key)schedule.current={key,okay:quietWindow(c.first,c.second,latest.current.zone,live.events)};
   const valid=!live.busy&&live.area===c.area&&(!live.sheltering||c.area!=='park')&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!['rest','project'].includes(live.mode(c.first)??'')&&!['rest','project'].includes(live.mode(c.second)??'')&&schedule.current.okay&&Date.now()<s.deadline&&Number.isFinite(dt)&&dt>0&&dt<=2500;
   if(s.phase!=='returning'&&!valid)s=returnQuietSession(s);
   const result=stepQuietSession(s,Math.max(0,Math.min(250,Number.isFinite(dt)?dt:0)),live.layout);move(result.session);
   if(result.finished&&!s.completed){save(validateQuietCompany(room.current.quietCompany).map(r=>r.id===s!.id?{...r,result:'completed',completedAt:new Date().toISOString()}:r));live.done(s.id,quietCompanyFact(c),[c.first,c.second]);}
  },150);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};
 },[room]);
 return {session,managed:(id:TownCharacter)=>!!session?.actors[id]};
}
