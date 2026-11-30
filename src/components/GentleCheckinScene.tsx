import {supportOffer,acceptedSupport,type AcceptedSupport} from '../core/supportFollowthrough';
import {supportPreferenceContext} from '../core/supportPreferences';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {difficultDaySources,validateGentleCheckins,gentleCheckinDue,gentleCheckinPrompt,readGentleCheckin,gentleCheckinFact,type DifficultDaySource} from '../core/gentleCheckins';
import {recallPairPresent} from '../core/eventAftercare';
import {type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import type {ManaverseArea} from './ManaverseMap';
import {noticingActor,noticingSpeechBusy} from './TownNoticing';
import {SCENE_BUBBLE_MS} from './SceneVoice';
import {useSceneTask} from './useSceneTask';
type Exchange={preference:string;source:DifficultDaySource;anchors:[HTMLElement,HTMLElement];lines:[string,string];action:string;offer?:'quiet-company'|'listen';accepted?:AcceptedSupport;phase:0|1;epoch:number};
type Options={supportChoices?:(owner:TownCharacter,friend:TownCharacter)=>readonly ('quiet-company'|'listen')[];root:RefObject<HTMLElement|null>;room:RefObject<RoomState>;area:ManaverseArea;timeZone:string;active:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,fact:string,people:[TownCharacter,TownCharacter])=>void};
export default function GentleCheckinScene(options:Options){
 const latest=useRef(options);latest.current=options;const [exchange,setExchange]=useState<Exchange>();const epoch=useRef(0),started=useRef(Date.now());
 const state=()=>validateGentleCheckins(latest.current.room.current.gentleCheckins);
 const sources=()=>difficultDaySources(latest.current.room.current);
 function save(records:ReturnType<typeof state>){const s=latest.current;s.room.current={...s.room.current,gentleCheckins:records.slice(-120)};saveRoom(s.room.current);}
 function available(){const s=latest.current;return s.active&&!!s.root.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&!roomSleepNight(new Date(),s.timeZone)&&!noticingSpeechBusy(s.root.current,'scene-gentle-checkin-line');}
 function same(r:Exchange){const s=latest.current;return r.epoch===epoch.current&&supportPreferenceContext(s.room.current,r.source.friend,r.source.owner)===r.preference&&available()&&!state().some(v=>v.sourceId===r.source.id&&v.completedAt)&&JSON.stringify(sources().find(v=>v.id===r.source.id))===JSON.stringify(r.source)&&s.free(r.source.friend)&&s.free(r.source.owner)&&recallPairPresent(r.source.friend,r.source.owner,s.presence())&&s.presence()[r.source.friend]?.area===s.area&&noticingActor(s.root.current!,r.source.friend)===r.anchors[0]&&noticingActor(s.root.current!,r.source.owner)===r.anchors[1];}
 useEffect(()=>{epoch.current++;setExchange(undefined);},[options.area,options.active]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible'){epoch.current++;setExchange(undefined);}},timer=window.setInterval(()=>setExchange(r=>r&&!same(r)?undefined:r),1000);document.addEventListener('visibilitychange',hidden);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[]);
 useEffect(()=>{if(!exchange)return;if(!same(exchange)){setExchange(undefined);return;}const timer=window.setTimeout(()=>{if(!same(exchange)){setExchange(undefined);return;}if(exchange.phase===0){setExchange({...exchange,phase:1});return;}save(state().map(v=>v.sourceId===exchange.source.id?{...v,completedAt:new Date().toISOString(),reply:exchange.action as 'share'|'brief'|'space',replyText:exchange.lines[1],openingText:exchange.lines[0],...(exchange.offer?{offeredSupport:exchange.offer}:{}),...(exchange.accepted?{acceptedSupport:exchange.accepted,supportState:exchange.accepted==='space'?'completed' as const:'accepted' as const,...(exchange.accepted==='space'?{supportFinishedAt:new Date().toISOString()}:{})}:{})}:v));setExchange(undefined);latest.current.done(`gentle-checkin-${exchange.source.id}`,gentleCheckinFact(exchange.source,exchange.action),[exchange.source.friend,exchange.source.owner]);},SCENE_BUBBLE_MS);return ()=>window.clearTimeout(timer);},[exchange]);
 useSceneTask(options.active,options.ready,180_000,options.lease,async signal=>{
  const s=latest.current;if(!available()||exchange||Date.now()-started.current<30000)return;
  const source=sources().find(v=>gentleCheckinDue(v,state())&&s.free(v.friend)&&s.free(v.owner)&&recallPairPresent(v.friend,v.owner,s.presence())&&s.presence()[v.friend]?.area===s.area&&noticingActor(s.root.current!,v.friend)&&noticingActor(s.root.current!,v.owner));if(!source)return;
  const choices=s.supportChoices?.(source.owner,source.friend)??[];
  const r:Exchange={source,preference:supportPreferenceContext(s.room.current,source.friend,source.owner),anchors:[noticingActor(s.root.current!,source.friend)!,noticingActor(s.root.current!,source.owner)!],lines:['',''],action:'brief',phase:0,epoch:epoch.current};
  save([...state(),{sourceId:source.id,owner:source.owner,friend:source.friend,attemptedAt:new Date().toISOString()}]);
  try{const opening=readGentleCheckin(await s.decide(source.friend,gentleCheckinPrompt(source,false)+r.preference+` If you choose ask, you may optionally offer ONE supplied immediate support action by also returning support (quiet-company or listen). Supplied currently reachable actions: ${JSON.stringify(choices)}. Use an actual spoken question such as “Would quiet company help now?” or “Would you like me to listen now?” Do not promise anything unavailable or assume acceptance. Omit support for an ordinary check-in.`,signal));if(!opening||opening.action!=='ask'||signal.aborted||!same(r))return;const offer=supportOffer(opening);if(offer&&!choices.includes(offer))return;r.offer=offer;
   const reply=readGentleCheckin(await latest.current.decide(source.owner,gentleCheckinPrompt(source,true,opening.text)+' You may state your own support preference explicitly if you want (for example, quiet company helps me, I prefer you just listen, or I would rather have space for now). You may also give no preference; do not invent one to fill a field.'+` Your friend actually offered (data): ${JSON.stringify(r.offer??null)}. You may return support with that exact action ONLY if you accept it NOW and your spoken answer explicitly agrees (for example, “Yes, that would help now.”). A general preference is not acceptance. Return support space only with an explicit current request for physical space, such as “I would like some space now.” Otherwise omit support. You can decline or change your mind.`,signal),true);if(!reply||signal.aborted||!same(r))return;r.accepted=acceptedSupport({...opening,support:r.offer},reply);setExchange({...r,lines:[opening.text,reply.text],action:reply.action});
  }catch{/* An interrupted or declined exchange records no shared conversation. */}
 });
 if(!exchange||!same(exchange))return null;
 return createPortal(<p className="manaverse-player-greeting scene-conversation-line scene-gentle-checkin-line" role="status">{exchange.lines[exchange.phase]}</p>,exchange.anchors[exchange.phase]);
}
