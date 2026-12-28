const {loader}=require('./manaverse-balance-audit.cjs');
const load=loader();
const needs=load('src/core/residentNeeds.ts');
const marketApi=load('src/core/marketShops.ts');
const shopping=load('src/core/residentMarketShopping.ts');
const food=load('src/core/residentFoodRoutine.ts');
const economy=load('src/core/townEconomy.ts');
const roomApi=load('src/core/companionRoom.ts');
const workforce=load('src/core/workforce.ts');
const coast=load('src/core/coastResidents.ts');
const profiles=load('src/core/residentProfiles.ts').residentProfiles;
const ages=load('src/core/characterAges.ts').characterAges;
const DAY=86_400_000,HOUR=3_600_000,STEP=needs.RESIDENT_HUNGER_STEP_MS,ZONE='Asia/Singapore';
const START=Date.parse('2026-12-01T08:00:00+08:00');
const OWNER={active:true,area:'market',point:coast.coastResidents.mallow.point,walking:false};
const home=id=>id==='git-coffee'||id==='office-coffee'?'git-coffee-home':profiles[id].home;
const homePresence=id=>({active:true,area:home(id),walking:false,pose:'idle'});

function local(timestamp){
 const d=new Date(timestamp+8*HOUR);
 return {day:d.toISOString().slice(0,10),time:d.toISOString().slice(11,16),weekday:new Date(d.toISOString().slice(0,10)+'T12:00:00Z').getUTCDay()};
}
const marketOpen=clock=>clock.weekday!==4&&((clock.time>='08:00'&&clock.time<'12:00')||(clock.time>='13:00'&&clock.time<'17:00'));

