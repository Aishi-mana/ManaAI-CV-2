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
const load=loader(),routine=load('src/core/friendshipRoutines.ts'),gather=load('src/core/characterGatherings.ts');
const now=new Date('2026-11-28T02:00:00Z'),zone='Asia/Singapore',pairs=[{first:'mana',second:'orion'}];
const memory=(id,owner,partner,at,activity='Café break')=>({id:`${id}:${owner}:${partner}`,owner,with:partner,at,activity,fact:`${owner} and ${partner} shared a café break.`});
const memories=[...['2026-11-20T04:00:00Z','2026-11-24T04:00:00Z'].flatMap((at,i)=>[memory('cafe-'+i,'mana','orion',at),memory('cafe-'+i,'orion','mana',at)])];
const opportunities=(list=memories,people=pairs,history=[],events=[],shelter=false)=>routine.friendshipRoutineOpportunities(list,people,history,zone,events,now,shelter);
const plan=(choice=opportunities()[0])=>({id:'friendship-plan',host:choice.host,guest:choice.guest,kind:choice.slot.kind,title:'',message:'Would you like a café break?',reply:'Yes, I would like to.',createdAt:now.toISOString(),startsAt:choice.slot.startsAt,endsAt:choice.slot.endsAt,status:'planned',friendship:{basis:choice.basis,mode:choice.mode,sources:choice.sources,lastTogether:choice.lastTogether,reason:'I would like to catch up over a quiet break.'}});
test('close friends can choose existing projects without inventing progress or unsupported workshop trips',()=>{
 const goals=load('src/core/townPersonalGoals.ts'),notes=goals.readTownGoal('{"choice":"reading-notes","reason":"Collect useful notes."}','atlas',new Date('2026-11-25T02:00:00Z'));
 const own=memories.map(m=>({...m,id:m.id.replaceAll('orion','atlas'),owner:m.owner==='orion'?'atlas':m.owner,with:m.with==='orion'?'atlas':m.with}));
 const choices=routine.friendshipRoutineOpportunities(own,[{first:'mana',second:'atlas'}],[],zone,[],now,false,[notes]),project=choices.find(c=>c.projects?.includes(notes.id));assert.ok(project);assert.equal(project.slot.kind,'read');assert.equal(project.basis,'company');assert.match(project.facts.join(' '),/unfinished project/);assert.equal(notes.evidence.length,0);
 const saved={...plan(project),friendship:{...plan(project).friendship,projects:project.projects}};assert.equal(gather.validateCharacterGatherings([saved]).length,1);assert.ok(routine.friendshipPlanStillGrounded(saved,own,now.getTime(),[notes]));assert.equal(routine.friendshipPlanStillGrounded(saved,own,now.getTime(),[]),false);assert.equal(routine.friendshipPlanStillGrounded(saved,own,now.getTime(),[{...notes,completedAt:now.toISOString()}]),false);
 assert.ok(!routine.friendshipRoutineOpportunities(own,[{first:'mana',second:'atlas'}],[],zone,[],now,true,[notes]).some(c=>c.projects));
 assert.equal(gather.validateCharacterGatherings([{...saved,friendship:{...saved.friendship,projects:['same','same']}}]).length,0);
});
function completedOutings(){return ['2026-11-14','2026-11-17','2026-11-20'].map((day,i)=>({...plan(),id:'completed-'+i,friendship:undefined,createdAt:day+'T02:00:00Z',startsAt:day+'T04:00:00Z',endsAt:day+'T04:30:00Z',startedAt:day+'T04:00:00Z',completedAt:day+'T04:02:00Z',status:'completed'}));}
test('recurring habits require distinct completed days and suggest a fresh optional agreement at the familiar time',()=>{
 const core=load('src/core/recurringFriendships.ts'),history=completedOutings(),habits=core.recurringFriendshipHabits(history,zone,now.getTime());assert.equal(habits.length,1);assert.equal(habits[0].time,'12:00');assert.equal(habits[0].sessions,3);
 assert.equal(core.recurringFriendshipHabits(history.map(p=>({...p,status:'cancelled'})),zone,now.getTime()).length,0);assert.equal(core.recurringFriendshipHabits([history[0],history[0],history[0]],zone,now.getTime()).length,0);assert.equal(core.recurringFriendshipHabits(history,zone,Date.parse('2026-12-31T00:00:00Z')).length,0);
 const choices=opportunities(memories,pairs,history),choice=choices.find(c=>c.habit);assert.ok(choice);assert.equal(load('src/core/clock.ts').journalClock(new Date(choice.slot.startsAt),zone).time,'12:00');
 const p={...plan(choice),friendship:{...plan(choice).friendship,habit:choice.habit}};assert.equal(gather.validateCharacterGatherings([p]).length,1);assert.ok(routine.friendshipPlanStillGrounded(p,memories,now.getTime(),[],history,zone));assert.equal(routine.friendshipPlanStillGrounded(p,memories,now.getTime(),[],history.slice(1),zone),false);assert.match(routine.friendshipRoutinePrompt([choice]),/fresh agreement/);
});
test('real separate shared sessions produce a timed one-time lunch choice with both identities and evidence',()=>{
 const choices=opportunities();assert.ok(choices.length);assert.ok(choices.length<=8);
 for(const c of choices){assert.equal(c.mode,'lunch');assert.equal(c.slot.kind,'cafe');assert.equal(c.sources.length,2);assert.equal(Date.parse(c.slot.endsAt)-Date.parse(c.slot.startsAt),1800000);assert.ok(Date.parse(c.slot.startsAt)>=now.getTime()+1800000);assert.ok(gather.gatheringWindowAvailable(c.host,c.guest,c.slot.startsAt,c.slot.endsAt,zone,[]));const time=load('src/core/clock.ts').journalClock(new Date(c.slot.startsAt),zone).time;assert.ok(time>='11:30'&&time<='13:00');assert.ok(c.sources.every(id=>memories.some(m=>m.id===id&&m.owner===c.host)));}
 const proposal=routine.readFriendshipRoutineProposal(JSON.stringify({id:choices[0].id,text:'Would you like to take a café break together?',reason:'I would enjoy catching up.'}),choices);assert.equal(proposal.choice.id,choices[0].id);
 assert.equal(routine.readFriendshipRoutineProposal('{"id":"invented","text":"Hi","reason":"Hello"}',choices),undefined);assert.equal(routine.readFriendshipRoutineProposal('{"id":null,"text":"Not now","reason":"Rest"}',choices),undefined);
});
test('duplicate mirrors, one afternoon, future records and invitations never manufacture familiar routines',()=>{
 assert.equal(opportunities(memories.slice(0,2)).length,0);
 const same=memories.map((m,i)=>({...m,at:new Date(Date.parse('2026-11-24T04:00:00Z')+i*60000).toISOString()}));assert.equal(opportunities(same).length,0);
 assert.equal(opportunities(memories.map(m=>({...m,at:'2026-12-01T04:00:00Z'}))).length,0);
 assert.equal(opportunities(memories.map(m=>({...m,id:'invitation-'+m.id}))).length,0);
 assert.equal(opportunities(memories.map(m=>({...m,activity:'Project update',id:'project-update:'+m.id}))).length,0);
});
test('recent company, existing plans, work, town events and weather protect routines and variety',()=>{
 assert.equal(opportunities([...memories,memory('recent','mana','orion','2026-11-27T04:00:00Z')]).length,0);
 assert.equal(opportunities(memories,pairs,[plan()]).length,0);
 const events=[{id:'first-day',title:'Town holiday',date:'2026-11-28',start:'10:00',end:'20:00'},{id:'second-day',title:'Town holiday',date:'2026-11-29',start:'10:00',end:'20:00'}];assert.equal(opportunities(memories,pairs,[],events).length,0);
 const drawing=memories.map(m=>({...m,id:m.id.replace('cafe','sketch'),activity:'Park sketching',fact:'They sketched together by the pond.'}));assert.ok(opportunities(drawing).some(c=>c.slot.kind==='sketch'));assert.ok(opportunities(drawing,pairs,[],[],true).every(c=>c.slot.kind==='cafe'));
 const choices=opportunities(memories,pairs,[],[],true);assert.ok(choices.length);assert.ok(choices.every(c=>c.slot.kind==='cafe'));
});
test('saved friendship plans retain provenance without becoming recurring schedules or fake completion',()=>{
 const saved=gather.validateCharacterGatherings([plan()]);assert.equal(saved.length,1);assert.equal(saved[0].friendship.sources.length,2);assert.equal(saved[0].status,'planned');assert.equal(saved[0].completedAt,undefined);assert.ok(routine.friendshipPlanStillGrounded(saved[0],memories,now.getTime()));
 assert.equal(routine.friendshipPlanStillGrounded(saved[0],memories.filter(m=>m.id!==saved[0].friendship.sources[0]),now.getTime()),false);
 for(const patch of [{sources:['fake']},{sources:['same','same']},{lastTogether:'2026-12-01T04:00:00Z'},{reason:''}])assert.equal(gather.validateCharacterGatherings([{...plan(),friendship:{...plan().friendship,...patch}}]).length,0);
 assert.match(gather.characterGatheringContext(saved,'mana',now.getTime()),/freeTimeChoice/);
});
test('older familiar company can inform free-time choices without inventing preferences or ignoring rest',()=>{
 const free=load('src/core/freeTimeChoices.ts'),context=free.freeTimeContext('mana',[],[],memories,zone,now,80);assert.ok(context.sources.some(s=>s.includes('Familiar company with Orion')));
 const forgotten=free.freeTimeContext('mana',[],[],memories.slice(0,2),zone,now,80);assert.ok(!forgotten.sources.some(s=>s.includes('Familiar company')));
 assert.equal(free.freeTimeSocialAllowed({mode:'quiet'}),false);assert.equal(free.freeTimeSocialAllowed({mode:'rest'}),false);assert.match(free.freeTimePrompt('mana',context),/never mean someone feels lonely/);
});
function organizer(decide){
 let at=now.getTime(),run,tick,started=0;const effects=[],calls=[],room={current:{sharedMemories:memories}};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[at]));}static now(){return at;}}
 const react={useRef:current=>({current}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:fn=>effects.push(fn)};
 const math=Object.create(Math);math.random=()=>.1;
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_i,_l,fn)=>{run=fn;}},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,Math:math,document:{visibilityState:'visible'},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const options={groupCafe:true,extraPairs:pairs,room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:zone,events:[],lease:{current:undefined},socialAllowed:()=>true,free:id=>id==='mana'||id==='orion',decide:async(owner,prompt,signal)=>{calls.push(owner);return decide(owner,prompt,signal);},start:()=>{started++;return true;},running:()=>true,cancel(){}};
 const api=local('src/components/useCharacterGatherings.ts').useCharacterGatherings(options);effects.forEach(fn=>fn());
 return {room,options,api,calls,run:(signal=new AbortController().signal)=>run(signal),due:()=>{at=Date.parse(room.current.characterGatherings[0].startsAt);tick();return started;},tick:()=>tick()};
}
function invitation(){const c=opportunities().find(c=>c.host==='mana');return JSON.stringify({id:c.id,text:'Would you like a café break together?',reason:'I would enjoy catching up after our café afternoons.'});}
test('shared project invitations inform both characters and discard a goal completed during consent',async()=>{
 const goals=load('src/core/townPersonalGoals.ts');
 for(const stale of [false,true]){
  let h;h=organizer(async(owner,prompt)=>{if(prompt.includes('Options (data):')){const choices=JSON.parse(prompt.match(/Options \(data\): (\[.*\])\./s)[1]),choice=choices.find(c=>c.unfinishedProjects);assert.ok(choice);return JSON.stringify({id:choice.id,text:'Shall we work on your reading notes together?',reason:'It would be nice to share this session.'});}assert.match(prompt,/Proposed project session/);if(stale)h.room.current.personalGoals[0].completedAt=now.toISOString();return '{"accepted":true,"text":"I would like to."}';});
  h.options.free=id=>id==='mana'||id==='atlas';h.room.current.sharedMemories=memories.map(m=>({...m,id:m.id.replaceAll('orion','atlas'),owner:m.owner==='orion'?'atlas':m.owner,with:m.with==='orion'?'atlas':m.with}));h.options.extraPairs=[{first:'mana',second:'atlas'}];h.room.current.personalGoals=[goals.readTownGoal('{"choice":"reading-notes","reason":"Keep notes."}','atlas',new Date('2026-11-25T02:00:00Z'))];
  await h.run();assert.equal(h.calls.length,2);if(stale)assert.equal(h.room.current.characterGatherings,undefined);else{assert.equal(h.room.current.characterGatherings[0].friendship.projects.length,1);assert.equal(h.room.current.personalGoals[0].evidence.length,0);}
 }
});
test('the live organizer asks both models and changes a free-time destination only after agreement',async()=>{
 const h=organizer(async(_owner,prompt)=>prompt.includes('one-time change')?invitation():'{"accepted":true,"text":"I would like that."}');await h.run();
 assert.deepEqual(h.calls,['mana','orion']);assert.equal(h.room.current.characterGatherings.length,1);const p=h.room.current.characterGatherings[0];assert.ok(p.friendship);assert.equal(p.status,'planned');assert.equal(p.kind,'cafe');assert.equal(p.startedAt,undefined);assert.equal(p.completedAt,undefined);
 const saved=load('src/core/companionRoom.ts').validateRoom(h.room.current);assert.equal(saved.characterGatherings[0].friendship.reason,p.friendship.reason);
 assert.equal(h.due(),1);assert.equal(h.room.current.characterGatherings[0].status,'going');h.api.record('cafe-meetup','A shared break',['mana']);assert.equal(h.room.current.characterGatherings[0].status,'going');h.api.record('cafe-meetup','A shared break',['mana','orion']);assert.equal(h.room.current.characterGatherings[0].status,'completed');
});
test('declines, quiet time, stale evidence and cancelled model requests leave ordinary routines intact',async()=>{
 const declined=organizer(async(_owner,prompt)=>prompt.includes('one-time change')?invitation():'{"accepted":false,"text":"A quiet afternoon for me."}');await declined.run();await declined.run();assert.equal(declined.calls.length,2);assert.equal(declined.room.current.characterGatherings[0].status,'cancelled');assert.equal(declined.room.current.characterGatherings[0].startedAt,undefined);
 const quiet=organizer(async()=>assert.fail('Quiet time cannot request a social plan'));quiet.options.socialAllowed=()=>false;await quiet.run();assert.equal(quiet.room.current.characterGatherings,undefined);
 let stale;stale=organizer(async(_owner,prompt)=>{if(prompt.includes('one-time change'))return invitation();stale.room.current.sharedMemories=[];return '{"accepted":true,"text":"Yes."}';});await stale.run();assert.equal(stale.room.current.characterGatherings,undefined);
 const controller=new AbortController();const aborted=organizer(async()=>{controller.abort();return invitation();});await aborted.run(controller.signal);assert.equal(aborted.room.current.characterGatherings,undefined);
});
test('forgetting source experiences cancels an unstarted routine choice but does not rewrite completed history',async()=>{
 const h=organizer(async(_owner,prompt)=>prompt.includes('one-time change')?invitation():'{"accepted":true,"text":"Yes."}');await h.run();h.room.current.sharedMemories=[];h.tick();assert.equal(h.room.current.characterGatherings[0].status,'cancelled');assert.match(h.room.current.characterGatherings[0].reason,/no longer available/);
 const done=organizer(async(_owner,prompt)=>prompt.includes('one-time change')?invitation():'{"accepted":true,"text":"Yes."}');await done.run();done.due();done.api.record('cafe-meetup','A shared break',['mana','orion']);done.room.current.sharedMemories=[];done.tick();assert.equal(done.room.current.characterGatherings[0].status,'completed');
});
test('phone plans explain the actual friendship choice and offer cancellation without presenting a permanent habit',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),List=load('src/components/CharacterGatheringList.tsx').default;
 const html=renderToStaticMarkup(React.createElement(List,{plans:gather.validateCharacterGatherings([plan()]),timeZone:zone,onCancel(){}}));assert.match(html,/Making time for a lunchtime/);assert.match(html,/one-time free-time choice/);assert.match(html,/Cancel gathering/);
});
test('shared garden or festival time can inspire lunch without inventing a repeated café preference',()=>{
 const company=memories.map(m=>({...m,id:m.id.replace('cafe','garden'),activity:'Community gardening',fact:'They planted seedlings together in the Community Garden.'}));
 const choices=opportunities(company);assert.ok(choices.length);assert.ok(choices.every(c=>c.basis==='company'&&c.mode==='lunch'&&c.slot.kind==='cafe'));
 const saved=plan(choices[0]);assert.ok(routine.friendshipPlanStillGrounded(saved,company,now.getTime()));assert.match(routine.friendshipRoutinePrompt(choices),/never proves a favorite/);
});
test('friendship choices use exactly the pair activities supported by existing movement controllers',()=>{
 assert.deepEqual(Array.from(gather.gatheringKindsForPair('luna','orion')),['sketch','cafe']);assert.deepEqual(Array.from(gather.gatheringKindsForPair('lyra','atlas')),['read','cafe']);assert.deepEqual(Array.from(gather.gatheringKindsForPair('luna','lyra')),['sketch','read']);
 const records=memories.map(m=>({...m,id:m.id.replace('cafe','reading').replaceAll('mana','luna'),owner:m.owner==='mana'?'luna':m.owner,with:m.with==='mana'?'luna':m.with,activity:'Park reading',fact:'They read together.'}));
 assert.ok(opportunities(records,[{first:'luna',second:'orion'}]).every(c=>c.slot.kind!=='read'));
});
