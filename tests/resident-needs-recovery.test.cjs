const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader();
const needs=load('src/core/residentNeeds.ts');
const marketApi=load('src/core/marketShops.ts');
const economy=load('src/core/townEconomy.ts');
const roomApi=load('src/core/companionRoom.ts');
const coast=load('src/core/coastResidents.ts');
const shopper={active:true,area:'market',point:{x:17,y:76},walking:false};
const owner={...shopper,point:coast.coastResidents.mallow.point};

test('market drinks stay consumed after long hydration history and save/reopen',()=>{
 let room=roomApi.validateRoom(null);
 const purchase=marketApi.purchaseMarketItem(room,'spring-water','market:audit-water',shopper,'2026-12-01T08:00:00Z',{ownerPresence:owner});
 assert.equal(purchase.error,undefined);room=purchase.room;
 room={...room,needs:{...needs.validateResidentNeeds(undefined,room.market,economy.roomEconomy(room)),thirst:{aishi:50}}};
 const away={aishi:{active:true,area:'park',walking:false}};
 room=needs.residentDrinkConsumption(room,away,'2026-12-01T08:02:00Z');
 assert.equal(needs.residentDrinkServings(room.needs,room.market,'aishi'),0);
 const legacy={...room.needs};delete legacy.usedMarketDrinks;
 assert.equal(needs.residentDrinkServings(needs.validateResidentNeeds(legacy,room.market,room.economy),room.market,'aishi'),0,'older saves recover consumed bottles while the event is retained');
 const home={aishi:{active:true,area:'bedroom',walking:false}};
 for(let i=0;i<600;i++){
  const at=new Date(Date.parse('2026-12-01T09:00:00Z')+i*60_000).toISOString();
  room={...room,needs:{...room.needs,thirst:{...room.needs.thirst,aishi:75}}};
  room=needs.residentDrinkConsumption(room,home,at);
 }
 const restored=roomApi.validateRoom(JSON.parse(JSON.stringify(room)));
 assert.equal(restored.needs.drinksTaken.length,512,'the small activity journal remains bounded');
 assert.ok(restored.needs.usedMarketDrinks.includes('market:audit-water'));
 assert.equal(needs.residentDrinkServings(restored.needs,restored.market,'aishi'),0,'a consumed bottle is not restored to the bag');
 assert.equal(restored.economy.balances.aishi,98,'hydration history cannot replay the purchase or charge');
});

test('two home-cooked portions remain spent after a long purchase history and save/reopen',()=>{
 let room=roomApi.validateRoom(null),wallet=economy.roomEconomy(room);
 wallet=economy.postCoins(wallet,{id:'audit:home-food-funds',from:'earnings',to:'aishi',amount:1200,note:'Audit wages',at:'2026-12-01T08:00:00Z'});
 room={...room,economy:wallet};
 let at=Date.parse('2026-12-01T08:00:00Z'),week=undefined;
 for(let basket=0;basket<129;basket++){
  const date=new Date(at).toISOString().slice(0,10),weekStart=marketApi.marketWeekStart(date);
  if(weekStart!==week){room=marketApi.restockMarket(room,{mallow:owner},date,new Date(at).toISOString());week=weekStart;}
  if(marketApi.marketStock(marketApi.validateMarket(room.market,economy.roomEconomy(room)),'pantry-basket')===0){
   at+=7*24*60*60_000;const nextDay=new Date(at).toISOString().slice(0,10);week=marketApi.marketWeekStart(nextDay);
   room=marketApi.restockMarket(room,{mallow:owner},nextDay,new Date(at).toISOString());
  }
  const id=`market:audit-basket-${String(basket).padStart(3,'0')}`;
  const bought=marketApi.purchaseMarketItem(room,'pantry-basket',id,shopper,new Date(at).toISOString(),{ownerPresence:owner});
  assert.equal(bought.error,undefined,`basket ${basket+1} should be stocked and paid`);room=bought.room;
  for(let portion=0;portion<2;portion++){
   at+=60_000;
   room={...room,needs:{...needs.validateResidentNeeds(room.needs,room.market,economy.roomEconomy(room)),hunger:{...room.needs?.hunger,aishi:65}}};
   room=needs.residentHomeCooking(room,{aishi:{active:true,area:'bedroom',walking:false,pose:'idle'}},new Date(at).toISOString());
  }
 }
 const restored=roomApi.validateRoom(JSON.parse(JSON.stringify(room)));
 assert.equal(restored.market.purchases.filter(p=>p.item==='pantry-basket').length,129);
 assert.equal(restored.needs.homeMeals.length,258);
 assert.equal(needs.homePantryServings(restored.needs,restored.market,'aishi'),0,'used basket servings are not recreated during validation');
});
