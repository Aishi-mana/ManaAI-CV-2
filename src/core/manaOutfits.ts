import assets from './manaOutfitAssets.json';
import originalAssets from './manaOriginalSpriteAssets.json';
import {townArt} from './townArt';

export type ManaTownOutfit='default'|'sailor';
export const MANA_SAILOR_OUTFIT='atelier_generated_image-1792995271093435300';
/** Exact wardrobe identity, not display names or substring guesses. */
export function manaTownOutfit(outfit:string|undefined):ManaTownOutfit{return outfit===MANA_SAILOR_OUTFIT?'sailor':'default';}
export function hasManaTownOutfit(outfit:string){return outfit==='default'||outfit===MANA_SAILOR_OUTFIT;}
const phases=['contact-a','down-a','pass-a','up-a','contact-b','down-b','pass-b','up-b'];
export function slotFromSource(source:string):string|undefined {
 const file=source.split('/').pop()?.split('?')[0]??'';
 if(source.includes('/mana-outfits-v1/'))return file.replace(/\.png$/,'');
 if(/\/child-walk-v[34]\/mana\//.test(source)){
  const i=phases.indexOf(file.replace(/^walk-/,'').replace(/\.webp$/,''));return i<0?undefined:`walk-${String(i+1).padStart(2,'0')}`;
 }
 if(/\/mana-template-v[12]\//.test(source))return file.replace(/^mana-/,'').replace(/\.webp$/,'');
 const legacy=file.match(/^mana_(idle|walk|think|read|window|water|sketch|work|sleep|drag|play|nap|rest|wave)_(\d+)\.webp$/);
 if(!legacy)return undefined;
 const [,action,n]=legacy;
 if(action==='walk')return `walk-${String((Number(n)-1)%8+1).padStart(2,'0')}`;
 if(action==='idle')return Number(n)===8?'blink':'idle';
 if(action==='water'||action==='nap')return `${action}-${Number(n)%2?'a':'b'}`;
 return action;
}
export function manaTownAsset(outfit:ManaTownOutfit,source:string){
 const slot=slotFromSource(source)??slotFromSource(townArt(source));
 const set=assets[outfit] as Record<string,{src:string;mask:string;sha256:string}>;
 return slot?set[slot]:undefined;
}

/** Canonical loose-hair hoodie/X-pin/headset art for the original-sprites preference. */
export function manaOriginalTownAsset(source:string){
 let slot=slotFromSource(source)??slotFromSource(townArt(source));
 if(slot?.startsWith('walk-')&&!/^walk-\d{2}$/.test(slot)){const i=phases.indexOf(slot.slice(5));if(i>=0)slot=`walk-${String(i+1).padStart(2,'0')}`;}
 const asset=slot?(originalAssets as Record<string,{src:string;sha256:string}>)[slot]:undefined;
 return asset?{...asset,mask:undefined}:undefined;
}
