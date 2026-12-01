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




const load=loader(),projectCore=load('src/core/residentTownProjects.ts'),base=Date.parse('2026-11-29T09:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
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

const care=load('src/core/pavilionCare.ts');
function usedRoom(count=8){const room=completedRoom();room.residentTownProjects.uses=Array.from({length:count},(_,i)=>({id:`reading-${i}`,actors:['luna'],kind:'read',at:iso(base-3600000+(i*60000))}));room.townPlaceRoutines={opinions:room.residentTownProjects.uses.map(u=>({useId:u.id,actor:'luna',attemptedAt:iso(Date.parse(u.at)+1000)})),attempts:[],habits:[],occurrences:[]};return room;}
const model=(action,reply='welcome')=>async(id,p)=>p.includes('asks for help at the reading pavilion')?JSON.stringify({choice:reply}):JSON.stringify({action,reason:'The book basket is empty; I would like to help.'});
test('care comes from real completed visits, not elapsed time, and requires evidence and paid supplies on reload',()=>{
 assert.equal(care.pavilionCareNeeds([]).length,0);assert.equal(care.pavilionCareNeeds(usedRoom(2).residentTownProjects.uses).length,0);
 const room=usedRoom(),needs=care.pavilionCareNeeds(room.residentTownProjects.uses);assert.equal(needs.length,3);
 const n=needs.find(n=>n.kind==='books'),record={id:n.key,kind:n.kind,actors:['luna'],sources:n.sources,reason:'Restock for the next reader.',startedAt:iso(base),completedAt:iso(base+45000)};
 assert.equal(care.validatePavilionCare([record],room.residentTownProjects.uses,[],base+45000).length,0);
 assert.equal(care.validatePavilionCare([record],room.residentTownProjects.uses,[n.key],base+45000).length,1);
 for(const bad of [{...record,completedAt:iso(base+1000)},{...record,sources:['made-up']},{...record,actors:['luna','luna']},{...record,kind:'cushions',actors:['mana']}])assert.equal(care.validatePavilionCare([bad],room.residentTownProjects.uses,[n.key],base+45000).length,0);
});
test('a real walk and stationary care session restock books, charge once and persist without earning another visit',async()=>{
 const h=runtime(model('care-books'),usedRoom());await h.run();assert.equal(h.session.kind,'care');const coins=h.room.current.economy.balances.luna;assert.equal(h.state.care,undefined);assert.equal(coins,60);
 h.step(1500);assert.equal(h.state.care,undefined);h.step(110000);assert.equal(h.state.care.length,1);assert.equal(h.state.care[0].kind,'books');assert.equal(h.state.uses.length,8);assert.equal(h.room.current.economy.balances.luna,coins-4);assert.equal(h.done.length,1);
 const reload=load('src/core/companionRoom.ts').validateRoom(h.room.current);assert.equal(reload.residentTownProjects.care.length,1);assert.ok(!care.pavilionCareNeeds(h.state.uses,h.state.care).some(n=>n.kind==='books'));assert.equal(h.session,undefined);
});
test('help needs a fresh friend agreement, distinct walks and both arrivals before completion',async()=>{
 for(const reply of ['space','malformed']){const h=runtime(model('help-tidy',reply),usedRoom());h.allow(['luna','iris']);await h.run();assert.equal(h.session,undefined);assert.equal(h.state.care,undefined);assert.equal(h.done.length,0);}
 const h=runtime(model('help-tidy'),usedRoom());h.allow(['luna','iris']);await h.run();assert.equal(Object.keys(h.session.actors).join(','),'luna,iris');h.step(110000);assert.equal(h.state.care.length,1);assert.equal(h.state.care[0].actors.join(','),'luna,iris');assert.equal(h.room.current.economy.balances.luna,60);assert.equal(h.room.current.economy.balances.iris,60);
});
test('rest, rain, hidden time and changed needs cancel care without a false completion',async()=>{
 for(const interrupt of [h=>h.hide(),h=>h.options.sheltering=true,h=>h.options.mode=()=> 'rest',h=>h.doc.modal=true,h=>h.room.current.residentTownProjects.uses=[]]){const h=runtime(model('care-tidy'),usedRoom());await h.run();h.step(1500);interrupt(h);h.step(110000);assert.equal(h.state.care,undefined);assert.equal(h.done.length,0);}
});
test('savings and insufficient funds suppress paid care; money lost during the walk prevents purchase',async()=>{
 const room=usedRoom();room.economy.balances.luna=2;const no=runtime(model('care-books'),room);await no.run();assert.equal(no.session,undefined);assert.equal(no.room.current.economy.balances.luna,2);
 const reserved=usedRoom();reserved.economy.balances.luna=96;reserved.homeImprovements={checked:{},goals:[{id:'lamp',owner:'luna',item:'lamp',spot:'left',createdAt:iso(base-86400000),reason:'My own lamp.'}]};const saving=runtime(model('care-books'),reserved);await saving.run();assert.equal(saving.session,undefined);assert.equal(saving.room.current.economy.balances.luna,96);
 const h=runtime(model('care-books'),usedRoom());await h.run();h.room.current.economy.balances.luna=0;h.step(110000);assert.equal(h.state.care,undefined);assert.equal(h.done.length,0);assert.equal(h.room.current.economy.receipts.filter(r=>r.id.startsWith('pavilion-care:')).length,0);
});
test('late help replies never start care after the situation changes',async()=>{
 let release;const h=runtime(async(id,p)=>p.includes('asks for help at the reading pavilion')?new Promise(r=>release=r):JSON.stringify({action:'help-books',reason:'Could you help refill the basket?'}),usedRoom());h.allow(['luna','iris']);const pending=h.run();for(let i=0;i<10&&!release;i++)await Promise.resolve();assert.ok(release);h.options.sheltering=true;release('{"choice":"welcome"}');await pending;assert.equal(h.session,undefined);assert.equal(h.done.length,0);
});

test('interrupted paid care keeps supplies for a later retry without a second charge',async()=>{
 const h=runtime(model('care-books'),usedRoom());await h.run();for(let i=0;i<200&&h.session?.phase==='walking';i++)h.step(150);
 assert.equal(h.session.phase,'working');assert.equal(h.room.current.economy.balances.luna,56);h.hide();h.step(100000);assert.equal(h.state.care,undefined);
 h.room.current.economy.balances.luna=0;h.jump(86400000);const extra={id:'later-real-visit',actors:['luna'],kind:'read',at:iso(h.now-60000)};h.room.current.residentTownProjects.uses.push(extra);h.room.current.townPlaceRoutines.opinions.push({useId:extra.id,actor:'luna',attemptedAt:iso(h.now-1000)});await h.run();assert.equal(h.session?.kind,'care');h.step(110000);assert.equal(h.state.care.length,1);assert.equal(care.pavilionCareSupplyCredit('books',h.room.current.economy.processed,[]),undefined,'completed supplies stay consumed after history pruning');assert.equal(h.room.current.economy.balances.luna,0);assert.equal(h.room.current.economy.receipts.filter(r=>r.id.startsWith('pavilion-care:')).length,1);
});
test('children never mend cushions and cannot start unsupervised care',async()=>{
 const room=usedRoom();room.residentTownProjects.uses.forEach(u=>u.actors=['mana']);room.townPlaceRoutines.opinions.forEach(o=>o.actor='mana');
 for(const action of ['care-cushions','care-tidy']){const h=runtime(model(action),room);h.people.mana={area:'park',point:{x:70,y:66},walking:false};h.allow(['mana']);await h.run();assert.equal(h.session,undefined);}
});

test('pruning old visits preserves recent care and does not make the pavilion perpetually dirty',()=>{
 const uses=Array.from({length:125},(_,i)=>({id:`u-${i}`,at:iso(base+i*60000)}));let records=[];
 for(const count of [120,123]){const n=care.pavilionCareNeeds(uses.slice(0,count),records).find(n=>n.kind==='tidy');const at=Date.parse(uses[count-1].at)+1000;records.push({id:n.key,kind:n.kind,sources:n.sources,actors:['luna'],reason:'Put the books away.',startedAt:iso(at),completedAt:iso(at+45000)});}
 const validated=care.validatePavilionCare(records,uses.slice(-120),[],base+130*60000);assert.equal(validated.length,2);assert.equal(care.pavilionCareNeeds(uses.slice(-120),validated).some(n=>n.kind==='tidy'),false);
});
