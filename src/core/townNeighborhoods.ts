import type {ManaverseArea} from '../components/ManaverseMap';
import type {StreetPoint} from './manaverseStreet';
import {originalWorkforceIds,newWorkforceIds,townServiceIds,type MobileResidentId} from './residentProfiles';
import {COAST_APARTMENTS_PER_FLOOR,coastApartmentAreaForResident,coastApartmentFloorCount,coastApartmentRoomSlots,coastApartmentTenantIds,coastResidentIds,type CoastApartmentTenantId} from './coastResidents';
export const neighborhoods={
 'coast-lane':{name:'Coast Lane Apartments',art:'./companion-room/coast-residents-v1/coast-apartment-exterior.webp',residents:[],doorX:[],doorY:68,minY:68},
 'coast-apartments':{name:'Coast Lane Lobby · Floor 1',art:'./companion-room/coast-residents-v1/coast-apartment-lobby.webp',residents:coastApartmentTenantIds.slice(0,COAST_APARTMENTS_PER_FLOOR),doorX:coastApartmentTenantIds.slice(0,COAST_APARTMENTS_PER_FLOOR).map((_,i)=>coastApartmentRoomSlots[i].x),doorY:52,minY:49},
 'coast-apartments-upper':{name:'Coast Lane Lobby · Floor 2',art:'./companion-room/coast-residents-v1/coast-apartment-lobby.webp',residents:coastApartmentTenantIds.slice(COAST_APARTMENTS_PER_FLOOR,COAST_APARTMENTS_PER_FLOOR*2),doorX:coastApartmentTenantIds.slice(COAST_APARTMENTS_PER_FLOOR,COAST_APARTMENTS_PER_FLOOR*2).map((_,i)=>coastApartmentRoomSlots[i+COAST_APARTMENTS_PER_FLOOR].x),doorY:52,minY:49},
 beach:{name:'Shellglass Beach',art:'./companion-room/coast-market-v1/beach.webp',residents:['neri'],doorX:[18],doorY:70,minY:70},
 market:{name:'Lantern Market',art:'./companion-room/coast-market-v1/market.webp',residents:['pax'],doorX:[28.4],doorY:70,minY:70},
 'coffee-lane':{name:'Coffee Lane',art:'./companion-room/workforce/coffee-lane-v2.webp',residents:['git-coffee','gem','banan'],doorX:[18.5,50,82.5],doorY:67.5,minY:67.5},
 'residential-lane':{name:'Workforce Lane',art:'./companion-room/workforce/residential-lane.webp',residents:originalWorkforceIds,doorX:[14.2,37.8,63.3,88.1],doorY:60.5,minY:60.5},
 'garden-lane':{name:'Garden Lane',art:'./companion-room/town-residents/garden-lane.webp',residents:townServiceIds,doorX:[17.6,50,83.8],doorY:71.5,minY:71.5},
} as const;
export type Neighborhood=keyof typeof neighborhoods;
export const homeNeighborhood=(id:Exclude<MobileResidentId,'mira'>):Neighborhood=>id==='tavi'?'coast-apartments':(coastResidentIds as readonly string[]).includes(id)?coastApartmentAreaForResident(id as CoastApartmentTenantId):id==='neri'?'beach':id==='pax'?'market':(townServiceIds as readonly string[]).includes(id)?'garden-lane':(newWorkforceIds as readonly string[]).includes(id)?'coffee-lane':'residential-lane';
export const residentHomeParent=(id:MobileResidentId):ManaverseArea=>id==='mira'?'luna-home':homeNeighborhood(id);
export type NeighborhoodConnection=readonly [ManaverseArea,StreetPoint,ManaverseArea,StreetPoint];
// Separate physical openings on each scene; never stack two transfers at one point.
export const neighborhoodConnections:readonly NeighborhoodConnection[]=[
 ['market',{x:50,y:94},'coast-lane',{x:4,y:85}],
 ['coast-lane',{x:50,y:68},'coast-apartments',{x:50,y:86}],
 ['coast-apartments',{x:89,y:82},'tavi-home',{x:50,y:91}],
 ...(coastApartmentFloorCount()>1?[['coast-apartments',{x:81,y:82},'coast-apartments-upper',{x:81,y:82}] as const]:[]),
 ['park',{x:40,y:87},'beach',{x:50,y:92}],
 ['beach',{x:96,y:75},'market',{x:4,y:84}],
 ['district',{x:50,y:92},'market',{x:92,y:84}],
 ['beach',{x:96,y:50.5},'swimming-cove',{x:50,y:92}],
 ['residential-lane',{x:50,y:92},'coffee-lane',{x:8,y:85}],
 ['park',{x:4.5,y:50},'garden-lane',{x:92,y:86}],
 ['park',{x:95.5,y:50},'residential-lane',{x:8,y:85}],
 ['square',{x:25.5,y:32},'garden-lane',{x:10,y:86}],
 ['district',{x:96,y:75},'residential-lane',{x:92,y:85}],
];
export function neighborhoodExits(area:ManaverseArea){return neighborhoodConnections.flatMap(([a,at,b,bt])=>area===a?[{to:b,point:at}]:area===b?[{to:a,point:bt}]:[]);}
