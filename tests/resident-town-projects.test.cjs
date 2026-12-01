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




const load=loader(),core=load('src/core/residentTownProjects.ts'),base=Date.parse('2026-11-29T09:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
function memories(){return [7,8].map(day=>({id:`real-park-${day}:luna:lyra`,owner:'luna',with:'lyra',at:iso(base-day*86400000),activity:'Park sketching',fact:'We spent a little time together by the park.'}));}
function presence(area='park'){return {luna:{area,point:{x:30,y:65},walking:false},lyra:{area,point:{x:40,y:68},walking:false}};}
function choices(p=presence(),m=memories(),mode=()=>undefined,area='park'){return core.quietChoices(m,[],p,()=>true,mode,area,zone,[],new Date(base));}

const economy=load('src/core/townEconomy.ts');
function project(){const p=core.proposeTownProject('luna','A quiet place for everyone.',iso(base-86400000));p.members=[{actor:'luna',roles:['plan','decorate','fund'],reason:'I can plan and make book cards.',at:p.proposedAt},{actor:'iris',roles:['build','fund'],reason:'I would like to help with the frame.',at:p.proposedAt},{actor:'atlas',roles:['build','fund'],reason:'I can help assemble it carefully.',at:p.proposedAt}];return p;}
function funded(){return economy.postCoins(economy.validateTownEconomy(undefined),{id:'aishi-initial-project-contribution',from:'aishi',to:'town-projects',amount:48,note:'Voluntary pavilion fund',at:iso(base-86400000)});}
function runtime(decide,initial){
 let clock=base,cursor=0,task,api;const slots=[],effects=[],intervals=[],listeners=new Map(),calls=[],done=[];class Clock extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(t,fn)=>listeners.set(t,fn),removeEventListener:t=>listeners.delete(t)};
 const room={current:initial??{economy:funded(),residentTownProjects:{project:project(),checked:{},uses:[]}}},people={luna:{area:'park',point:{x:40,y:68},walking:false},iris:{area:'park',point:{x:44,y:72},walking:false},atlas:{area:'park',point:{x:50,y:74},walking:false}};let allowed=new Set(['luna']);
 const options={enabled:true,ready:true,busy:false,speechBusy:false,sheltering:false,area:'park',events:[],presence:()=>people,free:id=>allowed.has(id),mode:()=>undefined,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide?decide(id,prompt,signal,calls.length):JSON.stringify({action:'work',reason:'I have a free moment to contribute.'});},done:(...a)=>done.push(a)};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};
 const hook=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>task=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,document:doc,performance:{now:()=>clock-base},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){}}})('src/components/useResidentTownProjects.ts').useResidentTownProjects;
 const lease={current:undefined},render=()=>{cursor=0;api=hook(room,zone,lease,()=>options);effects.splice(0).forEach(fn=>fn());};render();
 return {room,people,options,doc,calls,done,render,get session(){return api.session;},get state(){return api.state;},allow:ids=>allowed=new Set(ids),run:async()=>{await task(new AbortController().signal);render();},step:ms=>{for(let n=0;n<ms;n+=150){clock+=150;intervals.forEach(fn=>fn());render();}},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},jump:ms=>{clock+=ms;intervals.forEach(fn=>fn());render();}};
}
test('a resident may propose or decline; nobody is recruited or charged by a proposal',async()=>{
 const initial={economy:funded(),residentTownProjects:{checked:{},uses:[]}};const h=runtime(async()=>'{"action":"propose","reason":"A shared little reading corner would be lovely."}',initial);await h.run();assert.equal(h.state.project.leader,'luna');assert.equal(h.state.project.members.length,1);assert.equal(h.state.project.sessions.length,0);assert.equal(h.room.current.economy.receipts.length,1);assert.equal(h.done.length,1);
 const wait=runtime(async()=>'{"action":"wait","reason":"I would like to keep today quiet."}',{residentTownProjects:{checked:{},uses:[]}});await wait.run();assert.equal(wait.state.project,undefined);assert.equal(wait.done.length,0);
});
test('joining, role changes, leaving and donating are each the resident’s own validated choice',async()=>{
 const h=runtime(async()=>'{"action":"join","roles":["decorate"],"reason":"I can make the book cards."}');h.allow(['iris']);await h.run();assert.deepEqual(Array.from(h.state.project.members.find(m=>m.actor==='iris').roles),['decorate']);assert.equal(h.session,undefined);assert.equal(h.state.project.sessions.length,0);
 assert.equal(core.readTownProjectDecision('{"action":"join","roles":["build"],"reason":"I will build it."}','mira',['join']),undefined);assert.equal(core.proposeTownProject('mana','I want to lead the building.'),undefined);
 const leave=runtime(async()=>'{"action":"leave","reason":"I need a little space for my own work."}');await leave.run();assert.ok(leave.state.project.members.find(m=>m.actor==='luna').leftAt);assert.equal(leave.state.project.sessions.length,0);
 const donate=runtime(async()=>'{"action":"donate","reason":"I would like to contribute four spare coins."}');donate.room.current.economy=economy.validateTownEconomy(undefined);await donate.run();assert.equal(donate.room.current.economy.balances['town-projects'],4);assert.equal(donate.room.current.economy.balances.luna,56);await donate.run();assert.equal(donate.room.current.economy.balances.luna,56);
});
test('reserved savings protect personal wallets and unfunded stages cannot start work',async()=>{
 const r={economy:economy.validateTownEconomy(undefined),personalGoals:[],homeImprovements:{checked:{},goals:[{id:'lamp',owner:'luna',item:'lamp',spot:'left',createdAt:iso(base-86400000),reason:'My own lamp.'}]}};r.economy.balances.luna=96;assert.equal(core.donateTownProject(r,'luna','test',iso(base)),undefined);
 const h=runtime();h.room.current.economy.balances['town-projects']=0;await h.run();assert.equal(h.session,undefined);assert.equal(h.state.project.sessions.length,0);assert.ok(h.calls[0].prompt.includes('Allowed actions: ["join","leave","donate","wait"]'));
});
test('real walks and forty-five seconds at the site earn one funded work credit, never travel time',async()=>{
 const h=runtime();await h.run();assert.ok(h.session);h.step(1500);assert.equal(h.state.project.sessions.length,0);h.step(100000);assert.equal(h.state.project.sessions.length,1);assert.equal(h.session,undefined);assert.equal(h.state.project.sessions[0].stage,0);assert.equal(h.room.current.economy.balances['town-projects'],42);assert.equal(h.room.current.economy.receipts.filter(r=>r.id.includes('materials:0')).length,1);assert.equal(h.done.length,1);await h.run();assert.equal(h.state.project.sessions.length,1);
});
test('different adult builders over four town days produce a persistent finished pavilion with real costs',async()=>{
 const h=runtime();for(const [i,id]of ['luna','iris','atlas','luna'].entries()){if(i)h.jump(86400000);h.allow([id]);await h.run();assert.ok(h.session,`stage ${i} should start`);h.step(110000);assert.equal(h.state.project.sessions.length,i+1);assert.equal(h.session,undefined);}
 assert.ok(h.state.project.completedAt);assert.equal(new Set(h.state.project.sessions.map(s=>s.day)).size,4);assert.equal(h.room.current.economy.balances['town-projects'],0);assert.equal(h.room.current.economy.receipts.filter(r=>r.id.includes('materials:')).length,3);assert.equal(Array.from(h.done[3][3]).join(','),'luna');
 class RestoreClock extends Date{constructor(...a){super(...(a.length?a:[base+5*86400000]));}static now(){return base+5*86400000;}}const restored=loader({},{Date:RestoreClock})('src/core/companionRoom.ts').validateRoom(h.room.current);assert.ok(restored.residentTownProjects.project.completedAt);
 const p=structuredClone(h.state.project);p.sessions[2].actor='iris';assert.equal(core.validateResidentTownProjects({project:p},h.room.current.economy.processed,base+5*86400000).project.completedAt,undefined);
});
test('weather, work, modal UI, hidden time and long gaps stop work and return without invented progress',async()=>{
 for(const interrupt of [h=>h.options.busy=true,h=>h.options.sheltering=true,h=>h.options.mode=()=> 'rest',h=>h.doc.modal=true,h=>h.hide(),h=>h.jump(60000)]){const h=runtime();await h.run();h.step(1500);interrupt(h);h.step(110000);assert.equal(h.done.length,0);assert.equal(h.state.project.sessions.length,0);assert.equal(h.session,undefined);}
});
test('spent materials survive interrupted work and are never charged again on the next attempt',async()=>{
 const h=runtime();await h.run();for(let i=0;i<400&&h.session?.phase!=='working';i++)h.step(150);assert.equal(h.session.phase,'working');assert.equal(h.room.current.economy.balances['town-projects'],42);h.hide();h.step(90000);assert.equal(h.state.project.sessions.length,0);h.jump(86400000);await h.run();h.step(110000);assert.equal(h.state.project.sessions.length,1);assert.equal(h.room.current.economy.balances['town-projects'],42);
});
test('children cannot build, and book-card work requires the right adult actually nearby',async()=>{
 const h=runtime();h.room.current.residentTownProjects.project.members.push({actor:'mira',roles:['decorate'],reason:'I want to make book cards.',at:iso(base-86400000)});h.people.mira={area:'park',point:{x:70,y:66},walking:false};h.allow(['mira']);assert.equal(core.canTownProjectWork(h.state.project,'mira',zone,base),false);await h.run();assert.equal(h.session,undefined);
});
test('new construction footprint preserves doorways, reachable work spots and safe park paths',()=>{
 const park=load('src/core/manaversePark.ts');park.setParkPavilionSite(true);assert.equal(park.isParkFloor({x:73,y:56}),false);assert.equal(park.isParkFloor({x:73,y:64}),true);for(const target of [park.parkStreetThreshold,{x:3,y:50},{x:97,y:50},{x:50,y:20},{x:73,y:64}]){const route=park.parkFloorRoute({x:40,y:68},target);assert.ok(route.length);for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i];for(let j=0;j<=40;j++)assert.equal(park.inParkPavilion({x:a.x+(b.x-a.x)*j/40,y:a.y+(b.y-a.y)*j/40}),false);}}park.setParkPavilionSite(false);
});
test('forged completion, missing purchases, too-short work and reordered stages cannot unlock the pavilion',()=>{
 const p=project();p.completedAt=iso(base);assert.equal(core.validateResidentTownProjects({project:p},[],base).project.completedAt,undefined);p.sessions=[{id:'fake',actor:'luna',stage:2,day:'2026-11-29',startedAt:iso(base-60000),completedAt:iso(base)}];assert.equal(core.validateResidentTownProjects({project:p},[core.townProjectMaterialKey(2)],base).project.sessions.length,0);p.sessions[0].stage=0;p.sessions[0].startedAt=iso(base-1000);assert.equal(core.validateResidentTownProjects({project:p},[core.townProjectMaterialKey(0)],base).project.sessions.length,0);
});

