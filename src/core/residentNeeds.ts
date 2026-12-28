import {characterAges,INDEPENDENT_MINOR_AGE,SIMPLE_HOME_MEAL_AGE} from './characterAges';
import {DRINK_ITEM_IDS,SNACK_ITEM_IDS,type MarketState,type MarketItem} from './marketShops';
import {chargeActor,economyActors,economyPatch,roomEconomy,type EconomyActor,type EconomyRoom,type TownEconomy} from './townEconomy';
import {residentProfiles} from './residentProfiles';
import {townCharacterIds,type TownCharacter} from './townCharacters';
import {bramAtKitchen,cafeDinerPresent} from './cafeKitchen';
import type {Gardener} from './communityGarden';
import type {GatheringPresence} from './workforce';
import {isRecord} from './validation';

// Keep hunger aligned with realistic meal frequency during long visible sessions.
export const RESIDENT_HUNGER_STEP_MS=10*60_000;
export const RESIDENT_HUNGER_MEAL_AT=65;
export const RESIDENT_MEAL_RELIEF=55;
export const RESIDENT_SNACK_RELIEF=40;
export const RESIDENT_THIRST_STEP_MS=RESIDENT_HUNGER_STEP_MS;
export const RESIDENT_DRINK_RELIEF=55;
export const RESIDENT_HOME_WATER_AT=75;
export const CAFE_DRINK_PRICE=2;
export const PANTRY_BASKET_SERVINGS=2;
export const PANTRY_BASKET_ID='pantry-basket';

export type HomeMeal={id:string;actor:EconomyActor;chef:EconomyActor;purchaseId:string;at:string;area?:string};
export type EatenSnack={id:string;actor:EconomyActor;purchaseId:string;at:string};
export type FoodGift={id:string;giver:EconomyActor;recipient:TownCharacter;purchaseId:string;at:string};
export type DrinkGift=FoodGift;
export type FoodGiftDecline={id:string;giver:EconomyActor;recipient:TownCharacter;kind:'food'|'drink';at:string};
export type DrinkTaken={id:string;actor:EconomyActor;source:'market'|'cafe'|'home-water';purchaseId?:string;at:string};
export type ResidentNeedsState={version:1;hunger:Partial<Record<EconomyActor,number>>;thirst:Partial<Record<EconomyActor,number>>;restfulness:Partial<Record<EconomyActor,number>>;fedBy:string[];homeMeals:HomeMeal[];foodGifts:FoodGift[];drinkGifts:DrinkGift[];foodGiftDeclines:FoodGiftDecline[];snacksEaten:EatenSnack[];drinksTaken:DrinkTaken[];usedMarketDrinks:string[]};
export type NeedsPresence={active:boolean;area:string;walking:boolean;blocked?:boolean;pose?:string};
export type MealPresence={active?:boolean;area:string;walking:boolean;blocked?:boolean;point?:{x:number;y:number};pose?:string};
export type ResidentNeedsRoom=EconomyRoom&{needs?:ResidentNeedsState;market?:MarketState};

const trustedHomeMealGuardians:Partial<Record<EconomyActor,readonly EconomyActor[]>>={mana:['aishi'],mira:['luna']};
function sharedChildMealArea(actor:EconomyActor,chef:EconomyActor,area:unknown){
 if(actor==='mana'&&chef==='aishi')return area==='bedroom'||area==='living';
 if(actor==='mira'&&chef==='luna')return area==='luna-home'||area==='mira-home';
 return false;
}
function mayShareHomeMeal(actor:EconomyActor,chef:EconomyActor,area:unknown){
 if(trustedHomeMealGuardians[actor]?.includes(chef))return sharedChildMealArea(actor,chef,area);
 if(actor==='aishi'||actor==='mana'||chef==='aishi'||chef==='mana')return false;
 const home=residentProfiles[actor].home;
 return home===residentProfiles[chef].home&&(area===home||area===residentProfiles[actor].upstairs||area===residentProfiles[chef].upstairs);
}
function pantryHousehold(actor:EconomyActor):EconomyActor[]{
 if(actor==='aishi'||actor==='mana')return [actor];
 const home=residentProfiles[actor].home;
 return economyActors.filter((member):member is EconomyActor=>member!=='aishi'&&member!=='mana'&&residentProfiles[member].home===home);
}

