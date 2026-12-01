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





const load=loader(),core=load('src/core/residentTeaching.ts'),base=Date.parse('2026-11-29T06:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
function lesson(){return {id:'lesson-real',subject:'sketch',teacher:'luna',learner:'mira',area:'park',attemptedAt:iso(base-100000),result:'completed',tip:'shapes',offer:'Would you like to try simple shapes?',reply:'Yes, I want to draw a leaf.',agreedAt:iso(base-99000),startedAt:iso(base-90000),completedAt:iso(base-45000)};}

test('a decline in another activity pauses optional lessons without removing learned skills',async()=>{
 const h=runtime(undefined,{residentLessons:{lessons:[lesson()],practice:[]}});h.room.current=load('src/core/residentBoundaries.ts').withResidentBoundary(h.room.current,'luna','mira','other-decline',base);
 await h.run();assert.equal(h.calls.length,0);assert.equal(h.session,undefined);assert.equal(h.state.lessons.filter(l=>l.result==='completed').length,1);
 h.jump(86400000);await h.run();assert.ok(h.calls.length>0,'the teacher can consider a fresh optional offer after the pause');
});
function runtime(decide,initial={}){
 let clock=base,cursor=0,task,api;const slots=[],effects=[],intervals=[],listeners=new Map(),calls=[],done=[];class Clock extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(t,fn)=>listeners.set(t,fn),removeEventListener:t=>listeners.delete(t)};
 const room={current:initial},people={luna:{area:'park',point:{x:40,y:68},walking:false},mira:{area:'park',point:{x:52,y:68},walking:false}};let allowed=new Set(['luna','mira']);
 const options={enabled:true,ready:true,busy:false,speechBusy:false,sheltering:false,area:'park',events:[],presence:()=>people,free:id=>allowed.has(id),social:()=>true,mode:()=>undefined,onDutyTeacher:()=>false,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide?decide(id,prompt,signal,calls.length):prompt.includes('offer one small lesson')?JSON.stringify({action:'offer',tip:'shapes',text:'Would you like to try sketching simple shapes?'}):JSON.stringify({choice:'join',text:'Yes, I would like to try.'});},done:(...a)=>done.push(a)};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};
 const hook=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>task=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,document:doc,performance:{now:()=>clock-base},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){}}})('src/components/useResidentTeaching.ts').useResidentTeaching;
 const lease={current:undefined},render=()=>{cursor=0;api=hook(room,zone,lease,()=>options);effects.splice(0).forEach(fn=>fn());};render();
 return {room,people,options,doc,calls,done,render,get session(){return api.session;},get now(){return clock;},get state(){return core.validateResidentLessons(room.current.residentLessons,clock);},get api(){return api;},allow:ids=>allowed=new Set(ids),run:async()=>{await task(new AbortController().signal);render();},step:ms=>{for(let n=0;n<ms;n+=150){clock+=150;intervals.forEach(fn=>fn());render();}},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},jump:ms=>{clock+=ms;intervals.forEach(fn=>fn());render();}};
}
test('lessons preserve actual teacher identities, child supervision and specific supported tips',()=>{
 assert.equal(core.teachingSubjects.repairs.teacher,'tessa');assert.equal(core.lessonPair('repairs','bram','atlas'),false);assert.equal(core.lessonPair('repairs','tessa','mana'),false);assert.equal(core.lessonPair('reading','lyra','mira'),false);assert.equal(core.lessonPair('sketch','luna','mira'),true);
 const good=lesson();assert.equal(core.validateResidentLessons({lessons:[good]},base).lessons.length,1);
 for(const patch of [{teacher:'bram'},{tip:'invented'},{completedAt:iso(base-80000)},{reply:''},{agreedAt:iso(base+1)}])assert.equal(core.validateResidentLessons({lessons:[{...good,...patch}]},base).lessons.length,0);
 assert.equal(core.readTeachingOffer('{"action":"offer","tip":"mastery","text":"Try this?"}','sketch'),undefined);assert.equal(core.readTeachingReply('{"choice":"join"}'),undefined);
});