function completedRoom(finishing=false){const p=project();p.proposedAt=iso(base-6*86400000);p.members.forEach(m=>m.at=p.proposedAt);let wallet=economy.postCoins(economy.validateTownEconomy(undefined),{id:'initial-fund',from:'aishi',to:'town-projects',amount:48,note:'Voluntary project support',at:p.proposedAt});p.sessions=[];for(const [i,id]of ['luna','iris','atlas','luna'].entries()){if(finishing&&i===3)break;const stage=i===0?0:i<3?1:2,at=base-(5-i)*86400000;if(!wallet.processed.includes(core.townProjectMaterialKey(stage)))wallet=economy.postCoins(wallet,{id:core.townProjectMaterialKey(stage),from:'town-projects',to:'supplies',amount:[6,30,12][stage],note:'Actual stage materials',at:iso(at-1000)});p.sessions.push({id:`past-${i}`,actor:id,stage,day:load('src/core/clock.ts').journalClock(new Date(at),zone).date,startedAt:iso(at),completedAt:iso(at+45000)});}if(!finishing)p.completedAt=p.sessions[3].completedAt;return {economy:wallet,residentTownProjects:{project:p,checked:{},uses:[]}};}
test('completed pavilion becomes a real reading destination without changing project credit or coins',async()=>{
 const h=runtime(async()=>'{"action":"read","reason":"I would enjoy a quiet reading pause."}',completedRoom());h.allow(['iris']);await h.run();assert.ok(h.session);h.step(110000);assert.equal(h.session,undefined);assert.equal(h.state.uses.length,1);assert.equal(h.state.uses[0].kind,'read');assert.equal(h.state.project.sessions.length,4);assert.equal(h.room.current.economy.balances['town-projects'],0);assert.equal(h.done.length,1);assert.equal(Array.from(h.done[0][3]).join(','),'iris');assert.ok(h.done[0][2].includes('No book or project was completed'));
});

