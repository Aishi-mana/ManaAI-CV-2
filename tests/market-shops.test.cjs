const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');const load=loader();
const market=load('src/core/marketShops.ts'),economy=load('src/core/townEconomy.ts'),roomApi=load('src/core/companionRoom.ts'),coast=load('src/core/coastResidents.ts');
const at='2026-12-06T10:00:00Z',presence={active:true,area:'market',point:{x:64,y:76},walking:false};
const ownerPresence={...presence,point:coast.coastResidents.fenn.point};
function buy(room,item='pocket-notebook',id='market:test',where=presence){return market.purchaseMarketItem(room,item,id,where,at,{ownerPresence});}
test('a market purchase conserves coins and saves payment, stock and the bag together',()=>{
 const original=roomApi.validateRoom(null),before=economy.roomEconomy(original),result=buy(original);assert.equal(result.error,undefined);
 assert.equal(original.market.purchases.length,0);assert.equal(result.room.economy.balances.aishi,88);assert.equal(result.room.economy.balances['market-till'],12);
 assert.equal(Object.values(before.balances).reduce((a,b)=>a+b),Object.values(result.room.economy.balances).reduce((a,b)=>a+b));
 assert.equal(result.room.market.purchases.length,1);assert.equal(market.marketStock(result.room.market,'pocket-notebook'),3);
 const restored=roomApi.validateRoom(JSON.parse(JSON.stringify(result.room)));assert.equal(restored.market.purchases.length,1);assert.equal(restored.economy.balances.aishi,88);assert.equal(market.marketStock(restored.market,'pocket-notebook'),3);
 assert.equal(buy(restored).room,restored,'a retry never charges or grants twice');
});
test('only a stationary player at the correct stall can buy, with funds and stock rechecked',()=>{
 const room=roomApi.validateRoom(null);
 for(const change of [{active:false},{area:'beach'},{walking:true},{point:{x:82,y:76}},{point:undefined},{point:{x:NaN,y:76}}])assert.equal(buy(room,undefined,undefined,{...presence,...change}).room,room);
 const poor={...room,economy:{...room.economy,balances:{...room.economy.balances,aishi:11}}};assert.match(buy(poor).error,/coins/);assert.equal(buy(poor).room,poor);
 let bought=room;for(let i=0;i<4;i++){const result=buy(bought,'pocket-notebook','market:stock-'+i);assert.equal(result.error,undefined);bought=result.room;}
 assert.match(buy(bought,'pocket-notebook','market:sold-out').error,/sold out/);assert.equal(bought.market.purchases.length,4);assert.equal(bought.economy.balances.aishi,52);
});
test('reload rejects unpaid, duplicate or altered purchase records and does not restore stock from old journal pruning',()=>{
 const bought=buy(roomApi.validateRoom(null)).room,purchase=bought.market.purchases[0];
 for(const patch of [{id:'market:unpaid'},{price:1},{buyer:'mana'},{item:'invented'},{at:'bad'}])assert.equal(market.validateMarket({version:1,purchases:[{...purchase,...patch}]},bought.economy).purchases.length,0);
 assert.equal(market.validateMarket({version:1,purchases:[purchase,purchase]},bought.economy).purchases.length,1);
 const pruned={...bought.economy,receipts:[]};assert.equal(market.validateMarket(bought.market,pruned).purchases.length,1);
 const orphan={...bought,market:{version:1,purchases:[]}};assert.equal(buy(orphan).room,orphan,'an already processed charge cannot become a second grant');
});
test('all stall approach points are reachable from the market entrances',()=>{
 const nav=load('src/core/manaverseNavigation.ts'),doors=load('src/core/manaversePassage.ts').manaverseDoorways;
 const entries=doors.flatMap(([a,ap,b,bp])=>a==='market'?[ap]:b==='market'?[bp]:[]);
 for(const stall of market.marketStalls)for(const entry of entries)assert.ok(nav.manaverseWalkRoute('market',entry,stall.point).length,stall.id);
});

test('Pax can reference actual market sales without spreading the buyer’s bag to other residents',()=>{
 const bought=buy(roomApi.validateRoom(null)).room;
 assert.match(economy.townEconomyContext(bought,'pax'),/Lantern Market: Pocket notebook/);
 assert.doesNotMatch(economy.townEconomyContext(bought,'neri'),/Lantern Market: Pocket notebook/);
 assert.doesNotMatch(economy.townEconomyContext(roomApi.validateRoom(null),'pax'),/Lantern Market: Pocket notebook/);
});
