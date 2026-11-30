import {collaborativeGoals} from '../core/collaborativeCreations';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {creationRecallSources,canRecallCreation,creationRecallPrompt,readCreationRecall,creationRecallFact,type CreationRecallSource} from '../core/creationRecollections';
import {validateCreationShares} from '../core/creationSharing';
import {recallPairPresent} from '../core/eventAftercare';
import {type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
type Exchange={source:CreationRecallSource;anchors:[HTMLElement,HTMLElement];lines:[string,string];action:string;phase:0|1;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function CreationRecollectionScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateCreationShares(latest.current.room.current.creationRecalls,[...(latest.current.room.current.personalGoals??[]),...collaborativeGoals(latest.current.room.current.characterGatherings??[])]);
 const sources=()=>creationRecallSources(latest.current.room.current.creationShares,[...(latest.current.room.current.personalGoals??[]),...collaborativeGoals(latest.current.room.current.characterGatherings??[])],latest.current.area);
 function save(records:ReturnType<typeof state>){const s=latest.current;s.room.current={...s.room.current,creationRecalls:records.slice(-160)};saveRoom(s.room.current);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-creation-recollection-line');}
 function same(r:Exchange){const s=latest.current;return r.epoch===epoch.current&&available()&&!state().some(v=>v.projectId===r.source.projectId&&v.friend===r.source.friend&&v.sharedAt)&&JSON.stringify(sources().find(v=>v.id===r.source.id))===JSON.stringify(r.source)&&s.free(r.source.owner)&&s.free(r.source.friend)&&recallPairPresent(r.source.owner,r.source.friend,s.presence())&&s.presence()[r.source.friend]?.area===s.area&&noticingActor(s.root.current!,r.source.friend)===r.anchors[0]&&noticingActor(s.root.current!,r.source.owner)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>setExchange(r=>r&&!same(r)?undefined:r),1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}save(state().map(v=>v.projectId===exchange.source.projectId&&v.friend===exchange.source.friend?{...v,sharedAt:new Date().toISOString()}:v));setExchange(undefined);latest.current.done(`creation-recall-${exchange.source.projectId}-${exchange.source.friend}`,creationRecallFact(exchange.source,exchange.action),[exchange.source.friend,exchange.source.owner]);},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const source=sources().find(v=>canRecallCreation(v,state())&&s.free(v.owner)&&s.free(v.friend)&&recallPairPresent(v.owner,v.friend,s.presence())&&s.presence()[v.friend]?.area===s.area&&noticingActor(s.root.current!,v.owner)&&noticingActor(s.root.current!,v.friend));if(!source)return;
  const r:Exchange={source,anchors:[noticingActor(s.root.current!,source.friend)!,noticingActor(s.root.current!,source.owner)!],lines:['',''],action:'reply',phase:0,epoch:epoch.current},old=state(),previous=old.find(v=>v.projectId===source.projectId&&v.friend===source.friend);
  save([...old.filter(v=>v.projectId!==source.projectId||v.friend!==source.friend),{projectId:source.projectId,friend:source.friend,attempts:(previous?.attempts??0)+1,attemptedAt:new Date().toISOString()}]);
  try{const opening=readCreationRecall(await s.decide(source.friend,creationRecallPrompt(source),signal));if(!opening||opening.action!=='mention'||signal.aborted||!same(r))return;
   const reply=readCreationRecall(await latest.current.decide(source.owner,creationRecallPrompt(source,true,opening.text),signal),true);if(!reply||signal.aborted||!same(r))return;setExchange({...r,lines:[opening.text,reply.text],action:reply.action});
  }catch{/* Failed or interrupted recollections create no shared memory. */}
 });
 if(!exchange||!same(exchange))return null;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-creation-recollection-line" role="status">{exchange.lines[exchange.phase]}</p>,exchange.anchors[exchange.phase]);
}
