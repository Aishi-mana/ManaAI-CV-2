import {useHomeImprovementNoticing} from './useHomeImprovementNoticing';
import type {RoomState} from '../core/companionRoom';
import type {HomeImprovementGoal} from '../core/homeImprovements';
import type {TownCharacter} from '../core/townCharacters';
import {useLayoutEffect,useState,type RefObject,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import {visitManagesActor,visitTogether,type HomeVisit,type VisitJourney} from '../core/homeVisits';
import {townCharacterName} from '../core/townCharacters';
import {isMobileResident} from '../core/workforce';
import {residentArtRoot} from '../core/residentProfiles';
import {sharedRoomActorDepth} from '../core/companionRoom';
import {cafeActorDepth,officeActorDepth} from '../core/officeWalk';
import CharacterGesture from './CharacterGesture';
import ManaSprite from './ManaSprite';
import ResidentSprite from './ResidentSprite';
import {useSceneLine} from './SceneVoice';
export default function HomeVisitActors({root,area,visit,journey,visible,joined,room,lease,ready,decide,onNoticed,timeZone}:{timeZone:string;room:RefObject<RoomState>;lease:RefObject<AbortController|undefined>;ready:boolean;decide:(owner:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;onNoticed:(goal:HomeImprovementGoal,visit:HomeVisit)=>void;root:RefObject<HTMLElement|null>;area:ManaverseArea;visit?:HomeVisit;journey?:VisitJourney;visible:boolean;joined:boolean}){
 const [stage,setStage]=useState<Element>();
 useLayoutEffect(()=>{const bodies=root.current?.querySelectorAll('.companion-room-body:not([hidden])')??[];setStage(Array.from(bodies).map(b=>b.querySelector('.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior')).find(Boolean)??undefined);},[root,area,visible]);
 const notice=useHomeImprovementNoticing({root,room,area,visit,journey,visible,timeZone,lease,ready,decide,done:onNoticed});
 const speaker=notice.speaker??(visit?(journey?.phase==='welcome'?visit.host:visit.guest):'mana');
 const active=!!visit&&!!journey&&!!stage&&visible&&area===visit.home&&visitTogether(visit,journey)&&['welcome','sharing','goodbye'].includes(journey.phase);
 const ordinaryLine=useSceneLine(active&&!(notice.suppressSharing&&journey?.phase==='sharing')?`NPC home visit ${visit!.id}. You are ${townCharacterName(speaker)}. Your present friend is ${townCharacterName(speaker===visit!.host?visit!.guest:visit!.host)}, at ${townCharacterName(visit!.host)}’s home. Phase: ${journey!.phase}. ${journey!.phase==='welcome'?'Both friends have actually arrived. Welcome your guest briefly.':journey!.phase==='sharing'?`You are ${visit!.activity==='quiet'?'sharing quiet company':visit!.activity==='read'?'reading together':'sketching together'}. Give one brief natural line about this present moment. Do not claim the session is completed.`:'The short visit is ending. Say a brief warm goodbye; the guest still needs to walk out and return home.'} ${joined?'Aishi accepted the host’s invitation and is actually at the activity spot.':'Aishi has not joined this shared activity; do not address him as a participant.'} Do not invent drinks, served food, gifts, purchases, books’ contents or prior meetings. No narration or assistant framing.`:undefined,speaker);
 const line=notice.line??ordinaryLine;
 if(!visible||!stage||!visit||!journey)return null;
 const point=journey.actors[speaker]?.point;
 return createPortal(<>
  {[visit.host,visit.guest].map(id=>{const a=journey.actors[id];if(!a||a.area!==area||!visitManagesActor(journey,id))return null;const depth=area==='bedroom'||area==='living'?sharedRoomActorDepth({x:a.point.x*7.99,y:a.point.y*6.98}):area==='cafe'?cafeActorDepth(a.point):area==='office'?officeActorDepth(a.point):Math.round(a.point.y);
   const pose=a.walking?`walk-${Math.floor(performance.now()/160)%2+1}`:a.pose==='read'?'read':a.pose==='think'?'think':'idle';
   const room=['bedroom','living','library','luna-home','lyra-room'].includes(area),base=isMobileResident(id)?'companion-room-mana living-visitor workforce-actor':room?'companion-room-mana living-visitor':'manaverse-street-actor';
   return <CharacterGesture key={id} character={id} className={`${base} home-visit-actor`} style={{left:`${a.point.x}%`,top:`${a.point.y}%`,zIndex:depth}}>
    {id==='mana'?<ManaSprite walking={a.walking} facing={a.facing} pose={a.pose==='read'?'read':a.pose==='think'?'think':'idle'} visible/>:isMobileResident(id)?<img className="visitor-idle" src={`${residentArtRoot(id)}/${id}-${pose}.webp`} alt={townCharacterName(id)} style={{scale:`${a.facing} 1`}}/>:!a.walking&&journey.phase==='sharing'&&visit.activity!=='quiet'?<img className="visitor-idle" src={`./companion-room/${id}-${id==='luna'?'sketch':'read'}.webp`} alt={townCharacterName(id)} style={{scale:`${a.facing} 1`}}/>:<ResidentSprite resident={id} walking={a.walking} facing={a.facing} visible/>}
   </CharacterGesture>;
  })}
  {active&&line&&point&&<div className={`companion-room-thought scene-conversation-line${notice.line?' scene-home-improvement-line':''}`} role="status" style={{'--thought-x':`${point.x}%`,'--thought-y':`${point.y-18}%`} as CSSProperties}><p><strong className="scene-speaker">{townCharacterName(speaker)}</strong>{line}</p></div>}
 </>,stage);
}