export function validateResidentNeeds(raw:unknown,market?:MarketState,economy?:TownEconomy):ResidentNeedsState{
 const value=isRecord(raw)?raw:{},hunger:ResidentNeedsState['hunger']={},thirst:ResidentNeedsState['thirst']={},restfulness:ResidentNeedsState['restfulness']={};
 if(isRecord(value.hunger))for(const id of economyActors){const amount=value.hunger[id];if(typeof amount==='number'&&Number.isInteger(amount)&&amount>=0&&amount<=100)hunger[id]=amount;}
 if(isRecord(value.thirst))for(const id of economyActors){const amount=value.thirst[id];if(typeof amount==='number'&&Number.isInteger(amount)&&amount>=0&&amount<=100)thirst[id]=amount;}
 if(isRecord(value.restfulness))for(const id of economyActors){const amount=value.restfulness[id];if(typeof amount==='number'&&Number.isInteger(amount)&&amount>=0&&amount<=100)restfulness[id]=amount;}
 const fedBy=[...new Set(Array.isArray(value.fedBy)?value.fedBy.filter((id):id is string=>typeof id==='string'&&id.length>0&&id.length<=240):[])].slice(-512);
 const meals:HomeMeal[]=[],used=new Map<string,number>(),purchases=market?.purchases??[];
 if(Array.isArray(value.homeMeals))for(const item of value.homeMeals.slice(-4096)){
   if(!isRecord(item)||typeof item.id!=='string'||item.id.length>240||meals.some(meal=>meal.id===item.id)||!economyActors.includes(item.actor as EconomyActor)||!economyActors.includes(item.chef as EconomyActor)||item.chef!=='aishi'&&item.chef!=='mana'&&characterAges[item.chef as TownCharacter]<SIMPLE_HOME_MEAL_AGE||item.chef==='mana'||typeof item.purchaseId!=='string'||typeof item.at!=='string'||!Number.isFinite(Date.parse(item.at as string)))continue;
  const actor=item.actor as EconomyActor,chef=item.chef as EconomyActor;
  if(actor!==chef&&!mayShareHomeMeal(actor,chef,item.area))continue;
   const purchase=purchases.find(entry=>entry.id===item.purchaseId&&(entry.buyer===chef||mayShareHomeMeal(actor,chef,item.area)&&mayShareHomeMeal(actor,entry.buyer,item.area))&&entry.item===PANTRY_BASKET_ID&&Date.parse(entry.at)<=Date.parse(item.at as string));
  if(!purchase)continue;const count=used.get(purchase.id)??0;if(count>=PANTRY_BASKET_SERVINGS)continue;
  used.set(purchase.id,count+1);meals.push({id:item.id,actor,chef,purchaseId:item.purchaseId,at:item.at,...(typeof item.area==='string'?{area:item.area}:{})});
 }
 const foodGifts:FoodGift[]=[],giftedPurchases=new Set<string>();
 if(Array.isArray(value.foodGifts))for(const rawGift of value.foodGifts.slice(-2048)){
  if(!isRecord(rawGift))continue;
  const id=rawGift.id,giverValue=rawGift.giver,recipientValue=rawGift.recipient,purchaseId=rawGift.purchaseId,at=rawGift.at;
  if(typeof id!=='string'||!id||id.length>240||foodGifts.some(gift=>gift.id===id)||typeof giverValue!=='string'||typeof recipientValue!=='string'||
    !economyActors.includes(giverValue as EconomyActor)||!townCharacterIds.includes(recipientValue as TownCharacter)||giverValue===recipientValue||
   typeof purchaseId!=='string'||typeof at!=='string'||!Number.isFinite(Date.parse(at)))continue;
   const giver=giverValue as EconomyActor,recipient=recipientValue as TownCharacter;
   if(giver!=='aishi'&&characterAges[giver]<18||characterAges[recipient]>=18)continue;
  const purchase=purchases.find(entry=>entry.id===purchaseId&&entry.buyer===giver&&SNACK_ITEM_IDS.includes(entry.item as typeof SNACK_ITEM_IDS[number])&&Date.parse(entry.at)<=Date.parse(at));
  if(!purchase||giftedPurchases.has(purchase.id))continue;
  giftedPurchases.add(purchase.id);foodGifts.push({id,giver,recipient,purchaseId,at});
 }
 const drinkGifts:DrinkGift[]=[],giftedDrinkPurchases=new Set<string>();
 if(Array.isArray(value.drinkGifts))for(const rawGift of value.drinkGifts.slice(-2048)){
  if(!isRecord(rawGift))continue;
  const id=rawGift.id,giverValue=rawGift.giver,recipientValue=rawGift.recipient,purchaseId=rawGift.purchaseId,at=rawGift.at;
  if(typeof id!=='string'||!id||id.length>240||drinkGifts.some(gift=>gift.id===id)||typeof giverValue!=='string'||typeof recipientValue!=='string'||
    !economyActors.includes(giverValue as EconomyActor)||!townCharacterIds.includes(recipientValue as TownCharacter)||giverValue===recipientValue||
   typeof purchaseId!=='string'||typeof at!=='string'||!Number.isFinite(Date.parse(at)))continue;
   const giver=giverValue as EconomyActor,recipient=recipientValue as TownCharacter;
   if(giver!=='aishi'&&characterAges[giver]<18||characterAges[recipient]>=18)continue;
  const purchase=purchases.find(entry=>entry.id===purchaseId&&entry.buyer===giver&&DRINK_ITEM_IDS.includes(entry.item as typeof DRINK_ITEM_IDS[number])&&Date.parse(entry.at)<=Date.parse(at));
  if(!purchase||giftedDrinkPurchases.has(purchase.id))continue;
  giftedDrinkPurchases.add(purchase.id);drinkGifts.push({id,giver,recipient,purchaseId,at});
 }
 const foodGiftDeclines:FoodGiftDecline[]=[];
 if(Array.isArray(value.foodGiftDeclines))for(const rawDecline of value.foodGiftDeclines.slice(-2048)){
  if(!isRecord(rawDecline))continue;
  const id=rawDecline.id,giverValue=rawDecline.giver,recipientValue=rawDecline.recipient,kind=rawDecline.kind,at=rawDecline.at;
  if(typeof id!=='string'||!id||id.length>240||foodGiftDeclines.some(decline=>decline.id===id)||!economyActors.includes(giverValue as EconomyActor)||!townCharacterIds.includes(recipientValue as TownCharacter)||!['food','drink'].includes(String(kind))||typeof at!=='string'||!Number.isFinite(Date.parse(at)))continue;
  const giver=giverValue as EconomyActor,recipient=recipientValue as TownCharacter;
  if(giver!=='aishi'&&characterAges[giver]<18||characterAges[recipient]>=18)continue;
  foodGiftDeclines.push({id,giver,recipient,kind:kind as FoodGiftDecline['kind'],at});
 }
 const snacksEaten:EatenSnack[]=[],snackPurchases=market?.purchases??[];
 if(Array.isArray(value.snacksEaten))for(const rawSnack of value.snacksEaten.slice(-2048)){
  if(!isRecord(rawSnack))continue;
  const id=rawSnack.id,actor=rawSnack.actor,purchaseId=rawSnack.purchaseId,at=rawSnack.at;
  if(typeof id!=='string'||id.length>240||snacksEaten.some(snack=>snack.id===id)||!economyActors.includes(actor as EconomyActor)||typeof purchaseId!=='string'||typeof at!=='string'||!Number.isFinite(Date.parse(at)))continue;
  const purchase=snackPurchases.find(entry=>entry.id===purchaseId&&SNACK_ITEM_IDS.includes(entry.item as typeof SNACK_ITEM_IDS[number])&&Date.parse(entry.at)<=Date.parse(at));
  const owned=purchase?.buyer===actor,gifted=foodGifts.some(gift=>gift.purchaseId===purchaseId&&gift.recipient===actor&&Date.parse(gift.at)<=Date.parse(at));
  if(!purchase||!owned&&!gifted||snacksEaten.some(snack=>snack.purchaseId===purchaseId))continue;
  snacksEaten.push({id,actor:actor as EconomyActor,purchaseId,at});
 }
 const drinksTaken:DrinkTaken[]=[],usedMarketDrinks:string[]=[],marketDrinkPurchases=new Map(purchases.filter(purchase=>DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number])).map(purchase=>[purchase.id,purchase]));
 const markMarketDrinkUsed=(id:unknown)=>{if(typeof id==='string'&&marketDrinkPurchases.has(id)&&!usedMarketDrinks.includes(id)&&usedMarketDrinks.length<2048)usedMarketDrinks.push(id);};
 if(Array.isArray(value.usedMarketDrinks))for(const id of value.usedMarketDrinks)markMarketDrinkUsed(id);
 if(Array.isArray(value.drinksTaken))for(const item of value.drinksTaken.slice(-512)){
  if(!isRecord(item)||typeof item.id!=='string'||!item.id||item.id.length>240||drinksTaken.some(drink=>drink.id===item.id)||!economyActors.includes(item.actor as EconomyActor)||!['market','cafe','home-water'].includes(String(item.source))||typeof item.at!=='string'||!Number.isFinite(Date.parse(item.at)))continue;
  const source=item.source as DrinkTaken['source'],actor=item.actor as EconomyActor,at=item.at as string,purchaseId=typeof item.purchaseId==='string'?item.purchaseId:undefined;
  if(source==='market'){
   const purchase=purchaseId?marketDrinkPurchases.get(purchaseId):undefined,gifted=!!purchaseId&&drinkGifts.some(gift=>gift.purchaseId===purchaseId&&gift.recipient===actor&&Date.parse(gift.at)<=Date.parse(at));
   if(!purchase||purchase.buyer!==actor&&!gifted||Date.parse(purchase.at)>Date.parse(at)||drinksTaken.some(drink=>drink.purchaseId===purchaseId))continue;
   markMarketDrinkUsed(purchaseId);
  }else if(source==='cafe'){
   if(!purchaseId||purchaseId!==item.id||economy&&!economy.receipts.some(receipt=>receipt.id===purchaseId&&receipt.from===actor&&receipt.to==='cafe-till'&&receipt.note==='Café drink: house herbal fruit tea'&&Date.parse(receipt.at)<=Date.parse(at)))continue;
  }else if(purchaseId!==undefined)continue;
  drinksTaken.push({id:item.id,actor,source,...(purchaseId?{purchaseId}:{}),at});
 }
 return {version:1,hunger,thirst,restfulness,fedBy,homeMeals:meals,foodGifts,drinkGifts,foodGiftDeclines,snacksEaten,drinksTaken,usedMarketDrinks};
}

