import type {TownActorId} from './townCharacters';
import {avatarProportions} from './characterProportions';

// One age-aware policy on every map, calibrated to actual visible standing art.
export function worldCharacterWidth(id:TownActorId){
 return avatarProportions(id).width;
}
