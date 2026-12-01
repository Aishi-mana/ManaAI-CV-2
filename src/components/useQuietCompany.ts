import {commitmentWindowAvailable} from '../core/residentCommitments';
import {residentBoundaryAllows,withResidentBoundary} from '../core/residentBoundaries';
import {validateGentleCheckins,type GentleCheckin} from '../core/gentleCheckins';
import {supportEvidence,supportSpaceActive,listeningPrompt,readListening,supportDoneFact} from '../core/supportFollowthrough';
import {knownSupportPreferences,supportPreferenceContext} from '../core/supportPreferences';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {companyApproach,quietChoices,quietWindow,quietChoicePrompt,readQuietChoice,startQuietSession,returnQuietSession,stepQuietSession,validateQuietCompany,quietCompanyFact,type QuietSession} from '../core/quietCompany';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import type {CustomTownEvent} from '../core/townEvents';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {FreeTimeMode} from '../core/freeTimeChoices';
import {useSceneTask} from './useSceneTask';
type Runtime={enabled:boolean;ready:boolean;busy:boolean;speechBusy?:boolean;canSpeak?:(id:TownCharacter)=>boolean;sheltering:boolean;area:ManaverseArea;layout?:OfficeLayout;events:readonly CustomTownEvent[];presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;mode:(id:TownCharacter)=>FreeTimeMode|undefined;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export function useQuietCompany(room:RefObject<RoomState>,zone:string,lease:RefObject<AbortController|undefined>,runtime:()=>Runtime){
 const latest=useRef({runtime,zone});latest.current={runtime,zone};const schedule=useRef({key:'',okay:false});const active=useRef<QuietSession|undefined>(undefined),epoch=useRef(0),[session,setSession]=useState<QuietSession>();
 function move(next:QuietSession|undefined){const old=active.current;if(old?.support&&!old.completed&&!next?.completed&&next?.phase==='returning'&&old.phase!=='returning')updateSupport(old.support.sourceId,{supportState:'interrupted',supportFinishedAt:new Date().toISOString()});active.current=next;setSession(next);}
 function worldAvailable(){const s=latest.current.runtime();return s.enabled&&!s.busy&&!s.speechBusy&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay');}
 function available(){return latest.current.runtime().ready&&worldAvailable();}
 function save(records:ReturnType<typeof validateQuietCompany>){room.current={...room.current,quietCompany:records.slice(-120)};saveRoom(room.current);}
 function choices(records:ReturnType<typeof validateQuietCompany>){const s=latest.current.runtime();return ['park','library'].flatMap(area=>s.sheltering&&area==='park'?[]:quietChoices(room.current.sharedMemories??[],records,s.presence(),s.free,s.mode,area,latest.current.zone,s.events,new Date(),s.layout));}
 function options(){return choices([]).filter(c=>commitmentWindowAvailable(room.current,[c.first,c.second],Date.now(),Date.now()+2*60000)&&residentBoundaryAllows(room.current,c.first,c.second));}
 function supportRecords(){return validateGentleCheckins(room.current.gentleCheckins);}
 function updateSupport(sourceId:string,patch:Partial<GentleCheckin>){room.current={...room.current,gentleCheckins:supportRecords().map(r=>r.sourceId===sourceId?{...r,...patch}:r)};saveRoom(room.current);}
 function supportOptions(friend:TownCharacter,owner:TownCharacter):readonly ('quiet-company'|'listen')[]{const s=latest.current.runtime(),area=s.presence()[owner]?.area;return !!area&&(!s.sheltering||area!=='park')&&!active.current&&s.enabled&&!s.busy&&commitmentWindowAvailable(room.current,[friend,owner],Date.now(),Date.now()+2*60000)&&s.free(friend)&&s.free(owner)&&quietWindow(friend,owner,latest.current.zone,s.events)&&companyApproach(friend,owner,s.presence(),area,s.layout)?['quiet-company','listen']:[];}
 useEffect(()=>{const old=supportRecords();if(old.some(r=>r.supportState==='accepted'||r.supportState==='doing')){room.current={...room.current,gentleCheckins:old.map(r=>r.supportState==='accepted'||r.supportState==='doing'?{...r,supportState:'interrupted' as const,supportFinishedAt:new Date().toISOString()}:r)};saveRoom(room.current);}},[]);
 const listeningTried=useRef<string|undefined>(undefined);
 useSceneTask(session?.support?.kind==='listen'&&session.phase==='together'&&!session.listening,true,1000,lease,async signal=>{
  const current=active.current,live=latest.current.runtime();if(!current?.support||current.support.kind!=='listen'||current.phase!=='together'||current.listening||listeningTried.current===current.id||!live.ready||live.busy||document.visibilityState!=='visible')return;
  listeningTried.current=current.id;const c=current.choice,request=supportRecords().find(r=>r.sourceId===current.support!.sourceId),requestEpoch=epoch.current;if(!request)return;
  const valid=()=>!(latest.current.runtime().canSpeak&&(!latest.current.runtime().canSpeak!(c.first)||!latest.current.runtime().canSpeak!(c.second)))&&!signal.aborted&&requestEpoch===epoch.current&&active.current?.id===current.id&&active.current.phase==='together'&&latest.current.runtime().enabled&&!latest.current.runtime().busy&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&supportEvidence(supportRecords().find(r=>r.sourceId===current.support!.sourceId)??request)===current.support!.evidence&&supportRecords().some(r=>r.sourceId===current.support!.sourceId&&r.supportState==='doing');
  const stop=()=>{if(active.current?.id===current.id){updateSupport(current.support!.sourceId,{supportState:'interrupted',supportFinishedAt:new Date().toISOString()});move(returnQuietSession(active.current));}};
  if(live.canSpeak&&(!live.canSpeak(c.first)||!live.canSpeak(c.second))){stop();return;}
  try{const owner=readListening(await live.decide(c.second,listeningPrompt(c.second,c.first,false,request.replyText??''),signal));if(!valid()){stop();return;}if(!owner||owner.action==='space'){if(owner?.action==='space')room.current=withResidentBoundary(room.current,c.first,c.second,current.id+':space');stop();return;}
   const friend=readListening(await latest.current.runtime().decide(c.first,listeningPrompt(c.second,c.first,true,owner.text),signal),true);if(!valid()){stop();return;}if(!friend||friend.action==='stop'){stop();return;}move({...active.current!,listening:{lines:[owner.text,friend.text],phase:0,elapsed:0}});
  }catch{stop();}
 });
 useSceneTask(true,true,180000,lease,async signal=>{
  const s=latest.current.runtime(),records=validateQuietCompany(room.current.quietCompany);if(active.current||!available())return;
  const candidates=choices(records);if(!candidates.length)return;
  const eligible=candidates.filter(c=>residentBoundaryAllows(room.current,c.first,c.second)&&!supportSpaceActive(supportRecords(),c.first,c.second)&&!knownSupportPreferences(room.current).some(p=>p.owner===c.second&&p.knownBy===c.first&&p.kind==='ask-first'));if(!eligible.length)return;
  const c=eligible[Math.floor(Math.random()*eligible.length)],preference=supportPreferenceContext(room.current,c.first,c.second),id=`quiet-company-${c.first}-${c.second}-${new Date().toISOString()}`,before=epoch.current;
  save([...records,{id,first:c.first,second:c.second,area:c.area,attemptedAt:new Date().toISOString(),result:'considered'}]);
  const valid=()=>!supportSpaceActive(supportRecords(),c.first,c.second)&&!signal.aborted&&before===epoch.current&&!active.current&&available()&&supportPreferenceContext(room.current,c.first,c.second)===preference&&!knownSupportPreferences(room.current).some(p=>p.owner===c.second&&p.knownBy===c.first&&p.kind==='ask-first')&&options().some(v=>JSON.stringify(v)===JSON.stringify(c));
  const mark=(result:'alone'|'space')=>save(validateQuietCompany(room.current.quietCompany).map(r=>r.id===id?{...r,result}:r));
  try{const choice=readQuietChoice(await s.decide(c.first,quietChoicePrompt(c)+preference+' This path has no spoken request. If an explicit ask-first preference applies, choose alone. Never join merely because they once said quiet company helps; the other person still chooses freshly.',signal));if(!choice||!valid())return;if(choice==='alone'){mark('alone');return;}
   const reply=readQuietChoice(await latest.current.runtime().decide(c.second,quietChoicePrompt(c,true),signal),true);if(!reply||!valid())return;if(reply==='space'){room.current=withResidentBoundary(room.current,c.first,c.second,id);mark('space');return;}move(startQuietSession(id,c));
  }catch{/* A failed choice does not imply company or agreement. */}
 });
 useEffect(()=>{
  const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;if(active.current)move(returnQuietSession(active.current));}};document.addEventListener('visibilitychange',hidden);let previous=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now(),dt=now-previous;previous=now;let s=active.current;const live=latest.current.runtime();if(!s){
    const request=supportRecords().find(r=>r.acceptedSupport&&r.acceptedSupport!=='space'&&r.supportState==='accepted');if(!request)return;
    if(!worldAvailable()||!request.completedAt||Date.now()-Date.parse(request.completedAt)>120000||Date.now()<Date.parse(request.completedAt)||!supportOptions(request.friend,request.owner).length){updateSupport(request.sourceId,{supportState:'interrupted',supportFinishedAt:new Date().toISOString()});return;}
    const choice=companyApproach(request.friend,request.owner,live.presence(),live.presence()[request.owner]?.area??'',live.layout);if(!choice)return;const next=startQuietSession(`support-${request.acceptedSupport==='listen'?'listen':'quiet'}-${request.friend}-${request.owner}-${Date.now()}`,choice);next.support={sourceId:request.sourceId,kind:request.acceptedSupport as 'quiet-company'|'listen',evidence:supportEvidence(request),modes:[live.mode(request.friend),live.mode(request.owner)]};updateSupport(request.sourceId,{supportState:'doing'});move(next);return;
   }
   if(!live.enabled||document.visibilityState!=='visible'){if(s.phase!=='returning')move(returnQuietSession(s));return;}
   const c=s.choice,key=JSON.stringify([c.first,c.second,latest.current.zone,Math.floor(Date.now()/15000),live.events]);if(schedule.current.key!==key)schedule.current={key,okay:quietWindow(c.first,c.second,latest.current.zone,live.events)};
   const valid=!live.busy&&(!live.sheltering||c.area!=='park')&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&(s.support?live.mode(c.first)===s.support.modes[0]&&live.mode(c.second)===s.support.modes[1]&&supportRecords().some(r=>r.sourceId===s!.support!.sourceId&&r.supportState==='doing'&&supportEvidence(r)===s!.support!.evidence):!['rest','project'].includes(live.mode(c.first)??'')&&!['rest','project'].includes(live.mode(c.second)??''))&&(!s.support||s.support.kind!=='listen'||s.phase!=='together'||!live.canSpeak||live.canSpeak(c.first)&&live.canSpeak(c.second))&&schedule.current.okay&&Date.now()<s.deadline&&Number.isFinite(dt)&&dt>0&&dt<=2500;
   if(s.phase!=='returning'&&!valid)s=returnQuietSession(s);
   const result=stepQuietSession(s,Math.max(0,Math.min(250,Number.isFinite(dt)?dt:0)),live.layout);move(result.session);
   if(result.finished&&!s.completed){if(s.support){const lines=s.listening?.lines;updateSupport(s.support.sourceId,{supportState:'completed',supportFinishedAt:new Date().toISOString(),...(s.support.kind==='listen'&&lines?{supportLines:[{speaker:c.second,text:lines[0]},{speaker:c.first,text:lines[1]}]}:{})});live.done(s.id,supportDoneFact(c.second,c.first,s.support.kind),[c.first,c.second]);}else{save(validateQuietCompany(room.current.quietCompany).map(r=>r.id===s!.id?{...r,result:'completed',completedAt:new Date().toISOString()}:r));live.done(s.id,quietCompanyFact(c),[c.first,c.second]);}}
  },150);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};
 },[room]);
 return {session,supportOptions,managed:(id:TownCharacter)=>!!session?.actors[id]};
}
