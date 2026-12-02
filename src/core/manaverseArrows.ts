import type {ManaverseArea} from '../components/ManaverseMap';
import {manaversePassage} from './manaversePassage';
import {isOutdoorMap} from './townWeather';

export type TransferDirection='left'|'right'|'up'|'down'|'up-left'|'up-right'|'down-left'|'down-right';
const opposite:Record<TransferDirection,TransferDirection>={left:'right',right:'left',up:'down',down:'up','up-left':'down-right','down-right':'up-left','up-right':'down-left','down-left':'up-right'};
// Read from the illustrated overview: main route runs east, stairs northwest,
// Garden Lane north of the pond, Workforce Lane east of it and south of Second Street.
export const outdoorArrowRoutes:readonly (readonly [ManaverseArea,ManaverseArea,TransferDirection])[]=[
 ['residential-lane','coffee-lane','up'],
 ['park','community-garden','up'],
 ['park','street','up-right'],
 ['street','square','up-right'],
 ['square','district','right'],
 ['square','garden-lane','up-left'],
 ['park','garden-lane','up'],
 ['park','residential-lane','right'],
 ['district','residential-lane','down'],
];
/** Route, arrow and walker always share the exact same exit point. */
export function manaverseTransferArrow(from:ManaverseArea,to:ManaverseArea){
 const passage=manaversePassage(from,to);if(!passage)return;
 let direction:TransferDirection;
 if(isOutdoorMap(from)&&isOutdoorMap(to)){
  const route=outdoorArrowRoutes.find(([a,b])=>a===from&&b===to||b===from&&a===to);
  if(!route)return;
  direction=route[0]===from?route[2]:opposite[route[2]];
 }else if(from==='mira-home'&&to==='luna-home'){
  direction='down-left';
 }else if(from==='luna-home'&&to==='mira-home'){
  direction='up-right';
 }else if(from==='library'&&to==='lyra-room'||from==='living'&&to==='bedroom'){
  direction='up-left';
 }else if(isOutdoorMap(from)){
  // Building entries are normally highlighted doors, not arrow buttons.
  direction='up';
 }else{
  // Interior artwork has its own camera: follow its foreground opening, not world north.
  direction=passage.exit.x<50?'down-left':'down-right';
 }
 return {point:passage.exit,direction};
}