export const residentHunger=(state:ResidentNeedsState|undefined,actor:EconomyActor)=>state?.hunger[actor]??30;
export const residentThirst=(state:ResidentNeedsState|undefined,actor:EconomyActor)=>state?.thirst[actor]??20;
/** Restfulness is tracked for scheduled residents; Mana already has her own energy meter. */
export const residentRestfulness=(state:ResidentNeedsState|undefined,actor:EconomyActor)=>actor==='mana'||actor==='aishi'?100:state?.restfulness[actor]??75;
export function hungerDescription(value:number){return value>=80?'Very hungry':value>=RESIDENT_HUNGER_MEAL_AT?'Hungry':value>=35?'Could eat soon':'Comfortable';}
export function restDescription(value:number){return value<=20?'Very tired':value<=35?'Needs a rest':value<=55?'Could use a quiet pause':'Rested';}
export function thirstDescription(value:number){return value>=80?'Parched':value>=60?'Very thirsty':value>=40?'Could use a drink':'Hydrated';}
export function hasMealGuardian(actor:TownCharacter,people:Partial<Record<EconomyActor,MealPresence>>):boolean{
 if(characterAges[actor]>=INDEPENDENT_MINOR_AGE)return true;
 return !!findMealGuardian(actor,people);
}
/** Return the nearby adult who can supervise or sponsor this young resident's café meal. */
export function findMealGuardian(actor:TownCharacter,people:Partial<Record<EconomyActor,MealPresence>>):EconomyActor|undefined{
 if(characterAges[actor]>=18)return;
 const guardianIds:EconomyActor[]=characterAges[actor]<INDEPENDENT_MINOR_AGE?(actor==='mira'?['luna']:actor==='mana'?['lyra','aishi']:economyActors.filter(id=>id!=='aishi'&&characterAges[id]>=18)):economyActors.filter(id=>id!=='aishi'&&characterAges[id]>=18);
 const child=people[actor];if(!child||child.active===false||child.area!=='cafe'||child.walking||child.blocked||!child.point)return;
 const childPoint=child.point;
 return guardianIds.find(id=>{const adult=people[id];if(!adult||adult.active===false||adult.area!=='cafe'||adult.walking||adult.blocked||!adult.point)return false;return Math.hypot(adult.point.x-childPoint.x,adult.point.y-childPoint.y)<=12;});
}

