import type {CharacterLayerSlot,ModularCharacter} from './modularCharacter';

export const appearanceCategories=['hair','backHair','outfit','accessory'] as const;
export type AppearanceCategory=typeof appearanceCategories[number];
export type AppearanceMatches=Partial<Record<AppearanceCategory,{default?:string;items:Record<string,string>;itemSlots?:Record<string,CharacterLayerSlot[]>}>>;
export type EquippedAppearance={hairstyle:string;backHairstyle?:string;outfit:string;accessories:readonly string[]};
const slots:Record<AppearanceCategory,readonly CharacterLayerSlot[]>={
 hair:['frontHair','ahoge'],backHair:['backHair'],outfit:['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'],accessory:['hairClip','headwear','facewear','hairBow','hairFlower']
};
export function validAppearanceMatches(value:unknown,outfits:readonly {id:string}[]):value is AppearanceMatches{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([category,raw])=>{
  if(!appearanceCategories.includes(category as AppearanceCategory)||!raw||typeof raw!=='object'||Array.isArray(raw))return false;
  const v=raw as {default?:unknown;items?:unknown;itemSlots?:unknown},exists=(id:unknown)=>typeof id==='string'&&outfits.some(o=>o.id===id);
  if(v.itemSlots!==undefined&&(!v.itemSlots||typeof v.itemSlots!=='object'||Array.isArray(v.itemSlots)||Object.keys(v.itemSlots).length>200||!Object.entries(v.itemSlots).every(([id,list])=>id.length>0&&id.length<=200&&Array.isArray(list)&&list.length>0&&list.length<=slots[category as AppearanceCategory].length&&list.every(s=>slots[category as AppearanceCategory].includes(s)))))return false;
  return (v.default===undefined||exists(v.default))&&!!v.items&&typeof v.items==='object'&&!Array.isArray(v.items)&&Object.keys(v.items).length<=200&&Object.entries(v.items).every(([id,target])=>id.length>0&&id.length<=200&&exists(target));
 });
}
/** Resolve each category independently from live fitted layers, never copied snapshots. */
export function resolveCharacterAppearance(character:ModularCharacter,matches:AppearanceMatches,look:EquippedAppearance){
 const bodySlots=new Set<CharacterLayerSlot>(['head','body','nearArm','farArm','nearLeg','farLeg']);
 const layers=character.identity.filter(l=>bodySlots.has(l.slot));
 const sources:Record<string,string>={};
 for(const category of appearanceCategories){
  const map=matches[category];
  const ids=category==='accessory'?[...new Set(look.accessories)]:[category==='hair'?look.hairstyle:category==='backHair'?(look.backHairstyle??look.hairstyle):look.outfit];
  for(const id of ids){
   const source=map?.items[id]??map?.default??(category==='accessory'?undefined:map?.items.default);
   const outfit=character.outfits.find(o=>o.id===source);
   if(!outfit)continue;
   sources[category+':'+id]=outfit.id;
   const selectedSlots=map?.itemSlots?.[id]??slots[category];
   for(const layer of [...character.identity,...outfit.layers].filter(l=>selectedSlots.includes(l.slot))){
    const index=layers.findIndex(l=>l.slot===layer.slot);if(index>=0)layers[index]=layer;else layers.push(layer);
   }
  }
 }
 return {character:{...character,identity:layers,outfits:[{id:'appearance-preview',name:'Equipped appearance',layers:[]}],defaultOutfit:'appearance-preview'},sources};
}
