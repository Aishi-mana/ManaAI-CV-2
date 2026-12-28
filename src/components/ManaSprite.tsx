import {useWardrobeLook} from './WardrobeContext';
import WardrobeSprite from './WardrobeSprite';
import {townArt} from '../core/townArt';
import {useEffect,useState} from 'react';
import {chibiActionArt,chibiActionFrames,chibiWalkArt,chibiWalkFrameMs} from '../core/spriteTemplate';
import {useWalkFrame} from './useWalkFrame';
import ManaTownImage from './ManaTownImage';

export type ManaPose='idle'|'blink'|'think'|'read'|'window'|'water'|'sketch'|'work'|'sleep'|'play'|'rest'|'nap'|'wave'|'drag';
export default function ManaSprite({walking=false,facing=1,pose='idle',visible=true,area,swimming=false}:{walking?:boolean;facing?:number;pose?:ManaPose;visible?:boolean;area?:string;swimming?:boolean}){
 const look=useWardrobeLook('mana',area,visible);
 const [blink,setBlink]=useState(false);
 const walk=chibiWalkArt('mana')!,walkFrame=useWalkFrame(walking,visible,walk.length,chibiWalkFrameMs('mana'));
 const cycle=!walking?chibiActionFrames('mana',pose):undefined,actionFrame=useWalkFrame(!!cycle,visible,cycle?.length??1,170);
 useEffect(()=>{
  setBlink(false);if(!visible||walking||pose!=='idle')return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let timer:number|undefined,end:number|undefined;
  const start=()=>{clearInterval(timer);clearTimeout(end);setBlink(false);if(!motion.matches)timer=window.setInterval(()=>{if(document.visibilityState==='visible'){setBlink(true);end=window.setTimeout(()=>setBlink(false),145);}},3200);};
  start();motion.addEventListener('change',start);
  return ()=>{clearInterval(timer);clearTimeout(end);motion.removeEventListener('change',start);};
 },[walking,visible,pose]);
 const source=walking?walk[walkFrame%walk.length]:cycle?cycle[actionFrame%cycle.length]:chibiActionArt('mana',pose==='idle'&&blink?'blink':pose)!;
 if(look.art)return <WardrobeSprite art={look.art} name="Mana" walking={walking} facing={facing} pose={pose} swimming={swimming} visible={visible}/>;
 return <ManaTownImage townVisible={visible} data-walking={walking||undefined} data-activity-pose={walking?'walk':pose} data-walk-frame={walking?walkFrame:undefined} src={townArt(source)} style={{scale:`${facing} 1`}} alt="Mini Mana" draggable={false}/>;
}
