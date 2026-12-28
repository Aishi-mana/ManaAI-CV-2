import {interestDirectionCandidates,interestDirectionPrompt,activeInterestDirections,validateInterestDirections} from '../core/interestDirections';
import {interestPerspectives,interestPerspectiveContext,interestPerspectiveSessionContext,interestPerspectiveGrounded} from '../core/interestPerspectives';
import {interestStepGrounded,interestStepContext} from '../core/interestSteps';
import {sharedResponseContext} from '../core/sharedInterestResponses';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState,type RoomObject} from '../core/companionRoom';
import {afternoonContext,afternoonDue,afternoonOptions,afternoonPrompt,afternoonWindow,readAfternoonChoice,validateResidentAfternoons,type ResidentAfternoon} from '../core/residentAfternoons';
import {townCharacterIds,type TownCharacter} from '../core/townCharacters';
import {stepStaff,type TownWalkActor,type GatheringPresence} from '../core/workforce';
import {isDestinationOuting,isOutdoorDestinationOuting} from '../core/residentDestinationOutings';
import {returnActivitySpot} from '../core/returnActivitySpot';
import {roomEconomy,townEconomyContext} from '../core/townEconomy';
import type {CustomTownEvent} from '../core/townEvents';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {FreeTimeMode} from '../core/freeTimeChoices';
import {useSceneTask} from './useSceneTask';
import {reflectionDue,interestReflectionPrompt,readInterestReflection} from '../core/residentInterests';
import {characterWindowAvailable} from '../core/characterGatherings';
import {validateResidentTownProjects} from '../core/residentTownProjects';

