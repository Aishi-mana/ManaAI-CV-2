import {isSwimmingAt} from '../core/beachSwimming';
import {useEffect,useLayoutEffect,useRef,useState,type RefObject,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import {mobileResidentIds,residentProfiles,type MobileResidentId} from '../core/residentProfiles';
import TownActivitySprite from './TownActivitySprite';
import type {OfficeLayout} from '../core/manaverseStreet';
import {townCharacterName} from '../core/townCharacters';
import type {StaffActor,GatheringPresence} from '../core/workforce';
import CharacterGesture from './CharacterGesture';
import ActorSpeech from './ActorSpeech';
import RoomSpeech from './ManaRoomSpeech';
import {useSceneLine} from './SceneVoice';
import {manaverseWalkRoute} from '../core/manaverseNavigation';
import {cafeActorDepth,officeActorDepth,officeRoomActorDepth,isWalkableOfficeRoom,meetingRoomActorDepth} from '../core/officeWalk';
import {hasWorkPose} from '../core/spriteTemplate';
import {residentBedPose} from '../core/residentBedPose';
export type StaffChat={ready:boolean;onSend:(message:string,context:string,onReply:(text:string)=>void,signal:AbortSignal)=>Promise<void>};
export default function WorkforceActors({root,area,actors,drop,pause,layout,chat,visible,originals,groupMembers=[],managed=[]}:{managed?:readonly import('../core/townCharacters').TownCharacter[];groupMembers?:readonly import('../core/townCharacters').TownCharacter[];originals?:()=>Partial<Record<import('../core/townCharacters').TownCharacter,GatheringPresence>>;layout?:OfficeLayout;pause:(id:MobileResidentId,value:boolean)=>void;root:RefObject<HTMLElement|null>;area:ManaverseArea;actors:Record<MobileResidentId,StaffActor>;drop:(id:MobileResidentId,point:{x:number;y:number})=>void;chat:(id:MobileResidentId)=>StaffChat|undefined;visible:boolean}){
 const [stage,setStage]=useState<Element>();
 useLayoutEffect(()=>{const bodies=root.current?.querySelectorAll('.companion-room-body:not([hidden])')??[];setStage(Array.from(bodies).map(body=>body.querySelector('.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior')).find(Boolean)??undefined);},[area,root,visible]);
 if(!stage||!visible)return null;
 const external=originals?.();
 const originalLine=mobileResidentIds.map(id=>actors[id]).find(actor=>actor.area===area&&actor.companion&&!mobileResidentIds.includes(actor.companion as MobileResidentId));
 return createPortal(<>{originalLine?.companion&&external?.[originalLine.companion]&&<OriginalFriendLine stage={stage} owner={originalLine.companion as 'mana'|'luna'|'lyra'} partner={originalLine.id} area={area} pose={originalLine.pose}/>}
 {mobileResidentIds.filter(id=>actors[id].area===area&&!managed.includes(id)).map(id=><StaffFigure stage={stage} key={id} actor={actors[id]} group={groupMembers.includes(id)} pause={value=>pause(id,value)} layout={layout} chat={chat(id)} drop={point=>drop(id,point)}/>)}</>,stage);
}
function StaffFigure({stage,actor:a,chat,drop,pause,layout,group}:{stage:Element;group?:boolean;actor:StaffActor;pause:(value:boolean)=>void;layout?:OfficeLayout;chat:StaffChat|undefined;drop:(point:{x:number;y:number})=>void}){
 const [open,setOpen]=useState(false),p=residentProfiles[a.id],asleep=a.pose==='sleep';
 const latestPause=useRef(pause);latestPause.current=pause;
 useEffect(()=>{latestPause.current(open);return ()=>latestPause.current(false);},[open]);
 useEffect(()=>{if(a.walking||asleep)setOpen(false);},[a.walking,asleep]);
 const bed=asleep?residentBedPose(a.id,a.area):undefined;
 const point=bed?.point??(asleep?p.sleep.point:a.point);
 const depth=a.area==='office'?officeActorDepth(point,layout):a.area==='cafe'?cafeActorDepth(point):a.area==='meeting-room'?meetingRoomActorDepth(point):isWalkableOfficeRoom(a.area)?officeRoomActorDepth(a.area,point):Math.round(point.y);
 const line=useSceneLine(!group&&!open&&!a.walking&&!asleep?a.id==='mira'&&a.companion?`NPC conversation: You are with ${a.companion==='mana'?'your same-age peer Mana, with big sister Luna nearby':'your big sister Luna'} in ${a.area}. ${a.status} Give one short, curious childlike line directly to ${townCharacterName(a.companion)}. Aishi is not a participant; do not claim completed playdates or activities.`:a.companion?`NPC conversation: Shared-moment partner: ${townCharacterName(a.companion)}. ${a.status} Give one brief present-moment line directly to your companion about what is happening now. Aishi is not a participant. Do not invent a promise, completed task, a resident’s acceptance, or a past encounter.`:`You are in ${a.area}. ${a.status} Give one brief present-moment thought, without inventing completed work or other people’s presence. Activity session ${a.session}.`:undefined,a.id,a.area==='office');
 const anchor={'--thought-x':`${point.x}%`,'--thought-y':`${point.y-20}%`} as CSSProperties;
 return <>
  <CharacterGesture area={a.area} facing={a.facing} swimming={isSwimmingAt(a.area,a.point)} character={a.id} asleep={asleep} className={`companion-room-mana living-visitor workforce-actor ${a.id==='mira'?'mira-actor':''} ${asleep?'resident-in-bed':''}`} style={{left:`${point.x}%`,top:`${point.y}%`,zIndex:depth,transform:bed?.transform}} onDrop={!a.walking&&!asleep?point=>{if(manaverseWalkRoute(a.area,a.point,point,undefined,layout).length)drop(point);}:undefined}>
   <span style={{display:'block'}}><TownActivitySprite area={a.area} swimming={isSwimmingAt(a.area,a.point)} id={a.id} pose={!open&&!group&&hasWorkPose(a)?'work':a.pose} walking={a.walking&&!isSwimmingAt(a.area,a.point)} facing={bed?.facing??(asleep?p.sleep.facing??1:a.facing)}/></span>
  </CharacterGesture>
  {!asleep&&!a.walking&&<button type="button" className="btn workforce-talk" aria-label={`Talk to ${p.name}`} style={{left:`${point.x}%`,top:`${point.y+1}%`,zIndex:depth+1}} onClick={()=>setOpen(v=>!v)}>•••</button>}
  {!open&&line&&<ActorSpeech stage={stage} speaker={a.id} line={line} ambient/>}
  {open&&!asleep&&!a.walking&&chat&&<RoomSpeech name={p.name} open ready={chat.ready} onClose={()=>setOpen(false)} context={`Current location: ${a.area}. ${a.status} Aishi is talking to you. Only describe the supplied current activity as current, not completed. Your schedule and routes remain controlled by the town.`} anchor={anchor} onChat={chat.onSend}/>}
 </>;
}

function OriginalFriendLine({stage,owner,partner,area,pose}:{stage:Element;owner:'mana'|'luna'|'lyra';partner:MobileResidentId;area:ManaverseArea;pose:string}){
 const [reply,setReply]=useState(false);
 useEffect(()=>{setReply(false);const timer=window.setTimeout(()=>setReply(true),4000);return ()=>clearTimeout(timer);},[owner,partner,area]);
 const line=useSceneLine(reply?partner==='mira'?`NPC conversation: ${owner==='luna'?'Your seven-to-eight-year-old little sister Mira':'Mira, Luna’s little sister and your same-age peer, with Luna nearby'} is actually with you in ${area}. Give one warm, natural line directly to her. Do not address Aishi or invent completed activities.`:`NPC conversation: Shared-moment partner: ${partner}. You and ${townCharacterName(partner)} are together ${area==='cafe'?'at the Coffee Shop':pose==='sketch'?'sketching by the park pond':'reading by the park pond'}. Give one brief warm line directly to your companion. Aishi is not a participant. Do not invent completed projects, gifts or past meetings.`:undefined,owner);
 return line?<ActorSpeech stage={stage} speaker={owner} line={line}/>:null;
}
