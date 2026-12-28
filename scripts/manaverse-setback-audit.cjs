const fs=require('node:fs'),path=require('node:path');
const {loader}=require('./manaverse-balance-audit.cjs');
const ZONE='Asia/Singapore',START=Date.parse('2026-11-29T12:10:00Z');
function runtime(){
 let at=START,perf=0;const storage=new Map(),effects=[],intervals=[],tasks=[],states=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[at]));}static now(){return at;}}
 const react={useRef:current=>({current}),useState:value=>{const i=states.length;states.push(typeof value==='function'?value():value);return [states[i],next=>states[i]=typeof next==='function'?next(states[i]):next];},useEffect:fn=>effects.push(fn)};
 const load=loader({react,'./useSceneTask':{useSceneTask:(_a,_b,_c,_d,fn)=>tasks.push(fn)},'./persistence':{readStored:key=>storage.get(key)??null,writeStored:(key,value)=>storage.set(key,value)}},{Date:Clock,performance:{now:()=>perf},document:{visibilityState:'visible',querySelector:()=>null,addEventListener(){},removeEventListener(){}},window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:()=>1,clearTimeout(){}}});
 return {load,Clock,effects,intervals,tasks,states,get now(){return at;},advance:ms=>{at+=ms;perf+=ms;},mount:()=>effects.map(fn=>fn()).filter(fn=>typeof fn==='function'),tick:()=>{at+=150;perf+=150;intervals.forEach(fn=>fn());},reset:()=>{effects.length=0;intervals.length=0;tasks.length=0;states.length=0;}};
}
function runAudit(){
 const env=runtime(),load=env.load,roomApi=load('src/core/companionRoom.ts'),wallet=load('src/core/townEconomy.ts'),nav=load('src/core/manaverseNavigation.ts'),workforce=load('src/core/workforce.ts'),recovery=load('src/core/returnActivitySpot.ts'),timeline=[];
 const iso=offset=>new Date(env.now+offset).toISOString();
 const room={current:roomApi.validateRoom({sharedMemories:[{id:'existing',owner:'mana',with:'aishi',at:iso(-3600000),activity:'Reading',fact:'An earlier recorded reading session.'}],economy:wallet.validateTownEconomy(undefined)})};
 room.current=wallet.observeWeeklyChildAllowance(room.current,'2026-11-29',iso(0));
 const balances=JSON.stringify(room.current.economy.balances),proofs=JSON.stringify(room.current.economy.processed);
 function checkpoint(label){roomApi.saveRoom(room.current);room.current=roomApi.loadRoom();timeline.push({label,at:iso(0),newSharedMemories:(room.current.sharedMemories??[]).length-1,earnedCoins:JSON.stringify(room.current.economy.balances)!==balances,completedLessons:(room.current.residentLessons?.lessons??[]).filter(l=>l.result==='completed').length});}
 checkpoint('Initial save and reopen');
 const origin={area:'bedroom',point:{x:40,y:73},walking:false},actor={id:'mana',area:'bedroom',point:{x:54,y:48},walking:false,facing:1,pose:'idle',status:'Returning after an interruption.',blocked:true,elapsed:0,hold:0,session:0};
 const x=origin.point.x*7.99,y=origin.point.y*6.98,objects=[{id:'desk',image:'desk.webp',x:x-30,y:y-40,width:60,footprint:{left:x-24,right:x+24,top:y-24,bottom:y+24}}];
 const originalReachable=nav.manaverseWalkRoute('bedroom',actor.point,origin.point,objects).length>0,target=recovery.returnActivitySpot(actor,origin,undefined,objects);let current=actor,steps=0,completions=0;
 for(;steps<2000;steps++){
  const next=workforce.stepStaff(current,{area:origin.area,point:target,pose:'idle',busy:false,status:'Returning to a clear place in the same room.'},150,undefined,objects);current=next.actor;if(next.completed)completions++;
  if(!current.walking&&!current.blocked&&Math.hypot(current.point.x-target.x,current.point.y-target.y)<.1)break;
 }
 timeline.push({label:'Original return spot blocked by moved furniture',originalReachable,alternateReachable:nav.manaverseWalkRoute('bedroom',actor.point,target,objects).length>0,changedTarget:Math.hypot(target.x-origin.point.x,target.y-origin.point.y)>.1,walkSteps:steps+1,completedActivities:completions,area:current.area});
 checkpoint('Save after the blocked return and clear-floor handoff');
 room.current.homeVisits=[{id:'unfinished-visit',host:'mana',guest:'orion',home:'living',activity:'quiet',createdAt:iso(-60000),deadline:iso(19*60000),invitation:'May I visit?',reply:'Yes.',status:'travelling'}];
 room.current.residentLessons={lessons:[{id:'unfinished-lesson',subject:'sketch',teacher:'luna',learner:'mana',area:'park',attemptedAt:iso(-60000),agreedAt:iso(-30000),tip:'observe',offer:'Try looking closely.',reply:'I would like to try.',result:'accepted'}],practice:[]};
 checkpoint('Save while a visit and accepted lesson are unfinished');
 env.reset();const lease={current:undefined},inactive={enabled:false,ready:false,busy:false,sheltering:false,events:[],objects:[],presence:()=>({}),free:()=>false,socialAllowed:()=>false,decide:async()=>{throw Error('Recovery must not ask AI');},done:()=>{throw Error('Recovery must not invent completion');},notify(){}};
 const visits=load('src/components/useHomeVisits.ts').useHomeVisits(room,ZONE,lease,()=>inactive);
 const lessons=load('src/components/useResidentTeaching.ts').useResidentTeaching(room,ZONE,lease,()=>({...inactive,area:'park',speechBusy:false,social:()=>false,mode:()=>undefined}));
 const close=env.mount();checkpoint('Reopen: release unfinished visit and lesson without completion');
 timeline.push({label:'Runtime ownership after reopen',visit:room.current.homeVisits[0].status,lesson:room.current.residentLessons.lessons[0].result,visitManaged:visits.managed('mana')||visits.managed('orion'),lessonManaged:lessons.managed('mana')||lessons.managed('luna'),leaseHeld:!!lease.current});close.forEach(fn=>fn());
 const created=env.now;room.current.characterGatherings=[{id:'missed-offer',host:'mana',guest:'orion',kind:'cafe',message:'A quiet break later?',reply:'Let us try.',createdAt:iso(0),startsAt:iso(30*60000),endsAt:iso(60*60000),status:'planned'}];checkpoint('Save with a later gathering still planned');
 env.advance(2*3600000);const returned=load('src/core/manaverseReturn.ts').prepareManaverseReturn(room.current,{checkpoint:{at:new Date(created).toISOString(),timeZone:ZONE}},ZONE,new env.Clock());room.current=returned.room;checkpoint('Reopen after the gathering window passed');
 const cancelled=room.current.characterGatherings[0].status;
 checkpoint('Repeat save and reopen: no resurrection or duplicate rewards');
 return {method:'Isolated actual route planners, movement, recovery hooks and in-memory save/load. No live saves or model calls.',timeline,expiredGathering:cancelled,economyChanges:room.current.economy.receipts.map(r=>({id:r.id,amount:r.amount,from:r.from,to:r.to})),balancesPreserved:JSON.stringify(room.current.economy.balances)===balances,paymentProofsPreserved:JSON.stringify(room.current.economy.processed)===proofs,oldMemoryPreserved:room.current.sharedMemories.some(m=>m.id==='existing')};
}
module.exports={runtime,runAudit};
if(require.main===module){const report=runAudit(),dir=path.resolve(__dirname,'../work/town-events');fs.writeFileSync(path.join(dir,'setback-recovery-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'setback-recovery-report.txt'),[
 'Manaverse unfinished-situation recovery audit',
 '',report.method,'',
 'Findings and fixes:',
 '- Nearby hangouts now expire after ten minutes, including when the invited resident never arrives.',
 '- Blocked return feet are re-planned to reachable floor in the same destination room.',
 '- Returning and settling journeys retain individual actor ownership without globally blocking unrelated activities.',
 '- Native routines inherit managed feet and reset stale completion progress on handoff.',
 '',
 'Consecutive-setback simulation:',
 ...report.timeline.map(row=>JSON.stringify(row)),
 '',
 `Missed gathering: ${report.expiredGathering}. Existing balances preserved: ${report.balancesPreserved}. Payment proofs preserved: ${report.paymentProofsPreserved}. Earlier memory preserved: ${report.oldMemoryPreserved}.`,
 '',
 'Limits: isolated simulation and hook regression tests, not live UI or live AI validation. A sealed route between maps still requires a clear passage. The fallback only picks reachable floor in the destination room; it never invents a door crossing or completed activity.',''
 ].join('\n'));console.log(JSON.stringify(report,null,2));}
