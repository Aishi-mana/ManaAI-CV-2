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




const load=loader(),projectCore=load('src/core/residentTownProjects.ts'),core=load('src/core/townPlaceRoutines.ts'),base=Date.parse('2026-11-29T09:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
function memories(){return [7,8].map(day=>({id:`real-park-${day}:luna:lyra`,owner:'luna',with:'lyra',at:iso(base-day*86400000),activity:'Park sketching',fact:'We spent a little time together by the park.'}));}
function presence(area='park'){return {luna:{area,point:{x:30,y:65},walking:false},lyra:{area,point:{x:40,y:68},walking:false}};}
function choices(p=presence(),m=memories(),mode=()=>undefined,area='park'){return core.quietChoices(m,[],p,()=>true,mode,area,zone,[],new Date(base));}

const economy=load('src/core/townEconomy.ts');
function project(){const p=projectCore.proposeTownProject('luna','A quiet place for everyone.',iso(base-86400000));p.members=[{actor:'luna',roles:['plan','decorate','fund'],reason:'I can plan and make book cards.',at:p.proposedAt},{actor:'iris',roles:['build','fund'],reason:'I would like to help with the frame.',at:p.proposedAt},{actor:'atlas',roles:['build','fund'],reason:'I can help assemble it carefully.',at:p.proposedAt}];return p;}
function funded(){return economy.postCoins(economy.validateTownEconomy(undefined),{id:'aishi-initial-project-contribution',from:'aishi',to:'town-projects',amount:48,note:'Voluntary pavilion fund',at:iso(base-86400000)});}
function runtime(decide,initial){
 let clock=base,cursor=0,task,api;const slots=[],effects=[],intervals=[],listeners=new Map(),calls=[],done=[];class Clock extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(t,fn)=>listeners.set(t,fn),removeEventListener:t=>listeners.delete(t)};
 const room={current:initial??{economy:funded(),residentTownProjects:{project:project(),checked:{},uses:[]}}},people={luna:{area:'park',point:{x:40,y:68},walking:false},iris:{area:'park',point:{x:44,y:72},walking:false},atlas:{area:'park',point:{x:50,y:74},walking:false}};let allowed=new Set(['luna']);
 const options={enabled:true,ready:true,busy:false,speechBusy:false,sheltering:false,area:'park',events:[],presence:()=>people,free:id=>allowed.has(id),mode:()=>undefined,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide?decide(id,prompt,signal,calls.length):JSON.stringify({action:'work',reason:'I have a free moment to contribute.'});},done:(...a)=>done.push(a)};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};
 const hook=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>task=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,document:doc,performance:{now:()=>clock-base},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){}}})('src/components/useResidentTownProjects.ts').useResidentTownProjects;
 const lease={current:undefined},render=()=>{cursor=0;api=hook(room,zone,lease,()=>options);effects.splice(0).forEach(fn=>fn());};render();
 return {room,people,options,doc,calls,done,render,get session(){return api.session;},get state(){return api.state;},get now(){return clock;},allow:ids=>allowed=new Set(ids),run:async()=>{await task(new AbortController().signal);render();},step:ms=>{for(let n=0;n<ms;n+=150){clock+=150;intervals.forEach(fn=>fn());render();}},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},jump:ms=>{clock+=ms;intervals.forEach(fn=>fn());render();}};
}
function completedRoom(finishing=false){const p=project();p.proposedAt=iso(base-6*86400000);p.members.forEach(m=>m.at=p.proposedAt);let wallet=economy.postCoins(economy.validateTownEconomy(undefined),{id:'initial-fund',from:'aishi',to:'town-projects',amount:48,note:'Voluntary project support',at:p.proposedAt});p.sessions=[];for(const [i,id]of ['luna','iris','atlas','luna'].entries()){if(finishing&&i===3)break;const stage=i===0?0:i<3?1:2,at=base-(5-i)*86400000;if(!wallet.processed.includes(projectCore.townProjectMaterialKey(stage)))wallet=economy.postCoins(wallet,{id:projectCore.townProjectMaterialKey(stage),from:'town-projects',to:'supplies',amount:[6,30,12][stage],note:'Actual stage materials',at:iso(at-1000)});p.sessions.push({id:`past-${i}`,actor:id,stage,day:load('src/core/clock.ts').journalClock(new Date(at),zone).date,startedAt:iso(at),completedAt:iso(at+45000)});}if(!finishing)p.completedAt=p.sessions[3].completedAt;return {economy:wallet,residentTownProjects:{project:p,checked:{},uses:[]}};}

