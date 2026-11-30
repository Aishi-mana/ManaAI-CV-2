import type {TownActorId} from './townCharacters';

// Sprite canvases have different transparent padding. These widths give adults
// about 141 visible pixels and children about 117 at 100%, on every map.
// Aishi’s sprite sheet needs a wider canvas to compensate for its extra padding.
export function worldCharacterWidth(id:TownActorId){
 if(id==='aishi')return 152;
 if(id==='mana'||id==='mira')return 125;
 if(id==='atlas')return 150;
 if(id==='iris')return 151;
 if(['orion','nova','edda','bram','tessa'].includes(id))return 147;
 return 152;
}
