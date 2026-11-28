import type {ManaverseArea} from '../components/ManaverseMap';
import {officeRooms} from './manaverseStreet';
import {manaverseDoorways} from './manaversePassage';

// A landscape route atlas: artwork is confined to landmarks, never allowed to invent roads.
export const townMapLandmarks=[
 {id:'office',label:'Office',x:68,y:12,crop:[8,2,30,16]},
 {id:'cafe',label:'Café',x:80,y:12,crop:[42,2,24,15]},
 {id:'workshop',label:'Workshop',x:92,y:12,crop:[68,4,26,13]},
 {id:'district',label:'Second Street',x:82,y:26},
 {id:'town-hall',label:'Town Hall',x:48,y:12,crop:[32,20,36,14]},
 {id:'square',label:'Town Square',x:48,y:26,crop:[33,33,35,14]},
 {id:'park',label:'Park',x:37,y:73,crop:[31,53,36,17]},
 {id:'edda-home',label:'Edda',x:7,y:36,crop:[2,34,20,13]},
 {id:'bram-home',label:'Bram',x:7,y:50,crop:[2,48,20,13]},
 {id:'tessa-home',label:'Tessa',x:7,y:64,crop:[2,62,20,11]},
 {id:'garden-lane',label:'Garden Lane',x:18,y:50},
 {id:'orion-home',label:'Orion',x:70,y:64,crop:[69,38,14,13]},
 {id:'atlas-home',label:'Atlas',x:86,y:64,crop:[84,38,15,13]},
 {id:'iris-home',label:'Iris',x:70,y:90,crop:[69,54,14,12]},
 {id:'nova-home',label:'Nova',x:86,y:90,crop:[84,54,15,12]},
 {id:'residential-lane',label:'Workforce Lane',x:80,y:76},
 {id:'living',label:'Mana’s home',x:60,y:39,crop:[3,75,27,14]},
 {id:'library',label:'Library',x:73,y:51,crop:[36,75,26,14]},
 {id:'luna-home',label:'Luna’s home',x:60,y:66,crop:[68,76,24,13]},
 {id:'street',label:'Manaverse Street',x:55,y:53},
] as const satisfies readonly {id:ManaverseArea;label:string;x:number;y:number;crop?:readonly number[]}[];
export function townMapLandmark(area:ManaverseArea):ManaverseArea{
 if(area==='bedroom')return 'living';
 if(area==='lyra-room')return 'library';
 if(Object.prototype.hasOwnProperty.call(officeRooms,area))return 'office';
 return area;
}
const roadKey=(a:ManaverseArea,b:ManaverseArea)=>[a,b].sort().join(':');
// Bends keep distinct roads from crossing. Endpoints always come from actual doorways.
const bends:Record<string,readonly (readonly [number,number])[]>={
 'garden-lane:square':[[18,26]],
 'garden-lane:park':[[18,73]],
 'park:residential-lane':[[37,98],[80,98]],
 'district:residential-lane':[[97,26],[97,76]],
};
const landmarks=new Map<ManaverseArea,typeof townMapLandmarks[number]>(townMapLandmarks.map(pin=>[pin.id,pin]));
export const townMapRoads=Array.from(new Map(manaverseDoorways.flatMap(([a,,b])=>{
 const from=townMapLandmark(a),to=townMapLandmark(b);
 if(from===to)return [];
 const start=landmarks.get(from),end=landmarks.get(to);
 if(!start||!end)return [];
 const key=roadKey(from,to),turns=bends[key]??[];
 const ordered=from<to?turns:[...turns].reverse();
 const points=[[start.x,start.y],...ordered,[end.x,end.y]] as readonly (readonly number[])[];
 return [[key,{key,from,to,points,path:points.map(([x,y],i)=>`${i?'L':'M'}${x*16},${y*10}`).join(' ')}] as const];
})).values());
