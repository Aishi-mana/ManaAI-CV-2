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
const load=loader(),e=load('src/core/sharedTownEvents.ts'),characters=load('src/core/townCharacters.ts');
const now=new Date('2026-12-14T09:00:00Z');
const make=()=>e.createSharedTownEvent('winter-lantern','2026-12-21',now);
const ready=()=>({...make(),status:'ready',tasks:make().tasks.map(t=>({...t,acceptedAt:now.toISOString(),completedAt:new Date(now.getTime()+1000).toISOString()}))});
const gathering=(shelter=false)=>e.advanceSharedTownEvent(ready(),{date:'2026-12-21',time:'18:00'},shelter);
const presence=(event,ids=characters.townCharacterIds)=>Object.fromEntries(ids.map(id=>[id,{area:event.venue,point:e.festivalPoint(id,event.venue),walking:false}]));
test('shared events validate bounded saved state and preserve actual preparation evidence',()=>{
 assert.equal(e.createSharedTownEvent('unknown','2026-12-21'),undefined);assert.equal(e.createSharedTownEvent('winter-lantern','2026-02-30'),undefined);
 const event=make();assert.equal(e.validateSharedTownEvents([event,event]).length,1);assert.equal(e.validateSharedTownEvents([{...event,status:'ready'}]).length,0);
 assert.equal(e.validateSharedTownEvents([ready()])[0].tasks.filter(t=>t.completedAt).length,4);
 const missingAcceptance={...event,tasks:event.tasks.map(t=>({...t,completedAt:now.toISOString()}))};assert.ok(e.validateSharedTownEvents([missingAcceptance])[0].tasks.every(t=>!t.completedAt));
 assert.equal(e.validateSharedTownEvents([{...ready(),status:'completed',completedAt:now.toISOString(),attendees:['mana','atlas']}]).length,0);
});
test('preparations have dependencies and staggered days rather than automatic completion',()=>{
 const event=make();assert.deepEqual(Array.from(e.availableEventTasks(event),t=>t.id),['plan']);
 const plan=e.availableEventTasks(event)[0];assert.equal(e.eventTaskOpen(event,plan,'2026-12-13'),false);assert.equal(e.eventTaskOpen(event,plan,'2026-12-14'),true);
 const after={...event,tasks:event.tasks.map(t=>t.id==='plan'?{...t,acceptedAt:now.toISOString(),completedAt:now.toISOString()}:t)};
 assert.deepEqual(Array.from(e.availableEventTasks(after),t=>t.id),['frames','refreshments']);
 const frames=e.availableEventTasks(after)[0];assert.equal(e.eventTaskOpen(after,frames,'2026-12-15'),false);assert.equal(e.eventTaskOpen(after,frames,'2026-12-16'),true);
 assert.ok(e.advanceSharedTownEvent(event,{date:'2026-12-20',time:'12:00'},false).tasks.every(t=>!t.completedAt));
});
test('a task needs agreement, the assigned person and observed arrival at the actual work spot',()=>{
 const original=make(),task=e.availableEventTasks(original)[0],at={area:task.area,point:task.point,walking:false};
 assert.equal(e.completeEventTask(original,task.id,task.owner,at,now),original);
 const event={...original,tasks:original.tasks.map(t=>t.id===task.id?{...t,acceptedAt:now.toISOString()}:t)};
 for(const [actor,p] of [['atlas',at],[task.owner,{...at,walking:true}],[task.owner,{...at,blocked:true}],[task.owner,{...at,area:'square'}],[task.owner,{...at,point:{x:5,y:5}}]])assert.equal(e.completeEventTask(event,task.id,actor,p,now),event);
 const completed=e.completeEventTask(event,task.id,task.owner,at,now);assert.ok(completed.tasks[0].completedAt);assert.equal(e.completeEventTask(completed,task.id,task.owner,at,now),completed);
});
test('an unfinished evening postpones within a bound; offline time never invents attendance',()=>{
 const postponed=e.advanceSharedTownEvent(make(),{date:'2026-12-21',time:'18:00'},false);assert.equal(postponed.date,'2026-12-22');assert.equal(postponed.postponements,1);
 assert.equal(e.advanceSharedTownEvent({...make(),postponements:7},{date:'2026-12-21',time:'18:00'},false).status,'missed');
 const offline=e.advanceSharedTownEvent(gathering(),{date:'2026-12-22',time:'09:00'},false);assert.equal(offline.status,'missed');assert.equal(offline.attendees,undefined);
 assert.equal(e.advanceSharedTownEvent(ready(),{date:'2026-12-21',time:'20:00'},false).status,'missed');
});
test('weather selects a real indoor venue and never sends guests back out when rain clears',()=>{
 const dry=gathering();assert.equal(dry.venue,'square');const rain=e.advanceSharedTownEvent(dry,{date:'2026-12-21',time:'18:04'},true);assert.equal(rain.venue,'cafe');
 assert.equal(e.advanceSharedTownEvent(rain,{date:'2026-12-21',time:'18:05'},false).venue,'cafe');
 const plans=e.eventAssignments(rain);assert.equal(Object.keys(plans).length,characters.townCharacterIds.length);assert.ok(Object.values(plans).every(p=>p.area==='cafe'));
 assert.equal(gathering(true).venue,'cafe');
});
test('festival memories require time together, the host, and actual arrivals; RSVP alone is not attendance',()=>{
 const event={...gathering(),aishi:'going'},people=presence(event),clock={date:event.date,time:'18:00'};let progress;
 for(let i=0;i<79;i++){const result=e.advanceFestivalSession(progress,event,people,500,clock,true);progress=result.state;assert.equal(result.completed,false);}
 const done=e.advanceFestivalSession(progress,event,people,500,clock,true);assert.equal(done.completed,true);assert.equal(done.attendees.length,characters.townCharacterIds.length);assert.ok(!done.attendees.includes('aishi'));
 const subset=presence(event,['edda','tessa','bram']);assert.equal(e.advanceFestivalSession({...progress,cohort:'edda:tessa:bram'},event,subset,500,clock,true).completed,false);
 let late;for(let i=0;i<80;i++)late=e.advanceFestivalSession(late?.state,event,subset,500,{...clock,time:'18:10'},true);assert.equal(late.completed,true);assert.deepEqual(Array.from(late.attendees),['edda','bram','tessa']);
 delete people.edda;assert.equal(e.advanceFestivalSession(progress,event,people,500,clock,true).completed,false);
 assert.equal(e.advanceFestivalSession(progress,event,presence(event),500,clock,false).state.elapsed,0);
});
test('Aishi only gains a festival memory after actually spending time at his spot',()=>{
 const event={...gathering(),aishi:'going'},people=presence(event);people.aishi={area:event.venue,point:e.festivalPoint('aishi',event.venue),walking:false};let result;
 for(let i=0;i<80;i++)result=e.advanceFestivalSession(result?.state,event,people,500,{date:event.date,time:'18:10'},true);
 assert.ok(result.attendees.includes('aishi'));
 const declined={...event,aishi:'declined'};assert.ok(!e.eventAttendees(declined,people).includes('aishi'));
 const context=e.sharedEventContext([{...event,status:'completed',attendees:['edda','tessa','bram']}],'mana',Date.parse('2026-12-22T00:00:00Z'));assert.match(context,/"youAttended":false/);assert.match(context,/An invitation is not attendance/);
});
test('all festival and preparation targets are reachable through the existing walking floors',()=>{
 const nav=load('src/core/manaverseNavigation.ts'),passage=load('src/core/manaversePassage.ts');
 for(const task of e.winterLanternFestival.tasks){const entrance=passage.manaverseDoorways.find(([a,,b])=>a===task.area||b===task.area);const point=entrance[0]===task.area?entrance[1]:entrance[3];assert.ok(nav.manaverseWalkRoute(task.area,point,task.point).length,task.id+' must be reachable');}
 for(const venue of ['square','cafe'])for(const id of [...characters.townCharacterIds,'aishi']){const door=passage.manaverseDoorways.find(([a,,b])=>a===venue||b===venue),point=door[0]===venue?door[1]:door[3];assert.ok(nav.manaverseWalkRoute(venue,point,e.festivalPoint(id,venue)).length,venue+':'+id);}
});
test('room saves and reopening preserve festival tasks, RSVPs and factual missed status',()=>{
 const room=load('src/core/companionRoom.ts'),ret=load('src/core/manaverseReturn.ts');
 const event={...gathering(),aishi:'going'};
 const saved=room.validateRoom({layout:2,position:{u:.4,v:.4},sharedTownEvents:[event]});
 assert.equal(saved.sharedTownEvents[0].tasks.length,4);assert.equal(saved.sharedTownEvents[0].aishi,'going');
 const result=ret.prepareManaverseReturn(saved,{checkpoint:{at:'2026-12-21T10:05:00Z',timeZone:'Asia/Singapore'}},'Asia/Singapore',new Date('2026-12-22T02:00:00Z'));
 assert.equal(result.room.sharedTownEvents[0].status,'missed');assert.equal(result.room.sharedTownEvents[0].attendees,undefined);
});
test('town story controls show invitation, preparation owners, RSVP and observed attendees',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Panel=load('src/components/SharedTownEventPanel.tsx').default;
 const event={...gathering(),invitation:'Come enjoy the lanterns if you like.'};
 const html=renderToStaticMarkup(React.createElement(Panel,{events:[event],schedule(){},rsvp(){},feedback:'',join(){}}));
 for(const label of ['Winter Lantern Festival','Tessa','Iris','Bram','Edda','Come enjoy the lanterns','I’d like to come','Walk over and join'])assert.ok(html.includes(label),label);
 const completed={...event,status:'completed',completedAt:now.toISOString(),attendees:['edda','bram','tessa']};
 const past=renderToStaticMarkup(React.createElement(Panel,{events:[completed],schedule(){},rsvp(){},feedback:''}));
 assert.match(past,/Attended: .*Edda.*Bram.*Tessa/);assert.ok(!past.includes('Walk over and join'));
});
test('live workforce festival overrides walk each doorway in rain and do not earn unrelated project work',()=>{
 let tick,clock=0,latest,completed=[];const at=Date.parse('2026-12-21T10:00:00Z');
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[at]));}static now(){return at;}}
 const react={useRef:current=>({current}),useState:initial=>{const value=typeof initial==='function'?initial():initial;latest=value;return [value,v=>{latest=typeof v==='function'?v(latest):v;}];},useEffect:fn=>fn()};
 const local=loader({react},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const plans=e.eventAssignments(gathering(true));
 local('src/components/useWorkforce.ts').useWorkforce('Asia/Singapore',true,undefined,undefined,true,(id,pose)=>completed.push([id,pose]),undefined,undefined,undefined,undefined,undefined,undefined,plans);
 for(let i=0;i<3000;i++){clock+=150;tick();}
 assert.equal(latest.mira.area,'mira-home','Mira does not attend late events without her actual guardian');
 for(const id of local('src/core/residentProfiles.ts').mobileResidentIds.filter(id=>id!=='mira')){assert.equal(latest[id].area,'cafe',id);assert.equal(latest[id].walking,false,id);assert.equal(latest[id].blocked,false,id);assert.ok(Math.hypot(latest[id].point.x-plans[id].point.x,latest[id].point.y-plans[id].point.y)<.1,id);}
 assert.equal(completed.length,0);
});
test('completed lanterns stay for a bounded afterglow without replaying preparations or attendance',()=>{
 const completed={...gathering(),status:'completed',completedAt:'2026-12-21T10:20:00Z',attendees:['edda','tessa','bram']};
 assert.equal(e.lanternAfterglow([completed],'2026-12-20'),undefined);assert.equal(e.lanternAfterglow([completed],'2026-12-26'),completed);assert.equal(e.lanternAfterglow([completed],'2026-12-28'),undefined);
 assert.equal(e.advanceSharedTownEvent(completed,{date:'2026-12-27',time:'18:00'},true),completed);
 assert.equal(e.eventAttendees(completed,presence(completed)).length,0);
});
function festivalHarness(decide){
 const instant=Date.parse('2026-11-30T10:00:00Z'),effects=[],notifications=[];let run;
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[instant]));}static now(){return instant;}}
 const react={useRef:current=>({current}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:fn=>effects.push(fn)};
 const room={current:{sharedTownEvents:[e.createSharedTownEvent('winter-lantern','2026-12-21',new Date(instant))]}};
 const runtime={enabled:true,ready:true,busy:false,shelter:false,presence:()=>({}),free:()=>true,decide,done:()=>assert.fail('An invitation cannot complete work'),notify:(id,text)=>notifications.push({id,text})};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_enabled,_ready,_interval,_lease,callback)=>{run=callback;}},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>0},window:{setInterval(){return 1;},clearInterval(){}}});
 const api=local('src/components/useSharedTownEvents.ts').useSharedTownEvents(room,'Asia/Singapore',()=>runtime,{current:undefined});
 return {room,runtime,notifications,api,run:(signal=new AbortController().signal)=>run(signal)};
}
test('festival invitations use the character model once, survive reopening and discard stale replies',async()=>{
 let calls=0;const h=festivalHarness(async()=>{calls++;return '{"text":"Would you like to join our lantern evening?"}';});
 await h.run();await h.run();assert.equal(calls,1);assert.equal(h.notifications.length,1);assert.ok(h.room.current.sharedTownEvents[0].invitation);assert.ok(h.room.current.sharedTownEvents[0].tasks.every(t=>!t.completedAt));
 const restored=festivalHarness(async()=>assert.fail('Saved invitation must not be replayed'));restored.room.current=h.room.current;await restored.run();assert.equal(restored.notifications.length,0);
 let stale;stale=festivalHarness(async()=>{stale.runtime.enabled=false;return '{"text":"Come along."}';});await stale.run();assert.equal(stale.notifications.length,0);
 const controller=new AbortController();let cancelled=festivalHarness(async()=>{controller.abort();return '{"text":"Come along."}';});await cancelled.run(controller.signal);assert.equal(cancelled.notifications.length,0);
});
test('accepted festival preparations wait for funding and reuse paid supplies on retry',async()=>{
 const economy=load('src/core/townEconomy.ts'),h=festivalHarness(async()=>'{"accepted":true,"text":"I will make the frames."}');
 const event=e.createSharedTownEvent('winter-lantern','2026-12-05',new Date('2026-11-29T10:00:00Z'));event.invitation='Join us';event.invitedAt='2026-11-29T10:00:00Z';event.tasks=event.tasks.map(t=>t.id==='plan'?{...t,acceptedAt:'2026-11-29T10:00:00Z',completedAt:'2026-11-29T10:01:00Z'}:t);h.room.current.sharedTownEvents=[event];h.room.current.economy=economy.validateTownEconomy(undefined);h.room.current.economy.balances.festival=0;
 await h.run();assert.equal(h.room.current.economy.receipts.length,0);assert.ok(h.room.current.sharedTownEvents[0].tasks.find(t=>t.id==='frames').acceptedAt);assert.equal(h.room.current.sharedTownEvents[0].tasks.find(t=>t.id==='frames').completedAt,undefined);
 h.room.current.economy.balances.festival=12;await h.run();assert.equal(h.room.current.economy.balances.festival,0);assert.equal(h.room.current.economy.balances.supplies,12);await h.run();assert.equal(h.room.current.economy.receipts.length,1);
});

test('festival attendance resets after suspension instead of completing from a capped offline tick',()=>{
 const event=gathering(),people=presence(event),clock={date:event.date,time:'18:10'};let progress;
 for(let i=0;i<79;i++)progress=e.advanceFestivalSession(progress,event,people,500,clock,true).state;
 const resumed=e.advanceFestivalSession(progress,event,people,60000,clock,true);assert.equal(resumed.completed,false);assert.equal(resumed.state.elapsed,0);assert.equal(resumed.attendees.length,0);
});
