import {observedSceneDelta} from '../core/observedSceneTime';
import {harvestSupperIngredients,prepareHarvestSupper,harvestSupperMenu} from '../core/harvestSupper';
import {validateCommunityGarden} from '../core/communityGarden';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {journalClock} from '../core/clock';
import {roomEconomy,economyPatch,postCoins,festivalSupplyPrice} from '../core/townEconomy';
import {isRecord} from '../core/validation';
import {advanceSharedTownEvents,availableEventTasks,completeEventTask,createSharedTownEvent,defaultSharedEventDate,nextSharedEvent,eventAssignments,advanceFestivalSession,eventTaskOpen,festivalTaskPrompt,sharedEventDefinitions,validateSharedTownEvents,type SharedTownEvent} from '../core/sharedTownEvents';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import {useSceneTask} from './useSceneTask';
type Runtime={enabled:boolean;ready:boolean;busy:boolean;shelter:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,title:string,fact:string,people:(TownCharacter|'aishi')[])=>void;notify:(id:string,text:string)=>void};
export function useSharedTownEvents(room:RefObject<RoomState>,timeZone:string,runtime:()=>Runtime,lease:RefObject<AbortController|undefined>){
 const [events,setEvents]=useState(()=>validateSharedTownEvents(room.current.sharedTownEvents));
 const [job,setJob]=useState<{event:string;task:string;date:string}>();
 const [feedback,setFeedback]=useState('');
 const live=useRef({runtime,timeZone,job});live.current={runtime,timeZone,job};
 const progress=useRef({key:'',cohort:'',elapsed:0,aishi:0});
 const attempted=useRef(new Map<string,number>());
 function save(next:SharedTownEvent[]){room.current={...room.current,sharedTownEvents:next};saveRoom(room.current);setEvents(next);}
 function replace(next:SharedTownEvent){save((room.current.sharedTownEvents??[]).map(e=>e.id===next.id?next:e));}
 const clock=journalClock(new Date(),timeZone);
 const active=nextSharedEvent(events.filter(e=>e.status!=='completed'||clock.time>='18:00'&&clock.time<'20:00'),clock.date);
 useEffect(()=>{const now=new Date(),old=room.current.sharedTownEvents??[],missing=Object.keys(sharedEventDefinitions).filter(id=>!old.some(e=>e.definition===id&&(e.date>=clock.date||journalClock(new Date(e.createdAt),timeZone).date.slice(0,4)===clock.date.slice(0,4))));if(missing.length)save([...old,...missing.map(id=>createSharedTownEvent(id,defaultSharedEventDate(id,now,timeZone),now)!)]);},[timeZone,clock.date]);
 useSceneTask(true,true,30_000,lease,async signal=>{
  const s=live.current.runtime(),clock=journalClock(new Date(),live.current.timeZone),event=nextSharedEvent((room.current.sharedTownEvents??[]).filter(e=>!['completed','missed'].includes(e.status)),clock.date);
  if(!event||!s.enabled||!s.ready||s.busy||clock.time<'09:00'||clock.time>='20:00'||live.current.job)return;
  if(!event.invitation){
   const raw=await s.decide('edda',`You are Edda, organizing the ${sharedEventDefinitions[event.definition].title} for ${event.date}, 18:00–20:00 in ${sharedEventDefinitions[event.definition].outdoorVenue==='park'?'the park':'Town Square'}, with the Coffee Shop as a weather shelter. Write Aishi a warm, optional phone invitation. Return ONLY JSON {"text":"direct invitation, max 240 characters"}. Preparations are planned, not completed. No claim of attendance, acceptance or completed work. He can RSVP in the town calendar.`,signal);
   let text='';try{const v:unknown=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));if(isRecord(v)&&typeof v.text==='string'&&v.text.trim().length<=240)text=v.text.trim();}catch{return;}
   if(!text||signal.aborted||!live.current.runtime().enabled)return;
   const current=room.current.sharedTownEvents?.find(e=>e.id===event.id);if(!current||current.invitation||current.date!==event.date)return;
   replace({...current,invitation:text,invitedAt:new Date().toISOString()});s.notify(`${event.id}-${event.date}`,text);return;
  }
  const daysLeft=(Date.parse(event.date+'T12:00:00Z')-Date.parse(clock.date+'T12:00:00Z'))/86400000;
  if(daysLeft>7)return;
  const food=sharedEventDefinitions[event.definition].food,ingredients=harvestSupperIngredients(validateCommunityGarden(room.current.garden),new Date().toISOString(),food?.requiredCrop);
  if(availableEventTasks(event).some(t=>t.id===food?.taskId)&&ingredients.length<4){setFeedback(`The shared meal needs four unused food baskets delivered to Bram, including ${food?.requiredCrop==='strawberry'?'strawberries':'carrots'}. Unused food baskets are being saved for this story.`);return;}
  const task=availableEventTasks(event).find(t=>eventTaskOpen(event,t,clock.date)&&s.free(t.owner)&&(event.tasks.find(saved=>saved.id===t.id)?.acceptedAt||(attempted.current.get(event.id+t.id)??0)<Date.now()-5*60_000));if(!task)return;
  const saved=event.tasks.find(t=>t.id===task.id)!;
  if(!saved.acceptedAt){
   attempted.current.set(event.id+task.id,Date.now());
   const raw=await s.decide(task.owner,festivalTaskPrompt(event,task)+(task.id===food?.taskId?` Available real deliveries (data): ${JSON.stringify(ingredients.map(d=>({crop:d.crop,grower:d.grower,deliveredBy:d.owner})))}. These make twelve shared portions using garden produce and water only. Cooking has not happened yet.`:''),signal);let reply:string|undefined;
   try{const v:unknown=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));if(isRecord(v)&&v.accepted===true&&typeof v.text==='string'&&v.text.trim().length<=160)reply=v.text.trim();}catch{return;}
   if(!reply||signal.aborted||!live.current.runtime().enabled||live.current.runtime().busy||!live.current.runtime().free(task.owner))return;
   const current=room.current.sharedTownEvents?.find(e=>e.id===event.id);if(!current||current.date!==event.date||!availableEventTasks(current).some(t=>t.id===task.id))return;
   replace({...current,tasks:current.tasks.map(t=>t.id===task.id?{...t,acceptedAt:new Date().toISOString(),reply}:t)});
  }
  if(task.id===food?.taskId&&harvestSupperIngredients(validateCommunityGarden(room.current.garden),new Date().toISOString(),food?.requiredCrop).length<4)return;
  const cost=task.cost??festivalSupplyPrice[task.id]??0;
  if(cost){const paid=postCoins(roomEconomy(room.current),{id:`festival:${event.id}:${task.id}`,from:'festival',to:'supplies',amount:cost,note:task.title+' supplies',at:new Date().toISOString()});if(!paid){setFeedback('Festival preparations are waiting for the town fund. Contributions are available in Wallet.');return;}room.current={...room.current,...economyPatch(room.current,paid)};saveRoom(room.current);}
  setJob({event:event.id,task:task.id,date:event.date});
 });
 useEffect(()=>{let previous=performance.now();const timer=window.setInterval(()=>{
  const now=performance.now(),delta=observedSceneDelta(now-previous,500),dt=delta??0;previous=now;const s=live.current.runtime(),clock=journalClock(new Date(),live.current.timeZone);
  const old=room.current.sharedTownEvents??[];const next=advanceSharedTownEvents(old,clock,s.shelter);if(next.some((e,i)=>e!==old[i]))save(next);
  const event=nextSharedEvent(next.filter(e=>!['completed','missed'].includes(e.status)),clock.date),j=live.current.job;
  if(!s.enabled||s.busy||document.visibilityState!=='visible'||delta===undefined){progress.current.elapsed=0;progress.current.aishi=0;if(j)setJob(undefined);return;}
  if(j&&(!event||event.id!==j.event||event.date!==j.date||!availableEventTasks(event).some(t=>t.id===j.task))){setJob(undefined);progress.current.elapsed=0;progress.current.aishi=0;return;}
  if(!event)return;
  if(event.status==='gathering'){
   const result=advanceFestivalSession(progress.current,event,s.presence(),dt,clock,true);progress.current=result.state;
   if(result.completed){
    const attendees=result.attendees;
    replace({...event,status:'completed',completedAt:new Date().toISOString(),attendees});
    s.done(`festival-${event.id}`,sharedEventDefinitions[event.definition].title,`${attendees.map(id=>id==='aishi'?'Aishi':id[0].toUpperCase()+id.slice(1)).join(', ')} shared the ${sharedEventDefinitions[event.definition].title} ${event.venue==='cafe'?'inside the Coffee Shop, sheltered from the weather':event.venue==='park'?'in the park':'in Town Square'}. ${event.supper?`They shared ${harvestSupperMenu(event.supper)} prepared from the recorded garden deliveries.`:sharedEventDefinitions[event.definition].completionFact??'The prepared lanterns and warming refreshments were ready.'}`,attendees);
   }return;
  }
  if(!j)return;const task=availableEventTasks(event).find(t=>t.id===j.task)!;
  if(clock.time<'09:00'||clock.time>='20:00'||!s.free(task.owner)){setJob(undefined);progress.current.elapsed=0;return;}
  const actor=s.presence()[task.owner],at=actor?.area===task.area&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-task.point.x,actor.point.y-task.point.y)<.4;
  const key=event.id+task.id;if(progress.current.key!==key)progress.current={key,cohort:'',elapsed:0,aishi:0};
  progress.current.elapsed=at?progress.current.elapsed+dt:0;
  const helper=s.presence().aishi;progress.current.aishi=at&&helper?.area===task.area&&!helper.walking&&Math.hypot(helper.point.x-task.point.x,helper.point.y-task.point.y)<10?progress.current.aishi+dt:0;
  if(progress.current.elapsed>=40_000){
   const food=sharedEventDefinitions[event.definition].food,at=new Date(),cooking=task.id===food?.taskId?prepareHarvestSupper(validateCommunityGarden(room.current.garden),at.toISOString(),food?.requiredCrop):undefined;
   if(task.id===food?.taskId&&!cooking){setFeedback('The available produce changed. Cooking waits for four unused food baskets.');setJob(undefined);progress.current.elapsed=0;return;}
   const updated=completeEventTask(event,task.id,task.owner,actor,at,cooking?.supper);
   if(updated!==event){
    if(cooking)room.current={...room.current,garden:cooking.garden};
    replace({...updated,...(cooking?{supper:cooking.supper}:{})});const helped=progress.current.aishi>=15_000;
    const provenance=cooking?` Menu: ${harvestSupperMenu(cooking.supper)}. Garden baskets: ${cooking.supper.sources.map(d=>`${d.crop}, grown by ${d.grower}, delivered by ${d.owner}`).join('; ')}.`:'';
    s.done(`festival-prep-${event.id}-${task.id}`,task.title,task.fact+provenance+(helped?' Aishi helped at the preparation spot.':''),[task.owner,...(helped?['aishi' as const]:[])]);
   }setJob(undefined);progress.current.elapsed=0;
  }
 },500);return ()=>window.clearInterval(timer);},[]);
 function schedule(date:string,definition='winter-lantern'){
  const clock=journalClock(new Date(),timeZone),old=room.current.sharedTownEvents??[];
  if(date<=clock.date||date>`${Number(clock.date.slice(0,4))+1}-12-31`){setFeedback('Choose a future date within the next calendar year.');return;}
  const event=old.find(e=>e.definition===definition&&!['completed','missed'].includes(e.status));
  if(event?.tasks.some(t=>t.acceptedAt)){setFeedback('Preparations have begun; this story keeps its agreed date.');return;}
  if(old.some(e=>e!==event&&e.date===date&&e.status!=='missed')){setFeedback('Another shared story uses that evening. Choose a different date.');return;}
  const created=createSharedTownEvent(definition,date);if(!created){setFeedback('Choose a valid story and date.');return;}
  save([...old.filter(e=>e!==event),created]);setFeedback('Town story planned. Edda will send an invitation when the town is awake and the model is ready.');
 }
 function rsvp(id:string,value:SharedTownEvent['aishi']){const e=room.current.sharedTownEvents?.find(e=>e.id===id);if(e&&!['completed','missed'].includes(e.status))replace({...e,aishi:value});}
 return {events,active,cookingSupper:!!job&&job.task===sharedEventDefinitions[events.find(e=>e.id===job.event)?.definition??'']?.food?.taskId||events.some(e=>!!sharedEventDefinitions[e.definition].food&&e.status==='preparing'&&!e.supper&&e.date>=clock.date&&Date.parse(e.date+'T12:00:00Z')-Date.parse(clock.date+'T12:00:00Z')<=7*86400000),assignments:eventAssignments(active,job),schedule,rsvp,feedback};
}

