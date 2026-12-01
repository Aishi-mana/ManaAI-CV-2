const test=require('node:test'),assert=require('node:assert/strict');
const {runtime}=require('../scripts/manaverse-setback-audit.cjs');
const {runAudit}=require('../scripts/manaverse-boundary-audit.cjs');
const day=86400000;

test('mixed week preserves boundaries and earlier memories across repeated actual save/load without penalties or invented visits',async()=>{
 const report=await runAudit();assert.equal(report.week.length,7);assert.equal(report.preservesMemories,true);assert.equal(report.preservesWallet,true);assert.equal(report.lastingPause,false);
 for(const row of report.week){assert.equal(row.boundarySurvived,true);assert.equal(row.managedAfterReopen,false);assert.equal(row.repeatCalls,0);}
 for(const index of [0,4]){const row=report.week[index];assert.equal(row.statusAfterReopen,'declined');assert.equal(row.pausedSixHoursLater,true);}
 assert.equal(report.week[2].statusAfterReopen,'cancelled');assert.equal(report.week[6].newVisitRecords,0);assert.equal(report.week[6].modelCalls,2);
 assert.equal(report.week[1].modelCalls,1);assert.equal(report.week[3].modelCalls,2);assert.equal(report.week[3].newVisitRecords,0);
});

test('pair boundaries survive reload, expire at an absolute time, are symmetric and leave other friends free',()=>{
 const env=runtime(),b=env.load('src/core/residentBoundaries.ts'),roomApi=env.load('src/core/companionRoom.ts');let room=roomApi.validateRoom({});
 room=b.withResidentBoundary(room,'mana','orion','one',env.now);const until=room.residentBoundaries[0].until;roomApi.saveRoom(room);room=roomApi.loadRoom();
 assert.equal(b.residentBoundaryAllows(room,'orion','mana',env.now+day-1),false);assert.equal(b.residentBoundaryAllows(room,'mana','iris'),true);assert.equal(b.residentBoundaryAllows(room,'mana','orion',env.now+day),true);
 assert.equal(b.withResidentBoundary(room,'mana','orion','one',env.now+3600000).residentBoundaries[0].until,until,'reopening or duplicate work cannot extend the pause');
 assert.equal(b.residentBoundaryAllows(room,'mana','orion',env.now-3600000),false,'clock rollback cannot erase a recorded boundary');
 assert.equal(b.validateResidentBoundaries([{...room.residentBoundaries[0],until:'2099-01-01'}]).length,0);
 for(let n=0;n<200;n++)room=b.withResidentBoundary(room,'mana','orion','bounded-'+n,env.now);assert.ok(room.residentBoundaries.length<=120);
});

test('fresh gathering invitations cannot bypass a declined visit by changing activity or using a manual group request',async()=>{
 const env=runtime();env.advance(-10*3600000);const b=env.load('src/core/residentBoundaries.ts'),room={current:b.withResidentBoundary({},'mana','orion','visit-declined',env.now)},calls=[];
 const opts={room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',events:[],lease:{current:undefined},socialAllowed:()=>true,free:id=>['mana','orion'].includes(id),decide:async(...a)=>{calls.push(a);throw Error('paused pair must not be asked');},start:()=>false,running:()=>false,cancel(){}};
 const hook=env.load('src/components/useCharacterGatherings.ts').useCharacterGatherings(opts);env.mount();await env.tasks[0](new AbortController().signal);assert.equal(calls.length,0);
 hook.suggestion.request();await new Promise(resolve=>setImmediate(resolve));assert.equal(calls.length,0);assert.equal(room.current.characterGatherings?.length??0,0);assert.equal(opts.lease.current,undefined);
});

test('a completed request for space also pauses other invitation types without exposing its private text',()=>{
 const env=runtime(),b=env.load('src/core/residentBoundaries.ts'),state={gentleCheckins:[{owner:'mana',friend:'orion',completedAt:new Date(env.now).toISOString(),reply:'space',replyText:'private'}]};
 assert.equal(b.residentBoundaryAllows(state,'mana','orion',env.now+7*3600000),false);assert.equal(b.residentBoundaryAllows(state,'mana','orion',env.now+day),true);assert.equal(b.residentBoundaryAllows(state,'mana','iris'),true);
});
