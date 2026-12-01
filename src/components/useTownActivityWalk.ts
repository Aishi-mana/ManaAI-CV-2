import {useEffect,useRef,useState} from 'react';
import {hangoutNextDoor} from '../core/aishiHangouts';
import type {ManaverseArea} from './ManaverseMap';
import type {StreetPoint} from '../core/manaverseStreet';
type Target={area:ManaverseArea;point:StreetPoint;activity:string};
type Player={active:boolean;playerArea?:ManaverseArea;playerPoint?:StreetPoint;walking:boolean;go:(area:ManaverseArea)=>unknown;walkToPoint:(point:StreetPoint)=>unknown;stopWalking:()=>void};
/** An explicit player request uses exactly the same doors and walking as other outings. */
export function useTownActivityWalk(player:Player,enabled:boolean){
 const [target,setTarget]=useState<Target>();const latest=useRef({player,enabled});latest.current={player,enabled};
 const cancel=()=>{latest.current.player.stopWalking();setTarget(undefined);};
 useEffect(()=>{
  if(!target)return;
  const tick=()=>{const {player:p,enabled}=latest.current;if(!enabled||!p.active){cancel();return;}if(p.walking||!p.playerArea)return;
   if(p.playerArea!==target.area){const door=hangoutNextDoor(p.playerArea,target.area);if(!door||p.go(door)===false)cancel();return;}
   if(p.playerPoint&&Math.hypot(p.playerPoint.x-target.point.x,p.playerPoint.y-target.point.y)<.1){setTarget(undefined);return;}
   if(p.walkToPoint(target.point)===false)cancel();
  };
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')cancel();};
  const timer=window.setInterval(tick,800);window.addEventListener('keydown',escape);return ()=>{window.clearInterval(timer);window.removeEventListener('keydown',escape);};
 },[target]);
 return {request:(next:Target)=>{latest.current.player.stopWalking();setTarget(next);},cancel};
}
