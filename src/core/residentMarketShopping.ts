import {marketBuyerHasGuardian,marketCatalog,marketOwnerPresent,marketStalls,marketStock,purchaseMarketItem,validateMarket,atMarketStall,DRINK_ITEM_IDS,SNACK_ITEM_IDS,type MarketPresence,type MarketRoom} from './marketShops';
import {marketShopOwners} from './coastResidents';
import {economyActors,roomEconomy,spendableCoins,type EconomyActor} from './townEconomy';
import {buyFoodWhenHungry,residentDrinkServings,residentHunger,residentSnackServings,residentThirst,RESIDENT_HUNGER_MEAL_AT} from './residentNeeds';
import {characterAges} from './characterAges';
import type {ResidentNeedsState} from './residentNeeds';
import type {MarketItem} from './marketShops';

const snackPreferences:Partial<Record<EconomyActor,readonly MarketItem[]>>={
 mana:['berry-bun','seasonal-fruit'],mira:['apple-slices','honey-oat-biscuit'],
 'git-coffee':['honey-oat-biscuit','berry-bun'],'office-coffee':['apple-slices','seasonal-fruit'],
 tavi:['berry-bun','honey-oat-biscuit'],
};
const drinkPreferences:Record<Exclude<EconomyActor,'aishi'>,readonly (typeof DRINK_ITEM_IDS)[number][] >={
 mana:['berry-infusion','spring-water'],mira:['spring-water','lemonade'],
 'git-coffee':['berry-infusion','spring-water'],'office-coffee':['spring-water','berry-infusion'],
 tavi:['lemonade','berry-infusion'],
 luna:['berry-infusion','spring-water'],lyra:['spring-water','berry-infusion'],
 orion:['spring-water','lemonade'],atlas:['spring-water','lemonade'],iris:['berry-infusion','spring-water'],nova:['berry-infusion','lemonade'],
 edda:['spring-water','berry-infusion'],bram:['lemonade','spring-water'],tessa:['spring-water','lemonade'],
 gem:['berry-infusion','spring-water'],banan:['lemonade','berry-infusion'],neri:['spring-water','lemonade'],pax:['berry-infusion','lemonade'],
 soren:['spring-water','berry-infusion'],mallow:['lemonade','spring-water'],fenn:['berry-infusion','spring-water'],rhea:['lemonade','berry-infusion'],
 corin:['spring-water','lemonade'],solene:['berry-infusion','lemonade'],ellis:['spring-water','berry-infusion'],
};

/** Discretionary shopping is weekly; hunger, snack, and thirst trips use their own cooldowns. */
export function residentMarketShopping<T extends MarketRoom&{needs?:ResidentNeedsState}>(room:T,presence:Partial<Record<EconomyActor,MarketPresence>>,day:string,at:string,random:number):T{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||!Number.isFinite(Date.parse(at)))return room;
 let next=room;
 for(const buyer of economyActors){
  if(buyer==='aishi'||!presence[buyer])continue;
  const person=presence[buyer]!,stall=marketStalls.find(s=>atMarketStall(person,s.id));
  if(!stall||marketShopOwners[stall.id]===buyer)continue;
  const owners=presence[marketShopOwners[stall.id]],ownerPresence=owners;
  if(!ownerPresence||!marketOwnerPresent(stall.id,ownerPresence)||!marketBuyerHasGuardian(buyer,presence))continue;
  const market=validateMarket(next.market,roomEconomy(next)),last=market.shoppingDay[buyer],lastBasketAt=Math.max(0,...market.purchases.filter(purchase=>purchase.buyer===buyer&&purchase.item==='pantry-basket').map(purchase=>Date.parse(purchase.at))),basketCooldown=lastBasketAt>0&&Date.parse(at)-lastBasketAt<86_400_000,needsFood=stall.id==='produce'&&buyFoodWhenHungry(next,buyer)&&(characterAges[buyer]>=18||!basketCooldown),wantsSnack=stall.id==='produce'&&characterAges[buyer]<18&&residentHunger(next.needs,buyer)>=RESIDENT_HUNGER_MEAL_AT&&residentSnackServings(next.needs,next.market,buyer)===0;
  const lastSnackAt=Math.max(0,...market.purchases.filter(purchase=>purchase.buyer===buyer&&SNACK_ITEM_IDS.includes(purchase.item as typeof SNACK_ITEM_IDS[number])).map(purchase=>Date.parse(purchase.at))),snackCooldown=lastSnackAt>0&&Date.parse(at)-lastSnackAt<86_400_000;
  const lastDrinkAt=Math.max(0,...market.purchases.filter(purchase=>purchase.buyer===buyer&&DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number])).map(purchase=>Date.parse(purchase.at))),drinkCooldown=lastDrinkAt>0&&Date.parse(at)-lastDrinkAt<86_400_000;
  const available=spendableCoins(roomEconomy(next),next.personalGoals??[],buyer,next.homeImprovements?.goals),wantsDrink=stall.id==='produce'&&residentThirst(next.needs,buyer)>=50&&residentDrinkServings(next.needs,next.market,buyer)===0,drinkTrip=wantsDrink&&!drinkCooldown;
  if(needsFood?basketCooldown:drinkTrip?false:wantsSnack?snackCooldown:last&&(Date.parse(day)-Date.parse(last))/86400000<7)continue;
  let choices=marketCatalog.filter(item=>item.stall===stall.id&&marketStock(market,item.id)>0&&item.price<=available&&(item.id==='pantry-basket'?needsFood:!needsFood||stall.id!=='produce'));
  if(drinkTrip&&!needsFood){const drinks=choices.filter(item=>DRINK_ITEM_IDS.includes(item.id as typeof DRINK_ITEM_IDS[number])),preferred=(drinkPreferences[buyer]??[]).map(id=>drinks.find(item=>item.id===id)).filter((item):item is (typeof drinks)[number]=>!!item);if(drinks.length)choices=preferred.length?preferred:drinks;else if(wantsSnack){const snacks=choices.filter(item=>SNACK_ITEM_IDS.includes(item.id as typeof SNACK_ITEM_IDS[number]));const preferredSnacks=(snackPreferences[buyer]??[]).map(id=>snacks.find(item=>item.id===id)).filter((item):item is (typeof snacks)[number]=>!!item);choices=preferredSnacks.length?preferredSnacks:snacks;}else choices=[];}
  else if(wantsSnack&&!needsFood){const snacks=choices.filter(item=>SNACK_ITEM_IDS.includes(item.id as typeof SNACK_ITEM_IDS[number]));const preferred=(snackPreferences[buyer]??[]).map(id=>snacks.find(item=>item.id===id)).filter((item):item is (typeof snacks)[number]=>!!item);choices=preferred.length?preferred:snacks;}
  if(!choices.length)continue;
  const n=Math.min(choices.length-1,Math.floor(Math.max(0,Math.min(.999999,Number.isFinite(random)?random:0))*choices.length)),item=choices[n],id=`market:resident-${buyer}-${day}-${item.id}`;
  const result=purchaseMarketItem(next,item.id,id,person,at,{buyer,ownerPresence,people:presence});
  if(result.error)continue;
  next={...result.room,market:{...result.room.market!,shoppingDay:{...result.room.market!.shoppingDay,[buyer]:day}}};
 }
 return next;
}
