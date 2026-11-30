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




const load=loader(),support=load('src/core/supportPreferences.ts'),base=Date.parse('2026-11-30T02:00:00Z'),quietBase=Date.parse('2026-11-29T09:30:00Z'),iso=n=>new Date(n).toISOString(),zone='Asia/Singapore';
function messages(){return [{id:'shared-tired-day',contact:'iris',from:'iris',at:iso(base-9*3600000),text:"I'm a bit tired today."},{id:'mana-ack',contact:'iris',from:'mana',at:iso(base-8*3600000),text:'Thanks for telling me. A quiet break sounds nice.'}];}
function phonePreference(text='Quiet company helps me when I feel upset.',at=base-2*86400000){return [{id:`preference-${at}`,contact:'iris',from:'iris',at:iso(at),text},{id:`ack-${at}`,contact:'iris',from:'mana',at:iso(at+60000),text:'Thank you for telling me.'}];}
function spokenPreference(owner='lyra',friend='luna',text='Quiet company helps me.',at=quietBase-2*86400000){return {sourceId:`heard-${owner}-${at}`,owner,friend,attemptedAt:iso(at-60000),completedAt:iso(at),reply:'share',replyText:text};}
function memories(){return [7,8].map(day=>({id:`real-park-${day}:luna:lyra`,owner:'luna',with:'lyra',at:iso(base-day*86400000),activity:'Park sketching',fact:'We spent a little time together by the park.'}));}
function presence(area='park'){return {luna:{area,point:{x:30,y:65},walking:false},lyra:{area,point:{x:40,y:68},walking:false}};}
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



function quietHarness(decide){
 let clock=quietBase,cursor=0,task,api;const slots=[],effects=[],intervals=[],listeners=new Map(),calls=[],done=[];class Clock extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(t,fn)=>listeners.set(t,fn),removeEventListener:t=>listeners.delete(t)};
 const room={current:{sharedMemories:memories(),quietCompany:[]}},people=presence();const options={enabled:true,ready:true,busy:false,sheltering:false,area:'park',events:[],presence:()=>people,free:()=>true,mode:()=>undefined,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide?decide(id,prompt,signal,calls.length):JSON.stringify({choice:prompt.includes('Choose welcome or space')?'welcome':'join'});},done:(...a)=>done.push(a)};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const math=Object.create(Math);math.random=()=>0;
 const hook=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>task=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,Math:math,document:doc,performance:{now:()=>clock-base},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){}}})('src/components/useQuietCompany.ts').useQuietCompany;
 const lease={current:undefined},render=()=>{cursor=0;api=hook(room,zone,lease,()=>options);effects.splice(0).forEach(fn=>fn());};render();
 return {room,people,options,doc,calls,done,render,get session(){return api.session;},run:async()=>{await task(new AbortController().signal);render();},step:ms=>{for(let n=0;n<ms;n+=150){clock+=150;intervals.forEach(fn=>fn());render();}},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},jump:ms=>{clock+=ms;intervals.forEach(fn=>fn());render();}};
}

