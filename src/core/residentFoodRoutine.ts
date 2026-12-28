import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';
import {marketCatalog,marketStock,SNACK_ITEM_IDS,validateMarket,type MarketRoom} from './marketShops';
import {homePantryServings,buyFoodWhenHungry,residentHunger,residentSnackServings,RESIDENT_HUNGER_MEAL_AT,type ResidentNeedsState} from './residentNeeds';
import {residentProfiles} from './residentProfiles';
import {CAFE_SERVING_PRICE,roomEconomy,spendableCoins,type EconomyActor} from './townEconomy';

export type ResidentFoodRoute='home'|'market'|'cafe';
export type ResidentFoodStyle='home-cooking'|'cafe-lunch'|'budget-first';
export type ResidentFoodRoutineContext={day:string;time:string;at:string;area:string;marketStaffed:boolean;marketGuardianAvailable?:boolean;cafeStaffed:boolean;cafeMealAvailable:boolean;cafeGuardianPresent?:boolean;cafeMealSponsorAvailable?:boolean};

/** Preferences add variety; current schedule, hunger, carried food, stock and spendable coins remain decisive. */
export const residentFoodStyles:Partial<Record<EconomyActor,ResidentFoodStyle>>={
 orion:'budget-first',atlas:'cafe-lunch',iris:'home-cooking',nova:'cafe-lunch',
 edda:'budget-first',bram:'home-cooking',tessa:'home-cooking',
 gem:'cafe-lunch',banan:'budget-first',
 neri:'home-cooking',pax:'cafe-lunch',
 soren:'cafe-lunch',mallow:'home-cooking',fenn:'budget-first',rhea:'cafe-lunch',corin:'home-cooking',solene:'cafe-lunch',ellis:'home-cooking',
};

const dayNumber=(day:string)=>Date.parse(`${day}T12:00:00Z`);
const atHome=(actor:EconomyActor,area:string)=>{
 if(actor==='aishi'||actor==='mana')return false;
 const profile=residentProfiles[actor];return area===profile.home||area===profile.upstairs;
};

/** Choose a real food errand from hunger, food already carried, opening hours, stock, and spendable coins. */
export function residentFoodRoute<T extends MarketRoom&{needs?:ResidentNeedsState}>(room:T,actor:EconomyActor,context:ResidentFoodRoutineContext):ResidentFoodRoute|undefined{
 if(actor==='aishi'||actor==='mana'||!/^\d{4}-\d{2}-\d{2}$/.test(context.day)||!Number.isFinite(dayNumber(context.day))||!Number.isFinite(Date.parse(context.at))||!/^\d{2}:\d{2}$/.test(context.time))return;
 if(actor==='bram'&&context.cafeStaffed||actor==='mallow'&&context.marketStaffed)return;
 const wallet=roomEconomy(room),available=spendableCoins(wallet,room.personalGoals??[],actor,room.homeImprovements?.goals),market=validateMarket(room.market,wallet);
 const hungry=residentHunger(room.needs,actor),home=atHome(actor,context.area),pantry=homePantryServings(room.needs,room.market,actor),snacks=residentSnackServings(room.needs,room.market,actor);
 if(characterAges[actor]<18){
  if(pantry>0){if(hungry>=RESIDENT_HUNGER_MEAL_AT&&!home)return 'home';return;}
  if(snacks>0){if(hungry>=RESIDENT_HUNGER_MEAL_AT&&!home&&(context.area!=='cafe'||!context.cafeGuardianPresent))return 'home';return;}
  // The actual adult must already be nearby at the café; this never sends a child there alone.
  if(hungry>=RESIDENT_HUNGER_MEAL_AT&&context.area==='cafe'&&context.cafeStaffed&&context.cafeMealAvailable&&context.cafeGuardianPresent&&(available>=CAFE_SERVING_PRICE||context.cafeMealSponsorAvailable))return 'cafe';
  const basket=marketCatalog.find(item=>item.id==='pantry-basket')!,lastBasketAt=Math.max(0,...market.purchases.filter(purchase=>purchase.buyer===actor&&purchase.item==='pantry-basket').map(purchase=>Date.parse(purchase.at)));
  const basketCooldown=lastBasketAt>0&&Date.parse(context.at)-lastBasketAt<86_400_000;
  if(context.marketStaffed&&buyFoodWhenHungry(room,actor)&&!basketCooldown&&(characterAges[actor]>=INDEPENDENT_MINOR_AGE||context.marketGuardianAvailable)&&marketStock(market,basket.id)>0&&available>=basket.price)return 'market';
  const lastSnackAt=Math.max(0,...market.purchases.filter(purchase=>purchase.buyer===actor&&SNACK_ITEM_IDS.includes(purchase.item as typeof SNACK_ITEM_IDS[number])).map(purchase=>Date.parse(purchase.at))),snackCooldown=lastSnackAt>0&&Date.parse(context.at)-lastSnackAt<86_400_000;
  const snackAvailable=marketCatalog.some(item=>item.stall==='produce'&&SNACK_ITEM_IDS.includes(item.id as typeof SNACK_ITEM_IDS[number])&&marketStock(market,item.id)>0&&item.price<=available);
  return hungry>=RESIDENT_HUNGER_MEAL_AT&&context.marketStaffed&&(characterAges[actor]>=INDEPENDENT_MINOR_AGE||context.marketGuardianAvailable)&&!snackCooldown&&snackAvailable?'market':undefined;
 }
 const recentBasket=(room.market?.purchases??[]).some(purchase=>purchase.buyer===actor&&purchase.item==='pantry-basket'&&Date.parse(context.at)-Date.parse(purchase.at)>=0&&Date.parse(context.at)-Date.parse(purchase.at)<30_000);
 if(pantry>0){if(!home&&(hungry>=RESIDENT_HUNGER_MEAL_AT||recentBasket))return 'home';return;}
 if(snacks>0){if(hungry>=RESIDENT_HUNGER_MEAL_AT&&!home&&context.area!=='cafe')return 'home';return;}

 const basket=marketCatalog.find(item=>item.id==='pantry-basket')!;
 const lastBasketAt=Math.max(0,...market.purchases.filter(purchase=>purchase.buyer===actor&&purchase.item==='pantry-basket').map(purchase=>Date.parse(purchase.at))),now=Date.parse(context.at);
 const canBuyGroceries=context.marketStaffed&&actor!=='mallow'&&buyFoodWhenHungry(room,actor)&&(!lastBasketAt||now-lastBasketAt>=86_400_000)&&marketStock(market,basket.id)>0&&available>=basket.price;
 const canBuyCafeMeal=context.cafeStaffed&&actor!=='bram'&&context.cafeMealAvailable&&available>=CAFE_SERVING_PRICE;
 const time=Number(context.time.slice(0,2))*60+Number(context.time.slice(3,5)),lunchWindow=time>=11*60&&time<14*60;
 const style=residentFoodStyles[actor]??'home-cooking';
 if(hungry>=RESIDENT_HUNGER_MEAL_AT&&canBuyCafeMeal&&(
  context.area==='cafe'&&style!=='budget-first'||style==='cafe-lunch'&&lunchWindow
 ))return 'cafe';
 if(canBuyGroceries)return 'market';
 if(hungry>=RESIDENT_HUNGER_MEAL_AT&&canBuyCafeMeal)return 'cafe';
 return;
}
