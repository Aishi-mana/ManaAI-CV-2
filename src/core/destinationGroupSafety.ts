import {characterAges} from './characterAges';
import type {TownCharacter} from './townCharacters';

export const isDestinationGroup=(plan:{groupActivity?:unknown})=>plan.groupActivity==='beach'||plan.groupActivity==='beach-care'||plan.groupActivity==='market';
export const isIndoorGroupVenue=(plan:{groupVenue?:unknown})=>plan.groupVenue==='lyra-library'||plan.groupVenue==='coast-apartment-lobby'||plan.groupVenue==='workshop'||plan.groupVenue==='town-hall';
export const requiresGroupClearWeather=(plan:{groupActivity?:unknown;groupVenue?:unknown})=>!isIndoorGroupVenue(plan)&&(isDestinationGroup(plan)||plan.groupVenue==='town-square'||plan.groupVenue==='reading-pavilion'||plan.groupActivity==='park'||plan.groupActivity==='park-walk'||plan.groupActivity==='garden'||plan.groupActivity==='garden-work'||plan.groupActivity==='creative');
export const requiresGroupAdultSupervision=(plan:{groupActivity?:unknown;groupVenue?:unknown})=>isDestinationGroup(plan)||plan.groupVenue==='lyra-library'||plan.groupVenue==='coast-apartment-lobby'||plan.groupVenue==='workshop'||plan.groupVenue==='town-square'||plan.groupVenue==='town-hall';
/** Accompanying adults are consenting group members, not new family relationships. */
export function destinationEscorts(people:readonly TownCharacter[]){
 const escorts:Partial<Record<TownCharacter,TownCharacter>>={};
 for(const child of people.filter(id=>characterAges[id]<18)){
  if(child==='mira'&&!people.includes('luna'))return;
  const adult=child==='mana'&&people.includes('lyra')?'lyra':child==='mira'&&people.includes('luna')?'luna':people.find(id=>characterAges[id]>=18);
  if(!adult)return;escorts[child]=adult;
 }
 return escorts;
}
export function destinationGuestsAfterReplies(host:TownCharacter,guests:readonly TownCharacter[]){
 const people=[host,...guests],adults=people.filter(id=>characterAges[id]>=18);
 if(characterAges[host]<18&&!adults.length)return [];
 return guests.filter(id=>id==='mira'?people.includes('luna'):characterAges[id]>=18||adults.length>0);
}
