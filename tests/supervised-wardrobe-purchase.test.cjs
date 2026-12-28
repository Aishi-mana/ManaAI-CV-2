const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),wardrobe=load('src/core/townWardrobe.ts'),catalog=load('src/core/wardrobeCatalog.ts'),rooms=load('src/core/companionRoom.ts');
const at='2026-12-19T04:00:00Z',counter={active:true,area:'market',walking:false,point:{x:42,y:76}};
const purchase=(room,child,guardian,guardianPresence=counter,shopper=counter,solene=counter)=>wardrobe.buyClothing(room,`${child}:outfit-1`,'clothing:supervised-review',child,shopper,at,{[guardian]:guardianPresence,solene});

test('each young shopper pays their own wallet with a present guardian; equip and a retry survive reload',()=>{
 for(const [child,guardian] of [['mana','aishi'],['mana','lyra'],['mira','luna'],['git-coffee','lyra'],['office-coffee','luna']]){
  const original=rooms.validateRoom(null),item=catalog.wardrobeItem(`${child}:outfit-1`);
  assert.ok(catalog.wearableArt(item),child);
  const before={...original.economy.balances},result=purchase(original,child,guardian);
  assert.equal(result.error,undefined,`${child}/${guardian}`);
  assert.equal(result.room.economy.balances[child],before[child]-item.price);
  assert.equal(result.room.economy.balances[guardian],before[guardian]);
  assert.equal(result.room.economy.balances['market-till'],before['market-till']+item.price);
  assert.equal(original.wardrobe.purchases.length,0);
  const equipped={...result.room,wardrobe:wardrobe.equipClothing(result.room.wardrobe,child,item.id)};
  const restored=rooms.validateRoom(JSON.parse(JSON.stringify(equipped)));
  assert.equal(restored.wardrobe.equipped[child],item.id);
  assert.equal(restored.wardrobe.purchases.length,1);
  assert.equal(restored.wardrobe.purchases[0].buyer,child);
  assert.equal(purchase(restored,child,guardian).room,restored);
 }
});

test('the transaction rechecks guardian, child and shopkeeper presence after a shop was opened',()=>{
 const original=rooms.validateRoom(null);
 for(const absent of [undefined,{...counter,active:false},{...counter,walking:true},{...counter,area:'beach'},{...counter,point:undefined},{...counter,point:{x:NaN,y:76}},{...counter,point:{x:54.001,y:76}}]){
  const result=purchase(original,'mana','aishi',absent===undefined?null:absent);
  assert.equal(result.room,original);assert.match(result.error,/guardian/);
 }
 for(const shopper of [{...counter,walking:true},{...counter,active:false},{...counter,area:'beach'},{...counter,point:{x:49.001,y:76}}]){
  const result=purchase(original,'mana','aishi',counter,shopper);
  assert.equal(result.room,original);assert.match(result.error,/Visit/);
 }
 const closed=purchase(original,'mana','aishi',counter,counter,{...counter,walking:true});
 assert.equal(closed.room,original);assert.match(closed.error,/Solene/);
 assert.equal(purchase(original,'mana','aishi',{...counter,point:{x:54,y:76}}).error,undefined);
 for(const [child,wrongGuardian] of [['mana','luna'],['mira','aishi']]){
  const result=purchase(original,child,wrongGuardian);assert.equal(result.room,original);assert.match(result.error,/guardian/);
 }
});

test('a supervised purchase never falls back to the guardian wallet when the child cannot afford it',()=>{
 const original=rooms.validateRoom(null),price=catalog.wardrobeItem('mana:outfit-1').price;
 const poor={...original,economy:{...original.economy,balances:{...original.economy.balances,mana:price-1,aishi:10000}}};
 const result=purchase(poor,'mana','aishi');
 assert.equal(result.room,poor);assert.match(result.error,/available coins/);
 assert.equal(result.room.economy.balances.aishi,10000);
 assert.equal(result.room.wardrobe.purchases.length,0);
});
