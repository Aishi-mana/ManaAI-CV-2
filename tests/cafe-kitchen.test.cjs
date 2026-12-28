const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function loader(mocks = {}, globals = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file);
    if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
    const module = { exports: {} };
    cache.set(file, module.exports);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const requireModule = (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.startsWith(".")) {
        const resolved = path.resolve(path.dirname(file), id);
        return load(path.extname(resolved) ? resolved : fs.existsSync(resolved+".ts")?resolved+".ts":resolved+".tsx");
      }
      return require(id);
    };
    vm.runInNewContext(code, { module, exports: module.exports, require: requireModule,
      console, TextDecoder, TextEncoder, AbortSignal, AbortController, DOMException, ...globals }, { filename: file });
    return module.exports;
  }
  return load;
}




const load=loader(),k=load('src/core/cafeKitchen.ts'),g=load('src/core/communityGarden.ts');
const day='2026-07-10',at='2026-07-10T10:02:00Z';
function pantry(){return g.validateCommunityGarden({deliveries:[{id:'crop-1',crop:'carrot',owner:'aishi',grower:'luna',at:'2026-07-10T10:00:00Z',to:'bram',deliveredAt:'2026-07-10T10:01:00Z',area:'cafe'}]});}
function people(){return {bram:{area:'cafe',point:k.cafeKitchenCounter,walking:false},aishi:{area:'cafe',point:k.cafeMealSeat,walking:false},mana:{area:'cafe',point:{x:51,y:78},walking:false}};}
function cooked(){return k.prepareCafeBatch(pantry(),'crop-1',people(),at,day).state;}
test('only an accepted food delivery can become three servings, and the same basket is never used twice',()=>{
 const original=pantry(),result=k.prepareCafeBatch(original,'crop-1',people(),at,day);assert.ok(result);assert.equal(result.batch.remaining,3);assert.equal(result.batch.source.grower,'luna');assert.equal(result.batch.source.owner,'aishi');assert.equal(k.prepareCafeBatch(result.state,'crop-1',people(),at,day),undefined);
 assert.equal(k.prepareCafeBatch(g.validateCommunityGarden({harvests:20}),'crop-1',people(),at,day),undefined);
 const flowers=pantry();flowers.deliveries[0].crop='lavender';assert.equal(k.availableCafeIngredients(flowers,at).length,0);
 const absent=people();absent.bram.area='park';assert.equal(k.prepareCafeBatch(original,'crop-1',absent,at,day),undefined);
});
test('ordering spends exactly one serving and finishing requires actual dining time and presence',()=>{
 const state=cooked(),id=state.kitchen.batches[0].id;
 const served=k.serveCafeMeal(state,id,'aishi',people(),'2026-07-10T10:03:00Z',day);assert.ok(served);assert.equal(served.state.kitchen.batches[0].remaining,2);
 assert.equal(k.finishCafeMeal(served.state,served.meal.id,people(),'2026-07-10T10:03:19Z',day),undefined);
 const left=people();left.aishi.walking=true;assert.equal(k.finishCafeMeal(served.state,served.meal.id,left,'2026-07-10T10:03:20Z',day),undefined);
 const finished=k.finishCafeMeal(served.state,served.meal.id,people(),'2026-07-10T10:03:20Z',day);assert.ok(finished.kitchen.meals[0].finishedAt);assert.equal(k.finishCafeMeal(finished,served.meal.id,people(),'2026-07-10T10:03:21Z',day),undefined);
});
test('servings cannot overdraw, NPCs order at most once per day, and old specials never become fresh again',()=>{
 let state=cooked();const id=state.kitchen.batches[0].id;
 const first=k.serveCafeMeal(state,id,'mana',people(),'2026-07-10T10:03:00Z',day);assert.ok(first);assert.equal(k.serveCafeMeal(first.state,id,'mana',people(),'2026-07-10T10:04:00Z',day),undefined);state=first.state;
 for(let i=0;i<2;i++)state=k.serveCafeMeal(state,id,'aishi',people(),'2026-07-10T10:05:0'+i+'Z',day).state;
 assert.equal(state.kitchen.batches[0].remaining,0);assert.equal(k.serveCafeMeal(state,id,'aishi',people(),'2026-07-10T10:06:00Z',day),undefined);
 assert.equal(k.serveCafeMeal(cooked(),id,'aishi',people(),'2026-07-11T10:03:00Z','2026-07-11'),undefined);
});
test('kitchen saves round-trip without creating servings or completion from malformed records',()=>{
 const state=cooked(),batch=state.kitchen.batches[0];const served=k.serveCafeMeal(state,batch.id,'aishi',people(),'2026-07-10T10:03:00Z',day).state;
 const room=load('src/core/companionRoom.ts').validateRoom({garden:JSON.parse(JSON.stringify(served))});assert.equal(room.garden.kitchen.batches[0].remaining,2);assert.equal(room.garden.kitchen.meals[0].finishedAt,undefined);
 const bad=k.validateCafeKitchen({batches:[{...batch,remaining:99}],meals:[{id:'fake',actor:'fake',batchId:batch.id,day,servedAt:at,finishedAt:at}]},state.deliveries);assert.equal(bad.batches.length,0);assert.equal(bad.meals.length,0);
 const noReceipts=k.prepareCafeBatch(g.validateCommunityGarden({harvests:10}),'crop-1',people(),at,day);assert.equal(noReceipts,undefined);
});
function harness(state=pantry(),decision=async()=>'{"accepted":true,"text":"I would like that garden special."}'){
 let now=Date.parse(at),tick,auto;const effects=[],events=[],p=people();
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const options={room:{current:{garden:state}},enabled:true,ready:true,day,busy:false,lease:{current:undefined},presence:()=>p,free:()=>true,open:()=>true,decide:decision,onDone:(...args)=>events.push(args)};
 const hook=loader({react:{useRef:v=>({current:v}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:fn=>effects.push(fn)},'../core/companionRoom':{saveRoom(){}},'./useSceneTask':{useSceneTask:(enabled,ready,ms,lease,run)=>auto=run}},{Date:Clock,document:{visibilityState:'visible'},performance:{now:()=>now},window:{setTimeout,clearTimeout,setInterval:fn=>{tick=fn;return 1;},clearInterval(){}},clearTimeout})('src/components/useCafeKitchen.ts');
 const api=hook.useCafeKitchen(options);effects.forEach(fn=>fn());return {api,options,p,events,auto:signal=>auto(signal),step:n=>{for(let i=0;i<n;i++){now+=250;tick();}}};
}
function makeHungry(t,id='mana'){
 t.options.room.current.needs={version:1,hunger:{[id]:100},thirst:{},restfulness:{},fedBy:[],homeMeals:[],foodGifts:[],drinkGifts:[],foodGiftDeclines:[],snacksEaten:[],drinksTaken:[],usedMarketDrinks:[]};
}
test('café payments are atomic, protect savings, and recheck funds after AI consent',async()=>{
 const economy=load('src/core/townEconomy.ts'),t=harness(cooked()),id=t.options.room.current.garden.kitchen.batches[0].id;
 t.options.room.current.economy=economy.validateTownEconomy(undefined);t.options.room.current.economy.balances.aishi=3;
 assert.equal(await t.api.order(id),false);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,3);assert.equal(t.options.room.current.economy.receipts.length,0);
 t.options.room.current.economy.balances.aishi=4;assert.equal(await t.api.order(id),true);assert.equal(t.options.room.current.economy.balances.aishi,0);assert.equal(t.options.room.current.economy.balances['cafe-till'],84);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,2);
 t.p.aishi.walking=true;t.step(1);assert.equal(t.options.room.current.economy.receipts.length,2,'the interrupted serving adds one matching refund receipt');assert.equal(t.options.room.current.economy.balances.aishi,4);assert.equal(t.options.room.current.economy.balances['cafe-till'],80);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,3);
 let release;const late=harness(cooked(),()=>new Promise(r=>release=r));late.options.room.current.economy=economy.validateTownEconomy(undefined);const pending=late.api.order(late.options.room.current.garden.kitchen.batches[0].id);late.options.room.current.economy.balances.aishi=0;release('{"accepted":true,"text":"Yes."}');assert.equal(await pending,false);assert.equal(late.options.room.current.garden.kitchen.batches[0].remaining,3);assert.equal(late.options.room.current.economy.receipts.length,0);
});
test('supper reservation blocks new cooking and late cooking consent without blocking prepared meals',async()=>{
 const t=harness(cooked());t.options.cookingReserved=true;assert.equal(await t.api.cook('crop-1'),false);assert.equal(await t.api.order(t.options.room.current.garden.kitchen.batches[0].id),true);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,2);
 const interrupted=harness();await interrupted.api.cook('crop-1');interrupted.step(20);interrupted.options.cookingReserved=true;interrupted.step(1);assert.equal(interrupted.options.room.current.garden.kitchen,undefined);
 let release;const late=harness(pantry(),()=>new Promise(r=>release=r));const request=late.api.cook('crop-1');late.options.cookingReserved=true;release('{"accepted":true,"text":"I will cook it."}');assert.equal(await request,false);assert.equal(late.options.room.current.garden.kitchen,undefined);
});
test('cooking waits for real visible work, consumes only on completion, and interruptions preserve ingredients',async()=>{
 const t=harness();assert.equal(await t.api.cook('crop-1'),true);t.step(79);assert.equal(t.options.room.current.garden.kitchen,undefined);t.step(1);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,3);assert.equal(t.events.length,1);assert.equal(JSON.stringify(t.events[0][3]),'["bram"]');
 const stopped=harness();await stopped.api.cook('crop-1');stopped.step(40);stopped.p.bram.walking=true;stopped.step(1);assert.equal(stopped.options.room.current.garden.kitchen,undefined);assert.equal(stopped.events.length,0);assert.equal(k.availableCafeIngredients(stopped.options.room.current.garden,at).length,1);
});
test('a served meal interrupted by movement is refunded and returned but never becomes a completed memory on reload',async()=>{
 const t=harness(cooked());await t.api.order(t.options.room.current.garden.kitchen.batches[0].id);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,2);t.step(40);t.p.aishi.walking=true;t.step(1);assert.ok(t.options.room.current.garden.kitchen.meals[0].interruptedAt);assert.equal(t.events.length,0);
 assert.equal(t.options.room.current.economy.balances.aishi,100);assert.equal(t.options.room.current.economy.balances['cafe-till'],80);assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,3);
 const s=harness(cooked());await s.api.order(s.options.room.current.garden.kitchen.batches[0].id);const reopen=harness(JSON.parse(JSON.stringify(s.options.room.current.garden)));assert.equal(reopen.options.room.current.garden.kitchen.batches[0].remaining,3);assert.ok(reopen.options.room.current.garden.kitchen.meals[0].interruptedAt);assert.equal(reopen.events.length,0);
});
test('completed meals record only actual diners, with planter and cook named only as provenance',async()=>{
 const t=harness(cooked());const id=t.options.room.current.garden.kitchen.batches[0].id;await t.api.order(id);t.step(80);assert.equal(t.events.length,1);assert.equal(JSON.stringify(t.events[0][3]),'["aishi"]');assert.match(t.events[0][2],/planted by Luna/);assert.match(t.events[0][2],/Bram prepared/);
});
test('rejected, failed and late AI choices never consume a basket or serving',async()=>{
 const denied=harness(pantry(),async()=>'{"accepted":false,"text":"Not now."}');assert.equal(await denied.api.cook('crop-1'),false);assert.equal(denied.options.room.current.garden.kitchen,undefined);
 const failed=harness(cooked(),async()=>{throw Error('offline');});assert.equal(await failed.api.order(failed.options.room.current.garden.kitchen.batches[0].id),false);assert.equal(failed.options.room.current.garden.kitchen.batches[0].remaining,3);assert.equal(failed.options.lease.current,undefined);
 let release;const late=harness(pantry(),()=>new Promise(r=>release=r));const pending=late.api.cook('crop-1');late.options.enabled=false;release('{"accepted":true,"text":"I will prepare it."}');assert.equal(await pending,false);assert.equal(late.events.length,0);
});

