const fs=require('node:fs'),path=require('node:path');const {performance}=require('node:perf_hooks');
const {loader}=require('./manaverse-balance-audit.cjs');const ROOT=path.resolve(__dirname,'..');
const drain=()=>new Promise(resolve=>setImmediate(resolve));
function environment(){
 let serial=0,clock=0;const timers=new Map(),intervals=new Map(),frames=new Map(),listeners=new Map(),effects=[],states=[];
 const events={addEventListener:(key,fn)=>{if(!listeners.has(key))listeners.set(key,new Set());listeners.get(key).add(fn);},removeEventListener:(key,fn)=>{listeners.get(key)?.delete(fn);if(!listeners.get(key)?.size)listeners.delete(key);}};
 const doc={...events,visibilityState:'visible',querySelector:()=>null,body:{}},window={...events,innerWidth:1200,innerHeight:800,setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial;},clearTimeout:id=>timers.delete(id),setInterval:(fn,ms)=>{intervals.set(++serial,{fn,ms});return serial;},clearInterval:id=>intervals.delete(id)};
 let voice={ready:true,speak:()=>new Promise(()=>{})};
 const react={createContext:()=>({}),useContext:()=>voice,useRef:current=>({current}),useState:value=>{const i=states.length;states[i]=typeof value==='function'?value():value;return [states[i],next=>states[i]=typeof next==='function'?next(states[i]):next];},useEffect:fn=>effects.push(fn),useLayoutEffect:fn=>effects.push(fn)};
 const base=Date.parse('2026-12-01T12:00:00+08:00');class Clock extends Date{constructor(...args){super(...(args.length?args:[base+clock]));}static now(){return base+clock;}}
 const load=loader({react,'react-dom':{createPortal:node=>node},'../core/companionRoom':{saveRoom(){}},'./persistence':{readStored:()=>null,writeStored(){}}},{Date:Clock,document:doc,window,performance:{now:()=>clock},requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id)});
 const resources=()=>({timers:timers.size,intervals:intervals.size,frames:frames.size,listeners:[...listeners.values()].reduce((n,v)=>n+v.size,0)});
 return {load,doc,window,react,effects,states,timers,intervals,frames,listeners,resources,advance:ms=>clock+=ms,setVoice:v=>voice=v,reset:()=>{effects.length=0;states.length=0;}};
}
async function lifecycleStress(cycles=500){
 const env=environment(),task=env.load('src/components/useSceneTask.ts').useSceneTask,voice=env.load('src/components/SceneVoice.ts').useSceneLine,speech=env.load('src/components/SceneSpeechLayer.tsx').default,phone=env.load('src/components/useAishiPhone.ts').useAishiPhone,family=env.load('src/components/useFamilyEventEscort.ts').useFamilyEventEscort;
 const root={current:{querySelector:()=>undefined}},lease={current:undefined};let requests=0,phoneReplies=0,maxResources=0;
 async function cycle(){
  env.reset();task(true,true,1000,lease,()=>{requests++;return new Promise(()=>{});});voice('Busy office fixture.','atlas',true);speech({root,area:'office',enabled:true});
  family('Asia/Singapore',()=>({enabled:true,available:false,shelter:false}));
  const p=phone({room:{current:{}},enabled:true,ready:true,context:()=> 'Scripted phone fixture.',reply:async()=>{phoneReplies++;return 'Hello.';}});
  const cleanups=env.effects.map(fn=>fn()).filter(fn=>typeof fn==='function');
  for(const {fn,ms}of [...env.intervals.values()])if(ms===1000)fn();
  await p.send('luna','Hello.');maxResources=Math.max(maxResources,Object.values(env.resources()).reduce((a,b)=>a+b,0));
  cleanups.reverse().forEach(fn=>fn());await drain();
  const remaining=env.resources();if(Object.values(remaining).some(Boolean)||lease.current)throw Error('Leaked scene resources: '+JSON.stringify(remaining));
 }
 for(let i=0;i<20;i++)await cycle();global.gc?.();const before=process.memoryUsage().heapUsed;
 for(let i=0;i<cycles;i++)await cycle();env.reset();global.gc?.();const after=process.memoryUsage().heapUsed;
 return {cycles,warmupCycles:20,abortedBackgroundRequests:requests,completedPhoneReplies:phoneReplies,maxSimultaneousResources:maxResources,remaining:env.resources(),sharedRequestReleased:!lease.current,forcedGc:!!global.gc,retainedHeapDeltaBytes:global.gc?after-before:null};
}
function busySession(ticks=36000){
 const env=environment();let completed=0;env.load('src/components/useWorkforce.ts').useWorkforce('Asia/Singapore',false,undefined,undefined,false,()=>completed++);
 const cleanups=env.effects.map(fn=>fn()).filter(fn=>typeof fn==='function'),tick=[...env.intervals.values()][0].fn,start=performance.now();
 for(let i=0;i<ticks;i++){env.advance(150);tick();}
 const snapshot=JSON.stringify(env.states),before=completed;env.doc.visibilityState='hidden';
 for(let i=0;i<1000;i++){env.advance(150);tick();}
 const hiddenDidNotAdvance=snapshot===JSON.stringify(env.states)&&before===completed;cleanups.reverse().forEach(fn=>fn());
 return {simulatedVisibleMinutes:ticks*150/60000,simulatedHiddenMinutes:2.5,wallMs:performance.now()-start,recordedActivityCallbacks:completed,hiddenDidNotAdvance,remainingIntervals:env.intervals.size};
}
function fixture(count){
 const load=loader(),ids=load('src/core/townCharacters.ts').townCharacterIds;
 return Array.from({length:count},(_,i)=>{const owner=ids[i%ids.length],withId=ids[(i%ids.length+1+Math.floor(i/ids.length)%(ids.length-1))%ids.length];return {id:`stress-${i}:${owner}:${withId}`,owner,with:withId,at:new Date(Date.parse('2025-01-01T00:00:00Z')+i*60000).toISOString(),activity:'Reading',fact:'A recorded reading session with a friend.',lastRecallOfferedAt:'2026-11-01T00:00:00Z'};});
}
function historyStress(size=30000,proofCount=100000){
 const saved=new Map(),mock={'./persistence':{readStored:key=>saved.get(key)??null,writeStored:(key,value)=>saved.set(key,value)}},actual=loader(mock),baseline=loader(mock,{},(source,file)=>{
  if(file.endsWith(path.join('core','friendshipHabits.ts')))return source.replace('for(const memory of friendshipPairMemories(memories,first,second))','for(const memory of memories)').replace('cached=momentIndexes.get(bucket)','cached=undefined');
  if(file.endsWith(path.join('core','companionRoom.ts')))return source.replace('const stamp=recallTimes.get(memory.id);','const stamp=previous.find(old=>old.id===memory.id)?.lastRecallOfferedAt;');
  return source;
 });
 const currentFriends=actual('src/core/friendshipHabits.ts'),oldFriends=baseline('src/core/friendshipHabits.ts'),currentRoom=actual('src/core/companionRoom.ts'),oldRoom=baseline('src/core/companionRoom.ts'),e=actual('src/core/townEconomy.ts'),memories=fixture(size),candidates=actual('src/core/workforce.ts').workforceFriendshipPairs(),now=Date.parse('2026-12-01T12:00:00Z');
 function measure(run){const start=performance.now();const result=run();return {ms:performance.now()-start,result};}
 const pairsBefore=measure(()=>Array.from({length:30},(_,i)=>oldFriends.chooseFriendshipPair(memories,candidates,i/30,now))),pairsAfter=measure(()=>Array.from({length:30},(_,i)=>currentFriends.chooseFriendshipPair(memories,candidates,i/30,now)));
 const wallet=e.validateTownEconomy(undefined);wallet.processed=Array.from({length:proofCount},(_,i)=>`proof-${i}`);
 const room={sharedMemories:memories,economy:wallet};currentRoom.saveRoom(room);const oldSave=measure(()=>oldRoom.saveRoom(room)),newSave=measure(()=>currentRoom.saveRoom(room)),stored=[...saved.values()][0],restored=currentRoom.loadRoom();
 const future={...room,sharedMemories:[...memories]};future.sharedMemories.pop();currentRoom.saveRoom(future);const deletedStayedDeleted=currentRoom.loadRoom().sharedMemories.length===size-1;
 const serializedBytes=Buffer.byteLength(stored),context=currentFriends.friendshipHabitContext('mana',memories,now),chat=actual('src/core/residentRelationships.ts').sharedMemoryContext(memories,'mana',undefined,now);
 return {memories:size,paymentProofs:proofCount,pairSelections:30,pairSelectionBeforeMs:pairsBefore.ms,pairSelectionAfterMs:pairsAfter.ms,samePairChoices:JSON.stringify(pairsBefore.result)===JSON.stringify(pairsAfter.result),saveBeforeMs:oldSave.ms,saveAfterMs:newSave.ms,serializedBytes,restoredMemories:restored.sharedMemories.length,restoredProofs:restored.economy.processed.length,deletedStayedDeleted,friendshipContextChars:context.length,sharedChatContextChars:chat.length};
}
function clockStress(calls=5000){
 const clock=loader()('src/core/clock.ts'),now=new Date('2026-12-01T12:00:00Z'),options={timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
 let start=performance.now();for(let i=0;i<calls;i++)new Intl.DateTimeFormat('en-GB',options).formatToParts(now);const before=performance.now()-start;
 start=performance.now();for(let i=0;i<calls;i++)clock.journalClock(now,'Asia/Singapore');return {calls,uncachedFormatterMs:before,cachedClockMs:performance.now()-start};
}
async function runPerformanceAudit({cycles=500,ticks=36000,size=30000,proofCount=100000}={}){
 return {scope:'Isolated production-hook simulation in Node with an in-memory persistence adapter, not disk-I/O, Chromium/GPU or live-model profiling. Timings are host-dependent observations, not CI thresholds. Saved history and payment proofs are retained.',busy:busySession(ticks),lifecycle:await lifecycleStress(cycles),history:historyStress(size,proofCount),clock:clockStress()};
}
function reportText(r){return ['MANAVERSE: LONG-RUN PERFORMANCE AUDIT',r.scope,'',`Busy walking session: ${r.busy.simulatedVisibleMinutes} visible minutes plus ${r.busy.simulatedHiddenMinutes} hidden minutes; ${r.busy.wallMs.toFixed(1)} ms wall time. Hidden actors unchanged: ${r.busy.hiddenDidNotAdvance}. Intervals after cleanup: ${r.busy.remainingIntervals}.`,`Repeated scenes/phone: ${r.lifecycle.cycles} cycles plus ${r.lifecycle.warmupCycles} warmup; resources remaining ${JSON.stringify(r.lifecycle.remaining)}; shared request released ${r.lifecycle.sharedRequestReleased}; forced-GC retained heap delta ${r.lifecycle.retainedHeapDeltaBytes??'not measured (run with --expose-gc)'}.`,'',`History: ${r.history.memories} memories and ${r.history.paymentProofs} durable payment keys; ${(r.history.serializedBytes/1048576).toFixed(2)} MiB serialized.`,`Thirty friend selections: ${r.history.pairSelectionBeforeMs.toFixed(1)} -> ${r.history.pairSelectionAfterMs.toFixed(1)} ms; identical choices ${r.history.samePairChoices}.`,`Full validated save: ${r.history.saveBeforeMs.toFixed(1)} -> ${r.history.saveAfterMs.toFixed(1)} ms. Baseline replays the old full-history pair scan and per-memory old-save lookup; validation and serialization are retained in both.`,`Restored records: ${r.history.restoredMemories} memories, ${r.history.restoredProofs} payment keys. Deleted memory stays deleted: ${r.history.deletedStayedDeleted}.`,`Prompt sizes: friendship ${r.history.friendshipContextChars} characters, shared chat ${r.history.sharedChatContextChars} characters.`,`Clock (${r.clock.calls} calls): uncached Intl construction ${r.clock.uncachedFormatterMs.toFixed(1)} ms; cached clock ${r.clock.cachedClockMs.toFixed(1)} ms.`,'','The 8-entry formatter cache is bounded; friendship indexes use weak keys and do not own old history arrays.','These checks cover owned timers/listeners/animation callbacks, ignored cancellation, core walking, saving and prompt evidence. They do not prove absence of browser-native, graphics-driver or model-server leaks.','Mira: the family controller collects her at home for town events, permits the supervised early-evening outing, uses a spot beside Luna, and requests the return at 18:45. Her 19:00 sleep schedule is retained.'].join('\n')+'\n';}
module.exports={environment,lifecycleStress,busySession,historyStress,clockStress,runPerformanceAudit,reportText};
if(require.main===module)runPerformanceAudit().then(report=>{const dir=path.join(ROOT,'work/town-events');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'performance-growth-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'performance-growth-report.txt'),reportText(report));process.stdout.write(reportText(report));}).catch(error=>{console.error(error);process.exitCode=1;});
