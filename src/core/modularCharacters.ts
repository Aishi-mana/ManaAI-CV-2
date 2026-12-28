import luna from './lunaModularCharacter.json';
import mana from './manaModularCharacter.json';
import type {ModularCharacter} from './modularCharacter';

export const modularCharacterPrototypes:Readonly<Record<string,ModularCharacter>>={luna:luna as ModularCharacter,mana:mana as ModularCharacter};
/** Review art never silently replaces the characters in a user's town. */
export function worldModularCharacter(id:string,pose:string,walking:boolean){
 const rig=modularCharacterPrototypes[id];
 return rig?.release==='world'&&rig.supportedPoses.includes(walking?'walk':pose)?rig:undefined;
}
