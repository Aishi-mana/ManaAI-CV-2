import {useEffect,useRef,useState} from 'react';
import {hangoutNextDoor} from '../core/aishiHangouts';
import type {ManaverseArea} from './ManaverseMap';
import type {StreetPoint} from '../core/manaverseStreet';
type Target={area:ManaverseArea;point:StreetPoint;activity:string};
type Player={active:boolean;playerArea?:ManaverseArea;playerPoint?:StreetPoint;walking:boolean;go:(area:ManaverseArea)=>void;walkToPoint:(point:StreetPoint)=>unknown};
/** An explicit player request uses exactly the same doors and walking as other outings. */
export function useTownActivityWalk(player:Player,enabled:boolean){
 const [target,setTarget]=useState<Target>();const latest=useRef({player,enabled});latest.current={player,enabled};
 useEffect(()=>{
  if(!target)return;
  const tick=()=>{const {player:p,enabled}=latest.current;if(!enabled||!p.active){setTarget(undefined);return;}if(p.walking||!p.playerArea)return;
   if(p.playerArea!==target.area){const door=hangoutNextDoor(p.playerArea,target.area);if(door)p.go(door);else setTarget(undefined);return;}
   p.walkToPoint(target.point);setTarget(undefined);
  };
  const cancel=(e:KeyboardEvent)=>{if(e.key==='Escape')setTarget(undefined);};
  const timer=window.setInterval(tick,800);window.addEventListener('keydown',cancel);return ()=>{window.clearInterval(timer);window.removeEventListener('keydown',cancel);};
 },[target]);
 return {request:setTarget,cancel:()=>setTarget(undefined)};
}
