const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');const load=loader();
const tripApi=load('src/core/wardrobeShoppingTrip.ts'),wardrobe=load('src/core/townWardrobe.ts'),rooms=load('src/core/companionRoom.ts'),hangouts=load('src/core/aishiHangouts.ts');
const people={mana:{area:'living',point:{x:50,y:70},walking:false},lyra:{area:'library',point:{x:49,y:75},walking:false}},yes={mana:true,lyra:true};
function advance(trip,until){for(let tick=0;tick<12000;tick++){
 const before=trip;trip=tripApi.stepWardrobeShoppingTrip(trip,150);
 if(until(trip))return trip;
 assert.ok(trip);
 for(const id of ['mana','lyra'])if(trip.actors[id].area!==before.actors[id].area){
  const doors=load('src/core/manaversePassage.ts').manaverseDoorways;
  assert.ok(doors.some(([a,,b])=>a===before.actors[id].area&&b===trip.actors[id].area||b===before.actors[id].area&&a===trip.actors[id].area),'only real adjacent doors may transfer an actor');
 }
 }assert.fail(JSON.stringify(trip));}

test('a shopping walk requires both independent consents and real stationary origins',()=>{
 for(const consent of [{mana:false,lyra:true},{mana:true,lyra:false}])assert.equal(tripApi.startWardrobeShoppingTrip('trip',people,consent),undefined);
 for(const patch of [{walking:true},{blocked:true},{pose:'sleep'},{point:{x:NaN,y:76}}])assert.equal(tripApi.startWardrobeShoppingTrip('trip',{...people,mana:{...people.mana,...patch}},yes),undefined);
 const trip=tripApi.startWardrobeShoppingTrip('trip',people,yes);assert.equal(JSON.stringify(trip.actors.mana.point),JSON.stringify(people.mana.point));assert.equal(trip.collected,false);
});

test('Lyra collects Mana, both walk to the actual counter, and a child-wallet purchase can then persist',()=>{
 let trip=tripApi.startWardrobeShoppingTrip('trip',people,yes);
 for(let i=0;i<10;i++)trip=tripApi.stepWardrobeShoppingTrip(trip,150);
 assert.equal(trip.actors.mana.area,'living');assert.equal(JSON.stringify(trip.actors.mana.point),JSON.stringify(people.mana.point),'Mana waits for collection');
 trip=advance(trip,t=>t?.phase==='browsing');assert.equal(trip.collected,true);
 const presence=Object.fromEntries(Object.entries(trip.actors).map(([id,a])=>[id,{...a,active:true}]));presence.solene={active:true,area:'market',point:{x:42,y:76},walking:false};
 assert.ok(wardrobe.atClothingShop(presence.mana));
 const original=rooms.validateRoom(null),result=wardrobe.buyClothing(original,'mana:outfit-1','clothing:escorted','mana',presence.mana,'2026-12-19T04:00:00Z',presence);
 assert.equal(result.error,undefined);assert.equal(result.room.wardrobe.purchases[0].buyer,'mana');
 assert.equal(rooms.validateRoom(JSON.parse(JSON.stringify(result.room))).wardrobe.purchases.length,1);
 const origins=trip.origins;trip=advance(tripApi.returnWardrobeShoppingTrip(trip),t=>!t);
 assert.equal(trip,undefined);assert.equal(JSON.stringify(origins.mana.point),JSON.stringify(people.mana.point));
});

test('ending before collection or during the walk returns both actors without inventing a purchase',()=>{
 for(const ticks of [0,100]){
  let trip=tripApi.startWardrobeShoppingTrip('trip',people,yes);
  for(let i=0;i<ticks;i++)trip=tripApi.stepWardrobeShoppingTrip(trip,150);
  trip=advance(tripApi.returnWardrobeShoppingTrip(trip),t=>!t);assert.equal(trip,undefined);
 }
 const trip=tripApi.startWardrobeShoppingTrip('trip',people,yes);
 assert.equal(tripApi.stepWardrobeShoppingTrip(trip,3000).phase,'returning');
});

test('saved shopping plans require Mana and Lyra agreement and cannot pretend to be completed sharing',()=>{
 const plan={id:'trip',owner:'mana',kind:'shop',phase:'travelling',reply:'Yes please.',guardianConsent:'I can accompany Mana.',expires:Date.now()+600000};
 assert.ok(hangouts.validateAishiHangout(plan));
 assert.equal(rooms.validateRoom(JSON.parse(JSON.stringify({...rooms.validateRoom(null),aishiHangout:plan}))).aishiHangout.guardianConsent,plan.guardianConsent);
 for(const patch of [{guardianConsent:undefined},{guardianConsent:''},{owner:'lyra'},{phase:'sharing'}])assert.equal(hangouts.validateAishiHangout({...plan,...patch}),undefined);
 assert.equal(hangouts.characterHangoutKind('mana','nearby-hangout-mana-shop'),undefined);
});

