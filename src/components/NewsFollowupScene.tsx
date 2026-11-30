import {rememberedNews,newsFollowupDue,validateNewsFollowups,newsFollowupPrompt,newsFollowupReply,readFollowupQuestion,readFollowupReply,newsFollowupFact,type NewsFollowupChoice,type NewsFollowup} from '../core/newsFollowups';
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
type Exchange={choice:NewsFollowupChoice;anchors:[HTMLElement,HTMLElement];lines:[string,string];reply:NonNullable<NewsFollowup['reply']>;phase:0|1;epoch:number};
type Options={root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function NewsFollowupScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateNewsFollowups(latest.current.room.current.newsFollowups);
 const sources=()=>rememberedNews(latest.current.room.current);
 function save(records:NewsFollowup[]){const s=latest.current;s.room.current={...s.room.current,newsFollowups:records.slice(-160)};saveRoom(s.room.current);}
 function choices(){const s=latest.current,people=s.presence();return sources().filter(v=>newsFollowupDue(v,state())&&s.free(v.owner)&&s.free(v.friend)&&!supportSpaceActive(validateGentleCheckins(s.room.current.gentleCheckins),v.owner,v.friend)).map(source=>{const nearby=recallPairPresent(source.owner,source.friend,people)&&people[source.owner]?.area===s.area&&noticingActor(s.root.current!,source.owner)&&noticingActor(s.root.current!,source.friend);const channel=nearby?'nearby' as const:'phone' as const;return {id:JSON.stringify([source.id,channel]),source,channel};});}
 function valid(c:NewsFollowupChoice){const s=latest.current;return available()&&s.free(c.source.owner)&&s.free(c.source.friend)&&!supportSpaceActive(validateGentleCheckins(s.room.current.gentleCheckins),c.source.owner,c.source.friend)&&JSON.stringify(sources().find(v=>v.id===c.source.id))===JSON.stringify(c.source)&&!state().some(r=>r.newsId===c.source.id&&r.completedAt);}
 function finish(c:NewsFollowupChoice,lines:[string,string],reply:NonNullable<NewsFollowup['reply']>){const r=state().find(r=>r.newsId===c.source.id);if(!r)return;const completed={...r,completedAt:new Date().toISOString(),channel:c.channel,reply,lines};save(state().map(r=>r.newsId===c.source.id?completed:r));latest.current.done(`news-followup-${c.source.id}`,newsFollowupFact(c.source,c.channel,lines),[c.source.friend,c.source.owner]);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-news-followup-line');}
 function same(r:Exchange){const s=latest.current,c=r.choice;return r.epoch===epoch.current&&valid(c)&&recallPairPresent(c.source.owner,c.source.friend,s.presence())&&s.presence()[c.source.owner]?.area===s.area&&noticingActor(s.root.current!,c.source.friend)===r.anchors[0]&&noticingActor(s.root.current!,c.source.owner)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{let tick=performance.now();const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>{const now=performance.now(),gap=now-tick;tick=now;if(gap>2500||gap<0)epoch.current++;setExchange(r=>r&&(!same(r)||gap>2500||gap<0)?undefined:r);},1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}finish(exchange.choice,exchange.lines,exchange.reply);setExchange(undefined);},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const all=choices();if(!all.length)return;const askers=[...new Set(all.map(c=>c.source.friend))],asker=askers[Math.floor(Math.random()*askers.length)],offered=all.filter(c=>c.source.friend===asker).slice(0,8),currentEpoch=epoch.current;
  save([...state(),...offered.map(c=>({newsId:c.source.id,attemptedAt:new Date().toISOString()}))]);
  try{const question=readFollowupQuestion(await s.decide(asker,newsFollowupPrompt(offered),signal),offered);if(!question||signal.aborted||currentEpoch!==epoch.current||!valid(question.choice))return;const c=question.choice;
   const r:Exchange={choice:c,anchors:c.channel==='nearby'?[noticingActor(s.root.current!,c.source.friend)!,noticingActor(s.root.current!,c.source.owner)!]:[null!,null!],lines:[question.text,''],reply:'brief',phase:0,epoch:currentEpoch};if(c.channel==='nearby'&&!same(r))return;
   const reply=readFollowupReply(await latest.current.decide(c.source.owner,newsFollowupReply(c.source,question.text,c.channel),signal));if(!reply||signal.aborted||currentEpoch!==epoch.current||!valid(c)||c.channel==='nearby'&&!same(r))return;
   if(c.channel==='phone')finish(c,[question.text,reply.text],reply.action);else setExchange({...r,lines:[question.text,reply.text],reply:reply.action});
  }catch{/* Failed or interrupted sharing records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-news-followup-line" role="status">{exchange.lines[exchange.phase]}</p>,exchange.anchors[exchange.phase]);
}
