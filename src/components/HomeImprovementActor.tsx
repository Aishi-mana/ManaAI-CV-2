import {useLayoutEffect,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import type {ImprovementJourney} from '../core/homeImprovements';
import {isMobileResident} from '../core/workforce';
import {residentArtRoot} from '../core/residentProfiles';
import {townCharacterName} from '../core/townCharacters';
import {sharedRoomActorDepth} from '../core/companionRoom';
import {cafeActorDepth,officeActorDepth} from '../core/officeWalk';
import CharacterGesture from './CharacterGesture';
import ManaSprite from './ManaSprite';
import ResidentSprite from './ResidentSprite';
export default function HomeImprovementActor({root,area,journey,visible}:{root:RefObject<HTMLElement|null>;area:ManaverseArea;journey?:ImprovementJourney;visible:boolean}){
 const [stage,setStage]=useState<Element>();
 useLayoutEffect(()=>{const bodies=root.current?.querySelectorAll('.companion-room-body:not([hidden])')??[];setStage(Array.from(bodies).map(b=>b.querySelector('.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior')).find(Boolean)??undefined);},[root,area,visible]);
 if(!journey||!visible||!stage||journey.actor.area!==area)return null;
 const a=journey.actor,id=a.id,room=['bedroom','living','library','luna-home','lyra-room'].includes(area),base=isMobileResident(id)?'companion-room-mana living-visitor workforce-actor':room?'companion-room-mana living-visitor':'manaverse-street-actor';
 const depth=area==='bedroom'||area==='living'?sharedRoomActorDepth({x:a.point.x*7.99,y:a.point.y*6.98}):area==='cafe'?cafeActorDepth(a.point):area==='office'?officeActorDepth(a.point):Math.round(a.point.y);
 return createPortal(<CharacterGesture character={id} className={`${base} home-visit-actor`} style={{left:`${a.point.x}%`,top:`${a.point.y}%`,zIndex:depth}}>
  {id==='mana'?<ManaSprite walking={a.walking} facing={a.facing} pose="idle" visible/>:isMobileResident(id)?<img className="visitor-idle" src={`${residentArtRoot(id)}/${id}-${a.walking?`walk-${Math.floor(performance.now()/160)%2+1}`:'idle'}.webp`} alt={townCharacterName(id)} style={{scale:`${a.facing} 1`}}/>:<ResidentSprite resident={id} walking={a.walking} facing={a.facing} visible/>}
 </CharacterGesture>,stage);
}
