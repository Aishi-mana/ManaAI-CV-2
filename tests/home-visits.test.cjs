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
const load=loader(),h=load('src/core/homeVisits.ts'),w=load('src/core/workforce.ts'),nav=load('src/core/manaverseNavigation.ts'),doors=load('src/core/manaversePassage.ts'),town=load('src/core/townCharacters.ts');
const now=new Date('2026-11-28T06:00:00Z'),zone='Asia/Singapore';
const visit=(host='luna',guest='orion',activity='quiet')=>({id:`visit-${host}-${guest}`,host,guest,home:h.publicHome(host),activity,createdAt:now.toISOString(),deadline:new Date(now.getTime()+1200000).toISOString(),invitation:'May I stop by for a quiet visit?',reply:'Yes, that would be nice.',status:'agreed'});
const entrance=area=>{const d=doors.manaverseDoorways.find(([a,,b])=>a===area||b===area);return d[0]===area?d[1]:d[3];};
const atHome=id=>({area:h.publicHome(id),point:entrance(h.publicHome(id)),walking:false});
test('homes expose only supported shared activities and all meeting spots are on reachable floors',()=>{
 assert.equal(h.publicHome('mana'),'living');assert.ok(h.homeVisitActivities('luna').includes('sketch'));assert.ok(!h.homeVisitActivities('atlas').includes('sketch'));
 for(const owner of town.townCharacterIds)for(const role of ['host','guest','aishi'])assert.ok(nav.manaverseWalkRoute(h.publicHome(owner),entrance(h.publicHome(owner)),h.homeVisitSpot(h.publicHome(owner),role)).length,owner+':'+role);
});
test('home visit windows protect work, outings, sleep, wind-down and actual town event dates',()=>{
 assert.ok(h.homeVisitWindowAvailable('mana','orion',now,zone,[]));assert.equal(h.homeVisitWindowAvailable('mana','orion',new Date('2026-11-30T02:00:00Z'),zone,[]),false);
 assert.equal(h.homeVisitWindowAvailable('luna','orion',new Date('2026-11-28T02:15:00Z'),zone,[]),false);
 assert.equal(h.homeVisitWindowAvailable('luna','orion',new Date('2026-11-28T13:20:00Z'),zone,[]),false);
 assert.equal(h.homeVisitWindowAvailable('luna','orion',new Date('2026-11-28T19:00:00Z'),zone,[]),false);
 assert.equal(h.homeVisitWindowAvailable('mana','orion',now,zone,[{id:'festival',title:'Lantern evening',date:'2026-11-28',start:'14:00',end:'16:00'}]),false);
});
test('validation preserves agreements and observed sharing without fabricating returns or Aishi attendance',()=>{
 const v=visit();assert.equal(h.validateHomeVisits([v,v]).length,1);assert.equal(h.validateHomeVisits([{...v,status:'completed'}]).length,0);
 assert.equal(h.validateHomeVisits([{...v,home:'workshop'}]).length,0);assert.equal(h.validateHomeVisits([{...v,activity:'tea'}]).length,0);
 const shared={...v,status:'returning',sharedAt:new Date(now.getTime()+120000).toISOString(),aishi:{text:'Come join us if you like.',acceptedAt:new Date(now.getTime()+60000).toISOString(),joinedAt:new Date(now.getTime()+120000).toISOString()}};
 assert.equal(h.validateHomeVisits([shared])[0].aishi.joinedAt,shared.aishi.joinedAt);assert.equal(h.validateHomeVisits([shared])[0].returnedAt,undefined);
 assert.equal(h.validateHomeVisits([{...v,aishi:{text:'Join us',joinedAt:now.toISOString()}}])[0].aishi.joinedAt,undefined);
});
test('starting a visit requires both people at their own homes and preserves exact source feet',()=>{
 const v=visit(),people={luna:atHome('luna'),orion:atHome('orion')},j=h.startVisitJourney(v,people);assert.ok(j);assert.deepEqual({...j.actors.luna.point},{...people.luna.point});assert.equal(j.phase,'travelling');
 assert.equal(h.startVisitJourney(v,{...people,orion:{...people.orion,walking:true}}),undefined);assert.equal(h.startVisitJourney(v,{...people,orion:{...people.orion,area:'park'}}),undefined);
});
test('greetings, an observed shared minute and farewells are separate from arrival or agreement',()=>{
 const v=visit(),j=h.startVisitJourney(v,{luna:atHome('luna'),orion:atHome('orion')});
 for(const id of ['luna','orion'])j.actors[id]={...j.actors[id],area:v.home,point:h.homeVisitSpot(v.home,id==='luna'?'host':'guest'),walking:false};
 let progress=h.advanceVisitPhase(v,j,250,true,true,false);assert.equal(progress.journey.phase,'welcome');assert.equal(progress.completed,false);
 for(let i=0;i<32;i++)progress=h.advanceVisitPhase(v,progress.journey,250,true,true,false);assert.equal(progress.journey.phase,'sharing');
 for(let i=0;i<239;i++){progress=h.advanceVisitPhase(v,progress.journey,250,true,true,true);assert.equal(progress.completed,false);}
 progress=h.advanceVisitPhase(v,progress.journey,250,true,true,true);assert.equal(progress.completed,true);assert.equal(progress.journey.phase,'goodbye');assert.equal(progress.returned,false);assert.ok(progress.journey.aishiElapsed>=15000);
 const interrupted=h.advanceVisitPhase(v,{...j,phase:'sharing',elapsed:30000},250,true,false,false);assert.equal(interrupted.journey.phase,'goodbye');assert.equal(interrupted.completed,false);
 const hidden=h.advanceVisitPhase(v,{...j,phase:'sharing',elapsed:30000},600000,false,true,true);assert.equal(hidden.journey.elapsed,0);assert.equal(hidden.completed,false);
});
test('every character can host or visit Mana using the same doors and return exactly before controller release',()=>{
 const pairs=town.townCharacterIds.filter(id=>id!=='mana').flatMap(id=>[['mana',id],[id,'mana']]).concat([['luna','lyra'],['lyra','luna'],['edda','nova']]);
 for(const [host,guest] of pairs){const v=visit(host,guest);let j=h.startVisitJourney(v,{[host]:atHome(host),[guest]:atHome(guest)}),shared=0,returned=false;
  for(let step=0;step<12000&&!returned;step++){
   const actors={...j.actors};for(const id of [host,guest]){const before=actors[id];actors[id]=w.stepStaff(before,h.visitActorPlan(v,j,id),150).actor;if(before.area!==actors[id].area){const door=doors.manaversePassage(before.area,actors[id].area);assert.ok(door,`${before.area} -> ${actors[id].area}`);assert.deepEqual({...actors[id].point},{...door.entry});}}
   const result=h.advanceVisitPhase(v,{...j,actors},150,true,true,false);j=result.journey;shared+=Number(result.completed);returned=result.returned;
  }
  assert.ok(returned,`${guest} must return from ${host}`);assert.equal(shared,1);for(const id of [host,guest]){assert.ok(Math.hypot(j.actors[id].point.x-j.origins[id].point.x,j.actors[id].point.y-j.origins[id].point.y)<.000001);assert.equal(j.actors[id].area,j.origins[id].area);assert.equal(h.visitManagesActor(j,id),false);}
 }
});
function visitHarness(decide,initial=[]){
 let at=now.getTime(),clock=0,task,tick,index=0;const states=[],effects=[],receipts=[],notifications=[],timeouts=new Map(),lease={current:undefined};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[at]));}static now(){return at;}}
 const react={useRef:current=>({current}),useState:initial=>{const i=index++;states[i]=typeof initial==='function'?initial():initial;return [states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value;}];},useEffect:fn=>effects.push(fn)};
 const room={current:{homeVisits:initial}},source={mana:atHome('mana'),orion:atHome('orion')},math=Object.create(Math);math.random=()=>.1;
 const runtime={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:load('src/core/companionRoom.ts').ROOM_OBJECTS,presence:()=>({...source,...states[1]?.actors}),free:id=>id==='mana'||id==='orion',socialAllowed:()=>true,decide,done:(...args)=>receipts.push(args),notify:v=>notifications.push(v)};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_i,_l,fn)=>{task=fn;}},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,Math:math,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){},setTimeout:fn=>{timeouts.set(timeouts.size+1,fn);return timeouts.size;},clearTimeout:id=>timeouts.delete(id)}});
 const api=local('src/components/useHomeVisits.ts').useHomeVisits(room,zone,lease,()=>runtime);effects.forEach(fn=>fn());
 return {room,api,runtime,receipts,notifications,states,lease,expire:()=>[...timeouts.values()].forEach(fn=>fn()),run:(signal=new AbortController().signal)=>task(signal),step:(count=1)=>{for(let i=0;i<count;i++){clock+=150;at+=150;tick();}},journey:()=>states[1],jump:ms=>{clock+=ms;at+=ms;tick();}};
}
const agree=async(_owner,prompt)=>prompt.includes('may ask')?'{"activity":"quiet","text":"May I come over for a quiet break?"}':'{"accepted":true,"text":"Yes, come over.","inviteAishi":true,"aishiText":"Aishi, you may join our quiet visit if you like."}';

