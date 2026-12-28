const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');const load=loader(),w=load('src/core/townWardrobe.ts'),c=load('src/core/wardrobeCatalog.ts'),e=load('src/core/townEconomy.ts'),room=load('src/core/companionRoom.ts');
const presence={active:true,area:'market',point:{x:42,y:76},walking:false},at='2026-12-07T04:00:00Z';
// Financial/selection fixtures use existing usable art, without introducing fake production items.
const fixture=c.wardrobeAssets['aishi:beach-default'];
for(const id of ['mana:beach-default','mana:beach-alternate','mana:swimsuit-1','mana:outfit-1','aishi:outfit-1','lyra:outfit-1'])c.wardrobeAssets[id]={...fixture};
const buy=(r,item='mana:beach-alternate',buyer='aishi',where=presence)=>w.buyClothing(r,item,'clothing:test',buyer,where,at,{solene:{...presence,point:load('src/core/coastResidents.ts').coastResidents.solene.point}});
test('clothing purchase conserves coins, unlocks one owner, survives reload and never double charges',()=>{
 const initial=room.validateRoom(null),result=buy(initial);assert.equal(result.error,undefined);assert.equal(initial.wardrobe.purchases.length,0);
 assert.equal(result.room.economy.balances.aishi,80);assert.equal(result.room.economy.balances['market-till'],20);
 assert.equal(Object.values(initial.economy.balances).reduce((a,b)=>a+b),Object.values(result.room.economy.balances).reduce((a,b)=>a+b));
 const saved=room.validateRoom(JSON.parse(JSON.stringify(result.room)));assert.equal(saved.wardrobe.purchases.length,1);assert.ok(w.ownedClothes(saved.wardrobe,'mana').some(i=>i.id==='mana:beach-alternate'));
 assert.equal(buy(saved).room,saved);assert.equal(w.ownedClothes(saved.wardrobe,'nova').some(i=>i.id==='mana:beach-alternate'),false);
});
test('shop rechecks actual presence, funds, ownership and complete artwork',()=>{
 const initial=room.validateRoom(null);
 for(const p of [{...presence,area:'beach'},{...presence,walking:true},{...presence,active:false},{...presence,point:{x:NaN,y:78}},{...presence,point:{x:2,y:2}}])assert.equal(buy(initial,undefined,undefined,p).room,initial);
 const poor={...initial,economy:{...initial.economy,balances:{...initial.economy.balances,aishi:19}}};assert.equal(buy(poor).room,poor);
 assert.equal(buy(initial,'mana:beach-default').room,initial);
 const art=c.wardrobeAssets['mana:swimsuit-1'];c.wardrobeAssets['mana:swimsuit-1']={...art,walk:[]};assert.match(buy(initial,'mana:swimsuit-1').error,/available yet/);c.wardrobeAssets['mana:swimsuit-1']=art;
});
test('purchase proof binds owner/item/buyer even after receipts are pruned',()=>{
 const bought=buy(room.validateRoom(null)).room,p=bought.wardrobe.purchases[0],pruned={...bought.economy,receipts:[]};assert.equal(w.validateWardrobe(bought.wardrobe,pruned).purchases.length,1);
 for(const change of [{item:'mana:swimsuit-1',price:24},{owner:'nova'},{buyer:'mana'},{price:1},{id:'clothing:unpaid'}])assert.equal(w.validateWardrobe({...bought.wardrobe,purchases:[{...p,...change}]},pruned).purchases.length,0);
 assert.equal(w.validateWardrobe({...bought.wardrobe,purchases:[p,p]},pruned).purchases.length,1);
});
test('owned-only swimsuit choice persists across beach/cove, saves and animation rerenders; exit restores daily outfit',()=>{
 let r=buy(room.validateRoom(null)).room;r=buy(r,'mana:outfit-1').room;let state=w.equipClothing(r.wardrobe,'mana','mana:outfit-1');
 assert.equal(w.clothingFor(state,'mana','park').id,'mana:outfit-1');state=w.updateClothingVisit(state,'mana','beach',.99999);assert.equal(w.clothingFor(state,'mana','beach').id,'mana:beach-alternate');
 const serial=state.visits.mana.serial;assert.equal(w.updateClothingVisit(state,'mana','swimming-cove',0),state);assert.equal(w.updateClothingVisit(state,'mana','beach',0),state);
 state=w.validateWardrobe(JSON.parse(JSON.stringify(state)),r.economy);assert.equal(state.visits.mana.serial,serial);assert.equal(state.visits.mana.item,'mana:beach-alternate');
 state=w.updateClothingVisit(state,'mana','park',0);assert.equal(state.visits.mana,undefined);assert.equal(w.clothingFor(state,'mana','park').id,'mana:outfit-1');state=w.updateClothingVisit(state,'mana','beach',0);assert.equal(state.visits.mana.serial,serial+1);assert.equal(state.visits.mana.item,'mana:beach-default');
 assert.equal(w.equipClothing(state,'mana','nova:outfit-1'),state);
});
test('autonomous shopping needs real shop presence, guardian for children and weekly cooldown',()=>{
 const shopping=load('src/core/residentClothingShopping.ts').residentClothingShopping,initial=room.validateRoom(null),people={mana:presence};
 assert.equal(shopping(initial,people,'2026-12-07',at,.99),initial);
 assert.equal(shopping(initial,{mana:presence,lyra:{...presence,active:false}},'2026-12-07',at,.99),initial);
 assert.equal(shopping(initial,{mana:presence,lyra:presence},'2026-99-99',at,.99),initial);
 const withGuardian={solene:{...presence,point:load('src/core/coastResidents.ts').coastResidents.solene.point},mana:presence,lyra:{...presence,point:{x:presence.point.x+2,y:presence.point.y}}},bought=shopping(initial,withGuardian,'2026-12-07',at,.99);assert.ok(bought.wardrobe.purchases.some(p=>p.owner==='mana'&&p.buyer==='mana'));
 assert.equal(shopping(bought,withGuardian,'2026-12-08','2026-12-08T04:00:00Z',.5),bought);
});
test('catalog preserves the installed wardrobe tiers; prior suits remain paid alternates',()=>{
 for(const id of e.economyActors){assert.equal(c.wardrobeCatalog.filter(i=>i.owner===id&&i.kind==='outfit').length,5,id);assert.equal(c.wardrobeCatalog.filter(i=>i.owner===id&&/:swimsuit-/.test(i.id)).length,3,id);}
 for(const id of ['mana','nova'])assert.ok(c.wardrobeItem(id+':beach-alternate').price>0);
});
test('approved references and original walks are untouched; existing app wardrobe module is separate',()=>{
 const hashes=require('../work/town-events/wardrobe-expansion-v1/original-hashes.json');for(const [p,h]of Object.entries(hashes))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),h,p);
 const original=fs.readFileSync('src/core/wardrobe.ts','utf8');assert.match(original,/export function buildWardrobe/);assert.match(original,/export function resolveLoadout/);
});