test('arriving at the shop never runs a reading activity or invents a completed shopping memory',()=>{
 let joined=0,completed=0,changed=0;
 const react={useRef:current=>({current}),useState:value=>[value,()=>{}],useEffect:fn=>fn()};
 const hook=loader({react,'../core/companionRoom':{roomSleepNight:()=>false},'../core/eveningWindDown':{eveningWindDown:()=>false}},{document:{visibilityState:'visible',querySelector:()=>null},window:{setInterval:()=>1,clearInterval(){}}})('src/components/useAishiHangouts.ts');
 hook.useAishiHangouts({hangout:{id:'shop',owner:'mana',kind:'shop',phase:'travelling',reply:'Yes.',guardianConsent:'I can accompany Mana.',expires:Date.now()+600000},setHangout:()=>changed++,root:{current:null},lease:{current:undefined},enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',area:'market',point:{x:42,y:76},walking:false,joining:false,ownerReady:()=>true,context:()=>'',ask:async()=>undefined,go(){},join(){joined++;return true;},stop(){},onComplete(){completed++;}});
 assert.equal(joined,0);assert.equal(completed,0);assert.equal(changed,0);
});

test('the live trip hook returns the pair on shelter, schedule changes or a cancelled plan and never replays it',()=>{
 for(const interruption of ['shelter','schedule','cancel','hidden']){
  let timer,session,now=0,cancelled=0;
  const doc={visibilityState:'visible'},plan={id:'live-trip',owner:'mana',kind:'shop',phase:'travelling',reply:'Yes.',guardianConsent:'I can accompany Mana.',expires:Date.now()+600000};
  const options={plan,enabled:true,sheltering:false,night:false,scheduledFree:true,presence:()=>people,free:()=>true,objects:[],cancel:()=>{cancelled++;options.plan=undefined;}};
  const hook=loader({react:{useRef:current=>({current}),useState:()=>[undefined,value=>session=value],useEffect:fn=>fn()}},{document:doc,performance:{now:()=>now},window:{setInterval:fn=>{timer=fn;return 1;},clearInterval(){}}})('src/components/useWardrobeShoppingTrip.ts');
  hook.useWardrobeShoppingTrip(()=>options);now+=150;timer();assert.ok(session);
  if(interruption==='shelter')options.sheltering=true;
  if(interruption==='schedule')options.scheduledFree=false;
  if(interruption==='cancel')options.plan=undefined;
  if(interruption==='hidden')doc.visibilityState='hidden';
  now+=150;timer();assert.ok(!session||session.phase==='returning'||session.phase==='settling');
  if(interruption!=='cancel')assert.equal(cancelled,1);
  doc.visibilityState='visible';options.sheltering=false;options.scheduledFree=true;
  for(let i=0;i<12000&&session;i++){now+=150;timer();}
  assert.equal(session,undefined);options.plan=plan;now+=150;timer();assert.equal(session,undefined,'the same consent must not replay a second trip');
 }
});

test('the final arrived actors are published for one handoff frame before ownership is released',()=>{
 const trip=tripApi.startWardrobeShoppingTrip('handoff',people,yes);
 const returning=tripApi.returnWardrobeShoppingTrip(trip);
 const settled=tripApi.stepWardrobeShoppingTrip(returning,150);
 assert.equal(settled.phase,'settling');
 for(const id of ['mana','lyra']){
  assert.equal(settled.actors[id].area,people[id].area);
  assert.equal(JSON.stringify(settled.actors[id].point),JSON.stringify(people[id].point));
  assert.equal(settled.actors[id].walking,false);
 }
 assert.equal(tripApi.returnWardrobeShoppingTrip(settled),settled,'a cancelled plan cannot restart the return');
 assert.equal(tripApi.stepWardrobeShoppingTrip(settled,150),undefined);
 const entry=load('src/core/manaversePassage.ts').manaversePassage('street','living').entry;
 const doorwayPeople={mana:{area:'living',point:entry,walking:false},lyra:{area:'living',point:entry,walking:false}};
 let routed=advance(tripApi.startWardrobeShoppingTrip('door-handoff',doorwayPeople,yes),t=>t?.phase==='browsing');
 routed=tripApi.returnWardrobeShoppingTrip(routed);let before;
 for(let i=0;i<12000&&routed.phase!=='settling';i++){before=routed;routed=tripApi.stepWardrobeShoppingTrip(routed,150);assert.ok(routed);}
 assert.equal(routed.phase,'settling');
 assert.equal(before.actors.mana.area,'street','the last step really crosses the return doorway');
 assert.equal(routed.actors.mana.area,'living','the actual arrived map is available to the room handoff');
});