function simulate(id,{wages=false}={}){
 let room=roomApi.validateRoom(null),work={day:'',elapsed:{}},wageIncome=0,allowanceIncome=0;
 let highHungerSteps=0,maxHunger=0,duplicateSafe=true,reloads=0;
 const actor=homePresence(id),initialCoins=room.economy.balances[id];
 for(let dayIndex=0;dayIndex<30;dayIndex++){
  const dayStart=START+dayIndex*DAY,first=local(dayStart),beforeAllowance=room.economy.balances[id];
  room=economy.observeWeeklyChildAllowance(room,first.day,new Date(dayStart).toISOString());
  allowanceIncome+=room.economy.balances[id]-beforeAllowance;
  const workHour=wages&&first.weekday>=1&&first.weekday<=5
   ?Array.from({length:6},(_,index)=>8+index).find(hour=>workforce.workforcePlan(id,new Date(dayStart+(hour-8)*HOUR),ZONE).busy)
   :undefined;
  const workStartStep=workHour===undefined?undefined:(workHour-8)*HOUR/STEP;
  const workDuration=22*60_000,workSteps=Math.ceil(workDuration/STEP);

  for(let step=0;step<6*HOUR/STEP;step++){
   const timestamp=dayStart+step*STEP,clock=local(timestamp),at=new Date(timestamp).toISOString(),open=marketOpen(clock);
   const working=workStartStep!==undefined&&step>=workStartStep&&step<workStartStep+workSteps;
   const plan=working?workforce.workforcePlan(id,new Date(timestamp),ZONE):undefined;
   const presence=working?{...actor,area:plan.area,pose:plan.pose}:actor;
   const ownerPresence=open?OWNER:undefined;
   if(ownerPresence)room=marketApi.restockMarket(room,{mallow:ownerPresence},clock.day,at);
   room={...room,needs:needs.advanceResidentNeeds(room.needs,1,{[id]:presence})};
   room=needs.residentSnackEating(room,{[id]:presence},at);
   room=needs.residentHomeCooking(room,{[id]:presence},at);
   room=needs.residentDrinkConsumption(room,{[id]:presence},at);

   if(working){
    const before=room.economy.balances[id];let wallet=economy.roomEconomy(room);
    const workMs=Math.min(STEP,workDuration-(step-workStartStep)*STEP);
    for(let tick=0;tick<workMs/2000;tick++){
     const paid=economy.observeTownWork(wallet,work,clock.day,2000,[id],new Date(timestamp+tick*2000).toISOString());
     wallet=paid.wallet;work=paid.progress;
    }
    room={...room,economy:wallet};wageIncome+=wallet.balances[id]-before;
   }

   if(open&&!working){
    const marketPresence={...actor,active:true,area:'market',point:marketApi.marketStalls[0].point,walking:false};
    const route=food.residentFoodRoute(room,id,{day:clock.day,time:clock.time,at,area:presence.area,marketStaffed:true,marketGuardianAvailable:true,cafeStaffed:false,cafeMealAvailable:false});
    const thirstTrip=needs.residentThirst(room.needs,id)>=50&&needs.residentDrinkServings(room.needs,room.market,id)===0;
    if(route==='market'||thirstTrip){
     const people={[id]:marketPresence,mallow:ownerPresence};
     const purchaseCount=room.market.purchases.length;
     room=shopping.residentMarketShopping(room,people,clock.day,at,0);
     const bought=room.market.purchases.slice(purchaseCount).find(p=>p.buyer===id);
     if(bought){
      room=roomApi.validateRoom(JSON.parse(JSON.stringify(room)));reloads++;
      const balance=room.economy.balances[id],count=room.market.purchases.length;
      const replay=marketApi.purchaseMarketItem(room,bought.item,bought.id,marketPresence,at,{buyer:id,ownerPresence,people});
      duplicateSafe=duplicateSafe&&replay.room.economy.balances[id]===balance&&replay.room.market.purchases.length===count;
     }
    }
   }
   const hunger=needs.residentHunger(room.needs,id);maxHunger=Math.max(maxHunger,hunger);if(hunger>=80)highHungerSteps++;
  }
  room=roomApi.validateRoom(JSON.parse(JSON.stringify(room)));reloads++;
 }
 const final=roomApi.validateRoom(JSON.parse(JSON.stringify(room)));
 const purchases=final.market.purchases.filter(p=>p.buyer===id);
 const countItems=items=>items.reduce((counts,item)=>(counts[item]=(counts[item]??0)+1,counts),{});
 return {
  resident:id,age:ages[id],activeHoursPerDay:6,days:30,initialCoins,
  earned:{wages:wageIncome,childAllowance:allowanceIncome},
  purchases:countItems(purchases.map(p=>p.item)),
  homeMeals:final.needs.homeMeals.filter(m=>m.actor===id).length,
  snacksEaten:final.needs.snacksEaten.filter(s=>s.actor===id).length,
  marketDrinksConsumed:final.needs.usedMarketDrinks.filter(purchaseId=>purchases.some(p=>p.id===purchaseId)).length,
  endingCoins:final.economy.balances[id],endingHunger:needs.residentHunger(final.needs,id),maxHunger,
  highHungerHours:Math.round(highHungerSteps*STEP/HOUR*100)/100,
  endingThirst:needs.residentThirst(final.needs,id),reloads,duplicatePurchaseRetrySafe:duplicateSafe,
  pantryStockRemaining:marketApi.marketStock(final.market,'pantry-basket'),
 };
}

function run(){
 const residents=[['orion',true],['git-coffee',true],['office-coffee',true]];
 const report={period:{from:'2026-12-01',through:'2026-12-30',days:30},assumptions:[
  'Six visible hours per day for 30 days; needs advance only during those hours. Each resident stays at home between instant market trips, which removes travel delays and gives a best-case view of shopping and home cooking.',
  'The staffed produce market follows Mallow’s authored hours (08:00–12:00 and 13:00–17:00, closed Thursday). Under-13 shoppers are accompanied by Mallow at the stall. Café meals are excluded; this isolates groceries, snacks, market drinks, hydration, and the child allowance.',
  'Each worker receives one 22-minute observed-work block on weekdays when their authored workforce plan is busy; child allowance is measured separately. This follows the existing progression audit’s wage method and does not pay for off-schedule work.',
  'The simulation runs production needs, shopping, market stock, cooking, and reload validators. It retries every purchase with the same id after saving and reopening. It does not run live AI, movement time, café meal service, or offline-time credit.'
 ],results:residents.map(([id,wages])=>simulate(id,{wages}))};
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
}
if(require.main===module)try{run();}catch(error){console.error(error);process.exitCode=1;}
module.exports={simulate,run};
