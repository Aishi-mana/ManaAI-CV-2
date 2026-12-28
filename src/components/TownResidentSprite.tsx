import {useWardrobeLook} from './WardrobeContext';
import WardrobeSprite from './WardrobeSprite';
import {useEffect,useState} from 'react';
import {townArt} from '../core/townArt';
import {residentProfiles,newWorkforceIds,type AllResidentId} from '../core/residentProfiles';
import {residentActivityArt} from '../core/residentActivityArt';
import {chibiWalkArt,chibiWalkFrameMs} from '../core/spriteTemplate';
import {useWalkFrame} from './useWalkFrame';
import {worldModularCharacter} from '../core/modularCharacters';
import ModularCharacterSprite from './ModularCharacterSprite';

type SpriteProps={id:AllResidentId;pose?:string;walking:boolean;facing:number;visible?:boolean;area?:string;swimming?:boolean};

/** One animation/rendering path for every resident, including Luna and Lyra. */
export default function TownResidentSprite(props:SpriteProps){
 const look=useWardrobeLook(props.id,props.area,props.visible??true);
 if(look.art)return <WardrobeSprite art={look.art} name={residentProfiles[props.id].name} {...props}/>;
 const modular=worldModularCharacter(props.id,props.pose??'idle',props.walking);
 return modular?<ModularCharacterSprite character={modular} walking={props.walking} facing={props.facing} visible={props.visible} blink={props.pose==='blink'}/>:<RasterResidentSprite {...props}/>;
}
function RasterResidentSprite({id,pose='idle',walking,facing,visible=true}:SpriteProps){
 const profile=residentProfiles[id];
 const count=chibiWalkArt(id)?.length??(id==='office-coffee'?8:(newWorkforceIds as readonly string[]).includes(id)?4:2);
 const frame=useWalkFrame(walking,visible,count,chibiWalkFrameMs(id)),[blink,setBlink]=useState(false);
 useEffect(()=>{
  setBlink(false);if(!visible||walking||pose!=='idle')return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let timer=0,end=0;
  const start=()=>{clearInterval(timer);clearTimeout(end);setBlink(false);if(!motion.matches)timer=window.setInterval(()=>{setBlink(true);end=window.setTimeout(()=>setBlink(false),145);},3200);};
  start();motion.addEventListener('change',start);
  return ()=>{clearInterval(timer);clearTimeout(end);motion.removeEventListener('change',start);};
 },[walking,visible,pose]);
 const source=blink?profile.blink:residentActivityArt(id,pose,walking,frame);
 return <img className="visitor-idle" data-walking={walking||undefined} data-activity-pose={walking?'walk':pose} src={townArt(source)} alt={profile.name} style={{scale:`${facing} 1`}} draggable={false}/>;
}