test('accepting a visit while blocked at its target never counts as Aishi attendance',async()=>{
 const x=visitHarness(agree);await x.run();const target=x.api.acceptAishi(x.room.current.homeVisits[0].id);
 x.runtime.presence=()=>({mana:atHome('mana'),orion:atHome('orion'),...x.journey()?.actors,aishi:{area:target.area,point:target.point,walking:false,blocked:true}});
 for(let i=0;i<4000&&x.journey();i++)x.step();assert.equal(x.receipts.length,1);assert.ok(!x.receipts[0][3].includes('aishi'));assert.equal(x.room.current.homeVisits[0].aishi.joinedAt,undefined);
});
test('live home visits ask both models, walk in, share once, say goodbye and return before releasing control',async()=>{
 const calls=[],x=visitHarness(async(...args)=>{calls.push(args[0]);return agree(...args);});await x.run();assert.deepEqual(calls,['orion','mana']);assert.ok(x.journey());assert.equal(x.receipts.length,0);assert.equal(x.notifications.length,1);assert.equal(x.room.current.homeVisits[0].status,'travelling');
 const id=x.room.current.homeVisits[0].id,target=x.api.acceptAishi(id);assert.equal(target.area,'living');x.runtime.presence=()=>({mana:atHome('mana'),orion:atHome('orion'),...x.journey()?.actors,aishi:{area:target.area,point:target.point,walking:false}});
 for(let i=0;i<4000&&x.journey();i++)x.step();assert.equal(x.journey(),undefined);assert.equal(x.receipts.length,1);assert.deepEqual(Array.from(x.receipts[0][3]),['mana','orion','aishi']);assert.equal(x.room.current.homeVisits[0].status,'completed');assert.ok(x.room.current.homeVisits[0].sharedAt);assert.ok(x.room.current.homeVisits[0].returnedAt);assert.ok(x.room.current.homeVisits[0].aishi.joinedAt);
 const saved=load('src/core/companionRoom.ts').validateRoom(x.room.current);assert.equal(saved.homeVisits[0].status,'completed');
});
test('declines, stale availability, aborts and cancellation never mint a completed home visit',async()=>{
 const declined=visitHarness(async(_id,p)=>p.includes('may ask')?await agree(_id,p):'{"accepted":false,"text":"Another time, please."}');await declined.run();assert.equal(declined.journey(),undefined);assert.equal(declined.room.current.homeVisits[0].status,'declined');assert.equal(declined.receipts.length,0);
 let stale;stale=visitHarness(async(...args)=>{const reply=await agree(...args);if(!args[1].includes('may ask'))stale.runtime.busy=true;return reply;});await stale.run();assert.equal(stale.journey(),undefined);assert.equal(stale.room.current.homeVisits.length,0);
 const c=new AbortController(),aborted=visitHarness(async(...args)=>{c.abort();return agree(...args);});await aborted.run(c.signal);assert.equal(aborted.journey(),undefined);
 const cancelled=visitHarness(agree);await cancelled.run();cancelled.api.cancel(cancelled.room.current.homeVisits[0].id);for(let i=0;i<2000&&cancelled.journey();i++)cancelled.step();assert.equal(cancelled.journey(),undefined);assert.equal(cancelled.receipts.length,0);assert.equal(cancelled.room.current.homeVisits[0].status,'cancelled');
});
test('rain holds a departing guest safely indoors, then resumes the same walk when it clears',async()=>{
 const x=visitHarness(agree);await x.run();for(let i=0;i<3000&&x.journey()?.phase!=='goodbye';i++)x.step();assert.ok(x.room.current.homeVisits[0].sharedAt);x.runtime.sheltering=true;x.step(500);
 assert.equal(x.journey().phase,'returning');assert.equal(x.journey().actors.orion.area,'living');assert.equal(x.receipts.length,1);assert.equal(h.visitManagesActor(x.journey(),'mana'),false,'host resumes after returning to their own source feet');
 x.runtime.sheltering=false;for(let i=0;i<3000&&x.journey();i++)x.step();assert.equal(x.journey(),undefined);assert.equal(x.room.current.homeVisits[0].status,'completed');assert.equal(x.receipts.length,1);
});
test('reopening cancels unfinished journeys without inventing sharing or a return home',()=>{
 const restored=visitHarness(agree,[{...visit('mana','orion'),status:'travelling'}]);assert.equal(restored.room.current.homeVisits[0].status,'cancelled');assert.equal(restored.room.current.homeVisits[0].sharedAt,undefined);assert.equal(restored.room.current.homeVisits[0].returnedAt,undefined);assert.equal(restored.receipts.length,0);
});
test('home visit controls show the real invitation, return stage and optional Aishi invitation',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),List=load('src/components/HomeVisitList.tsx').default;
 const html=renderToStaticMarkup(React.createElement(List,{visits:[{...visit('mana','orion'),status:'sharing',aishi:{text:'Join us if you like.'}}],cancel(){},join(){},suggestion:{busy:false,message:'',request(){}}}));assert.match(html,/Orion visiting Mana/);assert.match(html,/Walk over and join/);assert.match(html,/End visit and walk home/);assert.match(html,/May I stop by/);
});
test('a waiting host and an unarrived guest never describe a shared activity as already underway',()=>{
 const v=visit(),j=h.startVisitJourney(v,{luna:atHome('luna'),orion:atHome('orion')});assert.match(h.visitActorPlan(v,j,'luna').status,/shared time has not begun/);assert.match(h.visitActorPlan(v,j,'orion').status,/On the way/);assert.match(h.homeVisitContext([{...v,status:'travelling'}],'luna'),/Travelling does not prove the guest arrived/);
 assert.ok(!h.homeVisitPairActivities('atlas','luna').includes('read'));assert.deepEqual(Array.from(h.homeVisitPairActivities('luna','lyra')),['quiet']);
});
test('managed workforce actors stay paused at their actual source feet until the visit hands them back',()=>{
 let tick,clock=0,latest;const react={useRef:current=>({current}),useState:initial=>{latest=typeof initial==='function'?initial():initial;return [latest,v=>{latest=v;}];},useEffect:fn=>fn()};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[now.getTime()]));}static now(){return now.getTime();}}
 const local=loader({react},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){},setTimeout:fn=>{timeouts.set(timeouts.size+1,fn);return timeouts.size;},clearTimeout:id=>timeouts.delete(id)}}),managed=['orion'],done=[];
 local('src/components/useWorkforce.ts').useWorkforce(zone,false,undefined,undefined,false,(id)=>done.push(id),undefined,undefined,undefined,undefined,undefined,undefined,undefined,managed);
 const origin=JSON.parse(JSON.stringify(latest.orion));for(let i=0;i<500;i++){clock+=150;tick();}assert.deepEqual(JSON.parse(JSON.stringify(latest.orion)),origin);assert.ok(!done.includes('orion'));
 managed.splice(0);clock+=150;tick();assert.equal(latest.orion.area,origin.area);assert.equal(latest.orion.walking,true,'resuming uses a walk, never a new spawn');
});
test('prolonged rain cannot turn a short visit into an unplanned overnight stay',async()=>{
 const x=visitHarness(agree);await x.run();for(let i=0;i<3000&&x.journey()?.phase!=='goodbye';i++)x.step();x.runtime.sheltering=true;
 for(let i=0;i<8000&&x.journey();i++)x.step();assert.equal(x.journey(),undefined);assert.equal(x.room.current.homeVisits[0].status,'completed');assert.ok(Date.parse(x.room.current.homeVisits[0].returnedAt)<=Date.parse(x.room.current.homeVisits[0].deadline));assert.equal(x.receipts.length,1);
});
test('a suspended visit tick cannot finish the last fraction of a shared activity',async()=>{
 const t=visitHarness(agree);await t.run();for(let i=0;i<5000&&t.journey()?.phase!=='sharing';i++)t.step();assert.equal(t.journey().phase,'sharing');t.journey().elapsed=59900;t.jump(60000);assert.equal(t.receipts.length,0);assert.notEqual(t.journey()?.phase,'sharing');for(let i=0;i<5000&&t.journey();i++)t.step();assert.equal(t.receipts.length,0);assert.equal(t.room.current.homeVisits[0].sharedAt,undefined);assert.equal(t.journey(),undefined);
});