test('counter and meal seat match reachable café floor and shared routines',()=>{
 const nav=load('src/core/manaverseNavigation.ts'),workforce=load('src/core/workforce.ts');assert.ok(nav.manaverseWalkRoute('cafe',{x:60,y:83},k.cafeKitchenCounter).length>1);assert.ok(nav.manaverseWalkRoute('cafe',{x:60,y:83},k.cafeMealSeat).length>1);
 const bram=workforce.workforcePlan('bram',new Date('2026-07-10T10:00:00Z'),'UTC');assert.equal(JSON.stringify(bram.point),JSON.stringify(k.cafeKitchenCounter));
});
test('NPCs independently order and only recent nearby finished diners form a shared meal memory',async()=>{
 const calls=[],t=harness(cooked(),async(id)=>{calls.push(id);return '{"accepted":true,"text":"I would like a bowl."}';});makeHungry(t);t.p.mana.point=k.cafeMealSeat;const id=t.options.room.current.garden.kitchen.batches[0].id;
 await t.api.order(id);t.step(80);await t.auto(new AbortController().signal); // Aishi does not get a generated personal reaction.
 await t.auto(new AbortController().signal);assert.equal(calls[calls.length-1],'mana');t.step(80);
 assert.equal(t.events.length,2);assert.equal(JSON.stringify(t.events[1][3]),'["mana","aishi"]');assert.equal(t.options.room.current.garden.kitchen.batches[0].remaining,1);
 await t.auto(new AbortController().signal);assert.equal(calls[calls.length-1],'mana','completed diner gets their own AI reaction');
});

