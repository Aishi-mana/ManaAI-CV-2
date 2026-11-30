import {collaborativeGoals} from '../core/collaborativeCreations';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {creationShareSources,validateCreationShares,canShareCreation,creationSharePrompt,creationReactionPrompt,readCreationOffer,readCreationReaction,creationShareFact,type CreationShareSource} from '../core/creationSharing';
import {projectCreationSvg} from '../core/projectCreations';
import {recallPairPresent} from '../core/eventAftercare';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
type Exchange={source:CreationShareSource;anchors:[HTMLElement,HTMLElement];lines:[string,string];action:string;phase:0|1;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function CreationSharingScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateCreationShares(latest.current.room.current.creationShares,[...(latest.current.room.current.personalGoals??[]),...collaborativeGoals(latest.current.room.current.characterGatherings??[])]);
 const sources=()=>creationShareSources([...(latest.current.room.current.personalGoals??[]),...collaborativeGoals(latest.current.room.current.characterGatherings??[])],latest.current.room.current.sharedMemories??[]);
 function save(records:ReturnType<typeof state>){const s=latest.current;s.room.current={...s.room.current,creationShares:records.slice(-160)};saveRoom(s.room.current);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-creation-sharing-line');}
 function same(r:Exchange){const s=latest.current;return r.epoch===epoch.current&&available()&&!state().some(v=>v.projectId===r.source.projectId&&v.friend===r.source.friend&&v.sharedAt)&&JSON.stringify(sources().find(v=>v.id===r.source.id))===JSON.stringify(r.source)&&s.free(r.source.owner)&&s.free(r.source.friend)&&recallPairPresent(r.source.owner,r.source.friend,s.presence())&&s.presence()[r.source.owner]?.area===s.area&&noticingActor(s.root.current!,r.source.owner)===r.anchors[0]&&noticingActor(s.root.current!,r.source.friend)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>setExchange(r=>r&&!same(r)?undefined:r),1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}save(state().map(v=>v.projectId===exchange.source.projectId&&v.friend===exchange.source.friend?{...v,sharedAt:new Date().toISOString(),...(exchange.action==='react'?{seen:{owner:exchange.source.owner,creation:exchange.source.creation}}:{})}:v));setExchange(undefined);latest.current.done(`creation-share-${exchange.source.projectId}-${exchange.source.friend}`,creationShareFact(exchange.source,exchange.action),[exchange.source.owner,exchange.source.friend]);},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const candidates=sources().filter(v=>canShareCreation(v,state())&&s.free(v.owner)&&s.free(v.friend)&&recallPairPresent(v.owner,v.friend,s.presence())&&s.presence()[v.owner]?.area===s.area&&noticingActor(s.root.current!,v.owner)&&noticingActor(s.root.current!,v.friend));
  if(!candidates.length)return;
  const owner=candidates[0].owner,choices=candidates.filter(c=>c.owner===owner).slice(0,4),old=state();
  save([...old.filter(r=>!choices.some(c=>c.projectId===r.projectId&&c.friend===r.friend)),...choices.map(c=>({projectId:c.projectId,friend:c.friend,attempts:(old.find(r=>r.projectId===c.projectId&&r.friend===c.friend)?.attempts??0)+1,attemptedAt:new Date().toISOString()}))]);
  const currentEpoch=epoch.current;
  try{const offer=readCreationOffer(await s.decide(owner,creationSharePrompt(choices),signal),choices);if(!offer||signal.aborted||currentEpoch!==epoch.current)return;
   const source=offer.source,r:Exchange={source,anchors:[noticingActor(s.root.current!,source.owner)!,noticingActor(s.root.current!,source.friend)!],lines:[offer.text,''],action:'react',phase:0,epoch:currentEpoch};if(!same(r))return;
   const reply=readCreationReaction(await latest.current.decide(source.friend,creationReactionPrompt(source,offer.text),signal));if(!reply||signal.aborted||!same(r))return;setExchange({...r,lines:[offer.text,reply.text],action:reply.action});
  }catch{/* Failed or interrupted sharing records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 const show=exchange.phase===0&&exchange.source.creation;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-creation-sharing-line" role="status">{exchange.lines[exchange.phase]}{show&&<img width="96" height="72" style={{display:'block',objectFit:'contain',margin:'6px auto 0'}} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(projectCreationSvg(show,townCharacterName(exchange.source.owner)))}`} alt={`Shared digital creation: ${show.title}`}/>}</p>,exchange.anchors[exchange.phase]);
}
