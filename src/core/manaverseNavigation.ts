import {isCoveFloor} from './beachSwimming';
import {isBeachFloor} from './beachPaths';
import {isGardenFloor} from './communityGarden';
import {neighborhoods,type Neighborhood} from './townNeighborhoods';
import type {ManaverseArea} from '../components/ManaverseMap';
import {livingFurnishings,ROOM_OBJECTS,roomDropPosition,roomPoint,roomRoute,type RoomObject} from './companionRoom';
import {parkFloorRoute} from './manaversePark';
import {cafeRoute,floorRoute,isResidentFloor,isOfficeHallwayFloor,isWalkableOfficeRoom,meetingRoomRoute,officeRoomRoute,officeRoute,residentFloorRoute,townHallRoute,workshopRoute} from './officeWalk';
import {isDistrictFloor,isSquareFloor,isStreetFloor,type OfficeLayout,type StreetPoint,type StreetTrip} from './manaverseStreet';
import {manaversePassage} from './manaversePassage';

export type OutdoorArea='street'|'square'|'district'|'park'|'community-garden';

export function manaverseWalkRoute(area:ManaverseArea,from:StreetPoint,to:StreetPoint,furniture?:readonly RoomObject[],layout?:OfficeLayout):StreetPoint[]{
 furniture??=area==='bedroom'?ROOM_OBJECTS:area==='living'?livingFurnishings:undefined;
 if(furniture){
  const start=roomDropPosition(from,furniture),end=roomDropPosition(to,furniture);
  if(!start||!end)return [];
  const route=roomRoute(start,end,furniture);
  return route.length?[from,...route.map(position=>{
   const {x,y}=roomPoint(position);
   return {x:x/7.99,y:y/6.98};
  })]:[];
 }
 if(area==='mira-home')return floorRoute(from,to,p=>p.x>=15&&p.x<=88&&p.y>=58&&p.y<=Math.min(96,72+(p.x-2)*.58,100-(p.x-50)*.77)&&!(p.x>=57&&p.y<63));
 if(area==='git-coffee-home')return floorRoute(from,to,p=>isResidentFloor('luna-home',p)&&!(p.x>=34&&p.x<=55&&p.y>=57&&p.y<=74)&&!(p.x>=18&&p.x<=35&&p.y<=69)&&!(p.x>=42&&p.x<=59&&p.y<=55));
 if(area==='git-coffee-room'||area==='office-coffee-room')return residentFloorRoute('luna-home',from,to);
 if(['soren-home','mallow-home','fenn-home','rhea-home','corin-home','solene-home','ellis-home','tavi-home'].includes(area))return residentFloorRoute('luna-home',from,to);
 if(area==='neri-home'||area==='pax-home')return residentFloorRoute('luna-home',from,to);
 if(area==='swimming-cove')return floorRoute(from,to,isCoveFloor);
 if(area==='beach')return floorRoute(from,to,isBeachFloor);
 if(['gem-home','banan-home','orion-home','atlas-home','iris-home','nova-home','edda-home','bram-home','tessa-home'].includes(area))return residentFloorRoute('luna-home',from,to);
 if(area in neighborhoods)return floorRoute(from,to,p=>p.x>=3&&p.x<=97&&p.y>=neighborhoods[area as Neighborhood].minY&&p.y<=96);
 if(area==='library'||area==='lyra-room'||area==='luna-home')return residentFloorRoute(area,from,to);
 if(area==='office')return officeRoute(from,to,layout);
 if(area==='cafe')return cafeRoute(from,to);
 if(area==='workshop')return workshopRoute(from,to);
 if(area==='town-hall')return townHallRoute(from,to);
 if(area==='meeting-room')return meetingRoomRoute(from,to);
 if(isWalkableOfficeRoom(area))return officeRoomRoute(area,from,to);
 if(area==='community-garden')return floorRoute(from,to,isGardenFloor);
 if(area==='park')return parkFloorRoute(from,to);
 if(area==='office-hallway')return floorRoute(from,to,isOfficeHallwayFloor);
 if(area==='street'||area==='square'||area==='district')return floorRoute(from,to,
  area==='street'?isStreetFloor:area==='square'?isSquareFloor:isDistrictFloor);
 return [];
}

export function planManaverseTransfer(from:ManaverseArea,to:ManaverseArea,feet:StreetPoint,furniture?:readonly RoomObject[],layout?:OfficeLayout){
 const door=manaversePassage(from,to);
 if(!door)return;
 const route=manaverseWalkRoute(from,feet,door.exit,furniture,layout);
 if(!route.length)return;
 return {...door,route};
}

export function outdoorTrip(area:Exclude<OutdoorArea,'park'>,from:StreetPoint,to:StreetPoint,started=Date.now()):StreetTrip|undefined{
 const route=manaverseWalkRoute(area,from,to);
 if(!route.length)return;
 return {from,to,started,via:route.slice(1,-1)};
}