function oldPlaceVisits(choice='return'){
 const room=completedRoom(),p=room.residentTownProjects.project,shift=s=>iso(Date.parse(s)-6*86400000);p.proposedAt=shift(p.proposedAt);p.members.forEach(m=>m.at=shift(m.at));p.sessions.forEach(s=>{s.startedAt=shift(s.startedAt);s.completedAt=shift(s.completedAt);s.day=load('src/core/clock.ts').journalClock(new Date(s.startedAt),zone).date;});p.completedAt=shift(p.completedAt);room.economy.receipts.forEach(r=>r.at=shift(r.at));
 room.residentTownProjects.uses=[4,3,2].map((day,i)=>({id:`actual-shared-${i}`,actors:['luna','iris'],kind:'quiet',at:iso(base-day*86400000)}));
 room.townPlaceRoutines={opinions:room.residentTownProjects.uses.flatMap(u=>u.actors.map(actor=>({useId:u.id,actor,attemptedAt:iso(Date.parse(u.at)+60000),at:iso(Date.parse(u.at)+61000),choice,reason:'I would enjoy returning here sometimes.'}))),attempts:[],habits:[],occurrences:[]};return room;
}
function places(h){return core.validateTownPlaceRoutines(h.room.current.townPlaceRoutines,h.state.uses,h.now);}
function habitModel(reply='agree'){return async(_id,p)=>p.includes('actually completed this visit')?JSON.stringify({choice:'return',reason:'I would enjoy returning.'}):p.includes('Do you want this too?')?JSON.stringify({choice:reply,reason:reply==='agree'?'Yes, an optional weekly reading pause sounds nice.':'I would rather leave visits spontaneous.'}):p.includes('Choose welcome or space')?JSON.stringify({choice:'welcome'}):JSON.stringify({action:p.includes('Current weekly opportunity if supplied: null')?'habit':'habit-visit',reason:'Would you like an optional weekly reading afternoon here?'});}
async function agreeHabit(){const h=runtime(habitModel(),oldPlaceVisits());h.allow(['luna','iris']);await h.run();assert.equal(places(h).habits.length,1);return h;}
test('visit counts never become preferences, and only each actual visitor can reflect',()=>{
 const room=oldPlaceVisits(),uses=room.residentTownProjects.uses;assert.equal(core.pavilionOpinion(core.validateTownPlaceRoutines(undefined,uses,base),'luna',base),undefined);const forged={opinions:[{useId:uses[0].id,actor:'atlas',attemptedAt:iso(base),at:iso(base),choice:'return',reason:'I like it.'}]};assert.equal(core.validateTownPlaceRoutines(forged,uses,base).opinions.length,0);
 assert.equal(core.canOfferPavilionHabit(uses,core.validateTownPlaceRoutines(undefined,uses,base),'luna','iris',zone,base),false);
 const sameDay=uses.map((u,i)=>({...u,at:iso(base-86400000+i*60000)}));assert.equal(core.placeHabitSources(sameDay,'luna','iris',zone,base).length,1);
});
test('real visits lead to one own-model reflection and preferences can later change without invented activity',async()=>{
 let reflections=0;const h=runtime(async(_id,p)=>p.includes('actually completed this visit')?JSON.stringify({choice:++reflections===1?'return':'elsewhere',reason:reflections===1?'I would enjoy another visit.':'I would prefer my usual reading spot for now.'}):'{"action":"read","reason":"I would like a reading pause here."}',completedRoom());h.allow(['iris']);await h.run();h.step(110000);assert.equal(places(h).opinions.length,0);assert.equal(h.done.length,1);await h.run();assert.equal(places(h).opinions[0].choice,'return');assert.equal(h.done.length,1);await h.run();assert.equal(h.calls.length,2);
 h.jump(86400000);await h.run();h.step(110000);await h.run();assert.equal(core.pavilionOpinion(places(h),'iris',h.now).choice,'elsewhere');h.jump(86400000);const count=h.calls.length;await h.run();assert.equal(h.calls.length,count+1);assert.equal(h.state.uses.length,2);
});
test('usual spots, rest and private project choices remain available, while quiet mode can read alone',async()=>{
 const usual=runtime(async()=>'{"action":"usual-place","reason":"I would rather use my usual bench today."}',completedRoom());await usual.run();assert.equal(usual.session,undefined);assert.equal(usual.state.uses.length,0);assert.equal(usual.done.length,0);
 for(const mode of ['rest','project']){const h=runtime(async()=>'{"action":"read","reason":"Read."}',completedRoom());h.options.mode=()=>mode;await h.run();assert.equal(h.calls.length,0);assert.equal(h.session,undefined);}
 const quiet=runtime(async()=>'{"action":"read","reason":"A solo reading pause would be nice."}',completedRoom());quiet.options.mode=()=> 'quiet';quiet.options.social=()=>false;await quiet.run();assert.ok(quiet.session);quiet.step(110000);assert.equal(quiet.state.uses.length,1);assert.equal(quiet.state.uses[0].actors.length,1);
});
test('failed or stale reflections never turn a visit into a positive preference',async()=>{
 const room=oldPlaceVisits();room.townPlaceRoutines.opinions=[];const failed=runtime(async()=>{throw Error('offline')},room);await failed.run();assert.ok(places(failed).opinions.length);assert.ok(places(failed).opinions.every(o=>!o.choice));assert.equal(places(failed).habits.length,0);
 let release;const late=runtime(()=>new Promise(r=>release=r),oldPlaceVisits());late.room.current.townPlaceRoutines.opinions=[];const running=late.run();late.room.current.residentTownProjects.uses=[];release('{"choice":"return","reason":"I would return."}');await running;assert.equal(places(late).opinions.length,0);
});
test('recurring afternoons require three separate actual shared days, two opinions and both own-model agreements',async()=>{
 const h=await agreeHabit();assert.equal(h.calls.map(c=>c.id).join(','),'luna,iris');assert.equal(h.session,undefined);assert.equal(h.done.length,0);assert.equal(h.state.uses.length,3);const habit=places(h).habits[0];assert.equal(habit.sources.length,3);assert.equal(habit.time,'17:30');assert.equal(habit.weekday,0);
 for(const reply of ['decline','malformed']){const no=runtime(reply==='decline'?habitModel('decline'):async(_id,p)=>p.includes('Do you want this too?')?'bad JSON':JSON.stringify({action:'habit',reason:'An optional weekly reading pause?'}),oldPlaceVisits());no.allow(['luna','iris']);await no.run();assert.equal(places(no).habits.length,0);assert.equal(places(no).attempts.length,1);assert.equal(no.session,undefined);}
});
test('changed preferences during a proposal discard the late agreement and prevent nagging',async()=>{
 let release;const h=runtime(async(_id,p)=>p.includes('Do you want this too?')?new Promise(r=>release=r):'{"action":"habit","reason":"An optional weekly reading pause?"}',oldPlaceVisits());h.allow(['luna','iris']);const running=h.run();for(let i=0;i<8&&!release;i++)await Promise.resolve();assert.ok(release);h.room.current.townPlaceRoutines.opinions.filter(o=>o.actor==='iris').forEach(o=>o.choice='elsewhere');release('{"choice":"agree","reason":"Yes, optional weekly visits sound nice."}');await running;assert.equal(places(h).habits.length,0);assert.equal(places(h).attempts.length,1);h.jump(3600000);await h.run();assert.equal(places(h).habits.length,0);
});
test('each recurring visit waits for fresh choices, both real arrivals and forty-five seconds together',async()=>{
 const h=await agreeHabit();h.jump(7*86400000);await h.run();assert.ok(h.session?.habit);assert.equal(h.calls.slice(0,2).map(c=>c.id).join(','),'luna,iris');assert.equal(h.calls.slice(2,4).map(c=>c.id).sort().join(','),'iris,luna');assert.equal(places(h).occurrences[0].outcome,'considered');h.step(1500);assert.equal(places(h).occurrences[0].outcome,'considered');h.step(110000);assert.equal(h.session,undefined);assert.equal(h.state.uses.length,4);assert.equal(places(h).occurrences[0].outcome,'completed');assert.equal(h.state.project.sessions.length,4);assert.equal(h.room.current.economy.balances['town-projects'],0);assert.equal(h.done.length,1);
 const habit=places(h).habits[0];assert.equal(core.pavilionHabitDue(habit,places(h),zone,h.now),false);assert.equal(core.pavilionHabitDue(habit,places(h),'Europe/London',h.now+7*86400000),false);assert.equal(core.pavilionHabitDue(habit,places(h),zone,h.now+7*86400000+20*60000),false);
});
test('a declined weekly opportunity and an interrupted visit never count as attendance',async()=>{
 const declined=await agreeHabit();declined.jump(7*86400000);declined.options.decide=async(id,p)=>{declined.calls.push({id,prompt:p});return p.includes('Choose welcome or space')?'{"choice":"space"}':'{"action":"habit-visit","reason":"A reading pause today?"}';};await declined.run();assert.equal(declined.session,undefined);assert.equal(places(declined).occurrences[0].outcome,'considered');assert.equal(declined.state.uses.length,3);
 for(const interrupt of [h=>h.hide(),h=>h.options.sheltering=true,h=>h.options.mode=()=> 'rest',h=>h.doc.modal=true]){const h=await agreeHabit();h.jump(7*86400000);await h.run();h.step(1500);interrupt(h);h.step(110000);assert.equal(h.state.uses.length,3);assert.equal(places(h).occurrences[0].outcome,'considered');assert.equal(h.done.length,0);}
});
test('either friend can stop a routine without changing the other person’s preferences or friendship',async()=>{
 const h=await agreeHabit();h.jump(86400000);h.allow(['iris']);h.options.decide=async()=>'{"action":"end-habit","reason":"I would like to keep my afternoons flexible."}';await h.run();assert.equal(places(h).habits[0].endedBy,'iris');assert.equal(core.pavilionOpinion(places(h),'luna',h.now).choice,'return');assert.equal(h.done.length,0);assert.equal(h.state.uses.length,3);assert.equal(core.pavilionHabitDue(places(h).habits[0],places(h),zone,h.now+6*86400000),false);
});
test('deleted proof, malformed plans and invented completion do not survive validation',async()=>{
 const h=await agreeHabit(),raw=structuredClone(h.room.current.townPlaceRoutines),uses=h.state.uses;assert.equal(core.validateTownPlaceRoutines({...raw,opinions:[]},uses,h.now).habits.length,0);assert.equal(core.validateTownPlaceRoutines(raw,uses.slice(1),h.now).habits.length,0);const fake={habitId:raw.habits[0].id,day:'2026-12-06',attemptedAt:iso(base+7*86400000),outcome:'completed',useId:'never-happened'};assert.equal(core.validateTownPlaceRoutines({...raw,occurrences:[fake]},uses,base+8*86400000).occurrences[0].outcome,'considered');
 class SnapshotClock extends Date{constructor(...a){super(...(a.length?a:[h.now]));}static now(){return h.now;}}const restored=loader({},{Date:SnapshotClock})('src/core/companionRoom.ts').validateRoom(h.room.current);assert.equal(restored.townPlaceRoutines.habits.length,1);assert.equal(restored.townPlaceRoutines.opinions.length,6);
});

