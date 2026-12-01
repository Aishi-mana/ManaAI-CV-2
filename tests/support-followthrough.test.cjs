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





const load=loader(),protocol=load('src/core/supportFollowthrough.ts'),gentle=load('src/core/gentleCheckins.ts'),base=Date.parse('2026-11-29T09:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
function memories(){return [7,8].map(day=>({id:`real-park-${day}:luna:lyra`,owner:'luna',with:'lyra',at:iso(base-day*86400000),activity:'Park sketching',fact:'We spent a little time together by the park.'}));}
function presence(area='park'){return {luna:{area,point:{x:30,y:65},walking:false},lyra:{area,point:{x:40,y:68},walking:false}};}
function request(kind='quiet-company',patch={}){return {sourceId:`accepted-${kind}`,owner:'lyra',friend:'luna',attemptedAt:iso(base-12000),completedAt:iso(base),reply:kind==='space'?'space':'share',openingText:kind==='listen'?'Would you like me to listen now?':'Would quiet company help now?',offeredSupport:kind==='listen'?'listen':'quiet-company',replyText:kind==='space'?'I would like some space now.':'Yes, that would help now.',acceptedSupport:kind,supportState:kind==='space'?'completed':'accepted',...(kind==='space'?{supportFinishedAt:iso(base)}:{}),...patch};}
function messages(){return [{id:'tired-day',contact:'iris',from:'iris',at:iso(base-9*3600000),text:"I'm a bit tired today."},{id:'ack',contact:'iris',from:'mana',at:iso(base-8*3600000),text:'Thank you for telling me.'}];}
function actionHarness(decide,initial=[]){
 let clock=base,cursor=0,api;const tasks=new Map();const slots=[],effects=[],intervals=[],listeners=new Map(),calls=[],done=[];class Clock extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(t,fn)=>listeners.set(t,fn),removeEventListener:t=>listeners.delete(t)};
 const room={current:{sharedMemories:memories(),quietCompany:[],gentleCheckins:initial}},people=presence();const options={enabled:true,ready:true,busy:false,sheltering:false,area:'park',events:[],presence:()=>people,free:()=>true,mode:()=>undefined,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide?decide(id,prompt,signal,calls.length):JSON.stringify({choice:prompt.includes('Choose welcome or space')?'welcome':'join'});},done:(...a)=>done.push(a)};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const math=Object.create(Math);math.random=()=>0;
 const hook=loader({react,'./useSceneTask':{useSceneTask:(enabled,_r,ms,_l,fn)=>tasks.set(ms,{enabled,fn})},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,Math:math,document:doc,performance:{now:()=>clock-base},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){}}})('src/components/useQuietCompany.ts').useQuietCompany;
 const lease={current:undefined},render=()=>{cursor=0;api=hook(room,zone,lease,()=>options);effects.splice(0).forEach(fn=>fn());};render();
 return {room,people,options,doc,calls,done,render,get session(){return api.session;},get supportOptions(){return api.supportOptions;},run:async(ms=180000)=>{const task=tasks.get(ms);if(task.enabled)await task.fn(new AbortController().signal);render();},step:ms=>{for(let n=0;n<ms;n+=150){clock+=150;intervals.forEach(fn=>fn());render();}},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},jump:ms=>{clock+=ms;intervals.forEach(fn=>fn());render();}};
}
function checkinHarness({decide}={}){
 let clock=base+45*60000,cursor=0,run,tree,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],listeners=new Map(),calls=[],done=[];
 const anchors={mana:{},iris:{}},root={busy:false};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
 const plans=[];const props={root:{current:root},room:{current:{characterGatherings:plans,workforcePhone:messages(),gentleCheckins:[]}},area:'cafe',timeZone:'Asia/Singapore',active:true,ready:true,lease:{current:undefined},presence:()=>people,free:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});if(decide)return decide(id,prompt,signal,calls.length);return JSON.stringify(prompt.includes('You are Mana, now actually near')?{action:'ask',text:'How are you doing today?'}:{action:'share',text:'I am taking things gently today. Thanks for asking.'});},done:(...args)=>done.push(args)};
 const people={mana:{area:'cafe',point:{x:45,y:75},walking:false},iris:{area:'cafe',point:{x:48,y:75},walking:false}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const jsx=(type,props)=>({type,props});
 const Component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_a,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:Clock,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/GentleCheckinScene.tsx').default;
 const render=()=>{cursor=0;tree=Component(props);effects.splice(0).forEach(fn=>fn());return tree;};render();
 return {props,people,root,doc,calls,done,anchors,render,get tree(){return tree;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},advance:ms=>{clock+=ms;render();},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t]of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}




