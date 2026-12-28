import {useEffect,useState} from 'react';
import type {WardrobeArt} from '../core/wardrobeCatalog';
import {aishiSwimFrame} from '../core/aishiSwimming';
import {useWalkFrame} from './useWalkFrame';
export default function WardrobeSprite({art,walking,facing,pose='idle',swimming=false,visible=true,className='visitor-idle',name}:{art:WardrobeArt;walking:boolean;facing:number;pose?:string;swimming?:boolean;visible?:boolean;className?:string;name:string}){
 const moving=walking&&!swimming&&art.walk?.length===8;
 const walk=useWalkFrame(moving,visible,8,120),[elapsed,setElapsed]=useState(0),[blink,setBlink]=useState(false);
 useEffect(()=>{setElapsed(0);if(!swimming||!visible)return;const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');let last=performance.now();const t=window.setInterval(()=>{const now=performance.now(),delta=Math.max(0,Math.min(100,now-last));last=now;if(!reduce.matches&&document.visibilityState==='visible')setElapsed(n=>n+delta);},40);return()=>clearInterval(t);},[swimming,visible]);
 useEffect(()=>{setBlink(false);if(!visible||walking||swimming||pose!=='idle')return;let end=0;const t=window.setInterval(()=>{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.visibilityState!=='visible')return;setBlink(true);end=window.setTimeout(()=>setBlink(false),145);},3200);return()=>{clearInterval(t);clearTimeout(end);};},[visible,walking,swimming,pose]);
 const swimFrame=aishiSwimFrame(elapsed),action=pose==='write'?'sketch':pose==='tinker'?'work':pose==='nap'?'rest':pose;
 const src=swimming?art.swim?.[swimFrame]:moving?art.walk?.[walk]:action==='idle'?(blink?art.blink??art.idle:art.idle):action==='blink'?art.blink??art.idle:art.poses?.[action]??art.idle;
 return <img className={className} src={src??art.idle} alt={name} draggable={false} data-walking={moving||undefined} data-activity-pose={swimming?'swim':moving?'walk':art.landActionsPending?'idle':pose} data-land-actions-pending={art.landActionsPending||undefined} data-walk-frame={moving?walk:undefined} data-swim-frame={swimming?swimFrame:undefined} style={{scale:`${facing} 1`,animation:'none'}}/>;
}
