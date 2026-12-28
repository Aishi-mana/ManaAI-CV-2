import type {ManaverseArea} from '../components/ManaverseMap';
import {COAST_APARTMENTS_PER_FLOOR,coastApartmentFloorCount,coastApartmentRoomSlots,coastApartmentTenantIds,coastResidents} from './coastResidents';

/** Painted door bounds, in scene percentages, anchored at bottom centre.
 * These are separate from the walker's feet: a doorstep can extend below a door.
 */
export type DoorHighlight={x:number;y:number;width:number;height:number;perspective?:'rise'|'fall'};
const door=(x:number,y:number,width:number,height:number):DoorHighlight=>({x,y,width,height});
export const manaverseDoors:Partial<Record<ManaverseArea,Partial<Record<ManaverseArea,DoorHighlight>>>>={
 'coast-lane':{'coast-apartments':door(50,68,18,30)},
 'coast-apartments':{
  ...Object.fromEntries(coastApartmentTenantIds.slice(0,COAST_APARTMENTS_PER_FLOOR).map((id,index)=>{const slot=coastApartmentRoomSlots[index];return [coastResidents[id].home,door(slot.x,slot.y-2,7,24)];})) as Partial<Record<ManaverseArea,DoorHighlight>>,
  'tavi-home':door(89,78,8,23),
  ...(coastApartmentFloorCount()>1?{'coast-apartments-upper':door(81,82,12,27)}:{}),
 },
 'coast-apartments-upper':coastApartmentFloorCount()>1?{
  ...Object.fromEntries(coastApartmentTenantIds.slice(COAST_APARTMENTS_PER_FLOOR,COAST_APARTMENTS_PER_FLOOR*2).map((id,index)=>{const slot=coastApartmentRoomSlots[index+COAST_APARTMENTS_PER_FLOOR];return [coastResidents[id].home,door(slot.x,slot.y-2,7,24)];})) as Partial<Record<ManaverseArea,DoorHighlight>>,
  'coast-apartments':door(81,82,12,27),
 }:{},
 beach:{'neri-home':door(18,66,6.2,19.5)},
 market:{'pax-home':door(28.4,66.2,5.2,21.7)},
 'coffee-lane':{'git-coffee-home':door(18.5,66.5,6.8,23),'gem-home':door(50,66.5,6.8,23),'banan-home':door(82.5,66.5,6.8,23)},
 'residential-lane':{'orion-home':door(14.2,60,5.4,20),'atlas-home':door(37.8,60,5.2,18),'iris-home':door(63.3,60,5.2,18),'nova-home':door(88.1,60,5.4,20)},
 'garden-lane':{'edda-home':door(17.6,70.7,6.4,24),'bram-home':door(50,70.7,7.2,24),'tessa-home':door(83.8,70.7,6.4,24)},
 street:{living:door(24.4,71.8,6.8,22.5),library:door(51.4,63.7,7.5,21),'luna-home':door(85.8,53.4,6.2,21)},
 square:{'town-hall':door(79.5,36.7,6,14)},
 district:{office:door(23,68,7,24),cafe:door(53,65.8,7,21),workshop:door(84.4,64.5,7,24)},
 'git-coffee-home':{'git-coffee-room':door(63.5,53.5,8,32),'office-coffee-room':door(82.5,62,8,32)},
 'luna-home':{'mira-home':{...door(88,65,13,42),perspective:'fall'}},
 office:{'meeting-room':{...door(42.5,33,6,19),perspective:'rise'},'office-hallway':{...door(57.5,33,6,19),perspective:'fall'}},
 'office-hallway':{pantry:{...door(31.55,73.8,6.6,28.4),perspective:'rise'},'rest-area':{...door(60.3,51.8,6.1,27.7),perspective:'rise'},'aishi-office':{...door(87.8,39.6,5.4,24.6),perspective:'fall'}},
 pantry:{'office-hallway':door(84,70.5,12,38)},
 'rest-area':{'office-hallway':door(87,67.5,12,35)},
};
export const manaverseDoorHighlight=(from:ManaverseArea,to:ManaverseArea)=>manaverseDoors[from]?.[to];
