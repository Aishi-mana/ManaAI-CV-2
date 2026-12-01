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

const load=loader(),friends=load('src/core/friendshipHabits.ts'),at=Date.parse('2026-12-01T00:00:00Z');
test('weak friendship indexes preserve pair identity, clock boundaries, forgetting and appended records',()=>{
 const memory=(id,time,owner='mana',withId='luna')=>({id,owner,with:withId,at:new Date(time).toISOString(),activity:'Reading',fact:id});
 const history=[memory('old',at),memory('future',at+1000),memory('someone-else',at,'lyra','atlas')];
 assert.equal(friends.sharedFriendMoments(history,'mana','luna',at).length,1);
 assert.equal(friends.sharedFriendMoments(history,'luna','mana',at+500).length,1);
 assert.equal(friends.sharedFriendMoments(history,'mana','luna',at+1000).length,2);
 assert.equal(friends.sharedFriendMoments(history,'mana','luna',at-1).length,0,'clock rollback never exposes future memories');
 const forgotten=history.filter(m=>m.id!=='old');assert.equal(friends.sharedFriendMoments(forgotten,'mana','luna',at).length,0);
 history.push(memory('appended',at));assert.equal(friends.sharedFriendMoments(history,'mana','luna',at).length,2);
});

test('clock formatter reuse is bounded and retains timezone-correct day boundaries',()=>{
 let constructed=0;class Formatter extends Intl.DateTimeFormat{constructor(...args){super(...args);constructed++;}}
 const clock=loader({}, {Intl:{DateTimeFormat:Formatter}})('src/core/clock.ts');
 for(let i=0;i<500;i++)clock.journalClock(new Date(at),'Asia/Singapore');assert.equal(constructed,1);
 for(const zone of ['UTC','America/New_York','Europe/London','Asia/Tokyo','Asia/Seoul','Europe/Paris','Australia/Sydney','Pacific/Auckland'])clock.journalClock(new Date(at),zone);
 clock.journalClock(new Date(at),'Asia/Singapore');assert.equal(constructed,10,'oldest formatter evicted at eight zones');
 assert.equal(clock.journalClock(new Date('2026-12-01T16:30:00Z'),'Asia/Singapore').date,'2026-12-02');
});

test('large saves retain recall timestamps without reviving forgotten memories or losing payment proofs',()=>{
 const saved=new Map(),api=loader({'./persistence':{readStored:key=>saved.get(key)??null,writeStored:(key,value)=>saved.set(key,value)}})('src/core/companionRoom.ts');
 const memories=Array.from({length:5000},(_,i)=>({id:'stress-'+i,owner:'mana',with:'luna',at:new Date(at-100000).toISOString(),activity:'Reading',fact:'Read together.',lastRecallOfferedAt:new Date(at-1000).toISOString()}));
 api.saveRoom({sharedMemories:memories,economy:{version:1,balances:{mana:100},receipts:[],processed:['real-payment']}});
 api.saveRoom({sharedMemories:memories.slice(1).map(m=>({...m,lastRecallOfferedAt:undefined})),economy:{version:1,balances:{mana:100},receipts:[],processed:['real-payment']}});
 const room=api.loadRoom();assert.equal(room.sharedMemories.length,4999);assert.equal(room.sharedMemories[0].lastRecallOfferedAt,new Date(at-1000).toISOString());assert.ok(room.economy.processed.includes('real-payment'));assert.ok(!room.sharedMemories.some(m=>m.id==='stress-0'));
});

test('repeated scene/phone mounts and busy walking release owned resources and pause when hidden',async()=>{
 const audit=require('../scripts/manaverse-performance-audit.cjs'),lifecycle=await audit.lifecycleStress(100),busy=audit.busySession(4000);
 assert.ok(Object.values(lifecycle.remaining).every(n=>n===0));assert.equal(lifecycle.sharedRequestReleased,true);assert.equal(lifecycle.completedPhoneReplies,120);assert.equal(lifecycle.abortedBackgroundRequests,120);
 assert.equal(busy.hiddenDidNotAdvance,true);assert.equal(busy.remainingIntervals,0);
});

test('a hanging ambient AI voice times out and releases its exclusive slot without waiting for the provider',async()=>{
 const {environment}=require('../scripts/manaverse-performance-audit.cjs'),env=environment(),voice=env.load('src/components/SceneVoice.ts').useSceneLine;
 voice('Hanging request.','luna',true);let cleanups=env.effects.map(fn=>fn()).filter(fn=>typeof fn==='function');assert.equal(env.timers.size,1);
 [...env.timers.values()][0].fn();await new Promise(resolve=>setImmediate(resolve));cleanups.forEach(fn=>fn());env.reset();let called=0;env.setVoice({ready:true,speak:async()=>{called++;return 'A fresh line.';}});
 voice('Next request.','mana',true);cleanups=env.effects.map(fn=>fn()).filter(fn=>typeof fn==='function');await new Promise(resolve=>setImmediate(resolve));assert.equal(called,1);cleanups.forEach(fn=>fn());await new Promise(resolve=>setImmediate(resolve));assert.ok(Object.values(env.resources()).every(n=>n===0));
});
