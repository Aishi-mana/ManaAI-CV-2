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

const now=Date.parse('2026-12-01T04:00:00Z'),past=new Date(now-60000).toISOString(),future=new Date(now+60000).toISOString();
class ClockDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
const load=loader({}, {Date:ClockDate}),events=load('src/core/events.ts'),memory=load('src/core/residentRelationships.ts'),scene=load('src/core/sceneMemory.ts');

test('mentioning a friend in a town event never gives that absent friend a personal encounter',()=>{
 const raw=events.appendRoomEvent([],'news','A chat','Mana and Atlas talked about Luna’s drawing.','Asia/Singapore',new Date(now),['mana','atlas']);
 const restored=events.validateEvents(JSON.parse(JSON.stringify(raw))),sources=events.roomEventSources(restored,'Asia/Singapore');
 assert.deepEqual(Array.from(sources[0].participants),['mana','atlas']);
 const absent=scene.residentScenePrompt('Luna','Gentle','At home',[],sources,[],false);
 assert.doesNotMatch(absent,/Atlas talked|Luna’s drawing/);
 const present=scene.residentScenePrompt('Atlas','Thoughtful','At home',[],sources,[],false);assert.match(present,/Atlas talked/);
});

test('legacy unattributed text stays in history without being promoted to a resident’s own memory',()=>{
 const sources=[{date:'2026-11-30',activity:'Luna was mentioned in Mana’s story.'}];
 assert.doesNotMatch(scene.residentScenePrompt('Luna','Gentle','At home',[],sources,[],false),/mentioned in Mana/);
 const saved=events.validateEvents([{id:'room-2026-11-30-story',kind:'activity',title:'A story',outcome:sources[0].activity,eventId:'legacy',recordedAt:past}]);
 assert.equal(events.roomEventSources(saved,'Asia/Singapore').length,1);
 assert.equal(events.roomEventContext(saved,'Asia/Singapore','Manaverse'),'','unattributed archive records are not conversational knowledge');
});

test('Mana’s activity context excludes other residents’ private activities',()=>{
 const history=events.appendRoomEvent([],'private','Private reading','Lyra and Atlas read PRIVATE NOTES.','Asia/Singapore',new Date(now),['lyra','atlas']);
 assert.equal(events.roomEventContext(history,'Asia/Singapore','Manaverse'),'' );
});

test('diary evidence keeps participation and excludes another resident’s private activity',()=>{
 const daily=load('src/core/dailyJournal.ts'),payload=[{role:'system',content:'Journal voice.'},{role:'user',content:'Dated conversation.'}];
 const written=daily.dailyJournalPayload(payload,'2026-12-01',true,[],'Asia/Singapore',[],[
  {title:'Private reading',activity:'LYRA PRIVATE NOTES',participants:['lyra','atlas']},
  {title:'Actual garden work',activity:'MANA PLANTED FLOWERS',participants:['mana','iris']},
  {title:'Older record',activity:'UNKNOWN PARTICIPATION',participation:'not recorded'}]);
 const text=JSON.stringify(written);assert.doesNotMatch(text,/LYRA PRIVATE NOTES/);assert.match(text,/MANA PLANTED FLOWERS/);assert.match(text,/not attendance/);assert.match(text,/do not turn a town record into your own/);
});

test('long event identifiers preserve distinct people and remain idempotent through actual room validation',()=>{
 const id='shared-'+ 'x'.repeat(260),at=new Date(now);
 const first=memory.rememberSharedActivity([],id,'Reading','Read together.',['mana','luna','lyra'],at);
 assert.equal(first.length,6);assert.equal(new Set(first.map(m=>m.id)).size,6);
 const room=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify({sharedMemories:first})));
 assert.equal(room.sharedMemories.length,6);
 const repeated=memory.rememberSharedActivity(room.sharedMemories,id,'Reading','Read together.',['mana','luna','lyra'],at);
 assert.equal(repeated,room.sharedMemories);assert.equal(repeated.length,6);
});

test('shared memories respect the owner, partner and current time without deleting saved history',()=>{
 const old=memory.rememberSharedActivity([],'actual','Reading','PAST READING',['mana','lyra'],new Date(past));
 const all=memory.rememberSharedActivity(old,'later','Sketching','FUTURE SKETCH',['mana','luna'],new Date(future));
 assert.match(memory.sharedMemoryContext(all,'mana','lyra',now),/PAST READING/);
 assert.doesNotMatch(memory.sharedMemoryContext(all,'mana',undefined,now),/FUTURE SKETCH/);
 assert.equal(memory.sharedMemoryContext(all,'atlas',undefined,now),'');assert.equal(all.length,4);
 assert.match(memory.sharedMemoryContext(all,'mana','luna',now+120000),/FUTURE SKETCH/);
});

test('future completed gatherings and visits are not presented as finished past experiences',()=>{
 const gathering=load('src/core/characterGatherings.ts'),visits=load('src/core/homeVisits.ts');
 const plan={id:'later',host:'mana',guest:'atlas',kind:'read',createdAt:past,startsAt:past,endsAt:future,status:'completed',startedAt:past,completedAt:future};
 assert.equal(gathering.characterGatheringContext([plan],'mana',now),'');
 const visit={id:'later-visit',host:'mana',guest:'atlas',home:'living',activity:'read',createdAt:past,deadline:future,status:'completed',sharedAt:future,returnedAt:future};
 assert.equal(visits.homeVisitContext([visit],'mana',now),'');
 const cancelled={...visit,status:'cancelled',sharedAt:undefined,returnedAt:undefined};
 assert.match(visits.homeVisitContext([cancelled],'mana',now),/"status":"cancelled"/);
 assert.equal(visits.homeVisitContext([cancelled],'iris',now),'');
});

test('festival context separates a real attendee from an absentee and suppresses future preparations',()=>{
 const festival=load('src/core/sharedTownEvents.ts'),event=festival.createSharedTownEvent('winter-lantern','2026-12-21',new Date(past));
 const complete={...event,status:'completed',completedAt:past,attendees:['mana','edda','atlas'],venue:'square'};
 assert.match(festival.sharedEventContext([complete],'mana',now),/"youAttended":true/);
 assert.match(festival.sharedEventContext([complete],'iris',now),/"youAttended":false/);
 assert.equal(festival.sharedEventContext([{...complete,completedAt:future}],'mana',now),'');
 const laterTask={...event,tasks:event.tasks.map((t,i)=>i? t:{...t,completedAt:future})};
 assert.equal(festival.sharedEventContext([laterTask],'mana',now),'');
});
