import {collaborativeGoals} from '../core/collaborativeCreations';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {creationShareSources,creationShareChoices,validateCreationShares,canShareCreation,creationSharePrompt,creationReactionPrompt,readCreationOffer,readCreationReaction,creationShareFact,type CreationShareSource} from '../core/creationSharing';
import {projectCreationSvg} from '../core/projectCreations';
import {recallPairPresent} from '../core/eventAftercare';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
type Exchange={sources:CreationShareSource[];anchors:HTMLElement[];lines:string[];actions:string[];phase:number;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function CreationSharingScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateCreationShares(latest.current.room.current.creationShares,[...(latest.current.room.current.personalGoals??[]),...collaborativeGoals(latest.current.room.current.characterGatherings??[])]);
 const sources=()=>creationShareSources([...(latest.current.room.current.personalGoals??[]),...collaborativeGoals(latest.current.room.current.characterGatherings??[])],latest.current.room.current.sharedMemories??[]);
 function save(records:ReturnType<typeof state>){const s=latest.current;s.room.current={...s.room.current,creationShares:records.slice(-160)};saveRoom(s.room.current);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-creation-sharing-line');}
 function same(r:Exchange){const s=latest.current;if(r.epoch!==epoch.current||!available()||!r.sources.length||r.anchors.length!==r.sources.length+1||state().some(v=>r.sources.some(source=>v.projectId===source.projectId&&v.friend===source.friend&&!!v.sharedAt)))return false;const current=sources(),people=[r.sources[0]!.owner,...r.sources.map(source=>source.friend)],presence=s.presence();if(r.sources.some(source=>source.owner!==r.sources[0]!.owner||source.projectId!==r.sources[0]!.projectId||JSON.stringify(current.find(value=>value.id===source.id))!==JSON.stringify(source)||!s.free(source.owner)||!s.free(source.friend)||!recallPairPresent(source.owner,source.friend,presence)||presence[source.owner]?.area!==s.area))return false;return people.every((person,index)=>noticingActor(s.root.current!,person)===r.anchors[index]);}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>setExchange(r=>r&&!same(r)?undefined:r),1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase<exchange.lines.length-1){setExchange({...exchange,phase:exchange.phase+1});return;}const at=new Date().toISOString(),selected=new Set(exchange.sources.map(source=>JSON.stringify([source.projectId,source.friend])));save(state().map(value=>selected.has(JSON.stringify([value.projectId,value.friend]))?{...value,sharedAt:at,...(exchange.actions[exchange.sources.findIndex(source=>source.projectId===value.projectId&&source.friend===value.friend)]==='react'?{seen:{owner:exchange.sources[0]!.owner,creation:exchange.sources[0]!.creation}}:{})}:value));setExchange(undefined);exchange.sources.forEach((source,index)=>latest.current.done(`creation-share-${source.projectId}-${source.friend}`,creationShareFact(source,exchange.actions[index]??'decline'),[source.owner,source.friend]));},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const presence=s.presence(),candidates=sources().filter(v=>canShareCreation(v,state())&&s.free(v.owner)&&s.free(v.friend)&&recallPairPresent(v.owner,v.friend,presence)&&presence[v.owner]?.area===s.area&&noticingActor(s.root.current!,v.owner)&&noticingActor(s.root.current!,v.friend));
  if(!candidates.length)return;
  const owner=candidates[0].owner,choices=creationShareChoices(candidates.filter(c=>c.owner===owner)).slice(0,4),offeredSources=choices.flatMap(choice=>choice.sources),old=state();
  if(!choices.length)return;
  save([...old.filter(r=>!offeredSources.some(c=>c.projectId===r.projectId&&c.friend===r.friend)),...offeredSources.map(c=>({projectId:c.projectId,friend:c.friend,attempts:(old.find(r=>r.projectId===c.projectId&&r.friend===c.friend)?.attempts??0)+1,attemptedAt:new Date().toISOString()}))]);
  const currentEpoch=epoch.current;
  try{const offer=readCreationOffer(await s.decide(owner,creationSharePrompt(choices),signal),choices);if(!offer||signal.aborted||currentEpoch!==epoch.current)return;
   const anchors=[noticingActor(s.root.current!,owner),...offer.sources.map(source=>noticingActor(s.root.current!,source.friend))];if(anchors.some(anchor=>!anchor))return;
   const r:Exchange={sources:offer.sources,anchors:anchors as HTMLElement[],lines:[offer.text],actions:[],phase:0,epoch:currentEpoch};if(!same(r))return;
   const lines=[offer.text],actions:string[]=[];
   for(const source of offer.sources){const otherViewers=offer.sources.filter(viewer=>viewer.friend!==source.friend).map(viewer=>viewer.friend),reply=readCreationReaction(await latest.current.decide(source.friend,creationReactionPrompt(source,offer.text,otherViewers),signal));if(!reply||signal.aborted||!same(r))return;lines.push(reply.text);actions.push(reply.action);}
   setExchange({...r,lines,actions});
  }catch{/* Failed or interrupted sharing records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 const show=exchange.phase===0&&exchange.sources[0]?.creation;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-creation-sharing-line" role="status">{exchange.lines[exchange.phase]}{show&&<img width="96" height="72" style={{display:'block',objectFit:'contain',margin:'6px auto 0'}} src={show.illustration?.dataUrl??`data:image/svg+xml;charset=utf-8,${encodeURIComponent(projectCreationSvg(show,townCharacterName(exchange.sources[0]!.owner)))}`} alt={`Shared digital creation: ${show.title}`}/>}</p>,exchange.anchors[exchange.phase]);
}
