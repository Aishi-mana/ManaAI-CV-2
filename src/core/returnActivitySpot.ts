import {manaverseWalkRoute} from './manaverseNavigation';
import type {TownWalkActor,GatheringPresence} from './workforce';
import type {OfficeLayout,StreetPoint} from './manaverseStreet';
import type {RoomObject} from './companionRoom';

/** Re-plan a blocked standing spot inside the destination room, never fake a door crossing. */
export function returnActivitySpot(actor:TownWalkActor,origin:GatheringPresence,layout?:OfficeLayout,objects?:readonly RoomObject[]):StreetPoint{
 if(!actor.blocked||actor.area!==origin.area)return origin.point;
 const reachable=(point:StreetPoint)=>{const route=manaverseWalkRoute(origin.area,actor.point,point,objects,layout),end=route[route.length-1];return !!end&&Math.hypot(end.x-point.x,end.y-point.y)<.1;};
 if(reachable(origin.point))return origin.point;
 for(const radius of [2,4,6,10])for(let angle=0;angle<8;angle++){
  const point={x:origin.point.x+Math.cos(angle*Math.PI/4)*radius,y:origin.point.y+Math.sin(angle*Math.PI/4)*radius};
  if(reachable(point))return point;
 }
 // The previous point may now be inaccessible across an obstacle. Remaining
 // on this reachable floor is a truthful handoff, not a claim of old-spot arrival.
 return reachable(actor.point)?actor.point:origin.point;
}