/** Hunger, thirst and restfulness advance from the caller’s town-clock steps and schedule snapshot. */
export function advanceResidentHunger(raw:ResidentNeedsState|undefined,steps:number):ResidentNeedsState{
 const state=raw??validateResidentNeeds(undefined);if(!Number.isInteger(steps)||steps<=0)return state;
 const hunger={...state.hunger};let changed=false;
 for(const actor of economyActors){const next=Math.min(100,residentHunger(state,actor)+steps);if(next!==residentHunger(state,actor)){hunger[actor]=next;changed=true;}}
 return changed?{...state,hunger}:state;
}

/** Rest changes from current poses, rather than assumed sleep or offline time. */
export function advanceResidentNeeds(raw:ResidentNeedsState|undefined,steps:number,people:Partial<Record<EconomyActor,NeedsPresence>>):ResidentNeedsState{
 if(!Number.isInteger(steps)||steps<=0)return raw??validateResidentNeeds(undefined);
 const state=raw??validateResidentNeeds(undefined),fed=advanceResidentHunger(state,steps),thirst={...state.thirst},restfulness={...state.restfulness};let changed=false;
 for(const actor of economyActors){
  const person=people[actor];if(!person?.active||person.blocked)continue;
  const currentThirst=residentThirst(state,actor),nextThirst=Math.min(100,currentThirst+(person.walking?2:1)*steps);if(nextThirst!==currentThirst){thirst[actor]=nextThirst;changed=true;}
  if(actor==='mana'||actor==='aishi')continue;
  const current=residentRestfulness(state,actor),sleeping=person.pose==='sleep',workArea=person.area==='office'||person.area==='workshop'||person.area==='town-hall'||actor==='bram'&&person.area==='cafe'&&person.pose==='think',working=person.walking||workArea||person.pose==='work'||person.pose==='drag'||person.pose==='play'||person.pose==='water'||person.pose==='swim'||person.pose==='sketch';
  const next=Math.max(0,Math.min(100,current+(sleeping?4*steps:working?-steps:steps)));
  if(next!==current){restfulness[actor]=next;changed=true;}
 }
 return changed?{...fed,thirst,restfulness}:fed;
}

