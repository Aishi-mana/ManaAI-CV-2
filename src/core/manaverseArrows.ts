import type {ManaverseArea} from '../components/ManaverseMap';
import {manaversePassage} from './manaversePassage';
import {isOutdoorMap} from './townWeather';

export type TransferDirection='left'|'right'|'up'|'down'|'up-left'|'up-right'|'down-left'|'down-right';
// Each scene has its own camera. Point out through its painted opening;
// a return arrow is not necessarily the opposite of the arrow on the other map.
export const outdoorArrowRoutes:readonly (readonly [ManaverseArea,ManaverseArea,TransferDirection,TransferDirection])[]=[
 ['market','coast-lane','down','left'],
 ['coast-lane','coast-apartments','up','down'],
 ['park','beach','down-left','down'],
 ['beach','market','right','left'],
 ['district','market','down','right'],
 ['beach','swimming-cove','right','down'],
 ['residential-lane','coffee-lane','down','left'],
 ['park','community-garden','up','down'],
 ['park','street','down','down-left'],
 ['street','square','up-right','left'],
 ['square','district','right','left'],
 ['square','garden-lane','up-left','left'],
 ['park','garden-lane','left','right'],
 ['park','residential-lane','right','left'],
 ['district','residential-lane','right','right'],
];
/** Route, arrow and walker always share the exact same exit point. */
export function manaverseTransferArrow(from:ManaverseArea,to:ManaverseArea){
 const passage=manaversePassage(from,to);if(!passage)return;
 let direction:TransferDirection;
 const route=outdoorArrowRoutes.find(([a,b])=>a===from&&b===to||b===from&&a===to);
 if(route){direction=route[0]===from?route[2]:route[3];}
 else if(isOutdoorMap(from)&&isOutdoorMap(to)){return;}
 else if(from==='office'&&(to==='meeting-room'||to==='office-hallway')){
  direction=to==='meeting-room'?'up-left':'up-right';
 }else if(from==='office-hallway'&&to!=='office'){
  direction='up-left';
 }else if(from==='git-coffee-home'&&(to==='git-coffee-room'||to==='office-coffee-room')){
  direction='up-right';
 }else if((from==='git-coffee-room'||from==='office-coffee-room')&&to==='git-coffee-home'){
  direction='down-left';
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
