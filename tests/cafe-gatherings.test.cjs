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


const load=loader(),g=load('src/core/characterGatherings.ts'),c=load('src/core/cafeGatherings.ts');
const start=Date.parse('2026-11-29T09:00:00Z');
const make=(guests=['luna','lyra','orion','nova'])=>({id:'cafe-party',host:'mana',guest:guests[0],kind:'cafe',group:true,guests,invitations:guests.map(guest=>({guest,accepted:true,reply:'Yes, I would like to come.'})),title:'A café afternoon with friends',message:'Would you like to meet at the café?',reply:'Yes.',createdAt:new Date(start-3600000).toISOString(),startsAt:new Date(start).toISOString(),endsAt:new Date(start+1800000).toISOString(),status:'going',startedAt:new Date(start).toISOString()});
const present=plan=>Object.fromEntries(g.gatheringParticipants(plan).map(id=>[id,{area:'cafe',point:c.cafeGroupPoint(plan,id),walking:false}]));
test('group plans retain separate acceptances, declines and real attendance through room saves',()=>{
 const plan=make(['luna','lyra']);plan.invitations.push({guest:'orion',accepted:false,reply:'I need some quiet time.'});
 assert.equal(g.validateCharacterGatherings([plan]).length,1);
 const done=g.finishCharacterGathering([plan],`cafe-group-${plan.id}`,'Spent time together',['mana','luna','lyra','aishi'],new Date(start+120000))[0];
 assert.deepEqual(Array.from(done.attendees),['mana','luna','lyra','aishi']);
 const round=load('src/core/companionRoom.ts').validateRoom({layout:2,characterGatherings:JSON.parse(JSON.stringify([done]))});
 assert.equal(round.characterGatherings[0].invitations[2].accepted,false);assert.deepEqual(Array.from(round.characterGatherings[0].attendees),['mana','luna','lyra','aishi']);
 for(const bad of [{...plan,guests:['luna','luna']},{...plan,guests:['luna']},{...plan,guests:['luna','lyra','orion']},{...done,attendees:['mana','luna','orion']},{...done,attendees:['mana','mana','luna']},{...plan,kind:'read'}])assert.equal(g.validateCharacterGatherings([bad]).length,0);
});
test('AI host can select only 2–4 distinct available friends and a real future slot',()=>{
 const slots=g.cafeGroupSlots('mana',['luna','lyra','orion','nova'],'Asia/Singapore',[],new Date(start-3600000));assert.ok(slots.length);
 const reply={id:slots[0].id,guests:slots[0].available.slice(0,2),text:'Join me at the café?'};assert.ok(g.readCafeGroupProposal(JSON.stringify(reply),slots));
 for(const bad of [{...reply,id:'invented'},{...reply,guests:['luna','luna']},{...reply,guests:['aishi','luna']},{...reply,guests:['luna']},{...reply,guests:['luna','lyra','orion','nova','atlas']}])assert.equal(g.readCafeGroupProposal(JSON.stringify(bad),slots),undefined);
 assert.equal(g.gatheringWindowAvailable('mana','bram','2026-11-29T03:00:00Z','2026-11-29T03:30:00Z','Asia/Singapore',[]),false,'Bram does not abandon a café shift to attend');
  const planSlot=slots.find(slot=>{const guests=slot.available.slice(0,2);if(guests.length<2)return false;const plan={...make(guests),startsAt:slot.startsAt,endsAt:slot.endsAt,createdAt:new Date(Date.parse(slot.startsAt)-3600000).toISOString()};return g.gatheringPlanWindowAvailable(plan,'Asia/Singapore',[]);});assert.ok(planSlot,'the proposed guests must share a genuine future window');
});
test('all five café positions and Aishi join spot are distinct and reachable through the shared door',()=>{
 const p=make(),nav=load('src/core/manaverseNavigation.ts'),floor=load('src/core/officeWalk.ts'),entry=load('src/core/manaverseStreet.ts').districtInteriorThresholds.cafe;
 const points=g.gatheringParticipants(p).map(id=>c.cafeGroupPoint(p,id));points.push(c.cafeGroupAishiPoint);
 for(const point of points){assert.ok(floor.isCafeFloor(point));assert.ok(nav.manaverseWalkRoute('cafe',entry,point).length>0);}
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)assert.ok(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>=10);
});
test('workforce walks independently through each real door instead of spawning at the gathering',()=>{
 const w=load('src/core/workforce.ts'),profiles=load('src/core/residentProfiles.ts'),p=make(['orion','atlas','iris','nova']);
 for(const id of p.guests){let actor={...w.initialStaff(id,new Date(start),'Asia/Singapore'),area:profiles.residentProfiles[id].home,point:{x:50,y:78},walking:false,route:undefined,from:undefined,transfer:undefined};
  const goal=c.cafeGroupPlan(p,id);let transfers=0;
  for(let i=0;i<10000;i++){const before=actor;actor=w.stepStaff(actor,goal,250).actor;if(actor.area!==before.area){transfers++;const door=load('src/core/manaversePassage.ts').manaversePassage(before.area,actor.area);assert.ok(door);assert.ok(Math.hypot(actor.point.x-door.entry.x,actor.point.y-door.entry.y)<.01);}
   if(actor.area==='cafe'&&!actor.walking&&Math.hypot(actor.point.x-goal.point.x,actor.point.y-goal.point.y)<.1)break;
  }
  assert.equal(actor.area,'cafe');assert.ok(transfers>=3);assert.equal(actor.walking,false);
 }
});
test('completion needs the real host and friends, continuous visible time, and optional actual Aishi presence',()=>{
 const p=make(),presence=present(p);let state,result;
 presence.luna.walking=true;
 for(let i=0;i<250;i++){result=c.advanceCafeGroup(state,p,presence,250,true,true,start+60000);state=result.state;}assert.equal(result.completed,false);
 presence.luna.walking=false;state=undefined;
 for(let i=0;i<240;i++){result=c.advanceCafeGroup(state,p,presence,250,true,i>=200,start+60000+i*250);state=result.state;}
 assert.equal(result.completed,true);assert.ok(!result.attendees.includes('aishi'),'a short last-minute presence is not a completed shared stay');
 state=undefined;for(let i=0;i<240;i++){result=c.advanceCafeGroup(state,p,presence,250,true,true,start+60000+i*250);state=result.state;}assert.ok(result.completed);assert.ok(result.attendees.includes('aishi'));
 assert.equal(c.advanceCafeGroup(state,p,presence,250,true,true,start+121000).completed,false,'completion only fires once');
 assert.equal(c.advanceCafeGroup(undefined,p,presence,3600000,true,false,start+60000).state.elapsed,250,'clock gaps cannot backfill attendance');
 assert.equal(c.advanceCafeGroup(undefined,p,presence,60000,false,false,start+60000).state.elapsed,0,'hidden scenes do not complete gatherings');
});
test('late or missing guests are excluded and two people never become a larger gathering',()=>{
 const p=make(),presence=present(p);delete presence.orion;delete presence.nova;
 assert.equal(c.advanceCafeGroup(undefined,p,presence,250,true,false,start+60000).state.elapsed,0,'wait for expected guests during the arrival grace period');
 let state,result;for(let i=0;i<240;i++){result=c.advanceCafeGroup(state,p,presence,250,true,false,start+11*60000+i*250);state=result.state;}
 assert.equal(result.completed,true);assert.deepEqual(Array.from(result.attendees),['mana','luna','lyra']);
 const done=g.finishCharacterGathering([p],`cafe-group-${p.id}`,'Café time',result.attendees,new Date(start+12*60000))[0];
 assert.deepEqual(Array.from(done.attendees),['mana','luna','lyra']);assert.match(g.characterGatheringContext([done],'orion',start+13*60000),/"yourAttendance":false/);
 const memories=load('src/core/residentRelationships.ts').rememberSharedActivity([],p.id,'Café gathering','Time at café',result.attendees);assert.ok(memories.every(m=>!['orion','nova'].includes(m.owner)&&!['orion','nova'].includes(m.with)));
 delete presence.lyra;assert.equal(c.advanceCafeGroup(undefined,p,presence,60000,true,false,start+15*60000).completed,false);
 assert.equal(g.finishCharacterGathering([p],`cafe-group-${p.id}`,'Café time',['mana','mana','luna'],new Date(start+60000))[0].status,'going');
 assert.equal(g.finishCharacterGathering([p],'cafe-meetup','Café time',g.gatheringParticipants(p),new Date(start+60000))[0].status,'going','a pair encounter cannot finish a group');
});