export function satisfyResidentHunger(raw:ResidentNeedsState|undefined,actor:EconomyActor,id:string,relief=RESIDENT_MEAL_RELIEF):ResidentNeedsState{
 const state=raw??validateResidentNeeds(undefined);if(!id||id.length>240||state.fedBy.includes(id)||!Number.isFinite(relief)||relief<=0)return state;
 return {...state,hunger:{...state.hunger,[actor]:Math.max(0,residentHunger(state,actor)-Math.min(100,Math.floor(relief)))},fedBy:[...state.fedBy,id].slice(-512)};
}

export function homePantryServings(raw:ResidentNeedsState|undefined,market:MarketState|undefined,actor:EconomyActor):number{
 if(!market)return 0;const state=validateResidentNeeds(raw,market),household=new Set(pantryHousehold(actor)),purchases=market.purchases.filter(purchase=>household.has(purchase.buyer)&&purchase.item===PANTRY_BASKET_ID),purchaseIds=new Set(purchases.map(purchase=>purchase.id)),used=state.homeMeals.filter(meal=>purchaseIds.has(meal.purchaseId)).length,count=purchases.length;
 return Math.max(0,count*PANTRY_BASKET_SERVINGS-used);
}

/** Purchased snacks remain in the buyer's bag until that person eats them. */
export function residentSnackServings(raw:ResidentNeedsState|undefined,market:MarketState|undefined,actor:EconomyActor,item?:MarketItem):number{
 if(!market)return 0;const state=validateResidentNeeds(raw,market),used=new Set(state.snacksEaten.map(snack=>snack.purchaseId)),gifted=new Set(state.foodGifts.map(gift=>gift.purchaseId));
 const owned=market.purchases.filter(purchase=>purchase.buyer===actor&&SNACK_ITEM_IDS.includes(purchase.item as typeof SNACK_ITEM_IDS[number])&&(!item||purchase.item===item)&&!used.has(purchase.id)&&!gifted.has(purchase.id)).length;
 const received=state.foodGifts.filter(gift=>gift.recipient===actor&&!used.has(gift.purchaseId)&&(!item||market.purchases.some(purchase=>purchase.id===gift.purchaseId&&purchase.item===item))).length;
 return owned+received;
}