test('a pavilion visit keeps its real walk and finish while the player watches another home',async()=>{
 const h=runtime(async()=>'{"action":"read","reason":"A quiet reading pause."}',completedRoom());h.allow(['iris']);h.options.area='mira-home';await h.run();assert.ok(h.session);h.step(1200);h.options.area='office';h.step(110000);assert.equal(h.done.length,1);assert.equal(h.session,undefined);assert.equal(h.state.uses.length,1);assert.equal(h.state.project.sessions.length,4);
});
test('quiet pavilion company requires both own-model choices, two actual walks and time together',async()=>{
 for(const reply of ['welcome','space']){const h=runtime(async(_id,_p,_s,n)=>n===1?'{"action":"quiet","reason":"I would like company here."}':JSON.stringify({choice:reply}),completedRoom());h.allow(['luna','iris']);await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'luna,iris');if(reply==='space'){assert.equal(h.session,undefined);assert.equal(h.state.uses.length,0);continue;}assert.ok(h.session);h.step(1500);assert.equal(h.state.uses.length,0);h.step(110000);assert.equal(h.session,undefined);assert.equal(h.state.uses.length,1);assert.equal(Array.from(h.state.uses[0].actors).join(','),'luna,iris');assert.equal(h.done.length,1);}
});
test('Mira can finish book cards only with Luna actually nearby and free',async()=>{
 for(const accompanied of [false,true]){const room=completedRoom(true);room.residentTownProjects.project.members.push({actor:'mira',roles:['decorate'],at:room.residentTownProjects.project.proposedAt,reason:'I would like to draw book cards.'});const h=runtime(async()=>'{"action":"work","reason":"I can draw the book cards."}',room);h.jump(-2*3600000);h.people.mira={area:'park',point:{x:70,y:66},walking:false};h.people.luna.point={x:73,y:69};h.allow(accompanied?['mira','luna']:['mira']);h.room.current.residentTownProjects.checked.luna=iso(base-2*3600000);await h.run();if(!accompanied){assert.equal(h.session,undefined);continue;}assert.equal(Object.keys(h.session.actors).join(','),'mira');h.step(110000);assert.ok(h.state.project.completedAt);assert.equal(h.state.project.sessions[3].actor,'mira');}
});

test('residents stop donating once all remaining materials are funded',()=>{const room={economy:funded()};assert.equal(core.townProjectFundingNeed(room),0);assert.equal(core.donateTownProject(room,'luna','unneeded',iso(base)),undefined);const bought=core.buyTownProjectMaterials(room,0,iso(base));assert.ok(bought);assert.equal(core.townProjectFundingNeed({...room,...bought}),0);});