function organizerHarness(decision){
 let now=start-3600000,tasks=[],effects=[],timers=[],started=0;const room={current:{}};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const react={useRef:current=>({current}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:fn=>effects.push(fn)};
 const m=Object.create(Math);m.random=()=>.1;
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_i,_l,fn)=>tasks.push(fn)},'../core/companionRoom':{saveRoom(){}},'../core/friendshipHabits':{chooseFriendshipPair:()=>({first:'mana',second:'luna'}),availableFriendshipPairs:()=>[{first:'mana',second:'luna'},{first:'mana',second:'lyra'},{first:'mana',second:'orion'}]}},
 {Date:ClockDate,Math:m,document:{visibilityState:'visible'},window:{setInterval:fn=>{timers.push(fn);return timers.length;},clearInterval(){}}});
 const options={groupCafe:true,room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',events:[],lease:{current:undefined},socialAllowed:()=>true,free:()=>true,decide:decision,start:plan=>{assert.equal(plan.status,'going');assert.ok(plan.startedAt);started++;return true;},running:()=>true,cancel(){}};
 const api=local('src/components/useCharacterGatherings.ts').useCharacterGatherings(options);effects.forEach(fn=>fn());
 return {room,options,api,run:signal=>tasks[0](signal),due:()=>{now=Date.parse(room.current.characterGatherings[0].startsAt);timers[0]();return started;}};
}
const proposal=()=>{const guests=['luna','lyra','orion'],slot=g.cafeGroupSlots('mana',guests,'Asia/Singapore',[],new Date(start-3600000)).find(candidate=>guests.every(id=>candidate.available.includes(id)));assert.ok(slot,'the scripted invitees must share a real future café window');return JSON.stringify({id:slot.id,guests,text:'Would you like a café afternoon together?'});};
test('organizer asks each invited guest, stores declines separately, and starts only at the agreed time',async()=>{
 const calls=[];const h=organizerHarness(async(owner,prompt)=>{calls.push(owner);return prompt.includes('organize a small café gathering')?proposal():JSON.stringify({accepted:owner!=='orion',text:owner==='orion'?'I will have a quiet afternoon.':'I would like that.'});});
 await h.run(new AbortController().signal);const plan=h.room.current.characterGatherings[0];assert.equal(plan.status,'planned');assert.equal(plan.group,true);
 assert.deepEqual(Array.from(plan.guests),['luna','lyra']);assert.equal(plan.invitations[2].accepted,false);assert.equal(calls.length,4);
 assert.equal(h.due(),1);assert.equal(h.room.current.characterGatherings[0].status,'going');
});
test('not enough acceptances, cancellation, and stale AI results never create an attending group',async()=>{
 const declined=organizerHarness(async(_owner,prompt)=>prompt.includes('organize a small café gathering')?proposal():JSON.stringify({accepted:false,text:'Not this time, thank you.'}));
 await declined.run(new AbortController().signal);assert.equal(declined.room.current.characterGatherings[0].status,'cancelled');assert.equal(declined.room.current.characterGatherings[0].guests.length,0);
 const controller=new AbortController();let aborting;aborting=organizerHarness(async(_owner,prompt)=>{if(prompt.includes('organize a small café gathering'))return proposal();controller.abort();return '{"accepted":true,"text":"Yes."}';});
 await aborting.run(controller.signal);assert.equal(aborting.room.current.characterGatherings,undefined);
 let stale;stale=organizerHarness(async(_owner,prompt)=>{if(prompt.includes('organize a small café gathering'))return proposal();stale.options.enabled=false;return '{"accepted":true,"text":"Yes."}';});
 await stale.run(new AbortController().signal);assert.equal(stale.room.current.characterGatherings,undefined);
});
test('loaded group journeys are cancelled and completed invitations do not become fake memories on restore',()=>{
 const p=make(),h=organizerHarness(async()=>''),room=load('src/core/companionRoom.ts').validateRoom({layout:2,characterGatherings:[p]});
 const saved={current:room},effects=[];const react={useRef:current=>({current}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:fn=>effects.push(fn)};
 loader({react,'./useSceneTask':{useSceneTask(){}},'../core/companionRoom':{saveRoom(){}}})('src/components/useCharacterGatherings.ts').useCharacterGatherings({...h.options,room:saved});
 effects[0]();assert.equal(saved.current.characterGatherings[0].status,'cancelled');assert.equal(saved.current.sharedMemories,undefined);
});

test('live workforce group targets override free-time roaming in rain without granting solo project sessions',()=>{
 let tick,clock=0,latest,completed=[];
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[start]));}static now(){return start;}}
 const react={useRef:current=>({current}),useState:initial=>{const value=typeof initial==='function'?initial():initial;latest=value;return [value,v=>{latest=typeof v==='function'?v(latest):v;}];},useEffect:fn=>fn()};
 const local=loader({react},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const p=make(['orion','atlas','iris','nova']);local('src/components/useWorkforce.ts').useWorkforce('Asia/Singapore',true,undefined,undefined,false,(id,pose)=>completed.push([id,pose]),undefined,undefined,undefined,undefined,p);
 for(let i=0;i<1600;i++){clock+=150;tick();}
 for(const id of p.guests){assert.equal(latest[id].area,'cafe');const goal=c.cafeGroupPoint(p,id);assert.ok(Math.hypot(latest[id].point.x-goal.x,latest[id].point.y-goal.y)<.1);assert.equal(latest[id].walking,false);}
 assert.ok(completed.every(([id])=>!p.guests.includes(id)),'standing at a gathering cannot earn solo project work');
});

test('cancelling an accepted or running café group never grants completion or attendance',async()=>{
 const h=organizerHarness(async(_owner,prompt)=>prompt.includes('organize a small café gathering')?proposal():'{"accepted":true,"text":"Yes."}');
 await h.run(new AbortController().signal);const id=h.room.current.characterGatherings[0].id;h.due();h.api.cancelPlan(id);
 assert.equal(h.room.current.characterGatherings[0].status,'cancelled');assert.equal(h.room.current.characterGatherings[0].attendees,undefined);
 h.api.record(`cafe-group-${id}`,'Café time',['mana','luna','lyra']);assert.equal(h.room.current.characterGatherings[0].status,'cancelled');assert.equal(h.room.current.sharedMemories,undefined);
});