/** Purchased drinks stay in the owner's bag until they take a sip. */
export function residentDrinkServings(raw:ResidentNeedsState|undefined,market:MarketState|undefined,actor:EconomyActor):number{
 if(!market)return 0;const state=validateResidentNeeds(raw,market),used=new Set(state.usedMarketDrinks),gifted=new Set(state.drinkGifts.map(gift=>gift.purchaseId));
 const owned=market.purchases.filter(purchase=>purchase.buyer===actor&&DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number])&&!used.has(purchase.id)&&!gifted.has(purchase.id)).length;
 const received=state.drinkGifts.filter(gift=>gift.recipient===actor&&!used.has(gift.purchaseId)).length;
 return owned+received;
}

function hydrationEvent(state:ResidentNeedsState,actor:EconomyActor,id:string,at:string,source:DrinkTaken['source'],purchaseId?:string){
 if(state.drinksTaken.some(drink=>drink.id===id))return state;
 const usedMarketDrinks=source==='market'&&purchaseId&&!state.usedMarketDrinks.includes(purchaseId)?[...state.usedMarketDrinks,purchaseId].slice(-2048):state.usedMarketDrinks;
 return {...state,thirst:{...state.thirst,[actor]:Math.max(0,residentThirst(state,actor)-RESIDENT_DRINK_RELIEF)},drinksTaken:[...state.drinksTaken,{id,actor,source,...(purchaseId?{purchaseId}:{}),at}].slice(-512),usedMarketDrinks};
}

/** A finished café drink is a real purchase; children under thirteen need an adult nearby. */
export function orderCafeDrink<T extends ResidentNeedsRoom>(room:T,actor:EconomyActor,people:Partial<Record<EconomyActor,MealPresence>>,at:string,id:string){
 if(!id||id.length>240||!Number.isFinite(Date.parse(at))||actor==='bram')return {room,error:'The café drink could not be ordered.'};
 const present=people[actor],gatheringPeople=people as Partial<Record<Gardener,GatheringPresence>>;
 if(!present||present.active===false||present.area!=='cafe'||present.walking||present.blocked||!present.point||!cafeDinerPresent(gatheringPeople,actor as Gardener)||!bramAtKitchen(gatheringPeople))return {room,error:'Take a seat while Bram is at the café counter.'};
 if(actor!=='aishi'&&characterAges[actor]<18&&!hasMealGuardian(actor as TownCharacter,people))return {room,error:'A guardian needs to be nearby for a young resident’s café order.'};
 const economy=roomEconomy(room),needs=validateResidentNeeds(room.needs,room.market,economy);if(economy.processed.includes(id)||needs.drinksTaken.some(drink=>drink.id===id))return {room};
 const paid=chargeActor(room,actor,'cafe-till',CAFE_DRINK_PRICE,id,'Café drink: house herbal fruit tea',at);if(!paid)return {room,error:'There are not enough available coins for a café drink.'};
 return {room:{...room,...economyPatch(room,paid),needs:hydrationEvent(needs,actor,id,at,'cafe',id)}};
}

