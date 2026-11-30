import type {TownActorId} from './townCharacters';

// Sprite canvases have different transparent padding. These widths give adults
// about 141 visible pixels and children about 131 at 100%, on every map.
// Aishi’s sprite sheet needs a wider canvas to compensate for its extra padding.
export function worldCharacterWidth(id:TownActorId){
 if(id==='aishi')return 184;
 if(id==='mana'||id==='mira')return 140;
 if(['orion','atlas','iris','nova','edda','bram','tessa'].includes(id))return 147;
 return 152;
}
