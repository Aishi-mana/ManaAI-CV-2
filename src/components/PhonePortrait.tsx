import {townArt} from '../core/townArt';
import ManaTownImage from './ManaTownImage';
import {useState} from 'react';
import {townActors,type TownActorId} from '../core/townCharacters';

// One render-only head crop per current sprite, shared by every profile surface.
export const portraitHeadCrops:Record<TownActorId,{x:number;y:number;size:number}>={
 soren:{x:.5,y:.22,size:.44}, mallow:{x:.5,y:.22,size:.44}, fenn:{x:.5,y:.22,size:.44}, rhea:{x:.5,y:.22,size:.44}, corin:{x:.5,y:.22,size:.44}, solene:{x:.5,y:.22,size:.44}, ellis:{x:.5,y:.22,size:.44},tavi:{x:.5,y:.22,size:.44},
 neri:{x:.5,y:.22,size:.44},pax:{x:.5,y:.22,size:.44},
 mana:{x:.5,y:.475,size:.4},mira:{x:.5,y:.45,size:.37},
 'git-coffee':{x:.5,y:.375,size:.4},'office-coffee':{x:.5,y:.38,size:.4},
 luna:{x:.5,y:.22,size:.44},lyra:{x:.5,y:.215,size:.43},iris:{x:.53,y:.35,size:.44},banan:{x:.57,y:.35,size:.48},edda:{x:.55,y:.31,size:.40},bram:{x:.55,y:.32,size:.43},tessa:{x:.55,y:.31,size:.43},gem:{x:.54,y:.40,size:.39},
 aishi:{x:.53,y:.35,size:.43},'pet-bot':{x:.5,y:.5,size:1},
 orion:{x:.52,y:.32,size:.47},atlas:{x:.54,y:.33,size:.47},nova:{x:.57,y:.31,size:.46},
};
export const phoneHeadCrops=portraitHeadCrops;
export const mapHeadCrops=portraitHeadCrops;
export default function PhonePortrait({character,variant='phone'}:{character:TownActorId;variant?:'phone'|'map'}){
 const crop=portraitHeadCrops[character];
 const [ratio,setRatio]=useState(1);
 const PortraitImage=character==='mana'?ManaTownImage:'img';
 return <span className="phone-head-portrait" data-character={character} data-portrait-variant={variant} aria-hidden="true">
  <PortraitImage src={townArt(townActors[character].portrait)} alt="" draggable={false} onLoad={event=>{const img=event.currentTarget;if(img.naturalWidth)setRatio(img.naturalHeight/img.naturalWidth);}}
   style={{width:`${100/crop.size}%`,left:`${(0.5-crop.x/crop.size)*100}%`,top:`${(0.5-crop.y*ratio/crop.size)*100}%`}}/>
 </span>;
}