test('support needs a fresh spoken offer and explicit matching acceptance, never a preference or hidden flag',()=>{
 const offer={action:'ask',support:'quiet-company',text:'Would quiet company help now?'};
 assert.equal(protocol.acceptedSupport(offer,{action:'share',support:'quiet-company',text:'Yes, that would help now.'}),'quiet-company');
 for(const reply of [{action:'share',support:'quiet-company',text:'Quiet company helps me.'},{action:'share',support:'quiet-company',text:'Maybe later.'},{action:'share',support:'listen',text:'Yes, please.'},{action:'brief',support:'quiet-company',text:'Yes.'}])assert.equal(protocol.acceptedSupport(offer,reply),undefined);
 assert.equal(protocol.acceptedSupport({...offer,text:'How are you?'},{action:'share',support:'quiet-company',text:'Yes.'}),undefined);
 assert.equal(protocol.acceptedSupport(offer,{action:'space',support:'space',text:'I would rather not discuss it.'}),undefined);assert.equal(protocol.acceptedSupport(offer,{action:'space',support:'space',text:'I would like some space now.'}),'space');
 assert.equal(gentle.validateGentleCheckins([request('quiet-company',{replyText:'Quiet company helps me.'})])[0].acceptedSupport,undefined);
 assert.equal(gentle.validateGentleCheckins([request('listen',{supportState:'completed',supportFinishedAt:iso(base+30000)})])[0].acceptedSupport,undefined,'no listening completion without actual saved lines');
 assert.equal(gentle.validateGentleCheckins([request('quiet-company',{supportState:'completed',supportFinishedAt:iso(base+1000)})])[0].acceptedSupport,undefined,'acceptance is not a completed pause');
});
test('a check-in records agreement only after both lines actually finish, and only offers currently supported actions',async()=>{
 const h=checkinHarness({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',support:'quiet-company',text:'Would quiet company help now?'}:{action:'share',support:'quiet-company',text:'Yes, that would help now.'})});h.props.supportChoices=()=>['quiet-company','listen'];h.step(30000);await h.run();assert.equal(h.props.room.current.gentleCheckins[0].acceptedSupport,undefined);h.step(6000);assert.equal(h.props.room.current.gentleCheckins[0].acceptedSupport,undefined);h.step(6000);assert.equal(h.props.room.current.gentleCheckins[0].acceptedSupport,'quiet-company');assert.equal(h.props.room.current.gentleCheckins[0].supportState,'accepted');
 const unavailable=checkinHarness({decide:async()=>'{"action":"ask","support":"listen","text":"Would you like me to listen now?"}'});unavailable.props.supportChoices=()=>[];unavailable.step(30000);await unavailable.run();assert.equal(unavailable.calls.length,1);assert.equal(unavailable.tree,null);assert.equal(unavailable.done.length,0);
});
test('accepted quiet support walks over, spends thirty seconds and returns before recording actual follow-through',async()=>{
 const h=actionHarness();h.room.current.gentleCheckins=[request()];h.step(150);assert.equal(h.room.current.gentleCheckins[0].supportState,'doing');assert.equal(h.session.choice.first,'luna');assert.equal(h.session.choice.second,'lyra');assert.equal(h.done.length,0);h.step(10000);assert.equal(h.done.length,0);h.step(65000);assert.equal(h.done.length,1);assert.equal(h.session,undefined);assert.equal(h.room.current.gentleCheckins[0].supportState,'completed');assert.match(h.done[0][1],/walked over/);assert.equal(h.calls.length,0,'the earlier explicit agreement is sufficient; no repeated acceptance question');
 const saved=load('src/core/companionRoom.ts').validateRoom(h.room.current);assert.equal(saved.gentleCheckins[0].supportState,'completed');
});
test('listening waits for real arrival and both own-model lines, without turning waiting time into fulfillment',async()=>{
 const h=actionHarness(async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'share',text:'I would like a little time to put my thoughts into words.'}:{action:'reply',text:'I am listening. Take your time.'}));h.room.current.gentleCheckins=[request('listen')];h.step(150);await h.run(1000);assert.equal(h.calls.length,0,'no listening speech while walking');for(let i=0;i<200&&h.session.phase!=='together';i++)h.step(150);h.step(45000);assert.equal(h.done.length,0,'waiting silently never finishes a promised listening conversation');await h.run(1000);assert.equal(h.calls.map(c=>c.id).join(','),'lyra,luna');assert.equal(h.session.listening.phase,0);h.step(6000);assert.equal(h.session.listening.phase,1);assert.equal(h.done.length,0);h.step(6000);assert.equal(h.done.length,1);assert.equal(h.room.current.gentleCheckins[0].supportState,'completed');assert.equal(h.room.current.gentleCheckins[0].supportLines.map(l=>l.speaker).join(','),'lyra,luna');h.step(15000);assert.equal(h.session,undefined);assert.match(h.done[0][1],/made time to listen/);
});
test('a change of mind or failed listening model ends the attempt without pretending support happened',async()=>{
 for(const decide of [async()=>'{"action":"space"}',async()=>{throw new Error('offline');}]){const h=actionHarness(decide);h.room.current.gentleCheckins=[request('listen')];h.step(150);for(let i=0;i<200&&h.session.phase!=='together';i++)h.step(150);await h.run(1000);h.step(15000);assert.equal(h.done.length,0);assert.equal(h.room.current.gentleCheckins[0].supportState,'interrupted');}
});

