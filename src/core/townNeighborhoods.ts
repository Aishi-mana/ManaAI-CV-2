import type {ManaverseArea} from '../components/ManaverseMap';
import type {StreetPoint} from './manaverseStreet';
import {originalWorkforceIds,newWorkforceIds,townServiceIds,type MobileResidentId} from './residentProfiles';
export const neighborhoods={
 'coffee-lane':{name:'Coffee Lane',art:'./companion-room/workforce/residential-lane.webp',residents:newWorkforceIds,doorX:[14.2,37.8,63.3,88.1],doorY:60.5,minY:60.5},
 'residential-lane':{name:'Workforce Lane',art:'./companion-room/workforce/residential-lane.webp',residents:originalWorkforceIds,doorX:[14.2,37.8,63.3,88.1],doorY:60.5,minY:60.5},
 'garden-lane':{name:'Garden Lane',art:'./companion-room/town-residents/garden-lane.webp',residents:townServiceIds,doorX:[17.6,50,83.8],doorY:71.5,minY:71.5},
} as const;
export type Neighborhood=keyof typeof neighborhoods;
export const homeNeighborhood=(id:Exclude<MobileResidentId,'mira'>):Neighborhood=>(townServiceIds as readonly string[]).includes(id)?'garden-lane':(newWorkforceIds as readonly string[]).includes(id)?'coffee-lane':'residential-lane';
export const residentHomeParent=(id:MobileResidentId):ManaverseArea=>id==='mira'?'luna-home':homeNeighborhood(id);
export type NeighborhoodConnection=readonly [ManaverseArea,StreetPoint,ManaverseArea,StreetPoint];
// Separate physical openings on each scene; never stack two transfers at one point.
export const neighborhoodConnections:readonly NeighborhoodConnection[]=[
 ['residential-lane',{x:50,y:92},'coffee-lane',{x:8,y:85}],
 ['park',{x:4.5,y:50},'garden-lane',{x:92,y:86}],
 ['park',{x:95.5,y:50},'residential-lane',{x:8,y:85}],
 ['square',{x:25.5,y:32},'garden-lane',{x:10,y:86}],
 ['district',{x:96,y:75},'residential-lane',{x:92,y:85}],
];
export function neighborhoodExits(area:ManaverseArea){return neighborhoodConnections.flatMap(([a,at,b,bt])=>area===a?[{to:b,point:at}]:area===b?[{to:a,point:bt}]:[]);}
