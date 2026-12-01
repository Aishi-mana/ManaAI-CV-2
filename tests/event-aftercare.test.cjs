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
const load=loader(),a=load('src/core/eventAftercare.ts'),e=load('src/core/sharedTownEvents.ts'),g=load('src/core/characterGatherings.ts'),now=new Date('2026-12-26T02:00:00Z'),zone='Asia/Singapore';
function event(){const v=e.createSharedTownEvent('winter-lantern','2026-12-21',new Date('2026-12-14T00:00:00Z'));return {...v,status:'completed',venue:'square',completedAt:'2026-12-21T10:20:00Z',attendees:['mana','orion','edda'],tasks:v.tasks.map(t=>({...t,acceptedAt:'2026-12-14T00:00:00Z',completedAt:'2026-12-20T00:00:00Z'}))};}
const pairs=[{first:'mana',second:'orion'}];
const choices=(events=[event()],history=[])=>a.afterEventChoices(events,pairs,history,zone,[],now);
function plan(c=choices()[0]){return {id:'after-test',host:c.host,guest:c.guest,kind:c.slot.kind,title:'',message:'Would you like to read together after our lantern evening?',reply:'I would like that.',createdAt:now.toISOString(),startsAt:c.slot.startsAt,endsAt:c.slot.endsAt,status:'planned',afterEvent:{eventId:c.eventId,definition:c.definition}};}
test('only actual co-attendees of a completed past event get recollections or follow-up choices',()=>{
 assert.ok(a.sharedAfterEvent([event()],'mana','orion',now.getTime()));assert.equal(a.sharedAfterEvent([event()],'mana','lyra',now.getTime()),undefined);
 for(const patch of [{status:'missed'},{status:'gathering'},{completedAt:'2026-12-27T00:00:00Z'},{completedAt:'2026-11-01T00:00:00Z'},{completedAt:'2026-12-26T01:00:00Z'}])assert.equal(choices([{...event(),...patch}]).length,0);
 assert.ok(choices().length);assert.ok(choices().every(c=>g.gatheringWindowAvailable(c.host,c.guest,c.slot.startsAt,c.slot.endsAt,zone,[])));assert.equal(choices([event()],[plan()]).length,0);
 const saved=g.validateCharacterGatherings([plan()]);assert.equal(saved.length,1);assert.ok(a.afterEventPlanGrounded(saved[0],[event()],now.getTime()));assert.equal(a.afterEventPlanGrounded(saved[0],[],now.getTime()),false);assert.equal(a.afterEventPlanGrounded(saved[0],[{...event(),attendees:['edda','mana','lyra']}],now.getTime()),false);
 assert.equal(g.validateCharacterGatherings([{...plan(),afterEvent:{eventId:'bad',definition:'unknown'}}]).length,0);
});
test('recollections need nearby stationary company and bounded persistent cooldowns',()=>{
 const people={mana:{area:'cafe',point:{x:45,y:75},walking:false},orion:{area:'cafe',point:{x:48,y:75},walking:false}};assert.ok(a.recallPairPresent('mana','orion',people));people.orion.walking=true;assert.equal(a.recallPairPresent('mana','orion',people),false);people.orion.walking=false;people.orion.area='park';assert.equal(a.recallPairPresent('mana','orion',people),false);
 const state=a.validateEventAftercare({lastAttemptAt:now.toISOString(),conversations:[{eventId:event().id,first:'mana',second:'orion',at:now.toISOString()}]},now.getTime());assert.equal(a.recallCooldown(state,now.getTime()+30000),false);assert.ok(a.recallCooldown(state,now.getTime()+6*3600000));assert.equal(a.canRecallEvent(a.validateEventAftercare(JSON.parse(JSON.stringify(state)),now.getTime()),event().id,'orion','mana'),false);assert.equal(a.readEventReply('{"share":false,"text":"Later."}'),undefined);assert.equal(a.readEventReply('{"share":true,"text":"That was a lovely evening."}'),'That was a lovely evening.');
});
test('ordinary chat keeps completed attendance in view even when several future stories are queued',()=>{
 const queued=['spring-picnic','summer-music','autumn-harvest'].map((id,i)=>e.createSharedTownEvent(id,`2027-0${i+4}-12`,now));
 const context=e.sharedEventContext([event(),...queued],'mana',now.getTime());assert.match(context,/Winter Lantern Festival/);assert.match(context,/"youAttended":true/);assert.match(e.sharedEventContext([event()],'lyra',now.getTime()),/"youAttended":false/);
});
function organizer(decide){
 let clock=now.getTime(),run,tick,started=0;const effects=[],calls=[],room={current:{sharedTownEvents:[event()]}};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const react={useRef:v=>({current:v}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:fn=>effects.push(fn)},math=Object.create(Math);math.random=()=>.1;
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,Math:math,document:{visibilityState:'visible'},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const options={extraPairs:pairs,room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:zone,events:[],lease:{current:undefined},socialAllowed:()=>true,free:id=>id==='mana'||id==='orion',decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide(id,prompt,signal);},start:()=>{started++;return true;},running:()=>true,cancel(){}};
 local('src/components/useCharacterGatherings.ts').useCharacterGatherings(options);effects.forEach(fn=>fn());return {room,options,calls,run:(signal=new AbortController().signal)=>run(signal),due:()=>{clock=Date.parse(room.current.characterGatherings[0].startsAt);tick();return started;}};
}
function propose(){const c=choices().find(c=>c.host==='mana');return JSON.stringify({id:c.id,text:'Would you like a quiet café break after our lantern evening?'});}
test('follow-up plans require both model agreements and retain their source through room saves',async()=>{
 const h=organizer(async id=>id==='mana'?propose():'{"accepted":true,"text":"Yes, let’s."}');await h.run();assert.equal(h.calls.length,2);assert.match(h.calls[1].prompt,/both actually attended/);const p=h.room.current.characterGatherings[0];assert.equal(p.afterEvent.eventId,event().id);assert.equal(p.status,'planned');assert.equal(p.completedAt,undefined);assert.equal(load('src/core/companionRoom.ts').validateRoom(h.room.current).characterGatherings[0].afterEvent.definition,'winter-lantern');assert.equal(h.due(),1);
});
test('declines and removed attendance after model consent leave normal routines unchanged',async()=>{
 const denied=organizer(async id=>id==='mana'?propose():'{"accepted":false,"text":"I will rest."}');await denied.run();assert.equal(denied.room.current.characterGatherings[0].status,'cancelled');assert.equal(denied.room.current.characterGatherings[0].startedAt,undefined);
 let stale;stale=organizer(async id=>{if(id==='mana')return propose();stale.room.current.sharedTownEvents=[];return '{"accepted":true,"text":"Yes."}';});await stale.run();assert.equal(stale.room.current.characterGatherings,undefined);
 const later=organizer(async id=>id==='mana'?propose():'{"accepted":true,"text":"Yes."}');await later.run();later.room.current.sharedTownEvents=[];assert.equal(later.due(),0);assert.equal(later.room.current.characterGatherings[0].status,'cancelled');
});
function conversation(decide=async id=>JSON.stringify({share:true,text:id==='mana'?'That lantern evening stayed with me.':'It was nice sharing it.'})){
 let clock=now.getTime(),cursor=0,run,tree,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],calls=[],anchors={mana:{},orion:{}},root={busy:false};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const props={root:{current:root},room:{current:{sharedTownEvents:[event()]}},area:'cafe',timeZone:zone,active:true,ready:true,lease:{current:undefined},presence:()=>people,free:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide(id,prompt,signal);}};
 const people={mana:{area:'cafe',point:{x:45,y:75},walking:false},orion:{area:'cafe',point:{x:48,y:75},walking:false}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};
 const jsx=(type,props)=>({type,props}),doc={visibilityState:'visible'};
 const component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:ClockDate,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/EventRecollections.tsx').default;
 const render=()=>{cursor=0;tree=component(props);effects.splice(0).forEach(fn=>fn());return tree;};render();
 return {props,people,root,doc,calls,render,get tree(){return tree;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t]of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}