test('accepted listening continues on the residents’ map while the observer changes homes',async()=>{
 const h=actionHarness(async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'share',text:'I would like a quiet moment to talk.'}:{action:'reply',text:'I am listening.'}));h.options.area='mira-home';h.room.current.gentleCheckins=[request('listen')];h.step(150);for(let i=0;i<200&&h.session.phase!=='together';i++)h.step(150);await h.run(1000);h.options.area='office';h.step(30000);assert.equal(h.done.length,1);assert.equal(h.room.current.gentleCheckins[0].supportState,'completed');assert.equal(h.room.current.gentleCheckins[0].supportLines.length,2);
});
test('work, weather, overlays, hidden time, forgotten agreements and restart never grant completion or replay old consent',async()=>{
 for(const interrupt of [h=>h.options.busy=true,h=>h.options.sheltering=true,h=>h.doc.modal=true,h=>h.hide(),h=>h.jump(60000),h=>h.room.current.gentleCheckins=[]]){const h=actionHarness();h.room.current.gentleCheckins=[request()];h.step(150);h.step(3000);interrupt(h);h.step(80000);assert.equal(h.done.length,0);assert.ok(!h.room.current.gentleCheckins.some(r=>r.supportState==='completed'));}
 const restart=actionHarness(undefined,[request()]);assert.equal(restart.room.current.gentleCheckins[0].supportState,'interrupted');restart.step(60000);assert.equal(restart.session,undefined);assert.equal(restart.done.length,0);
 const blocked=actionHarness();blocked.people.lyra.area='office';blocked.room.current.gentleCheckins=[request()];blocked.step(150);assert.equal(blocked.session,undefined);assert.equal(blocked.room.current.gentleCheckins[0].supportState,'interrupted');
});
test('a freshly spoken space request prevents further automated quiet approaches for that pair without moving or labeling anyone',async()=>{
 const h=checkinHarness({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'How are you doing today?'}:{action:'space',support:'space',text:'I would like some space now.'})});h.step(30000);await h.run();h.step(12000);assert.equal(h.props.room.current.gentleCheckins[0].acceptedSupport,'space');assert.equal(h.props.room.current.gentleCheckins[0].supportState,'completed');
 const record=gentle.validateGentleCheckins([request('space')]);assert.equal(protocol.supportSpaceActive(record,'luna','lyra',base),true);assert.equal(protocol.supportSpaceActive(record,'luna','iris',base),false);assert.equal(protocol.supportSpaceActive(record,'luna','lyra',base+7*3600000),false);
 const quiet=actionHarness();quiet.room.current.gentleCheckins=record;await quiet.run();assert.equal(quiet.calls.length,0);assert.equal(quiet.session,undefined);assert.equal(quiet.done.length,0);
 const jsx=(type,props)=>({type,props}),view=loader({'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/SupportFollowthrough.tsx').default;assert.match(JSON.stringify(view({room:{gentleCheckins:record}})),/further automated approaches pause/);
});
