import {useLayoutEffect,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import type {TownWalkActor} from '../core/workforce';
import {isMobileResident} from '../core/workforce';
import {residentArtRoot} from '../core/residentProfiles';
import {townCharacterName} from '../core/townCharacters';
import {sharedRoomActorDepth} from '../core/companionRoom';
import {cafeActorDepth,officeActorDepth} from '../core/officeWalk';
import CharacterGesture from './CharacterGesture';
import ActorSpeech from './ActorSpeech';
import ManaSprite from './ManaSprite';
import ResidentSprite from './ResidentSprite';
import {useSceneLine} from './SceneVoice';
export default function HomeImprovementActor({root,area,journey,visible,thought,caption,spokenLine}:{spokenLine?:string;caption?:string;root:RefObject<HTMLElement|null>;area:ManaverseArea;journey?:{actor:TownWalkActor};visible:boolean;thought?:string}){
 const [stage,setStage]=useState<Element>();
 useLayoutEffect(()=>{const bodies=root.current?.querySelectorAll('.companion-room-body:not([hidden])')??[];setStage(Array.from(bodies).map(b=>b.querySelector('.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior')).find(Boolean)??undefined);},[root,area,visible]);
 const generatedLine=useSceneLine(visible&&journey?.actor.area===area&&!journey.actor.walking&&!root.current?.querySelector('[role="dialog"]')?thought:undefined,journey?.actor.id??'mana',area==='office');
 const line=spokenLine??generatedLine;
 if(!journey||!visible||!stage||journey.actor.area!==area)return null;
 const a=journey.actor,id=a.id,room=['bedroom','living','library','luna-home','lyra-room'].includes(area),base=isMobileResident(id)?'companion-room-mana living-visitor workforce-actor':room?'companion-room-mana living-visitor':'manaverse-street-actor';
 const depth=area==='bedroom'||area==='living'?sharedRoomActorDepth({x:a.point.x*7.99,y:a.point.y*6.98}):area==='cafe'?cafeActorDepth(a.point):area==='office'?officeActorDepth(a.point):Math.round(a.point.y);
 const pose=a.pose==='sketch'?(id==='mira'||id==='luna'?'sketch':'think'):a.pose==='read'?'read':a.pose==='think'?'think':'idle';
 return createPortal(<><CharacterGesture character={id} className={`${base} home-visit-actor`} style={{left:`${a.point.x}%`,top:`${a.point.y}%`,zIndex:depth}}>
  {id==='mana'?<ManaSprite walking={a.walking} facing={a.facing} pose={pose==='sketch'?'think':pose} visible/>:isMobileResident(id)?<img className="visitor-idle" src={`${residentArtRoot(id)}/${id}-${a.walking?`walk-${Math.floor(performance.now()/160)%2+1}`:pose}.webp`} alt={townCharacterName(id)} style={{scale:`${a.facing} 1`}}/>:!a.walking&&pose!=='idle'?<img className="visitor-idle" src={`./companion-room/${id}-${id==='luna'?'write':pose}.webp`} alt={townCharacterName(id)} style={{scale:`${a.facing} 1`}}/>:<ResidentSprite resident={id} walking={a.walking} facing={a.facing} visible/>}
 {caption&&<span className="manaverse-park-activity">{caption}</span>}</CharacterGesture>{line&&<ActorSpeech stage={stage} speaker={id} line={line} ambient/>}</>,stage);
}