test('two real attendees exchange both lines before the conversation is recorded, and a repeated event stays quiet',async()=>{
 const h=conversation();h.step(30000);await h.run();assert.equal(h.calls.length,2);assert.equal(h.tree.anchor!==undefined,true);assert.match(h.tree.props.children,/lantern evening/);assert.equal(h.props.room.current.eventAftercare.conversations.length,0);h.step(6000);assert.match(h.tree.props.children,/nice sharing/);h.step(6000);assert.equal(h.tree,null);assert.equal(h.props.room.current.eventAftercare.conversations.length,1);h.step(6*3600000);await h.run();assert.equal(h.calls.length,2);
});
test('movement, competing speech and stale AI replies never become completed recollections',async()=>{
 const moved=conversation();moved.step(30000);await moved.run();moved.people.orion.walking=true;moved.step(12000);assert.equal(moved.tree,null);assert.equal(moved.props.room.current.eventAftercare.conversations.length,0);
 const busy=conversation();busy.step(30000);busy.root.busy=true;await busy.run();assert.equal(busy.calls.length,0);
 let release;const late=conversation(()=>new Promise(r=>release=r));late.step(30000);const pending=late.run();late.props.room.current.sharedTownEvents=[];release('{"share":true,"text":"That evening was nice."}');await pending;assert.equal(late.calls.length,1);assert.equal(late.tree,null);assert.equal(late.props.room.current.eventAftercare.conversations.length,0);assert.ok(late.props.room.current.eventAftercare.lastAttemptAt);
});
