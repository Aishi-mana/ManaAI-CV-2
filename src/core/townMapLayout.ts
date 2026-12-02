import type {ManaverseArea} from '../components/ManaverseMap';
import {officeRooms} from './manaverseStreet';
import {manaverseDoorways} from './manaversePassage';

// Coordinates refer to the continuous 1536 × 1024 illustrated town overview.
export const townMapLandmarks=[
 {id:'coffee-lane',label:'Coffee Lane',x:79,y:48},
 {id:'git-coffee-home',label:'Git Coffee',x:66,y:44},
 {id:'office-coffee-home',label:'Office Coffee',x:74,y:44},
 {id:'gem-home',label:'Gem',x:83,y:44},
 {id:'banan-home',label:'Banan',x:92,y:44},
 {id:'community-garden',label:'Community Garden',x:12.5,y:51},
 {id:'office',label:'Office',x:71.2,y:28},
 {id:'cafe',label:'Café',x:81.1,y:28.3},
 {id:'workshop',label:'Workshop',x:92.3,y:28.4},
 {id:'district',label:'Second Street',x:83.3,y:33.6},
 {id:'town-hall',label:'Town Hall',x:56.5,y:24.1},
 {id:'square',label:'Town Square',x:57,y:39.5},
 {id:'park',label:'Park',x:15.3,y:69.1},
 {id:'edda-home',label:'Edda',x:8.5,y:13.7},
 {id:'bram-home',label:'Bram',x:7.2,y:27},
 {id:'tessa-home',label:'Tessa',x:7.2,y:40},
 {id:'garden-lane',label:'Garden Lane',x:14.5,y:30},
 {id:'orion-home',label:'Orion',x:69.5,y:62.6},
 {id:'atlas-home',label:'Atlas',x:88.4,y:62.5},
 {id:'iris-home',label:'Iris',x:69,y:89.6},
 {id:'nova-home',label:'Nova',x:88.8,y:90.5},
 {id:'residential-lane',label:'Workforce Lane',x:78.8,y:71.3},
 {id:'living',label:'Mana’s home',x:25.2,y:44.9},
 {id:'library',label:'Library',x:33.7,y:45.3},
 {id:'luna-home',label:'Luna & Mira’s home',x:44.3,y:43.8},
 {id:'street',label:'Manaverse Street',x:33.8,y:50.7},
] as const satisfies readonly {id:ManaverseArea;label:string;x:number;y:number}[];
export function townMapLandmark(area:ManaverseArea):ManaverseArea{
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
