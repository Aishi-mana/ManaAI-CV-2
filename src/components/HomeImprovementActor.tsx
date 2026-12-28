import {isSwimmingAt} from '../core/beachSwimming';
import {useLayoutEffect,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import type {TownWalkActor} from '../core/workforce';
import {isMobileResident} from '../core/workforce';
import {sharedRoomActorDepth} from '../core/companionRoom';
import {cafeActorDepth,officeActorDepth} from '../core/officeWalk';
import CharacterGesture from './CharacterGesture';
import ActorSpeech from './ActorSpeech';
import TownActivitySprite from './TownActivitySprite';
import {useSceneLine} from './SceneVoice';
export default function HomeImprovementActor({root,area,journey,visible,thought,caption,spokenLine}:{spokenLine?:string;caption?:string;root:RefObject<HTMLElement|null>;area:ManaverseArea;journey?:{actor:TownWalkActor};visible:boolean;thought?:string}){
 const [stage,setStage]=useState<Element>();
 useLayoutEffect(()=>{const bodies=root.current?.querySelectorAll('.companion-room-body:not([hidden])')??[];setStage(Array.from(bodies).map(b=>b.querySelector('.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior')).find(Boolean)??undefined);},[root,area,visible]);
 const stationary=!!journey&&!journey.actor.walking&&!journey.actor.blocked;
 const generatedLine=useSceneLine(visible&&journey?.actor.area===area&&stationary&&!root.current?.querySelector('[role="dialog"]')?thought:undefined,journey?.actor.id??'mana',area==='office');
 const line=stationary?(spokenLine??generatedLine):undefined;
 if(!journey||!visible||!stage||journey.actor.area!==area)return null;
 const a=journey.actor,id=a.id,room=['bedroom','living','library','luna-home','lyra-room'].includes(area),base=isMobileResident(id)?'companion-room-mana living-visitor workforce-actor':room?'companion-room-mana living-visitor':'manaverse-street-actor';
 const depth=area==='bedroom'||area==='living'?sharedRoomActorDepth({x:a.point.x*7.99,y:a.point.y*6.98}):area==='cafe'?cafeActorDepth(a.point):area==='office'?officeActorDepth(a.point):Math.round(a.point.y);
 return createPortal(<><CharacterGesture area={a.area} facing={a.facing} swimming={isSwimmingAt(a.area,a.point)} character={id} className={`${base} home-visit-actor`} style={{left:`${a.point.x}%`,top:`${a.point.y}%`,zIndex:depth}}>
  <TownActivitySprite area={a.area} swimming={isSwimmingAt(a.area,a.point)} id={id} walking={a.walking&&!isSwimmingAt(a.area,a.point)} facing={a.facing} pose={a.pose}/>
 {caption&&stationary&&<span className="manaverse-park-activity">{caption}</span>}</CharacterGesture>{line&&<ActorSpeech stage={stage} speaker={id} line={line} ambient/>}</>,stage);
}
