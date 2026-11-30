import {useState} from 'react';
import {townActors,type TownActorId} from '../core/townCharacters';

// Render-only crops. Full-body art remains available to the diary and town map.
export const phoneHeadCrops:Partial<Record<TownActorId,{x:number;y:number;size:number}>>={
 mira:{x:.49,y:.135,size:.49},mana:{x:.5,y:.27,size:.58},nova:{x:.55,y:.12,size:.42},'pet-bot':{x:.5,y:.5,size:1},
};
export default function PhonePortrait({character}:{character:TownActorId}){
 const crop=phoneHeadCrops[character]??{x:.5,y:.105,size:.38};
 const [ratio,setRatio]=useState(character==='mana'||character==='pet-bot'?1:1.5);
 return <span className="phone-head-portrait" data-character={character} aria-hidden="true">
  <img src={townActors[character].portrait} alt="" draggable={false} onLoad={event=>{const img=event.currentTarget;if(img.naturalWidth)setRatio(img.naturalHeight/img.naturalWidth);}}
   style={{width:`${100/crop.size}%`,left:`${(0.5-crop.x/crop.size)*100}%`,top:`${(0.5-crop.y*ratio/crop.size)*100}%`}}/>
 </span>;
}
