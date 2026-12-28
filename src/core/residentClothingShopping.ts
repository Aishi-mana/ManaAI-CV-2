import {economyActors,roomEconomy,spendableCoins,type EconomyActor} from './townEconomy';
import {buyClothing,atClothingShop,ownedClothes,validateWardrobe,type ClothingPresence,type WardrobeRoom} from './townWardrobe';
import {wardrobeCatalog,wearableArt} from './wardrobeCatalog';
import {marketBuyerHasGuardian,marketOwnerPresent} from './marketShops';
/** A discretionary purchase requires actual stationary presence, funds and a weekly cooldown. */
export function residentClothingShopping<T extends WardrobeRoom>(room:T,presence:Partial<Record<EconomyActor,ClothingPresence>>,day:string,at:string,random:number):T{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||!Number.isFinite(Date.parse(at)))return room;
 if(!marketOwnerPresent('clothing',presence.solene))return room;
 let next=room;
 for(const id of economyActors){
  if(id==='aishi'||id==='solene'||!presence[id]||!atClothingShop(presence[id]!))continue;
  const state=validateWardrobe(next.wardrobe,roomEconomy(next)),last=state.shoppingDay[id];
  if(last&&(Date.parse(day)-Date.parse(last))/86400000<7)continue;
  if(!marketBuyerHasGuardian(id,presence))continue;
  const available=spendableCoins(roomEconomy(next),next.personalGoals??[],id,next.homeImprovements?.goals),owned=ownedClothes(state,id);
  const choices=wardrobeCatalog.filter(item=>item.owner===id&&!item.starter&&!owned.some(o=>o.id===item.id)&&wearableArt(item)&&item.price+8<=available);
  if(!choices.length)continue;
  const n=Math.min(choices.length-1,Math.floor(Math.max(0,Math.min(.999999,Number.isFinite(random)?random:0))*choices.length)),item=choices[n];
  const result=buyClothing(next,item.id,`clothing:visit:${id}:${day}`,id,presence[id]!,at,presence);
  if(result.error)continue;
  next={...result.room,wardrobe:{...result.room.wardrobe!,shoppingDay:{...result.room.wardrobe!.shoppingDay,[id]:day},equipped:item.kind==='outfit'?{...result.room.wardrobe!.equipped,[id]:item.id}:result.room.wardrobe!.equipped}};
 }
 return next;
}
