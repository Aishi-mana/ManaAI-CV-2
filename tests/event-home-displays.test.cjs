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
      console, Array, TextDecoder, TextEncoder, AbortSignal, AbortController, DOMException, ...globals }, { filename: file });
    return module.exports;
  }
  return load;
}
const load=loader(),d=load('src/core/eventHomeDisplays.ts'),e=load('src/core/sharedTownEvents.ts'),now=new Date('2026-12-26T02:00:00Z'),day=86400000;
function event(id='winter-lantern',date='2026-12-21'){const v=e.createSharedTownEvent(id,date,new Date('2026-12-01T00:00:00Z'));return {...v,status:'completed',venue:'square',completedAt:date+'T10:20:00Z',attendees:['mana','orion','edda'],tasks:Array.from(v.tasks,t=>({...t,acceptedAt:'2026-12-01T00:00:00Z',completedAt:date+'T09:00:00Z'}))};}
const pick=(state=d.validateEventHomeDisplays(undefined,now.getTime()),owner='mana',source=event(),at=now)=>d.chooseEventDisplay(state,owner,source.id,'I would like a reminder of sharing that evening.',[source],at);
test('only completed attended stories can become home reminders, with no invented gifts or duplicated items',()=>{
 const state=pick();assert.equal(state.choices.length,1);assert.equal(d.selectedEventDisplays(state,[event()],now.getTime())[0].kind,'event-lantern');assert.equal(pick(state).choices.length,1);
 for(const bad of [{...event(),status:'missed'},{...event(),status:'gathering'},{...event(),completedAt:'2026-12-27T00:00:00Z'},{...event(),attendees:['edda','luna','lyra']}])assert.equal(d.chooseEventDisplay(d.validateEventHomeDisplays(), 'mana',bad.id,'A reminder.',[bad],now),undefined);
 assert.equal(d.eventDisplayOptions([event()],'lyra',now.getTime()).length,0);assert.equal(d.readEventDisplay('{"id":"invented","reason":"A reminder."}',[event()]),undefined);
 assert.equal(d.selectedEventDisplays(state,[],now.getTime()).length,0);assert.equal(d.selectedEventDisplays(state,[{...event(),attendees:['edda','luna','lyra']}],now.getTime()).length,0);
 const k=d.selectedEventDisplays(state,[event()],now.getTime())[0];assert.match(load('src/core/activityKeepsakes.ts').projectKeepsakeReflection(k),/actually attended/);assert.match(load('src/core/activityKeepsakes.ts').projectKeepsakeReflection(k),/not a gift/);
});
test('saved choices survive reload, rotate slowly, and keep earlier reminders when returning to ordinary displays',()=>{
 let state=pick();state=d.validateEventHomeDisplays(JSON.parse(JSON.stringify(state)),now.getTime());assert.equal(d.selectedEventDisplays(state,[event()],now.getTime()).length,1);assert.equal(d.eventDisplayDue(state,[event()],'mana',now.getTime()+day),false);assert.equal(d.eventDisplayDue(state,[event()],'mana',now.getTime()+7*day),true);
 const summer=event('summer-music','2026-12-27'),later=new Date(now.getTime()+2*day);assert.equal(d.eventDisplayDue(state,[event(),summer],'mana',later.getTime()),true);state=d.chooseEventDisplay(state,'mana',summer.id,'A music reminder.',[event(),summer],later);assert.equal(state.choices.length,2);assert.equal(d.selectedEventDisplays(state,[event(),summer],later.getTime())[0].kind,'event-programme');
 const ordinary=d.chooseEventDisplay(state,'mana','ordinary','I will show my old bookmark.',[event(),summer],later);assert.equal(d.selectedEventDisplays(ordinary,[event(),summer],later.getTime()).length,0);assert.equal(d.eventDisplayKeepsakes(ordinary,[event(),summer],later.getTime()).length,2);
 const keep=d.chooseEventDisplay(state,'mana',null,'Leave it as it is.',[event(),summer],later);assert.equal(keep.current.mana,state.current.mana);assert.equal(d.readEventDisplay('{"id":null,"reason":"Leave it."}',[]).id,null);
});
test('only an owner stationary in their own home chooses, and checked timing prevents retry loops',()=>{
 assert.ok(d.eventDisplayHome('orion',{area:'orion-home',point:{x:40,y:73},walking:false}));assert.equal(d.eventDisplayHome('orion',{area:'atlas-home',point:{x:40,y:73},walking:false}),false);assert.equal(d.eventDisplayHome('mana',{area:'bedroom',point:{x:40,y:73},walking:true}),false);
 const state=d.validateEventHomeDisplays({checked:{mana:now.toISOString()}},now.getTime());assert.equal(d.eventDisplayDue(state,[event()],'mana',now.getTime()+1000),false);assert.equal(d.eventDisplayDue(state,[event()],'mana',now.getTime()+day),true);
});
test('album archives selected event reminders while ordinary and project history remain intact',()=>{
 const collection=d.eventDisplayKeepsakes(pick(),[event()],now.getTime()),album=load('src/core/keepsakeAlbum.ts');const entries=album.keepsakeAlbumEntries([],[],[],[],[],'Asia/Singapore',now.getTime(),collection);assert.equal(entries.length,1);assert.equal(entries[0].category,'event');assert.match(album.albumKeepsakeTitle(entries[0]),/Lantern reminder.*Winter Lantern/);
 class SavedDate extends Date {static now(){return now.getTime();}}
 const room=loader({}, {Date:SavedDate})('src/core/companionRoom.ts').validateRoom({eventHomeDisplays:pick(),sharedTownEvents:[event()]});assert.equal(d.selectedEventDisplays(room.eventHomeDisplays,room.sharedTownEvents,now.getTime()).length,1);
});
function runtime(decide){
 let run,cursor=0;const slots=[],room={current:{sharedTownEvents:[event()]}},calls=[];const people={mana:{area:'bedroom',point:{x:40,y:73},walking:false}};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[now.getTime()]));}static now(){return now.getTime();}}
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useMemo:(fn)=>fn()};
 const options={room,enabled:true,ready:true,timeZone:'Asia/Singapore',lease:{current:undefined},presence:()=>people,free:id=>id==='mana',decide:async(id,prompt,signal)=>{calls.push({id,prompt});return decide(id,prompt,signal);}};
 const hook=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:ClockDate,document:{visibilityState:'visible'}})('src/components/useEventHomeDisplays.ts').useEventHomeDisplays;
 const render=()=>{cursor=0;return hook(options);};render();return {room,people,calls,options,render,run:(signal=new AbortController().signal)=>run(signal)};
}
test('a live character chooses their own reminder once, while failed and stale decisions change no display',async()=>{
 const h=runtime(async()=>JSON.stringify({id:event().id,reason:'I like remembering our lantern evening.'}));await h.run();assert.equal(h.calls[0].id,'mana');assert.equal(h.render().displayed.length,1);await h.run();assert.equal(h.calls.length,1);assert.match(h.calls[0].prompt,/not a purchased item/);
 const failed=runtime(async()=>{throw Error('offline');});await failed.run();assert.equal(failed.render().displayed.length,0);assert.ok(failed.room.current.eventHomeDisplays.checked.mana);
 let release;const late=runtime(()=>new Promise(r=>release=r));const pending=late.run();late.people.mana.area='park';release(JSON.stringify({id:event().id,reason:'A reminder.'}));await pending;assert.equal(late.render().displayed.length,0);
 const removed=runtime(async()=>{removed.room.current.sharedTownEvents=[];return JSON.stringify({id:event().id,reason:'A reminder.'});});await removed.run();assert.equal(removed.render().collection.length,0);
});