/** Sips use a purchased bottle anywhere the resident can pause, then free home water or a staffed café. */
export function residentDrinkConsumption<T extends ResidentNeedsRoom>(room:T,people:Partial<Record<EconomyActor,MealPresence>>,at:string):T{
 if(!Number.isFinite(Date.parse(at)))return room;let next=room;
 for(const actor of economyActors){
  const person=people[actor];if(!person||person.active===false||person.walking||person.blocked||residentThirst(next.needs,actor)<45)continue;
  const profile=actor==='aishi'||actor==='mana'?undefined:residentProfiles[actor],homeAreas=new Set<string>(profile?[profile.home,...(profile.upstairs?[profile.upstairs]:[])]:['bedroom','living']),atHome=homeAreas.has(person.area),adult=actor==='aishi'||characterAges[actor]>=18;
  const safeCafe=person.area==='cafe'&&(adult||hasMealGuardian(actor as TownCharacter,people));
  const state=validateResidentNeeds(next.needs,next.market,roomEconomy(next)),market=next.market;
  const used=new Set(state.usedMarketDrinks);
  const gifted=new Set(state.drinkGifts.map(gift=>gift.purchaseId)),ownedBottle=market?.purchases.find(purchase=>purchase.buyer===actor&&DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number])&&!used.has(purchase.id)&&!gifted.has(purchase.id)),giftBottle=residentThirst(state,actor)>=65?market?.purchases.find(purchase=>DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number])&&!used.has(purchase.id)&&state.drinkGifts.some(gift=>gift.purchaseId===purchase.id&&gift.recipient===actor)):undefined,bottle=ownedBottle??giftBottle;
  if(bottle){next={...next,needs:hydrationEvent(state,actor,`drink:${bottle.id}`,at,'market',bottle.id)};continue;}
  if(atHome&&residentThirst(state,actor)>=RESIDENT_HOME_WATER_AT){next={...next,needs:hydrationEvent(state,actor,`home-water:${actor}:${at}`,at,'home-water')};continue;}
  if(safeCafe&&actor!=='aishi'&&residentThirst(state,actor)>=65&&bramAtKitchen(people as Partial<Record<Gardener,GatheringPresence>>)){
   const id=`cafe-drink:${actor}:${at}`,ordered=orderCafeDrink(next,actor,people,at,id);if(!ordered.error)next=ordered.room;
  }
 }
 return next;
}

/** Independent residents may detour to the staffed market once thirst is uncomfortable; home water remains the fallback. */
export function buyDrinkWhenThirsty<T extends ResidentNeedsRoom>(room:T,actor:EconomyActor):boolean{
 return actor!=='aishi'&&actor!=='mana'&&characterAges[actor]>=INDEPENDENT_MINOR_AGE&&residentThirst(room.needs,actor)>=50&&residentDrinkServings(room.needs,room.market,actor)===0;
}

/** Residents eat their own purchased snack anywhere they can pause. */
export function residentSnackEating<T extends ResidentNeedsRoom>(room:T,people:Partial<Record<EconomyActor,MealPresence>>,at:string):T{
 if(!room.market||!Number.isFinite(Date.parse(at)))return room;let next=room;
 for(const actor of economyActors){
  const person=people[actor];if(!person||person.active===false||person.walking||person.blocked||residentHunger(next.needs,actor)<RESIDENT_HUNGER_MEAL_AT)continue;
  const market=next.market!,state=validateResidentNeeds(next.needs,market),used=new Set(state.snacksEaten.map(snack=>snack.purchaseId)),gifted=new Set(state.foodGifts.map(gift=>gift.purchaseId));
  const purchase=market.purchases.find(entry=>SNACK_ITEM_IDS.includes(entry.item as typeof SNACK_ITEM_IDS[number])&&!used.has(entry.id)&&(entry.buyer===actor&&!gifted.has(entry.id)||state.foodGifts.some(gift=>gift.purchaseId===entry.id&&gift.recipient===actor)));if(!purchase)continue;
  const eaten:EatenSnack={id:`snack-eaten:${purchase.id}`,actor,purchaseId:purchase.id,at};
  if(state.snacksEaten.some(entry=>entry.id===eaten.id||entry.purchaseId===purchase.id))continue;
  next={...next,needs:{...state,hunger:{...state.hunger,[actor]:Math.max(0,residentHunger(state,actor)-RESIDENT_SNACK_RELIEF)},fedBy:[...state.fedBy,eaten.id].slice(-512),snacksEaten:[...state.snacksEaten,eaten].slice(-2048)}};
 }
 return next;
}