test('contradictory acceptance, malformed withdrawal and wrong-time attendance are rejected',async()=>{
 assert.equal(core.readPavilionHabitReply('{"choice":"agree","reason":"No, I would rather not."}'),undefined);assert.equal(core.readPavilionHabitReply('{"choice":"agree","reason":"Maybe some other time."}'),undefined);const h=await agreeHabit(),raw=structuredClone(h.room.current.townPlaceRoutines),uses=h.state.uses;raw.habits[0].endedAt='bad timestamp';assert.equal(core.validateTownPlaceRoutines(raw,uses,h.now).habits.length,0);delete raw.habits[0].endedAt;const refused=structuredClone(raw);refused.habits[0].reply='No, I would rather not.';assert.equal(core.validateTownPlaceRoutines(refused,uses,h.now).habits.length,0);raw.occurrences=[{habitId:raw.habits[0].id,day:'2026-12-06',attemptedAt:iso(base+7*86400000+3600000),outcome:'completed',useId:'made-up'}];assert.equal(core.validateTownPlaceRoutines(raw,uses,base+8*86400000).occurrences.length,0);
});

test('the new solo-reading path does not steal construction rest time or accept a late visit after rest is chosen',async()=>{
 const resting=runtime();resting.options.mode=()=> 'rest';await resting.run();assert.equal(resting.calls.length,0);assert.equal(resting.session,undefined);
 const quietBuilder=runtime();quietBuilder.options.mode=()=> 'quiet';quietBuilder.options.social=()=>false;await quietBuilder.run();assert.equal(quietBuilder.calls.length,0);assert.equal(quietBuilder.session,undefined);
 let release;const late=runtime(()=>new Promise(r=>release=r),completedRoom());const running=late.run();late.options.mode=()=> 'rest';release('{"action":"read","reason":"A reading pause."}');await running;assert.equal(late.session,undefined);assert.equal(late.state.uses.length,0);
});

test('Luna remains real supervision when she freshly agrees to accompany Mira on a recurring visit',async()=>{
 const room=oldPlaceVisits();room.residentTownProjects.uses.forEach(u=>u.actors=u.actors.map(id=>id==='iris'?'mira':id));room.townPlaceRoutines.opinions.forEach(o=>{if(o.actor==='iris')o.actor='mira';});const h=runtime(habitModel(),room);h.jump(-2*3600000);h.people.luna.point={x:73,y:69};h.people.mira={area:'park',point:{x:70,y:66},walking:false};h.allow(['luna','mira']);const free=h.options.free;h.options.free=id=>free(id)&&!h.session?.actors[id];await h.run();assert.equal(places(h).habits.length,1);h.jump(7*86400000);await h.run();assert.ok(h.session?.habit);assert.equal(Object.keys(h.session.actors).sort().join(','),'luna,mira');h.step(110000);assert.equal(h.session,undefined);assert.equal(places(h).occurrences[0].outcome,'completed');assert.equal(h.state.uses.length,4);
});
