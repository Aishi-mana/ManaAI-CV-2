import {allResidentIds,residentProfiles,type AllResidentId} from './residentProfiles';
import {chibiActionArt} from './spriteTemplate';
import type {ManaverseArea} from '../components/ManaverseMap';

export type TownCharacter='mana'|AllResidentId;
export type TownCharacterName='Mana'|(typeof residentProfiles)[AllResidentId]['name'];
export type TownActorId=TownCharacter|'aishi'|'pet-bot';
export type TownActorProfile={name:string;gender:import('./genderIdentity').Gender;portrait:string;mapImage:string;home?:ManaverseArea;control:'scheduled-ai'|'player'|'home-and-approved-follow';memory:'app'|'resident-core'|'player-phone'|'pet-core'};
const residents=Object.fromEntries(allResidentIds.map(id=>[id,{name:residentProfiles[id].name,gender:residentProfiles[id].gender,portrait:chibiActionArt(id,'idle')!,mapImage:residentProfiles[id].avatar,home:residentProfiles[id].home,control:'scheduled-ai',memory:'resident-core'}])) as Record<AllResidentId,TownActorProfile>;
/** Cast identity only. Profiles and tested controllers still own movement, activities and sleep. */
export const townActors:Record<TownActorId,TownActorProfile>={
 mana:{name:'Mana',gender:'female',portrait:chibiActionArt('mana','idle')!,mapImage:chibiActionArt('mana','idle')!,home:'bedroom',control:'scheduled-ai',memory:'app'},
 ...residents,
 aishi:{name:'Aishi',gender:'unspecified',portrait:chibiActionArt('aishi','idle')!,mapImage:'./companion-room/aishi-sprites.webp',control:'player',memory:'player-phone'},
 'pet-bot':{name:'Pet Bot',gender:'unspecified',portrait:'./companion-room/cartoon/pet_bot.webp',mapImage:'./companion-room/cartoon/pet_bot.webp',home:'bedroom',control:'home-and-approved-follow',memory:'pet-core'},
};
export const townCharacterIds:readonly TownCharacter[]=['mana',...allResidentIds];
export const townActorIds:readonly TownActorId[]=[...townCharacterIds,'aishi','pet-bot'];
export const trackedTownIds:readonly (TownCharacter|'aishi')[]=[...townCharacterIds,'aishi'];
export const townCharacterName=(id:TownCharacter)=>townActors[id].name as TownCharacterName;
export function isTownCharacter(value:unknown):value is TownCharacter{return typeof value==='string'&&(townCharacterIds as readonly string[]).includes(value);}
