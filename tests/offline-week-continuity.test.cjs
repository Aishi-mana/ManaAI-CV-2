const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader();
const rooms=load('src/core/companionRoom.ts');
const continuity=load('src/core/townContinuity.ts');
const visits=load('src/core/homeVisits.ts');
const zone='Asia/Singapore',from=Date.parse('2026-11-30T16:00:00Z'),to=from+7*24*60*60_000;
const iso=value=>new Date(value).toISOString();

test('a saved busy week advances offline needs and economy once while accepted plans reserve travel buffers',()=>{
 const gathering={id:'audit:week-gathering',host:'luna',guest:'lyra',kind:'read',title:'A small reading circle',message:'See you then?',reply:'Yes, that sounds nice.',createdAt:iso(from),startsAt:'2026-12-02T06:00:00.000Z',endsAt:'2026-12-02T06:30:00.000Z',status:'planned'};
 const visit={id:'audit:week-visit',host:'iris',guest:'atlas',home:visits.publicHome('iris'),activity:'read',createdAt:'2026-12-04T08:00:00.000Z',deadline:'2026-12-04T08:20:00.000Z',invitation:'A little reading together?',reply:'I would like that.',status:'agreed'};
 const initial=rooms.validateRoom(null);
 const checkpoint={...initial,townSimulationAt:iso(from),townNeedsAt:iso(from),characterGatherings:[gathering],homeVisits:[visit]};
 const caughtUp=continuity.advanceTownContinuity(checkpoint,zone,new Date(to),true);
 const reopened=rooms.validateRoom(JSON.parse(JSON.stringify(caughtUp)));
 const replay=continuity.advanceTownContinuity(reopened,zone,new Date(to),true);
 const receipts=room=>room.economy.receipts.filter(row=>/^(?:allowance|wage):/.test(row.id));
 assert.equal(caughtUp.townSimulationAt,iso(to));
 assert.equal(caughtUp.townNeedsAt,iso(to));
 assert.ok(receipts(caughtUp).some(row=>row.id.startsWith('wage:')),'scheduled wages advance from the saved clock');
 assert.ok(caughtUp.market.purchases.length>0,'schedule-matched shopping advances when staffed and affordable');
 assert.ok(caughtUp.needs.drinksTaken.length>0,'needs recovery records completed drinks');
 assert.ok(caughtUp.economy.receipts.filter(row=>row.id.startsWith('allowance:')).length>0,'children receive recorded weekly allowance');
 assert.equal(reopened.characterGatherings[0].status,'planned','catch-up leaves the accepted plan for the normal plan reconciler');
 assert.equal(reopened.homeVisits[0].status,'agreed','catch-up does not invent a completed visit');
 const reserved=[
  {people:['luna','lyra'],start:Date.parse(gathering.startsAt)-15*60_000,end:Date.parse(gathering.endsAt)+15*60_000},
  {people:['iris','atlas'],start:Date.parse(visit.createdAt)-15*60_000,end:Date.parse(visit.deadline)+15*60_000},
 ];
 const actions=[
  ...caughtUp.market.purchases.map(row=>({people:[row.buyer],at:Date.parse(row.at)})),
  ...(caughtUp.wardrobe?.purchases??[]).map(row=>({people:[row.owner],at:Date.parse(row.at)})),
  ...caughtUp.needs.homeMeals.flatMap(row=>[{people:[row.actor],at:Date.parse(row.at)},{people:[row.chef],at:Date.parse(row.at)}]),
  ...caughtUp.needs.snacksEaten.map(row=>({people:[row.actor],at:Date.parse(row.at)})),
  ...caughtUp.needs.drinksTaken.map(row=>({people:[row.actor],at:Date.parse(row.at)})),
 ];
 for(const action of actions)for(const slot of reserved)if(action.people.some(id=>slot.people.includes(id)))assert.ok(action.at<slot.start||action.at>=slot.end,`${action.people.join(',')} routine action must yield during the accepted plan and its 15-minute travel buffers`);
 assert.equal(receipts(replay).length,receipts(reopened).length,'reopening at the same checkpoint does not replay wages or allowances');
 assert.equal(replay.market.purchases.length,reopened.market.purchases.length,'reopening does not repeat purchases');
 assert.equal(replay.needs.drinksTaken.length,reopened.needs.drinksTaken.length,'reopening does not repeat consumed drinks');
});