export function buyFoodWhenHungry<T extends ResidentNeedsRoom>(room:T,actor:EconomyActor):boolean{
 if(actor==='aishi'||actor==='mana'||characterAges[actor]<SIMPLE_HOME_MEAL_AGE||homePantryServings(room.needs,room.market,actor)>0)return false;
 const age=characterAges[actor],hunger=residentHunger(room.needs,actor);
 if(age>=18)return hunger>=45;
 if(hunger<RESIDENT_HUNGER_MEAL_AT)return false;
 const lastFood=(room.market?.purchases??[]).filter(purchase=>purchase.buyer===actor&&(purchase.item===PANTRY_BASKET_ID||SNACK_ITEM_IDS.includes(purchase.item as typeof SNACK_ITEM_IDS[number]))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0];
 // Alternate a practical two-serving pantry shop with the child's preferred snack.
 return !lastFood||SNACK_ITEM_IDS.includes(lastFood.item as typeof SNACK_ITEM_IDS[number]);
}

/** Residents age nine and up assemble a purchased pantry basket into two home meals. */
export function residentHomeCooking<T extends ResidentNeedsRoom>(room:T,people:Partial<Record<EconomyActor,NeedsPresence>>,at:string):T{
 if(!Number.isFinite(Date.parse(at))||!room.market)return room;let next=room;
 for(const chef of economyActors){
  if(chef==='mana'||chef!=='aishi'&&characterAges[chef]<SIMPLE_HOME_MEAL_AGE)continue;
  const person=people[chef],profile=chef==='aishi'?undefined:residentProfiles[chef],homeAreas=new Set<string>(profile?[profile.home,...(profile.upstairs?[profile.upstairs]:[])]:['bedroom','living']);
  if(!person?.active||person.walking||person.blocked||person.pose==='sleep'||!homeAreas.has(person.area))continue;
  const hungryHousemate=economyActors.find(actor=>actor!==chef&&mayShareHomeMeal(actor,chef,person.area)&&residentHunger(next.needs,actor)>=RESIDENT_HUNGER_MEAL_AT&&people[actor]?.active&&!people[actor]?.walking&&!people[actor]?.blocked&&people[actor]?.pose!=='sleep'&&people[actor]?.area===person.area);
  const actor=residentHunger(next.needs,chef)>=RESIDENT_HUNGER_MEAL_AT?chef:hungryHousemate;
  if(!actor)continue;
  const market=next.market!;if(homePantryServings(next.needs,market,chef)<=0)continue;
  const state=validateResidentNeeds(next.needs,market);
  const household=new Set(pantryHousehold(chef)),purchase=market.purchases.find(entry=>household.has(entry.buyer)&&entry.item===PANTRY_BASKET_ID&&(state.homeMeals.filter(meal=>meal.purchaseId===entry.id).length<PANTRY_BASKET_SERVINGS));
  if(!purchase)continue;
  const meal:HomeMeal={id:`home-meal:${chef}:${actor}:${at}`,actor,chef,purchaseId:purchase.id,at,area:person.area};
  if(state.homeMeals.some(entry=>entry.id===meal.id))continue;
  const needs={...state,hunger:{...state.hunger,[actor]:Math.max(0,residentHunger(state,actor)-RESIDENT_MEAL_RELIEF)},fedBy:[...state.fedBy,meal.id].slice(-512),homeMeals:[...state.homeMeals,meal].slice(-4096)};
  next={...next,needs};
 }
 return next;
}
