import type {TownActorId} from './townCharacters';

// Sprite canvases have different transparent padding. These widths give adults
// about 148 visible pixels and children about 131–141 at 100%, on every map.
// Aishi keeps an adult height above the children; his sheet is calibrated separately.
export function worldCharacterWidth(id:TownActorId){
 if(id==='pet-bot')return 48;
 if(id==='aishi')return 184;
 if(id==='mana')return 150;
 if(id==='mira')return 140;
 if(id==='atlas')return 158;
 if(id==='iris')return 159;
 if(['orion','nova','edda','bram','tessa'].includes(id))return 155;
 return 160;
}