test('only explicit personal support preferences are learned, without reading moods, choices or third-person suggestions',()=>{
 for(const [text,kind]of [['Quiet company helps me when I am upset.','quiet-company'],['I prefer you just listen.','listen'],["I'd rather have some space today.",'space'],['Please ask me before joining.','ask-first'],['Thanks for asking, quiet company helps me.','quiet-company']])assert.equal(support.readSupportStatement(text)?.kind,kind,text);
 for(const text of ["I'm tired today.",'Luna likes quiet company.','You should get some space.','I prefer asking first.','I prefer quiet company or some space.','I prefer quiet company, but not today.','The narrator says “I prefer quiet company.”',"If I wanted help, I would ask.",'Could you just listen?'])assert.equal(support.readSupportStatement(text),undefined,text);
 assert.equal(support.knownSupportPreferences({gentleCheckins:[{...spokenPreference(),reply:'space',replyText:undefined}]},base).length,0,'an action is not a permanent preference');
});
test('only the friend who actually heard the words knows them, and forgotten sources remove the knowledge',()=>{
 const room={workforcePhone:phonePreference()},known=support.knownSupportPreferences(room,base);assert.equal(known.length,1);assert.equal(known[0].owner,'iris');assert.equal(known[0].knownBy,'mana');assert.match(support.supportPreferenceContext(room,'mana','iris',base),/Ask freshly/);assert.equal(support.supportPreferenceContext(room,'atlas','iris',base),'');assert.equal(support.supportPreferenceContext(room,'mana','luna',base),'');
 assert.equal(support.knownSupportPreferences({workforcePhone:room.workforcePhone.slice(0,1)},base).length,0);assert.equal(support.knownSupportPreferences({},base).length,0);
});
test('new statements replace old ones, one-time boundaries expire, and explicit retractions never revive old preferences',()=>{
 const old=phonePreference(),newer=phonePreference('I prefer you just listen.',base-3600000);assert.equal(support.knownSupportPreferences({workforcePhone:[...old,...newer]},base)[0].kind,'listen');
 const once=phonePreference("I'd rather have some space today.",base-3600000);assert.equal(support.knownSupportPreferences({workforcePhone:[...old,...once]},base)[0].temporary,true);assert.equal(support.knownSupportPreferences({workforcePhone:[...old,...once]},base+2*86400000).length,0);
 const clear=phonePreference('Please forget my earlier preference.',base-3600000);assert.equal(support.knownSupportPreferences({workforcePhone:[...old,...clear]},base).length,0);assert.equal(support.knownSupportPreferences({workforcePhone:[...old,...phonePreference('I no longer prefer quiet company.',base-3600000)]},base).length,0);
});
test('a check-in learns exact words only after both speech bubbles finish and survives reload without a core identity label',async()=>{
 const h=checkinHarness({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'Would quiet company help today?'}:{action:'share',text:'I prefer you just listen.'})});h.props.room.current.workforcePhone=[...phonePreference(),...messages()];h.step(30000);await h.run();assert.match(h.calls[0].prompt,/Remembered support preference/);assert.match(h.calls[0].prompt,/Quiet company helps me/);assert.equal(support.knownSupportPreferences(h.props.room.current,base+3600000)[0].kind,'quiet-company');h.step(6000);assert.equal(support.knownSupportPreferences(h.props.room.current,base+3600000)[0].kind,'quiet-company');h.step(6000);assert.equal(h.done.length,1);assert.equal(support.knownSupportPreferences(h.props.room.current,base+3600000)[0].kind,'listen');
 const saved=load('src/core/companionRoom.ts').validateRoom(h.props.room.current);assert.equal(saved.gentleCheckins[0].replyText,'I prefer you just listen.');assert.equal(support.knownSupportPreferences(saved,base+3600000)[0].kind,'listen');assert.equal(saved.coreMemories,undefined);
 const interrupted=checkinHarness({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'How are you doing?'}:{action:'share',text:'I prefer quiet company.'})});interrupted.step(30000);await interrupted.run();interrupted.hide();interrupted.step(12000);assert.equal(support.knownSupportPreferences(interrupted.props.room.current,base+3600000).length,0);
});
test('remembered quiet-company preferences still need fresh welcome and cannot bypass explicit ask-first requests',async()=>{
 const fresh=quietHarness(async(_id,_p,_s,n)=>JSON.stringify({choice:n===1?'join':'space'}));fresh.room.current.gentleCheckins=[spokenPreference()];await fresh.run();assert.match(fresh.calls[0].prompt,/Remembered support preference/);assert.match(fresh.calls[0].prompt,/Past preference is never permission/);assert.equal(fresh.calls.length,2);assert.equal(fresh.session,undefined);assert.equal(fresh.done.length,0);
 const ask=quietHarness();ask.room.current.gentleCheckins=[spokenPreference('lyra','luna','Please ask me before joining.'),spokenPreference('luna','lyra','Please ask me before joining.')];await ask.run();assert.equal(ask.calls.length,0);assert.equal(ask.session,undefined);
});
test('preference changes during an AI request discard the stale offer or question',async()=>{
 const quiet=quietHarness(async(_id,_p,_s,n)=>{if(n===1)return '{"choice":"join"}';quiet.room.current.gentleCheckins.push(spokenPreference('lyra','luna','I prefer space.',quietBase));return '{"choice":"welcome"}';});quiet.room.current.gentleCheckins=[spokenPreference()];await quiet.run();assert.equal(quiet.session,undefined);assert.equal(quiet.done.length,0);
 let release;const h=checkinHarness({decide:()=>new Promise(r=>release=r)});h.props.room.current.workforcePhone=[...phonePreference(),...messages()];h.step(30000);const pending=h.run();h.props.room.current.workforcePhone.push(...phonePreference('I prefer space.',base+40*60000));release('{"action":"ask","text":"Would quiet company help?"}');await pending;assert.equal(h.calls.length,1);assert.equal(h.tree,null);assert.equal(h.done.length,0);
});
test('the phone explains the actual quote and who heard it without presenting a standing agreement',()=>{
 const jsx=(type,props)=>({type,props}),component=loader({'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/SupportPreferences.tsx').default;const tree=component({room:{workforcePhone:phonePreference()},timeZone:zone});assert.match(JSON.stringify(tree),/Quiet company helps me/);assert.match(JSON.stringify(tree),/Heard by /);assert.match(JSON.stringify(tree),/Mana/);assert.match(JSON.stringify(tree),/ask each time/);assert.equal(component({room:{},timeZone:zone}),null);
});
