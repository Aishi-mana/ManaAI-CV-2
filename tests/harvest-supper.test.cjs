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
const load=loader(),s=load('src/core/harvestSupper.ts'),events=load('src/core/sharedTownEvents.ts'),garden=load('src/core/communityGarden.ts'),kitchen=load('src/core/cafeKitchen.ts'),economy=load('src/core/townEconomy.ts');
const at='2026-11-30T08:00:00Z',day='2026-11-30';
function pantry(count=4){return garden.validateCommunityGarden({deliveries:Array.from({length:count},(_,i)=>({id:'harvest-'+i,crop:i%2?'strawberry':'carrot',owner:'aishi',grower:'luna',at:'2026-11-29T01:00:00Z',to:'bram',deliveredAt:'2026-11-29T02:00:00Z',area:'cafe'}))});}
function planned(){const event=events.createSharedTownEvent('autumn-harvest',day,new Date('2026-11-23T00:00:00Z'));return {...event,invitation:'Would you join our harvest supper?',invitedAt:'2026-11-23T00:00:00Z',tasks:event.tasks.map(t=>t.id==='harvest-cook'?t:{...t,acceptedAt:'2026-11-24T00:00:00Z',completedAt:'2026-11-24T00:01:00Z'})};}
test('supper consumes four unused real deliveries once and retains grower provenance across saves',()=>{
 const initial=pantry(),result=s.prepareHarvestSupper(initial,at);assert.ok(result);assert.equal(result.supper.sources.length,4);assert.equal(result.garden.kitchen.used.length,4);assert.equal(result.supper.sources[0].grower,'luna');assert.match(s.harvestSupperMenu(result.supper),/carrot soup.*strawberry compote/);assert.equal(s.prepareHarvestSupper(result.garden,at),undefined);
 const restored=garden.validateCommunityGarden(JSON.parse(JSON.stringify(result.garden)));assert.equal(kitchen.availableCafeIngredients(restored,at).length,0);assert.equal(s.validateHarvestSupper(result.supper).sources.length,4);
 assert.equal(s.prepareHarvestSupper(pantry(3),at),undefined);assert.equal(s.prepareHarvestSupper({...initial,deliveries:initial.deliveries.map(d=>({...d,crop:'strawberry'}))},at),undefined);
 const used={...initial,kitchen:{used:[initial.deliveries[0].id],batches:[],meals:[]}};assert.equal(s.prepareHarvestSupper(used,at),undefined);assert.equal(initial.deliveries.length,4);
});
test('supper completion needs accepted work, physical cook and valid preparation evidence',()=>{
 const base=planned(),event={...base,tasks:base.tasks.map(t=>t.id==='harvest-cook'?{...t,acceptedAt:at}:t)},present={area:'cafe',point:kitchen.cafeKitchenCounter,walking:false},proof=s.prepareHarvestSupper(pantry(),at).supper;
 assert.equal(events.completeEventTask(event,'harvest-cook','bram',present,new Date(at)),event);
 assert.equal(events.completeEventTask(event,'harvest-cook','bram',{...present,walking:true},new Date(at),proof),event);
 const cooked=events.completeEventTask(event,'harvest-cook','bram',present,new Date(at),proof);assert.ok(cooked.supper);assert.equal(events.validateSharedTownEvents([cooked]).length,1);assert.equal(events.validateSharedTownEvents([{...cooked,supper:undefined}]).length,0);assert.equal(events.validateSharedTownEvents([{...cooked,supper:{...proof,sources:proof.sources.slice(0,3)}}]).length,0);
 const gathering=events.advanceSharedTownEvent(cooked,{date:day,time:'18:00'},true);assert.equal(gathering.status,'gathering');assert.equal(gathering.venue,'cafe');let progress;
 const people=Object.fromEntries(['edda','mana','luna'].map(id=>[id,{area:'cafe',point:events.festivalPoint(id,'cafe'),walking:false}]));
 for(let i=0;i<239;i++){const r=events.advanceFestivalSession(progress,gathering,people,500,{date:day,time:'18:10'},true);progress=r.state;assert.equal(r.completed,false);}
 assert.equal(events.advanceFestivalSession(progress,gathering,people,500,{date:day,time:'18:10'},true).completed,true);
 assert.equal(events.advanceFestivalSession(progress,gathering,{},500,{date:day,time:'18:10'},true).completed,false);
});
test('stories coexist, choose the nearer date, and postponed preparations avoid other stories',()=>{
 const winter=events.createSharedTownEvent('winter-lantern','2026-12-21',new Date(at)),harvest=events.createSharedTownEvent('autumn-harvest','2026-12-20',new Date(at));assert.equal(events.nextSharedEvent([winter,harvest],day).id,harvest.id);
 const moved=events.advanceSharedTownEvents([winter,harvest],{date:'2026-12-20',time:'18:00'},false);assert.equal(moved[1].date,'2026-12-22');assert.equal(moved[1].postponements,2);assert.equal(moved[0],winter);
 assert.equal(events.defaultSharedEventDate('autumn-harvest',new Date(at),'Asia/Singapore'),'2027-11-15');
 assert.match(events.festivalTaskPrompt(planned(),events.autumnHarvestSupper.tasks[0]),/Autumn Harvest Supper/);assert.doesNotMatch(events.festivalTaskPrompt(planned(),events.autumnHarvestSupper.tasks[0]),/Winter Lantern/);
});
function runtime(count=4,funds=120){
 let clock=Date.parse(at),cursor=0,run,tick,api,calls=0;const slots=[],effects=[],done=[],saved=[];let people={bram:{area:'cafe',point:kitchen.cafeKitchenCounter,walking:false}};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const room={current:{sharedTownEvents:[planned()],garden:pantry(count),economy:economy.validateTownEconomy(undefined)}};room.current.economy.balances.festival=funds;
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],next=>{slots[i]=typeof next==='function'?next(slots[i]):next;}];},useEffect:fn=>{const i=cursor++;if(!(i in slots)){slots[i]=true;effects.push(fn);}}};
 const state={enabled:true,ready:true,busy:false,shelter:false,presence:()=>people,free:()=>true,decide:async()=>{calls++;return '{"accepted":true,"text":"I will prepare the supper."}';},done:(...args)=>done.push(args),notify(){}};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_lease,fn)=>run=fn},'../core/companionRoom':{saveRoom:r=>saved.push(JSON.parse(JSON.stringify(r)))}},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const hook=local('src/components/useSharedTownEvents.ts').useSharedTownEvents,lease={current:undefined};
 const render=()=>{cursor=0;api=hook(room,'Asia/Singapore',()=>state,lease);};render();effects.splice(0).forEach(fn=>fn());render();
 return {room,state,done,saved,get calls(){return calls;},get api(){return api;},run:async()=>{await run(new AbortController().signal);render();},step:n=>{for(let i=0;i<n;i++){clock+=500;tick();render();}},jump:at=>{clock=Date.parse(at);tick();render();},gather:()=>{clock=Date.parse(day+'T10:10:00Z');const e=room.current.sharedTownEvents.find(e=>e.definition==='autumn-harvest');people=Object.fromEntries(['edda','mana','luna'].map(id=>[id,{area:'square',point:events.festivalPoint(id,'square'),walking:false}]));tick();render();},render};
}
test('live supper preparation saves food and payment atomically after observed cooking, then records real attendance',async()=>{
 const t=runtime();assert.equal(t.api.cookingSupper,true);await t.run();assert.equal(t.calls,1);assert.equal(t.room.current.economy.balances.festival,108);t.step(79);assert.equal(t.room.current.garden.kitchen,undefined);t.step(1);const event=t.room.current.sharedTownEvents.find(e=>e.definition==='autumn-harvest');assert.equal(event.supper.sources.length,4);assert.equal(t.room.current.garden.kitchen.used.length,4);assert.equal(events.validateSharedTownEvents([event]).length,1);assert.equal(t.done.length,1);assert.match(t.done[0][2],/grown by luna/);
 await t.run();assert.equal(t.room.current.economy.receipts.length,1);t.gather();t.step(239);assert.equal(t.done.length,1,'the jump to gathering grants no attendance time');t.step(1);assert.equal(t.done.length,2);assert.match(t.done[1][1],/Autumn Harvest Supper/);assert.doesNotMatch(t.done[1][2],/lanterns/);assert.equal(JSON.stringify(t.done[1][3]),'["mana","luna","edda"]');
});
test('missing produce and insufficient funds wait without consuming baskets or fabricating cooking',async()=>{
 const missing=runtime(3);await missing.run();assert.equal(missing.calls,0);assert.equal(missing.room.current.economy.receipts.length,0);assert.equal(missing.room.current.garden.kitchen,undefined);
 const poor=runtime(4,0);await poor.run();poor.step(100);assert.equal(poor.room.current.garden.kitchen,undefined);assert.equal(poor.done.length,0);poor.room.current.economy.balances.festival=12;await poor.run();poor.step(80);assert.equal(poor.room.current.economy.balances.festival,0);assert.equal(poor.room.current.garden.kitchen.used.length,4);assert.equal(poor.calls,1,'fresh funding reuses the accepted task');
});
test('postponing an unfinished cook resets its visible work and reuses paid supplies on the next day',async()=>{
 const t=runtime();await t.run();t.step(60);t.jump('2026-11-30T10:00:00Z');assert.equal(t.room.current.garden.kitchen,undefined);assert.equal(t.room.current.sharedTownEvents.find(e=>e.definition==='autumn-harvest').date,'2026-12-01');
 t.jump('2026-12-01T08:00:00Z');await t.run();await t.run();t.step(20);assert.equal(t.room.current.garden.kitchen,undefined,'yesterday’s partial cooking cannot finish today’s task');t.step(60);assert.equal(t.room.current.garden.kitchen.used.length,4);assert.equal(t.room.current.economy.receipts.length,1);
 const restored=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify(t.room.current)));assert.equal(restored.sharedTownEvents.find(e=>e.definition==='autumn-harvest').supper.sources.length,4);assert.equal(kitchen.availableCafeIngredients(restored.garden,'2026-12-01T08:01:00Z').length,0);
});

test('suspending near the end of cooking preserves ingredients and paid supplies but requires fresh observed work',async()=>{
 const t=runtime();await t.run();t.step(79);assert.equal(t.room.current.garden.kitchen,undefined);t.jump('2026-11-30T08:02:00Z');assert.equal(t.room.current.garden.kitchen,undefined);assert.equal(t.done.length,0);const balance=t.room.current.economy.balances.festival;await t.run();t.step(79);assert.equal(t.room.current.garden.kitchen,undefined);t.step(1);assert.equal(t.room.current.garden.kitchen.used.length,4);assert.equal(t.room.current.economy.balances.festival,balance);assert.equal(t.room.current.economy.receipts.length,1);
});
