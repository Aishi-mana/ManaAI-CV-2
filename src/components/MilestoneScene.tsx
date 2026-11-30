import {milestoneSources,milestoneDue,validateMilestones,celebrationChoices,milestonePrompt,readMilestone,milestoneAccepted,finishMilestone,milestoneFact,type Milestone,type Celebration} from '../core/milestones';
import {supportSpaceActive} from '../core/supportFollowthrough';
import {validateGentleCheckins} from '../core/gentleCheckins';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {recallPairPresent} from '../core/eventAftercare';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
type Exchange={source:Milestone;anchors:[HTMLElement,HTMLElement];lines:[string,string];action:Celebration;accepted:boolean;phase:0|1|2;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function MilestoneScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateMilestones(latest.current.room.current.milestones);
 const sources=()=>milestoneSources(latest.current.room.current);
 function save(records:ReturnType<typeof state>){const s=latest.current;s.room.current={...s.room.current,milestones:records.slice(-240)};saveRoom(s.room.current);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-milestone-line');}
 function same(r:Exchange){const s=latest.current;return r.epoch===epoch.current&&available()&&!state().some(v=>v.id===r.source.id&&v.friend===r.source.friend&&v.completedAt)&&!supportSpaceActive(validateGentleCheckins(s.room.current.gentleCheckins),r.source.owner,r.source.friend)&&JSON.stringify(sources().find(v=>v.id===r.source.id&&v.friend===r.source.friend))===JSON.stringify(r.source)&&s.free(r.source.owner)&&s.free(r.source.friend)&&recallPairPresent(r.source.owner,r.source.friend,s.presence())&&s.presence()[r.source.owner]?.area===s.area&&noticingActor(s.root.current!,r.source.friend)===r.anchors[0]&&noticingActor(s.root.current!,r.source.owner)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{let tick=performance.now();const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>{const now=performance.now(),gap=now-tick;tick=now;setExchange(r=>r&&(!same(r)||gap>2500||gap<0)?undefined:r);},1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}if(exchange.phase===1&&exchange.accepted&&exchange.action!=='acknowledge'){setExchange({...exchange,phase:2});return;}const patched=finishMilestone(latest.current.room.current,exchange.source,exchange.action,exchange.accepted);if(!patched){setExchange(undefined);return;}latest.current.room.current=patched;save(state().map(v=>v.id===exchange.source.id&&v.friend===exchange.source.friend?{...v,completedAt:new Date().toISOString(),action:exchange.action,accepted:exchange.accepted}:v));setExchange(undefined);latest.current.done(`milestone-${exchange.source.id}-${exchange.source.friend}`,milestoneFact(exchange.source,exchange.action,exchange.accepted),[exchange.source.owner,exchange.source.friend]);},exchange.phase===2?30000:SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const source=sources().find(v=>milestoneDue(v,state())&&!supportSpaceActive(validateGentleCheckins(s.room.current.gentleCheckins),v.owner,v.friend)&&s.free(v.owner)&&s.free(v.friend)&&recallPairPresent(v.owner,v.friend,s.presence())&&s.presence()[v.owner]?.area===s.area&&noticingActor(s.root.current!,v.owner)&&noticingActor(s.root.current!,v.friend));if(!source)return;
  const choices=celebrationChoices(s.room.current,source,s.area);save([...state(),{id:source.id,owner:source.owner,friend:source.friend,attemptedAt:new Date().toISOString()}]);
  const currentEpoch=epoch.current;
  try{const offer=readMilestone(await s.decide(source.friend,milestonePrompt(source,choices),signal),[...choices,'skip']);if(!offer||signal.aborted||currentEpoch!==epoch.current)return;
   const action=offer.action as Celebration;if(action!=='acknowledge'&&!offer.text.includes('?'))return;
   const r:Exchange={source,anchors:[noticingActor(s.root.current!,source.friend)!,noticingActor(s.root.current!,source.owner)!],lines:[offer.text,''],action,accepted:false,phase:0,epoch:currentEpoch};if(!same(r))return;
   const reply=readMilestone(await latest.current.decide(source.owner,milestonePrompt(source,choices,offer.text,action),signal),['accept','decline']);if(!reply||signal.aborted||!same(r))return;setExchange({...r,lines:[offer.text,reply.text],accepted:milestoneAccepted(action,reply)});
  }catch{/* Failed or interrupted sharing records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-milestone-line" role="status">{exchange.phase===2?<span aria-label={exchange.action==='cafe'?'Sharing two café servings':'Sharing a quiet pause'}>{exchange.action==='cafe'?'☕ ☕':'A quiet pause together'}</span>:exchange.lines[exchange.phase]}</p>,exchange.anchors[exchange.phase===0?0:1]);
}
