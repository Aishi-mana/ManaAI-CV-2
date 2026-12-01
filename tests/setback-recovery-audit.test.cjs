const test=require('node:test'),assert=require('node:assert/strict');
const {runtime,runAudit}=require('../scripts/manaverse-setback-audit.cjs');

test('consecutive setbacks and repeated real save/load release unfinished work without fabricated outcomes',()=>{
 const report=runAudit(),blocked=report.timeline.find(row=>row.changedTarget),released=report.timeline.find(row=>row.visit);
 assert.equal(blocked.originalReachable,false);assert.equal(blocked.alternateReachable,true);assert.ok(blocked.walkSteps>1);assert.equal(blocked.completedActivities,0);assert.equal(blocked.area,'bedroom');
 assert.equal(released.visit,'cancelled');assert.equal(released.lesson,'interrupted');assert.equal(released.visitManaged,false);assert.equal(released.lessonManaged,false);assert.equal(released.leaseHeld,false);
 assert.equal(report.expiredGathering,'cancelled');assert.equal(report.balancesPreserved,true);assert.equal(report.paymentProofsPreserved,true);assert.equal(report.oldMemoryPreserved,true);
 for(const row of report.timeline.filter(row=>'newSharedMemories' in row)){assert.equal(row.newSharedMemories,0);assert.equal(row.earnedCoins,false);assert.equal(row.completedLessons,0);}
});

test('return fallback preserves ordinary targets and never skips a blocked crossing between maps',()=>{
 const env=runtime(),{returnActivitySpot}=env.load('src/core/returnActivitySpot.ts'),origin={area:'bedroom',point:{x:40,y:73},walking:false};
 const actor={id:'mana',area:'park',point:{x:54,y:48},blocked:true};
 assert.equal(returnActivitySpot(actor,origin),origin.point);
 assert.equal(returnActivitySpot({...actor,area:'bedroom',blocked:false},origin),origin.point);
 assert.equal(JSON.stringify(origin.point),'{"x":40,"y":73}');
});

test('returning residents keep individual ownership without freezing unrelated free residents',()=>{
 const env=runtime(),api=env.load('src/core/townActivityOwnership.ts'),sessions=Object.fromEntries(api.townActivityKinds.map(kind=>[kind,undefined])),actor={id:'orion'};
 for(const phase of ['returning','settling']){sessions.furniture={phase};assert.equal(api.townActivityBusy(sessions),false);assert.equal(api.collectManagedTownActors([{actors:{orion:actor},owns:()=>true}]).orion,actor);}
 sessions.furniture={phase:'using'};assert.equal(api.townActivityBusy(sessions),true);assert.equal(api.townActivityBusy(sessions,'furniture'),false);
});

test('native workforce resumes at managed feet without inheriting stale completion progress',()=>{
 const env=runtime(),managed=['orion'],snapshots={orion:{id:'orion',area:'office',point:{x:55,y:83},walking:false,facing:1,pose:'idle',status:'Returned',hold:39999,session:999}},done=[];
 env.load('src/components/useWorkforce.ts').useWorkforce('Asia/Singapore',false,undefined,undefined,false,(...args)=>done.push(args),undefined,undefined,undefined,undefined,undefined,undefined,undefined,managed,undefined,snapshots);
 env.mount();env.tick();let actor=env.states[0].orion;
 assert.equal(actor.area,'office');assert.equal(actor.point.x,55);assert.equal(actor.point.y,83);assert.equal(actor.hold,0);assert.notEqual(actor.session,999);assert.equal(done.length,0);
 managed.length=0;env.tick();actor=env.states[0].orion;assert.equal(actor.area,'office');assert.ok(Math.hypot(actor.point.x-55,actor.point.y-83)<2);assert.equal(done.length,0);
});

test('nearby accepted hangouts expire when the friend never arrives, release the plan and allow another invitation',()=>{
 const env=runtime(),rect={left:20,bottom:100,width:40,height:70},npc={dataset:{},style:{left:'45',top:'75'},getBoundingClientRect:()=>rect,querySelector:()=>({getAttribute:()=>null})},root={querySelector:selector=>selector.includes('manaverse-player')?{getBoundingClientRect:()=>rect}:selector.includes('Luna')?npc:null};
 let stopped=0,completed=0;const opts={enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',root:{current:root},lease:{current:undefined},hangout:undefined,setHangout:value=>opts.hangout=value,area:'park',point:{x:45,y:75},walking:false,joining:false,ownerReady:()=>false,context:()=>'',remoteAvailable:()=>true,ask:async()=>undefined,go(){},join:()=>false,stop:()=>stopped++,onComplete:()=>completed++};
 const hook=env.load('src/components/useAishiHangouts.ts').useAishiHangouts(opts);
 assert.equal(hook.acceptOffer('luna','read','A quiet break.'),true);assert.equal(opts.hangout.expires,env.now+600000);
 env.advance(600001);env.effects[2]();assert.equal(opts.hangout,undefined);assert.equal(stopped,1);assert.equal(completed,0);assert.equal(opts.lease.current,undefined);
 assert.equal(hook.acceptOffer('luna','read','Try again.'),true);opts.busy=true;env.effects[2]();assert.equal(opts.hangout,undefined);assert.equal(stopped,2);assert.equal(completed,0);
});
