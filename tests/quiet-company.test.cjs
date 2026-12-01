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




const load=loader(),core=load('src/core/quietCompany.ts'),base=Date.parse('2026-11-29T09:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
function memories(){return [7,8].map(day=>({id:`real-park-${day}:luna:lyra`,owner:'luna',with:'lyra',at:iso(base-day*86400000),activity:'Park sketching',fact:'We spent a little time together by the park.'}));}
function presence(area='park'){return {luna:{area,point:{x:30,y:65},walking:false},lyra:{area,point:{x:40,y:68},walking:false}};}

test('a saved decline in another activity prevents silent company while other friends remain free',async()=>{
 const h=runtime();h.room.current=load('src/core/residentBoundaries.ts').withResidentBoundary(h.room.current,'luna','lyra','different-activity',base);
 await h.run();assert.equal(h.calls.length,0);assert.equal(h.session,undefined);
 h.jump(86400000);await h.run();assert.equal(h.calls.length,2);assert.ok(h.session,'the pair can make a fresh choice after the pause');
});
function choices(p=presence(),m=memories(),mode=()=>undefined,area='park'){return core.quietChoices(m,[],p,()=>true,mode,area,zone,[],new Date(base));}
test('quiet company requires nearby free familiar friends, a safe separate spot and both routes',()=>{
 const c=choices()[0];assert.ok(c);assert.ok(Math.hypot(c.target.x-c.host.x,c.target.y-c.host.y)>=8);assert.equal(choices(presence(),memories().slice(0,1)).length,0);assert.equal(choices(presence(),memories(),()=> 'rest').length,0);assert.equal(choices(presence(),memories(),()=> 'project').length,0);assert.ok(choices(presence(),memories(),()=> 'quiet').length);
 const walking=presence();walking.lyra.walking=true;assert.equal(choices(walking).length,0);const far=presence();far.lyra.point={x:80,y:40};assert.equal(choices(far).length,0);assert.equal(choices(presence(),memories(),()=>undefined,'office').length,0);
 const record={id:'attempt',first:c.first,second:c.second,area:c.area,attemptedAt:iso(base),result:'space'};assert.equal(core.quietChoices(memories(),[record],presence(),()=>true,()=>undefined,'park',zone,[],new Date(base+3600000)).length,0);assert.equal(core.readQuietChoice('{"choice":"welcome"}'),undefined);assert.equal(core.readQuietChoice('{"choice":"join"}',true),undefined);
});
test('company counts only after arrival and thirty real seconds together, followed by a real return walk',()=>{
 const c=choices()[0];let s=core.startQuietSession('live-quiet',c,base),finished=0,approached=false;for(let i=0;i<1000&&s;i++){const r=core.stepQuietSession(s,150);if(s.phase==='walking'&&r.session?.phase==='together')approached=true;if(r.finished){finished++;assert.ok(approached);assert.equal(r.session.phase,'returning');assert.equal(r.session.completed,true);}s=r.session;}
 assert.equal(finished,1);assert.equal(s,undefined);assert.ok(!core.quietCompanyFact(c).includes('finished a book'));assert.match(core.quietCompanyFact(c),/quiet pause/);
 let aborted=core.startQuietSession('aborted',c,base);aborted=core.stepQuietSession(aborted,150).session;aborted=core.returnQuietSession(aborted);for(let i=0;i<300&&aborted;i++){const r=core.stepQuietSession(aborted,150);assert.ok(!r.finished);aborted=r.session;}assert.equal(aborted,undefined);
});
function runtime(decide){
 let clock=base,cursor=0,task,api;const slots=[],effects=[],intervals=[],listeners=new Map(),calls=[],done=[];class Clock extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(t,fn)=>listeners.set(t,fn),removeEventListener:t=>listeners.delete(t)};
 const room={current:{sharedMemories:memories(),quietCompany:[]}},people=presence();const options={enabled:true,ready:true,busy:false,sheltering:false,area:'park',events:[],presence:()=>people,free:()=>true,mode:()=>undefined,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide?decide(id,prompt,signal,calls.length):JSON.stringify({choice:prompt.includes('Choose welcome or space')?'welcome':'join'});},done:(...a)=>done.push(a)};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const math=Object.create(Math);math.random=()=>0;
 const hook=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>task=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,Math:math,document:doc,performance:{now:()=>clock-base},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){}}})('src/components/useQuietCompany.ts').useQuietCompany;
 const lease={current:undefined},render=()=>{cursor=0;api=hook(room,zone,lease,()=>options);effects.splice(0).forEach(fn=>fn());};render();
 return {room,people,options,doc,calls,done,render,get session(){return api.session;},run:async()=>{await task(new AbortController().signal);render();},step:ms=>{for(let n=0;n<ms;n+=150){clock+=150;intervals.forEach(fn=>fn());render();}},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},jump:ms=>{clock+=ms;intervals.forEach(fn=>fn());render();}};
}
test('separate immediate AI choices lead to silent real companionship, not a dated plan or project progress',async()=>{
 const h=runtime();await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'luna,lyra');assert.ok(h.session);assert.equal(h.done.length,0);h.step(15000);assert.equal(h.done.length,0);h.step(60000);assert.equal(h.done.length,1);assert.equal(h.session,undefined);assert.equal(h.room.current.quietCompany[0].result,'completed');assert.equal(h.room.current.characterGatherings,undefined);assert.equal(h.room.current.personalGoals,undefined);assert.ok(!h.calls.some(c=>c.prompt.includes('"text"')));await h.run();assert.equal(h.calls.length,2);
 const saved=load('src/core/companionRoom.ts').validateRoom(h.room.current);assert.equal(saved.quietCompany[0].result,'completed');
});

