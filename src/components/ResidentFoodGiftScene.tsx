import {useLayoutEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {EconomyActor} from '../core/townEconomy';
import {visibleScene} from '../core/sceneCamera';
import type {ResidentFoodGiftExchange} from './useResidentFoodGifts';

const actorName=(id:EconomyActor)=>id==='aishi'?'Aishi':townCharacterName(id as TownCharacter);
export default function ResidentFoodGiftScene({root,area,exchange}: {root:RefObject<HTMLElement|null>;area:ManaverseArea;exchange?:ResidentFoodGiftExchange}){
 const [stage,setStage]=useState<Element>();
 const stageArea=useRef(area);
 useLayoutEffect(()=>{stageArea.current=area;setStage(visibleScene(root.current));},[root,area]);
 if(!stage||stageArea.current!==area||exchange?.area!==area)return null;
 return <>{exchange.lines.map((line,index)=>{
  const speaker=stage.querySelector(`.character-gesture:has(button[aria-label="Interact with ${actorName(line.actor)}"])`);
  return speaker?createPortal(<p className="manaverse-player-greeting food-gift-offer-line" role="status">{line.text}</p>,speaker,`${exchange.id}-${line.actor}-${index}`):null;
 })}</>;
}