test('a real lesson can start off-screen and changing the viewed map does not cancel practice or duplicate completion',async()=>{
 const h=runtime();h.options.area='mira-home';await h.run();assert.ok(h.session);h.step(1200);h.options.area='office';h.step(110000);assert.equal(h.done.length,1);assert.equal(h.state.lessons[0].result,'completed');assert.equal(h.session,undefined);h.options.area='park';await h.run();assert.equal(h.done.length,1);
});
test('two own-model choices lead to real arrival, separate demonstration and 45 seconds of practice',async()=>{
 const h=runtime();await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'luna,mira');assert.equal(h.session.phase,'walking');assert.equal(h.state.lessons[0].result,'accepted');h.step(1500);assert.equal(h.done.length,0);
 for(let i=0;i<300&&h.session?.phase!=='demo';i++)h.step(150);assert.equal(h.session.phase,'demo');assert.ok(h.api.line('luna').includes('large simple shapes'));assert.equal(h.api.line('mira'),undefined);
 h.step(6100);assert.ok(h.api.line('mira'));h.step(6100);assert.equal(h.session.phase,'practice');h.step(40000);assert.equal(h.done.length,0);h.step(60000);assert.equal(h.session,undefined);assert.equal(h.done.length,1);assert.equal(h.state.lessons[0].result,'completed');assert.equal(h.state.practice.length,0);
 const saved=load('src/core/companionRoom.ts').validateRoom(h.room.current);assert.equal(saved.residentLessons.lessons[0].tip,'shapes');assert.ok(h.api.context('mira')[0].includes('Luna'));assert.equal(h.api.context('atlas').length,0);
});
test('teacher waiting, learner declining and malformed decisions never become acquired skills',async()=>{
 for(const [teacher,learner,result]of [['wait','join','wait'],['offer','decline','declined'],['bad','join','considered'],['offer','bad','considered']]){
  const h=runtime(async(_id,p)=>p.includes('offer one small lesson')?teacher==='bad'?'bad JSON':JSON.stringify({action:teacher,tip:'shapes',text:'Would you like to draw?'}):learner==='bad'?'bad JSON':JSON.stringify({choice:learner,text:'I prefer my own activity.'}));await h.run();assert.equal(h.session,undefined);assert.equal(h.done.length,0);assert.equal(h.state.lessons[0].result,result);assert.equal(h.api.context('mira').length,0);await h.run();assert.equal(h.state.lessons.length,1);
 }
});
test('movement, rain, rest, hidden time, modal UI and a long pause cancel without lesson credit',async()=>{
 for(const interrupt of [h=>h.options.sheltering=true,h=>h.options.mode=()=> 'rest',h=>h.hide(),h=>h.doc.modal=true,h=>h.options.busy=true,h=>h.jump(100000)]){const h=runtime();await h.run();h.step(1200);interrupt(h);h.step(110000);assert.notEqual(h.state.lessons[0].result,'completed');assert.equal(h.done.length,0);}
});
test('late acceptance is discarded after an actor moves or a different plan becomes busy',async()=>{
 for(const interrupt of [h=>h.people.mira.point={x:80,y:80},h=>h.options.busy=true,h=>h.options.mode=()=> 'rest']){
  let release;const h=runtime(async(_id,p)=>p.includes('offer one small lesson')?'{"action":"offer","tip":"light","text":"Would you like a small drawing tip?"}':new Promise(r=>release=r));const pending=h.run();for(let i=0;i<10&&!release;i++)await Promise.resolve();assert.ok(release);interrupt(h);release('{"choice":"join","text":"Yes, please."}');await pending;assert.equal(h.session,undefined);assert.equal(h.done.length,0);
 }
});
test('later completed activities use only the matching learned tip and keep one practice per day',()=>{
 const state=core.validateResidentLessons({lessons:[lesson()]},base);assert.ok(core.lessonActivityWeight(state,'mira','sketch')>1);assert.equal(core.lessonActivityWeight(state,'mira','read'),1);assert.equal(core.lessonActivityWeight(state,'atlas','sketch'),1);
 assert.equal(core.recordLessonPractice(state,'mira','read','mira-home','unrelated',zone,base),state);
 const next=core.recordLessonPractice(state,'mira','sketch','mira-home','real-home-drawing',zone,base);assert.equal(next.practice.length,1);assert.equal(core.recordLessonPractice(next,'mira','sketch','mira-home','repeat',zone,base+1000),next);
 assert.equal(core.validateResidentLessons(next,base).practice.length,1);assert.ok(core.lessonContext(next,'mira')[0].includes('1 recorded'));assert.equal(core.validateResidentLessons({lessons:[],practice:next.practice},base).practice.length,0);
 const forged={...next.practice[0],at:lesson().attemptedAt};assert.equal(core.validateResidentLessons({lessons:[lesson()],practice:[forged]},base).practice.length,0);
});
test('a new session never resumes accepted work after reloading',()=>{const h=runtime(undefined,{residentLessons:{lessons:[{...lesson(),result:'accepted',completedAt:undefined,startedAt:undefined}],practice:[]}});assert.equal(h.session,undefined);assert.equal(h.state.lessons[0].result,'interrupted');});

