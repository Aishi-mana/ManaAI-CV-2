import {residentBoundaryAllows,withResidentBoundary} from '../core/residentBoundaries';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {repairSources,validateFriendshipRepair,worryAssessmentSource,worryCanTalk,readRepairReply,repairPrompt,repairMemoryFact,type FriendshipRepairState,type FriendshipWorry,type RepairSource,type RepairLine} from '../core/friendshipRepair';
import {recallPairPresent} from '../core/eventAftercare';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';

type Exchange={source:RepairSource;anchors:[HTMLElement,HTMLElement];lines:RepairLine[];phase:number;epoch:number;attemptedAt:string;status:'open'|'resolved'|'let-go'};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function FriendshipRepairScene(options:Options){
 const latest=useRef(options);latest.current=options;
 const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateFriendshipRepair(latest.current.room.current.friendshipRepair,latest.current.room.current.characterGatherings??[]);
 function save(next:FriendshipRepairState){const s=latest.current;s.room.current={...s.room.current,friendshipRepair:next};saveRoom(s.room.current);}
 function change(id:string,update:(w:FriendshipWorry)=>FriendshipWorry){const old=state();save({...old,worries:old.worries.map(w=>w.sourceId===id?update(w):w)});}
 function source(id:string){return repairSources(latest.current.room.current.characterGatherings??[]).find(s=>s.id===id);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-repair-line');}
 function same(r:Exchange){const s=latest.current,current=source(r.source.id);return (r.status==='let-go'||residentBoundaryAllows(s.room.current,r.source.first,r.source.second))&&epoch.current===r.epoch&&available()&&!!current&&JSON.stringify(current)===JSON.stringify(r.source)&&state().worries.some(w=>w.sourceId===r.source.id&&w.attemptedAt===r.attemptedAt&&(w.status==='open'||r.status==='let-go'&&w.status==='let-go'))&&s.free(r.source.first)&&s.free(r.source.second)&&recallPairPresent(r.source.first,r.source.second,s.presence())&&s.presence()[r.source.first]?.area===s.area&&noticingActor(s.root.current!,r.source.first)===r.anchors[0]&&noticingActor(s.root.current!,r.source.second)===r.anchors[1];}
 useEffect(()=>{if(!options.room.current.friendshipRepair)save(state());},[]);
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{
  const check=()=>setExchange(r=>r&&!same(r)?undefined:r),hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}};
  const timer=window.setInterval(check,1000);document.addEventListener('visibilitychange',hidden);
  return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};
 },[]);
 useEffect(()=>{
  if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}
  const timer=window.setTimeout(()=>{
   if(!same(exchange)){setExchange(undefined);return;}
   change(exchange.source.id,w=>({...w,lines:exchange.lines.slice(0,exchange.phase+1)}));
   if(exchange.phase<exchange.lines.length-1){setExchange({...exchange,phase:exchange.phase+1});return;}
   const at=new Date().toISOString();change(exchange.source.id,w=>({...w,status:exchange.status,lines:exchange.lines,...(exchange.status!=='open'?{finishedAt:at}:{})}));
   setExchange(undefined);
   if(exchange.status==='resolved')latest.current.done(`friendship-repair-${exchange.source.id}`,repairMemoryFact(exchange.source),[exchange.source.first,exchange.source.second]);
  },SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);
 },[exchange]);
 useSceneTask(options.active,options.ready,120_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30_000)return;
  const old=state(),worry=old.worries.find(w=>residentBoundaryAllows(s.room.current,w.first,w.second)&&worryCanTalk(w)&&s.free(w.first)&&s.free(w.second)&&recallPairPresent(w.first,w.second,s.presence())&&s.presence()[w.first]?.area===s.area&&noticingActor(s.root.current!,w.first)&&noticingActor(s.root.current!,w.second));
  if(worry){
   const recorded=source(worry.sourceId);if(!recorded)return;
   const r:Exchange={source:recorded,anchors:[noticingActor(s.root.current!,worry.first)!,noticingActor(s.root.current!,worry.second)!],lines:[],phase:0,epoch:epoch.current,attemptedAt:new Date().toISOString(),status:'open'};
   change(worry.sourceId,w=>({...w,attempts:w.attempts+1,attemptedAt:r.attemptedAt}));
   try{
    const opening=readRepairReply(await s.decide(worry.first,repairPrompt(recorded,worry.first,s.room.current.sharedMemories??[],'open',worry.concern,[],worry.lines),signal),['talk','not-now','let-go']);
    if(!opening||signal.aborted||!same(r))return;
    if(opening.action==='let-go'){change(worry.sourceId,w=>({...w,status:'let-go',finishedAt:new Date().toISOString()}));return;}
    if(opening.action!=='talk')return;r.lines.push({speaker:worry.first,text:opening.text,action:'talk'});
    const reply=readRepairReply(await latest.current.decide(worry.second,repairPrompt(recorded,worry.second,s.room.current.sharedMemories??[],'reply',undefined,r.lines,worry.lines),signal),['understand','need-space']);
    if(!reply||signal.aborted||!same(r))return;r.lines.push({speaker:worry.second,text:reply.text,action:reply.action as 'understand'|'need-space'});
    if(reply.action==='need-space'){s.room.current=withResidentBoundary(s.room.current,worry.first,worry.second,recorded.id+':space');saveRoom(s.room.current);r.status='let-go';change(worry.sourceId,w=>({...w,status:'let-go',finishedAt:new Date().toISOString()}));setExchange(r);return;}
    const finish=readRepairReply(await latest.current.decide(worry.first,repairPrompt(recorded,worry.first,s.room.current.sharedMemories??[],'finish',worry.concern,r.lines,worry.lines),signal),['settled','still-open']);
    if(!finish||signal.aborted||!same(r))return;r.lines.push({speaker:worry.first,text:finish.text,action:finish.action as 'settled'|'still-open'});
    r.status=finish.action==='settled'?(reply.action==='understand'?'resolved':'let-go'):'open';setExchange(r);
   }catch{/* An interrupted or declined talk creates no resolution or memory. */}
   return;
  }
  const candidate=worryAssessmentSource(old,s.room.current.characterGatherings??[]);if(!candidate||!s.free(candidate.first)||!residentBoundaryAllows(s.room.current,candidate.first,candidate.second))return;
  const currentEpoch=epoch.current;
  save({...old,checked:[...old.checked,candidate.id].slice(-240),lastAssessmentAt:new Date().toISOString()});
  try{
   const reply=readRepairReply(await s.decide(candidate.first,repairPrompt(candidate,candidate.first,s.room.current.sharedMemories??[],'assess'),signal),['okay','disappointed']);
   if(!reply||reply.action!=='disappointed'||signal.aborted||currentEpoch!==epoch.current||!available()||!latest.current.free(candidate.first)||!residentBoundaryAllows(latest.current.room.current,candidate.first,candidate.second)||JSON.stringify(source(candidate.id))!==JSON.stringify(candidate))return;
   const next=state();save({...next,worries:[...next.worries,{sourceId:candidate.id,first:candidate.first,second:candidate.second,at:new Date().toISOString(),concern:reply.text,evidence:candidate.fact,status:'open' as const,attempts:0}].slice(-24)});
  }catch{/* Most moments need no follow-up; failed thoughts never create hurt feelings. */}
 });
 if(!exchange||!same(exchange))return null;
 const line=exchange.lines[exchange.phase];
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-repair-line" role="status">{line.text}</p>,exchange.anchors[exchange.phase===1?1:0]);
}