test('a timed-out manual visit releases its slot even when the model ignores abort, and its late reply cannot create a visit',async()=>{
 let release;const t=visitHarness(()=>new Promise(r=>release=r));t.api.suggestion.request();assert.ok(t.lease.current);t.expire();await new Promise(r=>setImmediate(r));assert.equal(t.lease.current,undefined);assert.equal(t.states[2],false);release('{"activity":"quiet","text":"May I stop by?"}');await new Promise(r=>setImmediate(r));assert.equal(t.room.current.homeVisits.length,0);assert.equal(t.receipts.length,0);
});

test('a new request for space overrides a visit reply that was already in flight',async()=>{
 let release;const t=visitHarness(async(owner,prompt)=>prompt.includes('may ask')?agree(owner,prompt):new Promise(r=>release=r));const waiting=t.run();for(let i=0;i<8&&!release;i++)await Promise.resolve();assert.ok(release);const at=now.toISOString();t.room.current.gentleCheckins=[{sourceId:'needs-space-now',owner:'mana',friend:'orion',attemptedAt:at,completedAt:at,reply:'space',replyText:'I would like some space now.',openingText:'Would quiet company help?',offeredSupport:'quiet-company',acceptedSupport:'space',supportState:'completed',supportFinishedAt:at}];release('{"accepted":true,"text":"Yes, come over."}');await waiting;assert.equal(t.room.current.homeVisits.length,0);assert.equal(t.journey(),undefined);
});
