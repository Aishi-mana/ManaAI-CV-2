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







const values=new Map(),storage={readStored:key=>values.get(key)??null,writeStored:(key,value)=>values.set(key,value)},load=loader({'./persistence':storage}),roomApi=load('src/core/companionRoom.ts'),ret=load('src/core/manaverseReturn.ts'),economy=load('src/core/townEconomy.ts'),home=load('src/core/homeImprovements.ts');
const zone='Asia/Singapore',from='2026-11-23T14:00:00.000Z',now=new Date('2026-11-24T00:00:00Z');

test('return recovery postpones an unfinished festival around another reserved evening',()=>{
 const events=load('src/core/sharedTownEvents.ts'),created=new Date('2026-12-01T00:00:00Z');
 const first=events.createSharedTownEvent('winter-lantern','2026-12-21',created),second={...first,id:'other-evening',date:'2026-12-22'};
 const result=ret.prepareManaverseReturn({energy:100,sharedTownEvents:[first,second]},{checkpoint:{at:'2026-12-21T09:55:00Z',timeZone:zone}},zone,new Date('2026-12-21T10:05:00Z'));
 assert.equal(result.reconciled,true);assert.equal(result.room.sharedTownEvents[0].date,'2026-12-23');
 assert.equal(result.room.sharedTownEvents[1].date,'2026-12-22');
 assert.equal(result.room.sharedTownEvents.some(e=>e.status==='completed'),false);
 const again=ret.prepareManaverseReturn(result.room,result.state,zone,new Date('2026-12-21T10:06:00Z'));
 assert.equal(again.reconciled,false);assert.equal(again.room.sharedTownEvents[0].date,'2026-12-23');
});
function completedLesson(){return {id:'real-reading-lesson',subject:'reading',teacher:'lyra',learner:'mana',area:'library',tip:'pause',attemptedAt:'2026-11-23T05:00:00Z',agreedAt:'2026-11-23T05:00:10Z',offer:'Would you like to pause after each passage?',reply:'Yes, please.',startedAt:'2026-11-23T05:01:00Z',completedAt:'2026-11-23T05:01:45Z',result:'completed'};}
function savedTown(){
 const goal={id:'a-real-lamp',owner:'mana',item:'lamp',spot:'left',reason:'A warm place to read.',createdAt:'2026-11-22T10:00:00Z'},paid=economy.purchaseHomeImprovement({economy:economy.validateTownEconomy(undefined)},goal,'2026-11-23T05:30:00Z');
 return roomApi.validateRoom({energy:20,economy:paid.economy,homeImprovements:{checked:{},goals:[{...paid.goal,installedAt:'2026-11-23T05:31:00Z'}]},residentLessons:{lessons:[completedLesson()],practice:[{id:'actual-reading',lessonId:'real-reading-lesson',learner:'mana',subject:'reading',at:'2026-11-23T06:00:00Z',area:'living',pose:'read'}]},sharedMemories:[{id:'real-friendship',owner:'mana',with:'lyra',at:'2026-11-23T05:01:45Z',activity:'Learning from a friend',fact:'Lyra and I practiced reading together.'}]});
}
test('the returned recovery state is idempotent without callers manually replacing its checkpoint',()=>{
 const first=ret.prepareManaverseReturn(savedTown(),{checkpoint:{at:from,timeZone:zone}},zone,now);assert.equal(first.room.energy,55);assert.equal(first.state.checkpoint.at,now.toISOString());
 const again=ret.prepareManaverseReturn(first.room,first.state,zone,new Date(now.getTime()+60000));assert.equal(again.reconciled,false);assert.equal(again.room.energy,55);
});
test('a partial checkpoint write cannot duplicate rest after the recovered room is actually saved and reloaded',()=>{
 values.clear();const stale={checkpoint:{at:from,timeZone:zone}},first=ret.prepareManaverseReturn(savedTown(),stale,zone,now);roomApi.saveRoom(first.room);const restored=roomApi.loadRoom();assert.equal(restored.manaverseRecoveredThrough,now.toISOString());
 const again=ret.prepareManaverseReturn(restored,stale,zone,new Date(now.getTime()+60000));assert.equal(again.reconciled,false);assert.equal(again.room.energy,55);
 const later=ret.prepareManaverseReturn(restored,stale,zone,new Date('2026-11-24T06:00:00Z'));assert.equal(later.room.energy,55,'already credited night is not credited through an old checkpoint');
});
test('real saves retain paid home changes, friendship memories and learned tips through recovery and repeat reloads',()=>{
 values.clear();const original=savedTown(),result=ret.prepareManaverseReturn(original,{checkpoint:{at:from,timeZone:zone}},zone,now);roomApi.saveRoom(result.room);
 for(let n=0;n<3;n++){const restored=roomApi.loadRoom();for(const key of ['economy','homeImprovements','residentLessons','sharedMemories'])assert.equal(JSON.stringify(restored[key]),JSON.stringify(original[key]),key);roomApi.saveRoom(restored);}
 const restored=roomApi.loadRoom(),goal=restored.homeImprovements.goals[0],before=restored.economy.balances.mana;assert.ok(goal.installedAt);assert.equal(restored.residentLessons.practice.length,1);assert.equal(restored.sharedMemories.length,1);
 const retry=economy.purchaseHomeImprovement(restored,{...goal,installedAt:undefined});assert.equal(retry.economy.balances.mana,before);assert.equal(retry.economy.receipts.filter(r=>r.id===home.homePurchaseKey(goal)).length,1);
});
test('unfinished visits and lessons release ownership on reload while completed shared time remains recorded',()=>{
 const completed=completedLesson(),visit={id:'visit-shared-before-close',host:'lyra',guest:'mana',home:'library',activity:'read',createdAt:'2026-11-23T05:00:00Z',deadline:'2026-11-23T05:20:00Z',invitation:'May I read with you?',reply:'Yes, come over.',status:'returning',sharedAt:'2026-11-23T05:03:00Z'};
 values.clear();roomApi.saveRoom({...savedTown(),homeVisits:[visit],residentLessons:{lessons:[completed,{...completed,id:'unfinished',result:'accepted',completedAt:undefined,startedAt:undefined}],practice:[]}});
 const room={current:roomApi.loadRoom()},effects=[],react={useRef:current=>({current}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:fn=>effects.push(fn)};
 const local=loader({react,'./persistence':storage,'../core/companionRoom':roomApi,'./useSceneTask':{useSceneTask(){}}},{document:{visibilityState:'visible',addEventListener(){},removeEventListener(){}},performance:{now:()=>0},window:{setInterval:()=>1,clearInterval(){}}});
 const noRuntime=()=>{throw Error('Reload must not invent a live activity or model decision');};
 const visits=local('src/components/useHomeVisits.ts').useHomeVisits(room,zone,{current:undefined},noRuntime),lessons=local('src/components/useResidentTeaching.ts').useResidentTeaching(room,zone,{current:undefined},noRuntime);effects.forEach(fn=>fn());
 assert.equal(visits.journey,undefined);assert.equal(lessons.session,undefined);assert.equal(room.current.homeVisits[0].status,'cancelled');assert.equal(room.current.homeVisits[0].sharedAt,visit.sharedAt);assert.equal(room.current.homeVisits[0].returnedAt,undefined);assert.equal(room.current.residentLessons.lessons.find(l=>l.id==='unfinished').result,'interrupted');assert.equal(room.current.residentLessons.lessons.find(l=>l.id===completed.id).result,'completed');
 const reloaded=roomApi.loadRoom();assert.equal(reloaded.sharedMemories.length,1);assert.equal(reloaded.residentLessons.lessons.filter(l=>l.result==='completed').length,1);
});
test('future or malformed recovery marks cannot suppress legitimate recovery',()=>{
 const room=savedTown();assert.equal(roomApi.validateRoom({...room,manaverseRecoveredThrough:'bad'}).manaverseRecoveredThrough,undefined);assert.equal(ret.prepareManaverseReturn({...room,manaverseRecoveredThrough:'2099-01-01T00:00:00Z'},{checkpoint:{at:from,timeZone:zone}},zone,now).room.energy,55);
});

test('missing town clocks start at detection time without replaying plant history, while saved clocks survive',()=>{
 const detected=Date.now(),oldWatering='2020-01-01T00:00:00.000Z';
 const migrated=roomApi.validateRoom({wateredAt:oldWatering});
 assert.ok(Date.parse(migrated.townSimulationAt)>=detected);
 assert.ok(Date.parse(migrated.townSimulationAt)<=Date.now());
 assert.equal(migrated.townNeedsAt,migrated.townSimulationAt);
 const saved='2026-11-23T04:00:00.000Z',needs='2026-11-23T04:30:00.000Z';
 const restored=roomApi.validateRoom({...migrated,townSimulationAt:saved,townNeedsAt:needs});
 assert.equal(restored.townSimulationAt,saved);assert.equal(restored.townNeedsAt,needs);
 const explicit=roomApi.validateRoom({wateredAt:oldWatering},undefined,saved);
 assert.equal(explicit.townSimulationAt,saved);
 const sentinel=roomApi.validateRoom({townSimulationAt:'1970-01-01T00:00:00.000Z',townNeedsAt:'1970-01-01T00:00:00.000Z'},undefined,saved);
 assert.equal(sentinel.townSimulationAt,saved);assert.equal(sentinel.townNeedsAt,saved);
});
