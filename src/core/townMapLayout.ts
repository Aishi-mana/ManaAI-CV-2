import type {ManaverseArea} from '../components/ManaverseMap';
import {coastResidents,type CoastHome} from './coastResidents';
import {officeRooms} from './manaverseStreet';
import {manaverseDoorways} from './manaversePassage';

// Coordinates refer to overworld-paths-v2/overview.webp (1536 × 1024).
export const townMapLandmarks=[
 {id:'coast-lane',label:'Coast Lane Apartments',x:84.5,y:87},
 {id:'beach',label:'Beach',x:22,y:84},
 {id:'swimming-cove',label:'Swimming cove',x:34,y:95},
 {id:'market',label:'Market & outfits',x:51,y:87},
 {id:'neri-home',label:'Neri',x:10,y:75},
 {id:'pax-home',label:'Pax',x:69,y:92},
 {id:'coffee-lane',label:'Coffee Lane',x:80,y:76},
 {id:'git-coffee-home',label:'Coffee twins',x:69,y:70},
 {id:'gem-home',label:'Gem',x:80,y:70},
 {id:'banan-home',label:'Banan',x:90,y:70},
 {id:'community-garden',label:'Community Garden',x:9,y:47},
 {id:'office',label:'Office',x:73,y:20},
 {id:'cafe',label:'Café',x:82,y:20},
 {id:'workshop',label:'Workshop',x:92,y:20},
 {id:'district',label:'Second Street',x:83,y:26},
 {id:'town-hall',label:'Town Hall',x:56,y:14},
 {id:'square',label:'Town Square',x:56,y:30},
 {id:'park',label:'Park',x:23,y:62},
 {id:'edda-home',label:'Edda',x:9,y:12},
 {id:'bram-home',label:'Bram',x:8,y:24},
 {id:'tessa-home',label:'Tessa',x:8,y:37},
 {id:'garden-lane',label:'Garden Lane',x:16,y:28},
 {id:'orion-home',label:'Orion',x:70,y:41},
 {id:'atlas-home',label:'Atlas',x:85,y:41},
 {id:'iris-home',label:'Iris',x:70,y:58},
 {id:'nova-home',label:'Nova',x:86,y:58},
 {id:'residential-lane',label:'Workforce Lane',x:79,y:48},
 {id:'living',label:'Mana’s home',x:24,y:37},
 {id:'library',label:'Library',x:32,y:37},
 {id:'luna-home',label:'Luna & Mira’s home',x:42,y:37},
 {id:'street',label:'Manaverse Street',x:39,y:43},
] as const satisfies readonly {id:ManaverseArea;label:string;x:number;y:number}[];
export function townMapLandmark(area:ManaverseArea):ManaverseArea{
 if(area==='coast-apartments'||area==='coast-apartments-upper')return 'coast-lane';
 if(Object.values(coastResidents).some(c=>c.home===area))return 'coast-lane';
 if(area==='git-coffee-room'||area==='office-coffee-room')return 'git-coffee-home';
 if(area==='mira-home')return 'luna-home';
 if(area==='bedroom')return 'living';
 if(area==='lyra-room')return 'library';
 if(Object.prototype.hasOwnProperty.call(officeRooms,area))return 'office';
 return area;
}
// Accessible connection hints use the same door graph as actors; the roads themselves are painted.
export const townMapConnections=Array.from(new Map(manaverseDoorways.flatMap(([a,,b])=>{
 const from=townMapLandmark(a),to=townMapLandmark(b);
 if(from===to)return [];
 const key=[from,to].sort().join(':');
 return [[key,{key,from,to}] as const];
})).values());
