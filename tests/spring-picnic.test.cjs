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
const load=loader(),events=load('src/core/sharedTownEvents.ts'),food=load('src/core/harvestSupper.ts'),garden=load('src/core/communityGarden.ts'),kitchen=load('src/core/cafeKitchen.ts'),park=load('src/core/manaversePark.ts'),nav=load('src/core/manaverseNavigation.ts'),characters=load('src/core/townCharacters.ts');
const day='2027-04-12',at=day+'T08:00:00Z';
function pantry(crop='strawberry'){return garden.validateCommunityGarden({deliveries:Array.from({length:4},(_,i)=>({id:'picnic-crop-'+i,crop,owner:'aishi',grower:'luna',at:'2027-04-11T01:00:00Z',to:'bram',deliveredAt:'2027-04-11T02:00:00Z',area:'cafe'}))});}
function planned(){const event=events.createSharedTownEvent('spring-picnic',day,new Date('2027-04-05T00:00:00Z'));return {...event,invitation:'Join our blossom picnic?',invitedAt:'2027-04-05T00:00:00Z',tasks:event.tasks.map(t=>t.id==='picnic-pack'?{...t,acceptedAt:at}:{...t,acceptedAt:'2027-04-06T00:00:00Z',completedAt:'2027-04-07T00:00:00Z'})};}
function prepared(){const result=food.prepareHarvestSupper(pantry(),at,'strawberry');return events.completeEventTask(planned(),'picnic-pack','bram',{area:'cafe',point:kitchen.cafeKitchenCounter,walking:false},new Date(at),result.supper);}
test('spring has funded preparations and actual strawberry food without changing the autumn recipe',()=>{
 assert.equal(events.springBlossomPicnic.tasks.reduce((n,t)=>n+(t.cost??0),0),20);assert.equal(food.prepareHarvestSupper(pantry('carrot'),at,'strawberry'),undefined);assert.ok(food.prepareHarvestSupper(pantry('carrot'),at));
 const packed=food.prepareHarvestSupper(pantry(),at,'strawberry');assert.match(food.harvestSupperMenu(packed.supper),/strawberry compote/);assert.equal(kitchen.availableCafeIngredients(packed.garden,at).length,0);assert.equal(food.prepareHarvestSupper(packed.garden,at,'strawberry'),undefined);
 const event=prepared();assert.ok(event.supper);assert.equal(events.validateSharedTownEvents([event]).length,1);assert.equal(events.validateSharedTownEvents([{...event,supper:undefined}]).length,0);assert.equal(events.defaultSharedEventDate('spring-picnic',new Date('2026-11-30T00:00:00Z'),'Asia/Singapore'),day);
});
test('every picnic spot is distinct, on a reachable park floor, and usable by the common walker',()=>{
 const all=[...characters.townCharacterIds,'aishi'],points=all.map(id=>events.festivalPoint(id,'park'));assert.equal(new Set(points.map(p=>JSON.stringify(p))).size,all.length);
 for(const [i,point] of points.entries()){assert.ok(park.isParkFloor(point),all[i]);assert.ok(nav.manaverseWalkRoute('park',park.parkStreetThreshold,point).length,all[i]);assert.ok(Math.hypot(point.x-50,point.y-93)>4,all[i]+' leaves the entry clear');}
 const workforce=load('src/core/workforce.ts'),event=events.advanceSharedTownEvent(prepared(),{date:day,time:'18:00'},false),assignments=events.eventAssignments(event,undefined);
 for(const id of characters.townCharacterIds){let actor={id,area:'park',point:park.parkStreetThreshold,facing:1,walking:false,pose:'idle',status:'Arriving',elapsed:0,hold:0,session:0};let n=0;
  while((actor.walking||Math.hypot(actor.point.x-assignments[id].point.x,actor.point.y-assignments[id].point.y)>.1)&&n++<3000)actor=workforce.stepStaff(actor,assignments[id],150).actor;
  assert.ok(n<3000,id+' walks to the picnic spot');assert.equal(actor.blocked,false);
 }
});
test('rain moves the picnic to the café and old park positions never count as indoor attendance',()=>{
 const event=events.advanceSharedTownEvent(prepared(),{date:day,time:'18:00'},false);assert.equal(event.venue,'park');const people=Object.fromEntries(['edda','mana','luna'].map(id=>[id,{area:'park',point:events.festivalPoint(id,'park'),walking:false}]));assert.equal(events.eventAttendees(event,people).length,3);
 const indoor=events.advanceSharedTownEvent(event,{date:day,time:'18:10'},true);assert.equal(indoor.venue,'cafe');assert.equal(events.eventAttendees(indoor,people).length,0);assert.equal(events.advanceSharedTownEvent(indoor,{date:day,time:'18:11'},false).venue,'cafe');assert.equal(events.validateSharedTownEvents([indoor]).length,1);
 let progress,result;for(let i=0;i<240;i++){result=events.advanceFestivalSession(progress,event,people,500,{date:day,time:'18:10'},true);progress=result.state;if(i<239)assert.equal(result.completed,false);}assert.equal(result.completed,true);assert.equal(JSON.stringify(result.attendees),'["mana","luna","edda"]');
});
test('original residents walk to the assigned picnic stop and shelter by walking out, without jumping to a bench',()=>{
 for(const id of ['luna','lyra']){
  let resting=false,walked,left=0;const target=events.festivalPoint(id,'park'),walker={stop:park.PARK_ENTRY,moving:false,walker:{point:park.parkStreetThreshold,walking:false},walk:stop=>walked=stop,leave:()=>left++};
  const react={useState:()=>[resting,v=>resting=v],useRef:v=>({current:v}),useEffect:fn=>fn()};
  const hook=loader({react,'./useParkWalk':{useParkWalk:()=>walker},'../core/companionRoom':{roomSleepNight:()=>false}},{window:{setTimeout:()=>assert.fail('A picnic guest should hold their spot')},clearTimeout(){}})('src/components/useParkResident.ts').useParkResident;
  const render=rain=>hook(id,true,'Asia/Singapore',()=>{},true,false,undefined,rain,undefined,{point:target,pose:id==='luna'?'sketch':'read'});
  assert.equal(render(false).bench,undefined);assert.equal(walked,park.nearestParkStop(target));walker.moving=true;walker.walker.walking=true;assert.equal(render(false).bench,undefined);walker.stop=walked;walker.moving=false;walker.walker={point:target,walking:false};render(false);const arrived=render(false);assert.equal(JSON.stringify(arrived.bench.point),JSON.stringify(target));assert.equal(arrived.bench.pose,id==='luna'?'sketch':'read');render(true);assert.ok(left>0);
 }
});
test('live picnic packing waits for funds and saves food usage, provenance and preparation together',async()=>{
 let clock=Date.parse(at),cursor=0,run,tick;const slots=[],effects=[],done=[],economy=load('src/core/townEconomy.ts');
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const room={current:{sharedTownEvents:[planned()],garden:pantry(),economy:economy.validateTownEconomy(undefined)}};room.current.economy.balances.festival=0;
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],v=>slots[i]=v];},useEffect:fn=>{const i=cursor++;if(!(i in slots)){slots[i]=true;effects.push(fn);}}};
 const state={enabled:true,ready:true,busy:false,shelter:false,presence:()=>({bram:{area:'cafe',point:kitchen.cafeKitchenCounter,walking:false}}),free:()=>true,decide:async()=>assert.fail('The assigned task was already agreed'),done:(...args)=>done.push(args),notify(){}};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});const hook=local('src/components/useSharedTownEvents.ts').useSharedTownEvents,lease={current:undefined};let api;
 const render=()=>{cursor=0;api=hook(room,'Asia/Singapore',()=>state,lease);};render();effects.splice(0).forEach(fn=>fn());render();assert.equal(api.cookingSupper,true);
 await run(new AbortController().signal);render();assert.equal(room.current.garden.kitchen,undefined);assert.equal(room.current.economy.receipts.length,0);
 room.current.economy.balances.festival=8;await run(new AbortController().signal);render();assert.equal(room.current.economy.balances.festival,0);
 for(let i=0;i<79;i++){clock+=500;tick();render();}assert.equal(room.current.garden.kitchen,undefined);clock+=500;tick();render();
 const event=room.current.sharedTownEvents.find(e=>e.definition==='spring-picnic');assert.equal(event.supper.sources.length,4);assert.equal(event.supper.sources[0].grower,'luna');assert.equal(room.current.garden.kitchen.used.length,4);assert.equal(done.length,1);assert.match(done[0][2],/strawberry/);assert.equal(room.current.economy.receipts.length,1);
 const restored=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify(room.current)));assert.equal(restored.sharedTownEvents.find(e=>e.definition==='spring-picnic').supper.sources.length,4);assert.equal(kitchen.availableCafeIngredients(restored.garden,new Date(clock).toISOString()).length,0);
});
