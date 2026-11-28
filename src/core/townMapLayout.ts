import type {ManaverseArea} from '../components/ManaverseMap';
import {officeRooms} from './manaverseStreet';
/** Coordinates belong to the expanded fourteen-building overview, not the walking scenes. */
export const townMapLandmarks=[
 {id:'office',label:'Office',x:24,y:15.5},
 {id:'cafe',label:'Café',x:52,y:15.5},
 {id:'workshop',label:'Workshop',x:79,y:15.5},
 {id:'district',label:'Second Street',x:50,y:19},
 {id:'town-hall',label:'Town Hall',x:50,y:30.5},
 {id:'square',label:'Town Square',x:50,y:46},
 {id:'park',label:'Park',x:48,y:65},
 {id:'edda-home',label:'Edda',x:13.5,y:46},
 {id:'bram-home',label:'Bram',x:13.5,y:60.5},
 {id:'tessa-home',label:'Tessa',x:14.5,y:71.5},
 {id:'garden-lane',label:'Garden Lane',x:15,y:78},
 {id:'orion-home',label:'Orion',x:75.5,y:50},
 {id:'atlas-home',label:'Atlas',x:89,y:50},
 {id:'iris-home',label:'Iris',x:76.5,y:65.5},
 {id:'nova-home',label:'Nova',x:91,y:65.5},
 {id:'residential-lane',label:'Workforce Lane',x:82,y:72},
 {id:'living',label:'Mana’s home',x:23,y:87.5},
 {id:'library',label:'Library',x:48.5,y:88},
 {id:'luna-home',label:'Luna’s home',x:79,y:88},
 {id:'street',label:'Manaverse Street',x:50,y:94},
] as const satisfies readonly {id:ManaverseArea;label:string;x:number;y:number}[];
export function townMapLandmark(area:ManaverseArea):ManaverseArea{
 if(area==='bedroom')return 'living';
 if(area==='lyra-room')return 'library';
 if(Object.prototype.hasOwnProperty.call(officeRooms,area))return 'office';
 return area;
}
