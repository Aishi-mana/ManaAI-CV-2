import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {homeNoticeDue,homeNoticeGoal,homeNoticePresent,homeNoticePrompt,readHomeNotice,validateHomeImprovementNoticing,type HomeImprovementNoticing} from '../core/homeImprovementNoticing';
import type {HomeImprovementGoal} from '../core/homeImprovements';
import type {HomeVisit,VisitJourney} from '../core/homeVisits';
import type {TownCharacter} from '../core/townCharacters';
import type {ManaverseArea} from './ManaverseMap';
import {roomEconomy} from '../core/townEconomy';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';

type Exchange={goal:HomeImprovementGoal;visit:HomeVisit;anchors:[HTMLElement,HTMLElement];lines:[string,string];phase:0|1;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;visible:boolean;ready:boolean;visit?:HomeVisit;journey?:VisitJourney;lease:RefObject<AbortController|undefined>;decide:(owner:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(goal:HomeImprovementGoal,visit:HomeVisit)=>void};
export function useHomeImprovementNoticing(options:Options){
 const latest=useRef(options);latest.current=options;const epoch=useRef(0),[exchange,setExchange]=useState<Exchange>(),[handled,setHandled]=useState<string>();
 const save=(state:HomeImprovementNoticing)=>{const s=latest.current;s.room.current={...s.room.current,homeImprovementNoticing:state};saveRoom(s.room.current);};
 function source(){const s=latest.current;return s.room.current.homeVisits?.find(v=>v.id===s.visit?.id&&v.host===s.visit.host&&v.guest===s.visit.guest&&v.home===s.visit.home);}
 function candidate(){const s=latest.current;return homeNoticeGoal(s.room.current.homeImprovements?.goals??[],roomEconomy(s.room.current).processed,source(),s.journey,s.area,validateHomeImprovementNoticing(s.room.current.homeImprovementNoticing));}
 function available(){const s=latest.current;return s.visible&&!!s.root.current&&document.visibilityState==='visible'&&!roomSleepNight(new Date(),s.timeZone)&&homeNoticePresent(source(),s.journey,s.area)&&!noticingSpeechBusy(s.root.current,'scene-home-improvement-line');}
 function same(r:Exchange){const s=latest.current,g=candidate();return epoch.current===r.epoch&&available()&&source()?.id===r.visit.id&&!!g&&g.id===r.goal.id&&g.item===r.goal.item&&g.spot===r.goal.spot&&g.reason===r.goal.reason&&g.installedAt===r.goal.installedAt&&noticingActor(s.root.current!,r.visit.guest)===r.anchors[0]&&noticingActor(s.root.current!,r.visit.host)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);setHandled(undefined);},[options.visit?.id,options.area,options.visible]);
 useEffect(()=>{
  const check=()=>setExchange(r=>r&&!same(r)?undefined:r),visibility=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}};
  const timer=window.setInterval(check,1000);document.addEventListener('visibilitychange',visibility);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 useEffect(()=>{
  if(!exchange)return;
  if(!same(exchange)){setExchange(undefined);return;}
  const timer=window.setTimeout(()=>{
   if(!same(exchange)){setExchange(undefined);return;}
   if(exchange.phase===0){setExchange({...exchange,phase:1});return;}
   const s=latest.current,state=validateHomeImprovementNoticing(s.room.current.homeImprovementNoticing);
   save({...state,conversations:[...state.conversations,{goalId:exchange.goal.id,visitId:exchange.visit.id,host:exchange.visit.host,guest:exchange.visit.guest,at:new Date().toISOString()}].slice(-720)});
   setExchange(undefined);s.done(exchange.goal,exchange.visit);
  },SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);
 },[exchange]);
 useSceneTask(options.visible&&homeNoticePresent(source(),options.journey,options.area),options.ready,5000,options.lease,async signal=>{
  const s=latest.current,visit=source(),state=validateHomeImprovementNoticing(s.room.current.homeImprovementNoticing),goal=candidate();
  if(!visit||!goal||exchange||!available()||!homeNoticeDue(state,visit))return;
  const guest=noticingActor(s.root.current!,visit.guest),host=noticingActor(s.root.current!,visit.host);if(!guest||!host)return;
  const r:Exchange={goal,visit,anchors:[guest,host],lines:['',''],phase:0,epoch:epoch.current};
  save({...state,attempts:[...state.attempts,{goalId:goal.id,visitId:visit.id,host:visit.host,guest:visit.guest,at:new Date().toISOString()}].slice(-120)});setHandled(visit.id);
  try{
   const opening=readHomeNotice(await s.decide(visit.guest,homeNoticePrompt(goal,visit),signal));if(!opening||signal.aborted||!same(r))return;
   const reply=readHomeNotice(await latest.current.decide(visit.host,homeNoticePrompt(goal,visit,opening),signal));if(!reply||signal.aborted||!same(r))return;
   setExchange({...r,lines:[opening,reply]});
  }catch{/* A failed or declined exchange keeps its attempt timing, never a shared memory. */}
 });
 const valid=exchange&&same(exchange),visit=source(),suppressSharing=!!visit&&(handled===visit.id||!!candidate()&&homeNoticeDue(validateHomeImprovementNoticing(options.room.current.homeImprovementNoticing),visit));
 return {suppressSharing,line:valid?exchange.lines[exchange.phase]:undefined,speaker:valid?exchange.phase===0?exchange.visit.guest:exchange.visit.host:undefined};
}