test('the café menu offers only today’s real portions and distinguishes an absent Bram from unavailable AI',()=>{
 const jsx=(type,props)=>({type,props}),view=loader({react:{useEffect(){},useLayoutEffect(){},useRef:v=>({current:v}),useState:v=>[v===false?true:undefined,()=>{}]},'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n}})('src/components/CafeSpecials.tsx').default;
 const props={root:{current:null},area:'cafe',day,diving:true,ready:true,aiReady:false,busy:false,pending:false,state:cooked().kitchen,ingredients:[],message:'',onCook(){},onOrder(){}};
 const text=n=>n==null?'':Array.isArray(n)?n.map(text).join(' ').replace(/\s+/g,' '):typeof n==='object'?text(n.props?.children):String(n);
 const today=text(view(props));assert.match(today,/Garden carrot soup/);assert.match(today,/3 serving/);assert.match(today,/Character responses are not ready/);assert.doesNotMatch(today,/Bram is away/);
 props.day='2026-07-11';assert.doesNotMatch(text(view(props)),/Take a seat and order/);assert.match(text(view(props)),/No fresh servings/);
});

test('external order signals cannot bypass another request and cancelled consent never spends or serves',async()=>{
 let calls=0;const t=harness(cooked(),async()=>{calls++;return '{"accepted":true,"text":"Yes."}';}),other=new AbortController(),external=new AbortController();makeHungry(t);t.p.mana.point=k.cafeMealSeat;t.options.lease.current=other;await t.auto(external.signal);assert.equal(calls,0);assert.equal(t.options.lease.current,other);
 let release;const waiting=harness(cooked(),()=>new Promise(r=>release=r)),signal=new AbortController();makeHungry(waiting);waiting.p.mana.point=k.cafeMealSeat;const pending=waiting.auto(signal.signal);assert.ok(waiting.options.lease.current);signal.abort();await pending;assert.equal(waiting.options.lease.current,undefined);release('{"accepted":true,"text":"Yes, I will serve it."}');await new Promise(r=>setImmediate(r));assert.equal(waiting.options.room.current.garden.kitchen.batches[0].remaining,3);assert.equal(waiting.options.room.current.economy,undefined);
});
