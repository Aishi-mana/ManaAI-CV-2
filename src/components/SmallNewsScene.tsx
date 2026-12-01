import {interestResultOwnerContext,interestResultReplyContext} from '../core/interestPerspectiveResults';
import {smallNewsSources,smallNewsFriends,smallNewsDue,validateSmallNews,smallNewsPrompt,smallNewsReply,readSmallNews,readNewsReply,smallNewsFact,type SmallNewsChoice,type SmallNewsRecord} from '../core/smallNews';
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
type Exchange={choice:SmallNewsChoice;anchors:[HTMLElement,HTMLElement];lines:[string,string];phase:0|1;epoch:number;thoughtExcerpt?:string};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function SmallNewsScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateSmallNews(latest.current.room.current.smallNews);
 const sources=()=>smallNewsSources(latest.current.room.current);
 function save(records:SmallNewsRecord[]){const s=latest.current;s.room.current={...s.room.current,smallNews:records.slice(-240)};saveRoom(s.room.current);}
 function choices(){const s=latest.current,people=s.presence();return sources().filter(v=>smallNewsDue(v,state())&&s.free(v.owner)).flatMap(source=>smallNewsFriends(s.room.current,source.owner).filter(friend=>(source.kind!=='interest-result'||source.recipient===friend)&&s.free(friend)&&!supportSpaceActive(validateGentleCheckins(s.room.current.gentleCheckins),source.owner,friend)).map(friend=>{const nearby=recallPairPresent(source.owner,friend,people)&&people[source.owner]?.area===s.area&&noticingActor(s.root.current!,source.owner)&&noticingActor(s.root.current!,friend);const channel=nearby?'nearby' as const:'phone' as const;return {id:JSON.stringify([source.id,friend,channel]),source,friend,channel};}));}
 function valid(c:SmallNewsChoice){const s=latest.current;return (c.source.kind!=='interest-result'||c.source.recipient===c.friend)&&available()&&s.free(c.source.owner)&&s.free(c.friend)&&!supportSpaceActive(validateGentleCheckins(s.room.current.gentleCheckins),c.source.owner,c.friend)&&smallNewsFriends(s.room.current,c.source.owner).includes(c.friend)&&JSON.stringify(sources().find(v=>v.id===c.source.id))===JSON.stringify(c.source)&&!state().some(r=>r.source.id===c.source.id&&r.sharedAt);}
 function finish(c:SmallNewsChoice,lines:[string,string],thoughtExcerpt?:string){const r=state().find(r=>r.id===c.id);if(!r)return;const completed={...r,...(['interest','interest-result'].includes(c.source.kind)&&thoughtExcerpt?{source:{...r.source,thought:thoughtExcerpt,...(c.source.kind==='interest-result'?{fact:'I voluntarily shared my own reflection after a completed interest session.'}:{})},thoughtExcerpt}:{}),sharedAt:new Date().toISOString(),lines};save(state().map(r=>r.id===c.id?completed:r));latest.current.done(`small-news-${c.id}`,smallNewsFact(completed),[c.source.owner,c.friend]);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-small-news-line');}
 function same(r:Exchange){const s=latest.current,c=r.choice;return r.epoch===epoch.current&&valid(c)&&recallPairPresent(c.source.owner,c.friend,s.presence())&&s.presence()[c.source.owner]?.area===s.area&&noticingActor(s.root.current!,c.source.owner)===r.anchors[0]&&noticingActor(s.root.current!,c.friend)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{let tick=performance.now();const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>{const now=performance.now(),gap=now-tick;tick=now;if(gap>2500||gap<0)epoch.current++;setExchange(r=>r&&(!same(r)||gap>2500||gap<0)?undefined:r);},1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}finish(exchange.choice,exchange.lines,exchange.thoughtExcerpt);setExchange(undefined);},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const all=choices();if(!all.length)return;const owners=[...new Set(all.map(c=>c.source.owner))],owner=owners[Math.floor(Math.random()*owners.length)],offered=all.filter(c=>c.source.owner===owner).sort((a,b)=>Number(b.source.kind==='interest-result')-Number(a.source.kind==='interest-result')).slice(0,12),currentEpoch=epoch.current;
  save([...state(),...offered.map(c=>({id:c.id,source:c.source,friend:c.friend,channel:c.channel,attemptedAt:new Date().toISOString()}))]);
  try{const offer=readSmallNews(await s.decide(owner,smallNewsPrompt(offered)+interestResultOwnerContext(s.room.current,offered),signal),offered);if(!offer||signal.aborted||currentEpoch!==epoch.current||!valid(offer.choice))return;const c=offer.choice;
   const r:Exchange={choice:c,anchors:c.channel==='nearby'?[noticingActor(s.root.current!,owner)!,noticingActor(s.root.current!,c.friend)!]:[null!,null!],lines:[offer.text,''],phase:0,epoch:currentEpoch,...(offer.thoughtExcerpt?{thoughtExcerpt:offer.thoughtExcerpt}:{})};if(c.channel==='nearby'&&!same(r))return;
   const reply=readNewsReply(await latest.current.decide(c.friend,smallNewsReply(owner,c.friend,offer.text,c.channel)+interestResultReplyContext(latest.current.room.current,c.source,c.friend),signal));if(!reply||signal.aborted||currentEpoch!==epoch.current||!valid(c)||c.channel==='nearby'&&!same(r))return;
   if(c.channel==='phone')finish(c,[offer.text,reply],offer.thoughtExcerpt);else setExchange({...r,lines:[offer.text,reply]});
  }catch{/* Failed or interrupted sharing records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-small-news-line" role="status">{exchange.lines[exchange.phase]}</p>,exchange.anchors[exchange.phase]);
}
