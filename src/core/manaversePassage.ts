import type {ManaverseArea} from '../components/ManaverseMap';
import {parkStreetThreshold} from './manaversePark';
import {libraryStairFoot,libraryStreetThreshold,lunaHomeThreshold,lyraRoomLanding} from './officeWalk';
import {districtInteriorThresholds,districtEntry,homeThresholds,officeRooms,squareDistrictExit,squareEntry,streetDoors,townBuildings,townHallThreshold,workforceExitPoints,type OfficeRoom,type StreetPoint} from './manaverseStreet';

type Doorway = readonly [ManaverseArea, StreetPoint, ManaverseArea, StreetPoint];

// One point on each side of a doorway, shared by player and autonomous actors.
export const manaverseDoorways:readonly Doorway[]=[
 ['street',{x:6,y:84},'residential-lane',{x:50,y:91}],
 ...(['orion','atlas','iris','nova'] as const).map((id,i):Doorway=>['residential-lane',{x:[14.2,37.8,63.3,88.1][i],y:60.5},`${id}-home`,lunaHomeThreshold]),
 ['bedroom',homeThresholds.bedroomToLiving,'living',homeThresholds.livingToBedroom],
 ['living',homeThresholds.livingToStreet,'street',streetDoors.living],
 ['street',streetDoors.library,'library',libraryStreetThreshold],
 ['library',libraryStairFoot,'lyra-room',lyraRoomLanding],
 ['street',streetDoors['luna-home'],'luna-home',lunaHomeThreshold],
 ['street',streetDoors.park,'park',parkStreetThreshold],
 ['street',streetDoors.square,'square',squareEntry],
 ['square',squareDistrictExit,'district',districtEntry],
 ['square',townBuildings['town-hall'].door,'town-hall',townHallThreshold],
 ['district',townBuildings.office.door,'office',workforceExitPoints.office],
 ['district',townBuildings.cafe.door,'cafe',districtInteriorThresholds.cafe],
 ['district',townBuildings.workshop.door,'workshop',districtInteriorThresholds.workshop],
 ...(Object.keys(officeRooms) as OfficeRoom[]).map((room):Doorway=>[
  officeRooms[room].parent,officeRooms[room].door,room,workforceExitPoints[room],
 ]),
];

export function manaversePassage(from:ManaverseArea,to:ManaverseArea){
 for(const [a,at,b,bt] of manaverseDoorways){
  if(from===a&&to===b)return {exit:at,entry:bt};
  if(from===b&&to===a)return {exit:bt,entry:at};
 }
}
