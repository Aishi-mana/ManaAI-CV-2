import {isRecord} from './validation';
import {chargeActor,economyActors,economyPatch,roomEconomy,type EconomyActor,type EconomyRoom,type TownEconomy} from './townEconomy';
import {clothingShop,wardrobeCatalog,wardrobeItem,wearableArt} from './wardrobeCatalog';
import {characterAges} from './characterAges';
import {marketBuyerHasGuardian,marketOwnerPresent} from './marketShops';
export type ClothingReceipt={id:string;item:string;owner:EconomyActor;buyer:EconomyActor;price:number;at:string};
export type WardrobeState={version:1;purchases:ClothingReceipt[];equipped:Partial<Record<EconomyActor,string>>;visits:Partial<Record<EconomyActor,{item:string;serial:number}>>;serials:Partial<Record<EconomyActor,number>>;shoppingDay:Partial<Record<EconomyActor,string>>};
export type WardrobeRoom=EconomyRoom&{wardrobe?:WardrobeState};
export const isBeachArea=(area:string|undefined)=>area==='beach'||area==='swimming-cove';
const actor=(id:unknown):id is EconomyActor=>economyActors.includes(id as EconomyActor);
const purchaseId=(id:unknown):id is string=>typeof id==='string'&&/^clothing:[a-zA-Z0-9:-]{1,160}$/.test(id);
export const clothingPurchaseKey=(itemId:string,buyer:EconomyActor)=>`clothing:${buyer}:${itemId}`;
export function ownedClothes(state:WardrobeState,owner:EconomyActor,kind?:'outfit'|'swimsuit'){
 return wardrobeCatalog.filter(item=>item.owner===owner&&(!kind||item.kind===kind)&&(item.starter||state.purchases.some(p=>p.item===item.id&&p.owner===owner)));
}
export function validateWardrobe(raw:unknown,economy:TownEconomy):WardrobeState{
 const result:WardrobeState={version:1,purchases:[],equipped:{},visits:{},serials:{},shoppingDay:{}};
 if(!isRecord(raw)||raw.version!==1)return result;
 const seen=new Set<string>(),items=new Set<string>();
 if(Array.isArray(raw.purchases))for(const p of raw.purchases.slice(0,wardrobeCatalog.length)){
  if(!isRecord(p)||!purchaseId(p.id)||seen.has(p.id)||typeof p.item!=='string'||items.has(p.item)||!actor(p.owner)||!actor(p.buyer)||typeof p.at!=='string'||!Number.isFinite(Date.parse(p.at)))continue;
  const item=wardrobeItem(p.item),receipt=economy.receipts.find(r=>r.id===p.id);
  if(!item||item.starter||item.owner!==p.owner||p.id!==clothingPurchaseKey(item.id,p.buyer)||p.price!==item.price||!economy.processed.includes(p.id)||receipt&&(receipt.from!==p.buyer||receipt.to!=='market-till'||receipt.amount!==item.price||receipt.at!==p.at))continue;
  result.purchases.push({id:p.id,item:item.id,owner:p.owner,buyer:p.buyer,price:item.price,at:p.at});seen.add(p.id);items.add(item.id);
 }
 for(const id of economyActors){
  const equipped=isRecord(raw.equipped)?raw.equipped[id]:undefined;
  if(ownedClothes(result,id,'outfit').some(item=>item.id===equipped))result.equipped[id]=equipped as string;
  const serial=isRecord(raw.serials)?raw.serials[id]:undefined;if(typeof serial==='number'&&Number.isSafeInteger(serial)&&serial>=0&&serial<1e9)result.serials[id]=serial;
  const visit=isRecord(raw.visits)?raw.visits[id]:undefined;
  if(isRecord(visit)&&typeof visit.serial==='number'&&Number.isSafeInteger(visit.serial)&&visit.serial>=0&&ownedClothes(result,id,'swimsuit').some(item=>item.id===visit.item))result.visits[id]={item:visit.item as string,serial:visit.serial};
  const day=isRecord(raw.shoppingDay)?raw.shoppingDay[id]:undefined;if(typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day))result.shoppingDay[id]=day;
 }
 return result;
}
export type ClothingPresence={active:boolean;area:string;point?:{x:number;y:number};walking:boolean;blocked?:boolean;pose?:string};
export function atClothingShop(p:ClothingPresence){return p.active&&p.area===clothingShop.area&&!p.walking&&!!p.point&&Number.isFinite(p.point.x)&&Number.isFinite(p.point.y)&&Math.hypot(p.point.x-clothingShop.point.x,p.point.y-clothingShop.point.y)<=7;}
/** Coins and unlock proof commit in one save. No grants for unloaded/unusable artwork. */
export function buyClothing<T extends WardrobeRoom>(room:T,itemId:string,requestKey:string,buyer:EconomyActor,presence:ClothingPresence,at=new Date().toISOString(),people:Partial<Record<EconomyActor,ClothingPresence>>={}):{room:T;error?:string}{
 const item=wardrobeItem(itemId),economy=roomEconomy(room),state=validateWardrobe(room.wardrobe,economy);
 if(!item||!actor(buyer)||!purchaseId(requestKey)||!Number.isFinite(Date.parse(at)))return {room,error:'This purchase could not be completed.'};
 const key=clothingPurchaseKey(item.id,buyer);
 if(!atClothingShop(presence))return {room,error:'Visit the outfit shop before buying.'};
 if(!marketOwnerPresent('clothing',people.solene))return {room,error:'Solene is away from the shop right now.'};
 if(!marketBuyerHasGuardian(buyer,{...people,[buyer]:presence}))return {room,error:'A guardian needs to be with this young shopper at the outfit shop.'};
 if(state.purchases.some(p=>p.id===key))return {room};
 if(economy.processed.includes(key))return {room,error:'That payment is already recorded.'};
 if(item.starter||ownedClothes(state,item.owner).some(i=>i.id===item.id))return {room,error:'This character already owns that item.'};
 if(!wearableArt(item))return {room,error:'This outfit is not available yet.'};
 const paid=chargeActor(room,buyer,'market-till',item.price,key,`Thread & Tide: ${item.owner} · ${item.name}`,at);
 if(!paid)return {room,error:'There are not enough available coins.'};
 return {room:{...room,...economyPatch(room,paid),wardrobe:{...state,purchases:[...state.purchases,{id:key,item:item.id,owner:item.owner,buyer,price:item.price,at}]}}};
}
export function equipClothing(state:WardrobeState,owner:EconomyActor,itemId:string|undefined){
 if(itemId&&!ownedClothes(state,owner,'outfit').some(i=>i.id===itemId&&wearableArt(i)))return state;
 return {...state,equipped:{...state.equipped,[owner]:itemId}};
}
/** Coast is one continuous visit, including transitions between sand and water. */
export function updateClothingVisit(state:WardrobeState,owner:EconomyActor,area:string,random=0):WardrobeState{
 if(!isBeachArea(area)){if(!state.visits[owner])return state;const visits={...state.visits};delete visits[owner];return {...state,visits};}
 const existing=state.visits[owner];if(existing&&ownedClothes(state,owner,'swimsuit').some(i=>i.id===existing.item&&wearableArt(i)))return state;
 const choices=ownedClothes(state,owner,'swimsuit').filter(i=>wearableArt(i));if(!choices.length)return state;
 const n=Math.min(choices.length-1,Math.floor(Math.max(0,Math.min(.999999,Number.isFinite(random)?random:0))*choices.length)),serial=(state.serials[owner]??0)+1;
 return {...state,visits:{...state.visits,[owner]:{item:choices[n].id,serial}},serials:{...state.serials,[owner]:serial}};
}
export function clothingFor(state:WardrobeState,owner:EconomyActor,area:string|undefined){
 if(isBeachArea(area)){const selected=wardrobeItem(state.visits[owner]?.item);return selected&&ownedClothes(state,owner,'swimsuit').some(i=>i.id===selected.id)?selected:wardrobeItem(owner+':beach-default');}
 const item=wardrobeItem(state.equipped[owner]);return item&&ownedClothes(state,owner,'outfit').some(i=>i.id===item.id)?item:undefined;
}
