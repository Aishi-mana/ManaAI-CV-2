import {useContext,useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {SceneVoice,SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {claimObservation,nearbyTownObservations,observationCooldown,rememberObservation,townObservationPrompt,validateTownNoticing,type TownObservation,type TownNoticingState} from '../core/townNoticing';
import {townCharacterIds,townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {Gardener} from '../core/communityGarden';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';

const speechSelector='.manaverse-player-greeting,.manaverse-street-speech,.scene-ambient-line,.scene-conversation-line,.scene-pet-line,.scene-open-chat,[role="dialog"],.room-speech';
export function noticingSpeechBusy(root:HTMLElement,ignoreClass='scene-noticing-line'){return [...root.querySelectorAll(speechSelector)].some(node=>!node.closest('[hidden]')&&!node.closest('[popover]:not(:popover-open)')&&!node.classList.contains(ignoreClass));}
export function noticingActor(root:HTMLElement,id:TownCharacter){
 return [...root.querySelectorAll<HTMLElement>('.character-gesture')].find(node=>{
  const hit=node.querySelector(`button[aria-label="Interact with ${townCharacterName(id)}"]`);
  if(!hit||node.closest('[hidden]')||node.dataset.asleep==='true'||hit.getAttribute('data-held')==='true'||node.querySelector('[data-walking="true"]'))return false;
  const bounds=node.getBoundingClientRect(),view=(node.closest('.scene-viewport,.interior-viewport,.manaverse-park-view')??root).getBoundingClientRect();
  return bounds.width>0&&bounds.height>0&&bounds.right>view.left&&bounds.left<view.right&&bounds.bottom>view.top&&bounds.top<view.bottom;
 });
}
type Result={actor:TownCharacter;anchor:HTMLElement;area:ManaverseArea;observation:TownObservation;text:string};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;day:string;timeZone:string;active:boolean;presence:()=>Partial<Record<Gardener,GatheringPresence>>;lease:RefObject<AbortController|undefined>};
export default function TownNoticing(options:Options){
 const voice=useContext(SceneVoice),latest=useRef({...options,voice});latest.current={...options,voice};
 const [result,setResult]=useState<Result>();
 const started=useRef(Date.now()),entered=useRef(Date.now()),controller=useRef<AbortController|undefined>(undefined);
 const stationary=useRef(new Map<TownCharacter,{anchor:HTMLElement;x:number;y:number;since:number}>());
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current);}
 function evidence(actor:TownCharacter,includeSeen=false){
  const s=latest.current,root=s.root.current,p=s.presence()[actor];if(!root||!p||p.area!==s.area)return [];
  const flower=[...root.querySelectorAll<HTMLElement>('.garden-lavender-display')].find(node=>!node.closest('[hidden]'));
  const x=flower?parseFloat(flower.style.left):NaN,y=flower?parseFloat(flower.style.top):NaN;
  return nearbyTownObservations({garden:s.room.current.garden,state:validateTownNoticing(s.room.current.townNoticing),speaker:actor,person:p,area:s.area,day:s.day,includeSeen,lavenderVisible:!!flower,lavenderPoint:Number.isFinite(x)&&Number.isFinite(y)?{x,y}:undefined});
 }
 function same(r:Result){const s=latest.current;return available()&&r.area===s.area&&noticingActor(s.root.current!,r.actor)===r.anchor&&evidence(r.actor,true).some(o=>o.topic===r.observation.topic&&o.signature===r.observation.signature);}
 function save(state:TownNoticingState){const s=latest.current;s.room.current={...s.room.current,townNoticing:state};saveRoom(s.room.current);}
 useEffect(()=>{
  entered.current=Date.now();stationary.current.clear();controller.current?.abort();setResult(undefined);
 },[options.area,options.active]);
 useEffect(()=>{
  const tick=()=>{
   const s=latest.current,people=s.presence();
   for(const id of townCharacterIds){
    const p=people[id],anchor=s.root.current&&noticingActor(s.root.current,id),old=stationary.current.get(id);
    if(!s.active||!p||p.area!==s.area||p.walking||p.blocked||!anchor){stationary.current.delete(id);continue;}
    if(!old||old.anchor!==anchor||Math.hypot(old.x-p.point.x,old.y-p.point.y)>.1)stationary.current.set(id,{anchor,x:p.point.x,y:p.point.y,since:Date.now()});
   }
   setResult(r=>r&&!same(r)?undefined:r);
  };
  const timer=window.setInterval(tick,1000);return ()=>window.clearInterval(timer);
 },[]);
 useEffect(()=>{if(!result)return;const timer=window.setTimeout(()=>setResult(undefined),SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[result]);
 useEffect(()=>()=>controller.current?.abort(),[]);
 useSceneTask(options.active,!!voice?.ready,15_000,options.lease,async signal=>{
  const s=latest.current,now=Date.now();if(!available()||!s.voice?.ready||now-started.current<45_000||now-entered.current<10_000)return;
  const state=validateTownNoticing(s.room.current.townNoticing);
  const candidates=townCharacterIds.filter(id=>observationCooldown(state,id,now)&&now-(stationary.current.get(id)?.since??now)>=4000).sort((a,b)=>Date.parse(state.actors[a]??'1970-01-01')-Date.parse(state.actors[b]??'1970-01-01'));
  for(const actor of candidates){
   const observation=evidence(actor)[0],anchor=noticingActor(s.root.current!,actor);if(!observation||!anchor)continue;
   save(claimObservation(state,actor,new Date(now).toISOString()));
   const control=new AbortController();controller.current=control;const abort=()=>control.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
   const timeout=window.setTimeout(abort,90_000);
   try{
    const text=await s.voice.speak(townObservationPrompt(observation),control.signal,actor);
    const r:Result={actor,anchor,area:s.area,observation,text:text.trim().slice(0,180)};
    if(control.signal.aborted||!r.text||!same(r))return;
    save(rememberObservation(validateTownNoticing(latest.current.room.current.townNoticing),actor,observation,new Date().toISOString()));setResult(r);
   }catch{
    // Keep the attempt cooldown; failed or stale generation is never a seen observation.
   }finally{clearTimeout(timeout);signal.removeEventListener('abort',abort);if(controller.current===control)controller.current=undefined;}
   return;
  }
 });
 if(!result||!same(result))return null;
 return createPortal(<p className="manaverse-player-greeting scene-noticing-line" role="status">{result.text}</p>,result.anchor);
}