type Session={plan:ResidentAfternoon;actor:TownWalkActor;origin:GatheringPresence;phase:'walking'|'using'|'returning';elapsed:number};
type Options={enabled:boolean;ready:boolean;busy:boolean;sheltering:boolean;events:readonly CustomTownEvent[];objects:readonly RoomObject[];layout?:OfficeLayout;presence:()=>Partial<Record<TownCharacter,GatheringPresence>>;free:(id:TownCharacter)=>boolean;mode:(id:TownCharacter)=>FreeTimeMode|undefined;interests:(id:TownCharacter)=>string[];decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(plan:ResidentAfternoon)=>void};
export function useResidentAfternoons(room:RefObject<RoomState>,zone:string,lease:RefObject<AbortController|undefined>,runtime:()=>Options){
 const latest=useRef({runtime,zone});latest.current={runtime,zone};const active=useRef<Session|undefined>(undefined),[session,setSession]=useState<Session>();const [,refresh]=useState(0);
 const state=()=>validateResidentAfternoons(room.current.residentAfternoons,room.current.smallNews);
 const move=(s:Session|undefined)=>{active.current=s;setSession(s);};
 const put=(p:ResidentAfternoon)=>{const saved=state();room.current={...room.current,residentAfternoons:{...saved,plans:[...saved.plans.filter(row=>row.id!==p.id),p].slice(-120)}};saveRoom(room.current);};
 const end=(s:Session,status:'completed'|'interrupted')=>{const p=state().plans.find(p=>p.id===s.plan.id);if(!p||p.status!=='doing')return;put({...p,status,endedAt:new Date(Math.max(Date.parse(p.createdAt),Math.min(Date.now(),Date.parse(p.deadline)))).toISOString()});if(status==='completed')latest.current.runtime().done({...p,status,endedAt:new Date().toISOString()});};
 const choices=(id:TownCharacter)=>{const s=latest.current.runtime(),pavilionComplete=!!validateResidentTownProjects(room.current.residentTownProjects,roomEconomy(room.current).processed).project?.completedAt;return afternoonOptions(id,state(),s.sheltering,s.mode(id),room.current.energy,pavilionComplete);};
 useEffect(()=>{const saved=state();if(saved.plans.some(p=>p.status==='doing')){room.current={...room.current,residentAfternoons:{...saved,plans:saved.plans.map(p=>p.status==='doing'?{...p,status:'interrupted' as const,endedAt:new Date(Math.max(Date.parse(p.createdAt),Math.min(Date.now(),Date.parse(p.deadline)))).toISOString()}:p)}};saveRoom(room.current);}},[]);
 useSceneTask(true,true,120000,lease,async signal=>{
  const s=latest.current.runtime(),saved=state();if(!s.enabled||!s.ready||s.busy||active.current||document.visibilityState!=='visible')return;
  const reflection=reflectionDue(saved).find(p=>s.free(p.owner)&&s.mode(p.owner)!=='rest'&&characterWindowAvailable([p.owner],new Date().toISOString(),new Date(Date.now()+60000).toISOString(),latest.current.zone,s.events));
  if(reflection){
   const snapshot=JSON.stringify(reflection);room.current={...room.current,residentAfternoons:{...saved,interestAttempts:[...(saved.interestAttempts??[]),reflection.id].slice(-120)}};saveRoom(room.current);
   const reflectionContext=interestStepContext(saved,reflection.owner,[reflection.choice])+interestPerspectiveSessionContext(reflection);
   const reaction=readInterestReflection(await s.decide(reflection.owner,interestReflectionPrompt(reflection)+reflectionContext,signal),reflection),live=latest.current.runtime(),current=state();
   if(!reaction||signal.aborted||!live.enabled||live.busy||active.current||document.visibilityState!=='visible'||!live.free(reflection.owner)||live.mode(reflection.owner)==='rest'||JSON.stringify(current.plans.find(p=>p.id===reflection.id))!==snapshot||interestStepContext(current,reflection.owner,[reflection.choice])+interestPerspectiveSessionContext(current.plans.find(p=>p.id===reflection.id)??reflection)!==reflectionContext||!characterWindowAvailable([reflection.owner],new Date().toISOString(),new Date(Date.now()+60000).toISOString(),latest.current.zone,live.events))return;
   room.current={...room.current,residentAfternoons:validateResidentAfternoons({...current,interests:[...(current.interests??[]),reaction]},room.current.smallNews)};saveRoom(room.current);refresh(n=>n+1);return;
  }
  const ids=townCharacterIds.filter(id=>s.free(id)&&afternoonDue(saved,id,latest.current.zone)&&afternoonWindow(room.current,id,latest.current.zone,s.events)&&choices(id).length).sort((a,b)=>(saved.attempts[a]??'').localeCompare(saved.attempts[b]??'')),owner=ids[0];if(!owner)return;
  const perspectives=interestPerspectives(room.current,owner,choices(owner));
  const directions=interestDirectionCandidates(saved,owner,latest.current.zone);
  const options=choices(owner),interests=s.interests(owner),signature=JSON.stringify({options,interests,directions,perspectives,stepContext:interestStepContext(saved,owner,options),energy:owner==='mana'?room.current.energy:undefined});
  room.current={...room.current,residentAfternoons:{...saved,attempts:{...saved.attempts,[owner]:new Date().toISOString()}}};saveRoom(room.current);
  const answer=readAfternoonChoice(await s.decide(owner,afternoonPrompt(owner,options,saved.plans,interests,room.current.energy)+afternoonContext(saved,owner,Date.now(),latest.current.zone)+interestStepContext(saved,owner,options)+sharedResponseContext(room.current,owner)+townEconomyContext(room.current,owner)+interestDirectionPrompt(directions)+interestPerspectiveContext(perspectives),signal),options,perspectives,directions,latest.current.zone),live=latest.current.runtime();
  if(!answer||signal.aborted||!live.enabled||live.busy||active.current||document.visibilityState!=='visible'||!live.free(owner)||!afternoonWindow(room.current,owner,latest.current.zone,live.events)||signature!==JSON.stringify({options:choices(owner),interests:live.interests(owner),directions:interestDirectionCandidates(state(),owner,latest.current.zone),perspectives:interestPerspectives(room.current,owner,choices(owner)),stepContext:interestStepContext(state(),owner,choices(owner)),energy:owner==='mana'?room.current.energy:undefined}))return;
  const origin=live.presence()[owner];if(!origin||origin.walking||origin.blocked)return;
  const {chosenDirection,...activity}=answer;
  if(chosenDirection){const previous=state();room.current={...room.current,residentAfternoons:{...previous,directions:validateInterestDirections([...(previous.directions??[]).filter(d=>d.owner!==owner||d.topic!==chosenDirection.topic),chosenDirection],previous)}};}
  const choice=chosenDirection&&activity.choice.directionId&&activity.choice.interest===chosenDirection.topic?{...activity.choice,directionId:undefined}:activity.choice;
  const at=new Date().toISOString(),plan:ResidentAfternoon={id:'afternoon:'+owner+':'+at,owner,...activity,choice,createdAt:at,deadline:new Date(Date.now()+20*60000).toISOString(),status:'doing'};
  put(plan);move({plan,origin:{...origin,point:{...origin.point}},actor:{...origin,point:{...origin.point},id:owner,facing:1,pose:'idle',status:'Choosing a little time for myself.',walking:false,elapsed:0,hold:0,session:0},phase:'walking',elapsed:0});
 });
 useEffect(()=>{let previous=performance.now();const resetClock=()=>{previous=performance.now();};document.addEventListener('visibilitychange',resetClock);const timer=window.setInterval(()=>{
  const now=performance.now(),dt=now-previous;previous=now;let j=active.current;if(!j)return;if(document.visibilityState!=='visible')return;const s=latest.current.runtime();
  if(j.phase!=='returning'&&(!s.enabled||s.busy||!Number.isFinite(dt)||dt<=0||dt>2500||Date.now()<Date.parse(j.plan.createdAt)||Date.now()>=Date.parse(j.plan.deadline)||!afternoonWindow(room.current,j.plan.owner,latest.current.zone,s.events,new Date(),Date.parse(j.plan.deadline))||s.sheltering&&(j.plan.choice.area==='park'||isOutdoorDestinationOuting(j.plan.choice.area)||j.plan.choice.area==='market'&&j.phase==='walking'||j.plan.choice.area==='town-hall'&&j.phase==='walking')||j.plan.choice.directionId&&!activeInterestDirections(state(),j.plan.owner).some(d=>d.id===j!.plan.choice.directionId)||j.plan.perspective&&j.plan.perspective.approach!=='aside'&&(!interestPerspectiveGrounded(j.plan,room.current.smallNews)||s.mode(j.plan.owner)==='rest'||s.mode(j.plan.owner)==='project'||j.plan.owner==='mana'&&(room.current.energy??100)<=25)||j.plan.choice.step&&(!interestStepGrounded(j.plan,state().plans)||s.mode(j.plan.owner)==='rest'||s.mode(j.plan.owner)==='project'||j.plan.owner==='mana'&&(room.current.energy??100)<=25)||j.plan.choice.continueFrom&&!state().plans.some(p=>p.id===j!.plan.choice.continueFrom&&p.owner===j!.plan.owner&&p.status!=='doing')||state().plans.find(p=>p.id===j!.plan.id)?.status!=='doing')){end(j,'interrupted');j={...j,phase:'returning',elapsed:0,actor:{...j.actor,route:undefined,from:undefined,transfer:undefined,walking:false,elapsed:0}};}
  if(!s.enabled||document.visibilityState!=='visible'){move(j);return;}
  if(j.phase==='returning')j={...j,origin:{...j.origin,point:returnActivitySpot(j.actor,j.origin,s.layout,j.actor.area==='bedroom'?s.objects:undefined)}};
  const target=j.phase==='returning'?j.origin:j.plan.choice;
  const actor=stepStaff(j.actor,{area:target.area,point:target.point,pose:j.phase==='using'?j.plan.choice.pose:'idle',status:j.phase==='using'?j.plan.choice.title:j.phase==='returning'?'Returning after my afternoon time.':'On my way to my afternoon plan.',busy:false},Math.max(0,Math.min(250,dt)),s.layout,j.actor.area==='bedroom'?s.objects:undefined).actor;j={...j,actor};
  const arrived=actor.area===target.area&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-target.point.x,actor.point.y-target.point.y)<.2;
  if(!arrived){move({...j,elapsed:0});return;}if(j.phase==='returning'){move(undefined);return;}
  if(j.phase==='walking'){const saved=state().plans.find(p=>p.id===j!.plan.id),arrivedAt=isDestinationOuting(j.plan.choice.area)?new Date().toISOString():undefined,plan=saved&&arrivedAt?{...saved,arrivedAt}:j.plan;if(arrivedAt&&saved){put(plan);j={...j,plan};}move({...j,phase:'using',elapsed:0});return;}
  j.elapsed+=Math.max(0,Math.min(250,dt));if(j.elapsed>=(j.plan.choice.pose==='window'?30000:60000)){end(j,'completed');move({...j,phase:'returning',elapsed:0});return;}move(j);
 },150);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',resetClock);};},[room]);
 return {session};
}
