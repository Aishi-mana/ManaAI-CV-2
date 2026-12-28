import {stepStaff,type TownWalkActor,type GatheringPresence} from './workforce';
import {returnActivitySpot} from './returnActivitySpot';
import type {OfficeLayout} from './manaverseStreet';
import type {RoomObject} from './companionRoom';
export type ShoppingPair='mana'|'lyra';
export type WardrobeShoppingTrip={id:string;actors:Record<ShoppingPair,TownWalkActor>;origins:Record<ShoppingPair,GatheringPresence>;phase:'walking'|'browsing'|'returning'|'settling';collected:boolean};
const ids=['mana','lyra'] as const;
const counter={mana:{area:'market' as const,point:{x:40,y:76}},lyra:{area:'market' as const,point:{x:46,y:76}}};
const at=(a:TownWalkActor,p:Pick<GatheringPresence,'area'|'point'>)=>a.area===p.area&&!a.walking&&!a.blocked&&Math.hypot(a.point.x-p.point.x,a.point.y-p.point.y)<.2;
const close=(a:TownWalkActor,b:TownWalkActor)=>a.area===b.area&&Math.hypot(a.point.x-b.point.x,a.point.y-b.point.y)<=10;
/** Consent is checked before this starts. Origins are actual stationary positions, never destinations. */
export function startWardrobeShoppingTrip(id:string,people:Partial<Record<ShoppingPair,GatheringPresence>>,consent:{mana:boolean;lyra:boolean}):WardrobeShoppingTrip|undefined{
 if(!id||!consent.mana||!consent.lyra||!ids.every(id=>{const p=people[id];return p&&!p.walking&&!p.blocked&&p.pose!=='sleep'&&Number.isFinite(p.point.x)&&Number.isFinite(p.point.y);}))return;
 const origins=Object.fromEntries(ids.map(id=>[id,{...people[id]!,point:{...people[id]!.point}}])) as WardrobeShoppingTrip['origins'];
 const actors=Object.fromEntries(ids.map(id=>[id,{...origins[id],id,facing:1,walking:false,pose:'idle',status:'Getting ready for a supervised shop visit.',elapsed:0,hold:0,session:0}])) as WardrobeShoppingTrip['actors'];
 return {id,actors,origins,phase:'walking',collected:false};
}
export function returnWardrobeShoppingTrip(trip:WardrobeShoppingTrip):WardrobeShoppingTrip{
 return trip.phase==='returning'||trip.phase==='settling'?trip:{...trip,phase:'returning',actors:Object.fromEntries(ids.map(id=>[id,{...trip.actors[id],route:undefined,routeKey:undefined,from:undefined,transfer:undefined,walking:false,elapsed:0}])) as WardrobeShoppingTrip['actors']};
}
/** Lyra collects Mana, waits at crossings, and returns Mana before going back herself. */
export function stepWardrobeShoppingTrip(trip:WardrobeShoppingTrip,dt:number,layout?:OfficeLayout,objects?:readonly RoomObject[]):WardrobeShoppingTrip|undefined{
 if(trip.phase==='settling')return;
 if(!Number.isFinite(dt)||dt<=0||dt>2500)return returnWardrobeShoppingTrip(trip);
 const actors={...trip.actors},origins={...trip.origins};
 if(trip.phase==='returning')for(const id of ids)origins[id]={...origins[id],point:returnActivitySpot(actors[id],origins[id],layout,actors[id].area==='bedroom'?objects:undefined)};
 const collected=trip.collected||!actors.mana.walking&&!actors.lyra.walking&&close(actors.mana,actors.lyra);
 for(const id of ['lyra','mana'] as const){
  const a=actors[id],origin=origins[id],target=trip.phase==='returning'?origin:counter[id];let destination:Pick<GatheringPresence,'area'|'point'>=target;
  if(id==='lyra'){
   if(trip.phase==='returning'&&!at(actors.mana,origins.mana))destination=close(a,actors.mana)?origins.mana:a;
   else if(trip.phase!=='returning')destination=!collected?actors.mana:!close(a,actors.mana)?a:target;
  }else{
   const guardian=actors.lyra;
   if(trip.phase==='returning')destination=at(a,origin)||guardian.area===origin.area&&!guardian.walking?origin:guardian;
   else destination=!collected?a:guardian.area==='market'&&!guardian.walking?target:guardian;
  }
  actors[id]=stepStaff(a,{area:destination.area,point:destination.point,pose:'idle',status:trip.phase==='returning'?'Returning together after the shop visit.':trip.phase==='browsing'?'Browsing Thread & Tide together.':id==='lyra'?'Accompanying Mana to the outfit shop.':'Walking with Lyra to the outfit shop.',busy:false},Math.min(250,dt),layout,a.area==='bedroom'?objects:undefined).actor;
 }
 const arrived=ids.every(id=>at(actors[id],trip.phase==='returning'?origins[id]:counter[id]));
 // Publish the final physical positions before releasing routine ownership.
 // The room handoff reads the last rendered managed actor, including its map.
 if(trip.phase==='returning'&&arrived)return {...trip,actors,origins,collected,phase:'settling'};
 return {...trip,actors,origins,collected,phase:arrived?'browsing':trip.phase};
}