test('quiet company follows the residents’ park or library, not the watched home, even when maps change during replies',async()=>{
 const h=runtime(async(_id,prompt)=>{h.options.area=h.options.area==='mira-home'?'office':'mira-home';return JSON.stringify({choice:prompt.includes('Choose welcome or space')?'welcome':'join'});});h.options.area='mira-home';await h.run();assert.ok(h.session);h.step(1000);h.options.area='library';h.step(75000);assert.equal(h.done.length,1);assert.equal(h.session,undefined);assert.equal(h.room.current.quietCompany[0].area,'park');
});
test('alone and space choices stay private, persist cooldowns and never become shared memories',async()=>{
 const alone=runtime(async()=>'{"choice":"alone"}');await alone.run();assert.equal(alone.calls.length,1);assert.equal(alone.session,undefined);assert.equal(alone.room.current.quietCompany[0].result,'alone');assert.equal(alone.done.length,0);
 const space=runtime(async(_id,_p,_s,n)=>JSON.stringify({choice:n===1?'join':'space'}));await space.run();assert.equal(space.calls.length,2);assert.equal(space.session,undefined);assert.equal(space.room.current.quietCompany[0].result,'space');space.step(60000);assert.equal(space.done.length,0);await space.run();assert.equal(space.calls.length,2);
});
test('work, weather, rest, overlays, hiding and long gaps abort without offline or invented company',async()=>{
 for(const interrupt of [h=>h.options.busy=true,h=>h.options.sheltering=true,h=>h.options.mode=()=> 'rest',h=>h.doc.modal=true,h=>h.hide(),h=>h.jump(60000)]){const h=runtime();await h.run();h.step(3000);interrupt(h);h.step(90000);assert.equal(h.done.length,0);assert.ok(!h.room.current.quietCompany[0].completedAt);}
});
test('failed models, changing positions and forgotten source moments do not move anyone',async()=>{
 const failed=runtime(async()=>{throw new Error('offline');});await failed.run();assert.equal(failed.session,undefined);assert.equal(failed.done.length,0);
 for(const change of [h=>h.people.lyra.walking=true,h=>h.room.current.sharedMemories=[],h=>h.people.lyra.area='office']){const h=runtime(async(_id,_p,_s,n)=>{if(n===1)return '{"choice":"join"}';change(h);return '{"choice":"welcome"}';});await h.run();assert.equal(h.session,undefined);assert.equal(h.done.length,0);}
});

test('library company uses real reachable space and no unsupported Luna reading sprite',()=>{
 const c=choices(presence('library'),memories(),()=> 'quiet','library')[0];assert.ok(c);let session=core.startQuietSession('library-quiet',c,base);for(let i=0;i<200&&session.phase!=='together';i++)session=core.stepQuietSession(session,150).session;assert.equal(session.phase,'together');session=core.stepQuietSession(session,150).session;assert.equal(session.actors.luna.pose,'idle');assert.equal(session.actors.lyra.pose,'read');assert.match(core.quietCompanyFact(c),/library’s books/);
});
test('pausing a library visitor retains the actual position and resumes from there, not from the door',()=>{
 let cursor=0,api,id=0;const slots=[],effects=[],frames=new Map(),entry={x:13,y:68};let target={x:19,y:68},paused=false;
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};
 const hook=loader({react},{window:{matchMedia:()=>({matches:true})},performance:{now:()=>0},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:i=>frames.delete(i)})('src/components/useEntranceWalk.ts').useEntranceWalk;
 const render=()=>{cursor=0;api=hook('library',true,entry,target,paused);effects.splice(0).forEach(fn=>fn());};const advance=()=>{for(let i=0;i<100&&frames.size;i++){const [key,fn]=frames.entries().next().value;frames.delete(key);fn(1000);render();}};render();advance();assert.equal(api.point.x,19);const previous={...api.point};paused=true;render();target={x:27,y:72};render();assert.equal(api.point.x,previous.x);assert.equal(api.point.y,previous.y);assert.equal(frames.size,0);paused=false;render();assert.equal(api.point.x,previous.x);advance();assert.equal(api.point.x,27);assert.equal(api.point.y,72);
});
