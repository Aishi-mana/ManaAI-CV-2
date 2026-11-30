import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {favorFollowupSources,validateFavorFollowups,canFollowFavor,followFavorPrompt,readFollowFavor,followFavorFact,type FavorFollowupSource} from '../core/favorFollowups';
import {projectCreationSvg} from '../core/projectCreations';
import {recallPairPresent} from '../core/eventAftercare';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
type Exchange={source:FavorFollowupSource;anchors:[HTMLElement,HTMLElement];lines:[string,string];action:string;phase:0|1;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function FavorFollowupScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateFavorFollowups(latest.current.room.current.favorFollowups);
 const sources=()=>favorFollowupSources(latest.current.room.current.characterGatherings??[],latest.current.room.current.personalGoals??[]);
 function save(records:ReturnType<typeof state>){const s=latest.current;s.room.current={...s.room.current,favorFollowups:records.slice(-120)};saveRoom(s.room.current);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-favor-followup-line');}
 function same(r:Exchange){const s=latest.current;return r.epoch===epoch.current&&available()&&!state().some(v=>v.planId===r.source.planId&&v.doneAt)&&JSON.stringify(sources().find(v=>v.planId===r.source.planId))===JSON.stringify(r.source)&&s.free(r.source.helper)&&s.free(r.source.owner)&&recallPairPresent(r.source.helper,r.source.owner,s.presence())&&s.presence()[r.source.helper]?.area===s.area&&noticingActor(s.root.current!,r.source.helper)===r.anchors[0]&&noticingActor(s.root.current!,r.source.owner)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>setExchange(r=>r&&!same(r)?undefined:r),1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}save(state().map(v=>v.planId===exchange.source.planId?{...v,doneAt:new Date().toISOString()}:v));setExchange(undefined);latest.current.done(`favor-followup-${exchange.source.planId}`,followFavorFact(exchange.source,exchange.action),[exchange.source.helper,exchange.source.owner]);},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const source=sources().find(v=>canFollowFavor(v,state())&&s.free(v.helper)&&s.free(v.owner)&&recallPairPresent(v.helper,v.owner,s.presence())&&s.presence()[v.helper]?.area===s.area&&noticingActor(s.root.current!,v.helper)&&noticingActor(s.root.current!,v.owner));if(!source)return;
  const r:Exchange={source,anchors:[noticingActor(s.root.current!,source.helper)!,noticingActor(s.root.current!,source.owner)!],lines:['',''],action:'brief',phase:0,epoch:epoch.current};
  const old=state(),previous=old.find(v=>v.planId===source.planId);save([...old.filter(v=>v.planId!==source.planId),{planId:source.planId,attempts:(previous?.attempts??0)+1,attemptedAt:new Date().toISOString()}]);
  try{const opening=readFollowFavor(await s.decide(source.helper,followFavorPrompt(source,false),signal));if(!opening||opening.action!=='ask'||signal.aborted||!same(r))return;
   const reply=readFollowFavor(await latest.current.decide(source.owner,followFavorPrompt(source,true,opening.text),signal),true,!!source.creation);if(!reply||signal.aborted||!same(r))return;setExchange({...r,lines:[opening.text,reply.text],action:reply.action});
  }catch{/* An interrupted or declined exchange records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 const show=exchange.phase===1&&exchange.action==='show'&&exchange.source.creation;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-favor-followup-line" role="status">{exchange.lines[exchange.phase]}{show&&<img width="96" height="72" style={{display:'block',objectFit:'contain',margin:'6px auto 0'}} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(projectCreationSvg(show,townCharacterName(exchange.source.owner)))}`} alt={`Shared digital creation: ${show.title}`}/>}</p>,exchange.anchors[exchange.phase]);
}
