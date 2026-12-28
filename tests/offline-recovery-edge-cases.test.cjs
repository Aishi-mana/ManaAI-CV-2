const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');

const values=new Map();
const storage={readStored:key=>values.get(key)??null,writeStored:(key,value)=>values.set(key,value)};
const load=loader({'./persistence':storage});
const rooms=load('src/core/companionRoom.ts');
const returns=load('src/core/manaverseReturn.ts');
const continuity=load('src/core/townContinuity.ts');
const gardenCore=load('src/core/communityGarden.ts');
const cafe=load('src/core/cafeKitchen.ts');
const timeline=load('src/core/offlineActivityTimeline.ts');
const economy=load('src/core/townEconomy.ts');
const zone='Asia/Singapore';
const from=Date.parse('2026-11-23T14:00:00.000Z');
const iso=value=>new Date(value).toISOString();

test('a timezone change starts a fresh offline baseline without replaying the gap in the new schedule',()=>{
 const starting=rooms.validateRoom({
  townSimulationAt:iso(from-2*24*60*60_000),
  townNeedsAt:iso(from-2*24*60*60_000),
  townSimulationTimeZone:'UTC',
  needs:{version:1,hunger:{mana:42,luna:38,lyra:45},thirst:{mana:32,luna:29,lyra:41},restfulness:{mana:55,luna:62,lyra:58},fedBy:[],homeMeals:[],foodGifts:[],drinkGifts:[],foodGiftDeclines:[],snacksEaten:[],drinksTaken:[],usedMarketDrinks:[]},
 });
 const resumed=continuity.advanceTownContinuity(starting,zone,new Date(from),true);
 assert.equal(resumed.townSimulationAt,iso(from));
 assert.equal(resumed.townNeedsAt,iso(from));
 assert.equal(resumed.townSimulationTimeZone,zone);
 assert.deepEqual(JSON.parse(JSON.stringify(resumed.needs)),JSON.parse(JSON.stringify(starting.needs)),'the old gap is not replayed under the newly selected local schedule');
});

function openCafeRoom(){
 const delivery={id:'checkpoint-carrot',crop:'carrot',owner:'aishi',grower:'luna',at:iso(from-120_000),to:'bram',deliveredAt:iso(from-120_000),area:'cafe'};
 const people={bram:{area:'cafe',point:cafe.cafeKitchenCounter,walking:false},lyra:{area:'cafe',point:cafe.cafeMealSeat,walking:false}};
 const garden=gardenCore.validateCommunityGarden({deliveries:[delivery]});
 const prepared=cafe.prepareCafeBatch(garden,delivery.id,people,iso(from-60_000),'2026-11-23');
 assert.ok(prepared,'fixture has one valid prepared serving');
 const served=cafe.serveCafeMeal(prepared.state,prepared.batch.id,'lyra',people,iso(from-10_000),'2026-11-23');
 assert.ok(served,'fixture has a meal still in progress at the saved close');
 const paid=economy.chargeActor({economy:economy.validateTownEconomy(undefined)},'lyra','cafe-till',4,`cafe:${served.meal.id}`,'Café garden special',iso(from-10_000));
 assert.ok(paid,'fixture records the real payment for its unfinished serving');
 return rooms.validateRoom({townSimulationAt:iso(from),townNeedsAt:iso(from),townSimulationTimeZone:zone,economy:paid,garden:served.state});
}

test('an interrupted cafe serving and its conflict record survive save/reopen exactly once',()=>{
 values.clear();
 const now=new Date(from+10*60_000),state={checkpoint:{at:iso(from),timeZone:zone}};
 const first=returns.prepareManaverseReturn(openCafeRoom(),state,zone,now);
 assert.equal(first.reconciled,true);
 const meal=first.room.garden.kitchen.meals[0];
 assert.equal(meal.interruptedAt,iso(from));
 assert.equal(meal.finishedAt,undefined,'closing during a meal does not claim that it was finished');
 assert.equal(first.room.economy.balances.lyra,60,'the payer receives the same refund as a live interruption');
 assert.equal(first.room.economy.balances['cafe-till'],80);
 assert.equal(first.room.economy.receipts.filter(item=>item.id===`cafe-refund:${meal.id}`).length,1);
 assert.equal(first.state.report.offlineInterruptedMeals,1);
 const record=first.room.offlineTimeline.find(item=>item.sourceId===`meal:${meal.id}`);
 assert.equal(record.status,'interrupted');
 assert.equal(record.kind,'cafe-meal');

 rooms.saveRoom(first.room);
 const reloaded=rooms.loadRoom();
 assert.equal(reloaded.garden.kitchen.meals[0].interruptedAt,iso(from));
 assert.deepEqual(JSON.parse(JSON.stringify(reloaded.offlineTimeline)),JSON.parse(JSON.stringify(first.room.offlineTimeline)));
 const restoredState=returns.validateManaverseReturn(JSON.parse(JSON.stringify(first.state)));
 const replay=returns.prepareManaverseReturn(reloaded,restoredState,zone,new Date(now.getTime()+60_000));
 assert.equal(replay.reconciled,false,'the saved recovery watermark prevents duplicate interruption records');
 assert.equal(replay.room.offlineTimeline.filter(item=>item.sourceId===`meal:${meal.id}`).length,1);
});

test('a saved timeline conflict remains valid after room serialization',()=>{
 const entry=timeline.offlineTimelineEntry('saved-garden-session','garden','completed',['mana','lyra'],iso(from),iso(from+12_000));
 const room=rooms.validateRoom({offlineTimeline:[entry]});
 const reloaded=rooms.validateRoom(JSON.parse(JSON.stringify(room)));
 assert.equal(reloaded.offlineTimeline.length,1);
 assert.equal(timeline.offlineTimelineOverlaps(reloaded.offlineTimeline,['mana'],from+1,from+11_999),true);
 assert.equal(timeline.offlineTimelineOverlaps(reloaded.offlineTimeline,['atlas'],from+1,from+11_999),false);
});

test('a persisted routine conflict blocks only its overlapping personal-project slot',()=>{
 const start=Date.parse('2026-12-01T05:00:00.000Z'),end=Date.parse('2026-12-01T07:00:00.000Z');
 const entry=timeline.offlineTimelineEntry('confirmed-mana-routine','routine','completed',['mana'],iso(start+60*60_000),iso(start+90*60_000));
 const room=rooms.validateRoom({townSimulationAt:iso(start),townNeedsAt:iso(start),offlineTimeline:[entry],personalGoals:[{id:'goal-mana-conflict',owner:'mana',choice:'wind-up-collection',reason:'I want to make a few little things.',createdAt:iso(start-60*60_000),evidence:[]}]});
 const restored=rooms.validateRoom(JSON.parse(JSON.stringify(room)));
 const result=continuity.advanceOfflinePersonalProjects(restored,zone,start,end);
 const sessions=result.room.personalGoals[0].sessions??[];
 assert.equal(result.completedSessions,1);
 assert.equal(JSON.stringify(sessions.map(session=>session.at)),JSON.stringify(['2026-12-01T07:00:00.000Z']),'the 14:00 slot is blocked while the next clear half-hour remains eligible');
});