test('completed lessons survive many later declined or considered opportunities',()=>{
 let state=core.validateResidentLessons({lessons:[lesson()]},base);for(let i=0;i<250;i++)state=core.validateResidentLessons({...state,lessons:[...state.lessons,{...lesson(),id:`wait-${i}`,result:'wait',attemptedAt:iso(base+i*86400000)}]},base+251*86400000);
 assert.equal(state.lessons.filter(l=>l.result==='completed').length,1);assert.equal(state.lessons.filter(l=>l.result!=='completed').length,60);assert.ok(core.lessonContext(state,'mira')[0].includes('simple shapes'));
});
test('Lyra can teach Mana in the real library geometry and Tessa can give an adult workshop demonstration',async()=>{
 for(const subject of ['reading','repairs']){
  const h=runtime(async(_id,p)=>p.includes('offer one small lesson')?JSON.stringify({action:'offer',tip:subject==='reading'?'pause':'inspect',text:'Would you like a small tip?'}):'{"choice":"join","text":"Yes, please."}');
  h.options.area=subject==='reading'?'library':'workshop';delete h.people.mira;delete h.people.luna;
  if(subject==='reading'){h.people.lyra={area:'library',point:{x:51,y:68},walking:false};h.people.mana={area:'library',point:{x:64,y:72},walking:false};h.allow(['lyra','mana']);}
  else{h.people.tessa={area:'workshop',point:{x:62,y:69},walking:false};h.people.luna={area:'workshop',point:{x:47,y:69},walking:false};h.allow(['luna']);h.options.onDutyTeacher=()=>true;h.jump(86400000);}
  await h.run();assert.equal(h.session?.choice.subject,subject);h.step(140000);assert.equal(h.done.length,1);assert.equal(h.state.lessons[0].result,'completed');assert.equal(h.room.current.economy,undefined,'lessons do not invent payments or wages');
 }
});

test('Tessa can teach an adult colleague already working at the workshop without cancelling other work',async()=>{
 const h=runtime(async(_id,p)=>p.includes('offer one small lesson')?'{"action":"offer","tip":"sort","text":"May I show you how I organize these loose sample parts?"}':'{"choice":"join","text":"Yes, a short demonstration would help."}');h.options.area='workshop';delete h.people.luna;delete h.people.mira;h.people.tessa={area:'workshop',point:{x:62,y:69},walking:false};h.people.orion={area:'workshop',point:{x:47,y:69},walking:false};h.allow([]);h.options.onDutyTeacher=()=>true;h.options.onDutyLearner=id=>id==='orion';h.jump(86400000);await h.run();assert.equal(h.session?.choice.learner,'orion');h.step(140000);assert.equal(h.done.length,1);h.api.recordPractice('orion','think','workshop','real-later-work');assert.equal(h.state.practice.length,1);
});

test('a workshop lesson cannot start near closing or continue on a frozen on-duty pose after hours',async()=>{
 for(const time of ['09:58:30','10:05:00']){const h=runtime();h.options.area='workshop';delete h.people.mira;h.people.luna={area:'workshop',point:{x:47,y:69},walking:false};h.people.tessa={area:'workshop',point:{x:62,y:69},walking:false};h.allow(['luna']);h.options.onDutyTeacher=()=>true;h.jump(Date.parse(`2026-11-30T${time}Z`)-h.now);await h.run();assert.equal(h.session,undefined);assert.equal(h.calls.length,0);}
});