test('a full collection survives a large pruned coin journal and repeated coast visits without losing ownership or coins',()=>{
 let state=room.validateRoom(null);state.economy.balances.aishi=100000;
 const paid=c.wardrobeCatalog.filter(i=>!i.starter),cost=paid.reduce((n,i)=>n+i.price,0);
 for(const item of paid){const result=buy(state,item.id);assert.equal(result.error,undefined,item.id);state=result.room;}
 assert.equal(state.wardrobe.purchases.length,paid.length);assert.equal(state.economy.balances.aishi,100000-cost);
 for(let n=0;n<500;n++)state={...state,economy:e.postCoins(state.economy,{id:'wardrobe-stress:'+n,from:'earnings',to:'cafe-till',amount:1,note:'Stress fixture',at})};
 state=room.validateRoom(JSON.parse(JSON.stringify(state)));assert.equal(state.economy.receipts.length,200);assert.equal(state.wardrobe.purchases.length,paid.length);
 let outfits=state.wardrobe;for(let n=0;n<200;n++)for(const owner of e.economyActors){outfits=w.updateClothingVisit(outfits,owner,'beach',n/200);const chosen=outfits.visits[owner];assert.ok(chosen,owner);assert.equal(w.updateClothingVisit(outfits,owner,'swimming-cove',.1),outfits);outfits=w.updateClothingVisit(outfits,owner,'park');assert.equal(outfits.visits[owner],undefined);}
 assert.equal(state.economy.balances.aishi,100000-cost);assert.equal(outfits.purchases.length,paid.length);
});
