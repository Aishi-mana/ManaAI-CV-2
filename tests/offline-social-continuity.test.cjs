const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),rooms=load('src/core/companionRoom.ts'),continuity=load('src/core/townContinuity.ts'),relationships=load('src/core/residentRelationships.ts'),returns=load('src/core/manaverseReturn.ts'),ages=load('src/core/characterAges.ts'),gatherings=load('src/core/characterGatherings.ts'),commitments=load('src/core/residentCommitments.ts'),clock=load('src/core/clock.ts');
const zone='Asia/Singapore',from=Date.parse('2026-11-30T16:00:00Z'),to=from+7*24*60*60_000,iso=value=>new Date(value).toISOString();

test('offline encounters use only whole-window shared park breaks and respect daily, boundary, and child rules',()=>{
 const initial=rooms.validateRoom({townSimulationAt:iso(from),townNeedsAt:iso(from)}),result=continuity.advanceOfflineResidentEncounters(initial,zone,from,to);
 assert.equal(result.encounters.length,14,'the fixture reaches the two-per-local-day ceiling for seven days');
 for(const event of result.encounters){
  const start=Date.parse(event.at)-15*60_000,day=event.id.split(':')[1],startTime=clock.journalClock(new Date(start),zone).time;
  assert.equal(event.area,'park');assert.ok(event.participants.length>=2&&event.participants.length<=4);
  assert.ok(event.participants.every(id=>ages.characterAges[id]>=13||startTime<'17:00'));
  if(event.participants.some(id=>ages.characterAges[id]<18)&&startTime>='17:00')assert.ok(event.participants.some(id=>ages.characterAges[id]>=18),'minors after 17:00 have an adult present');
  for(const at of [start,start+7.5*60_000,Date.parse(event.at)-1]){
   const plans=event.participants.map(id=>continuity.scheduledPlan(id,new Date(at),zone,initial));
   assert.ok(plans.every(plan=>plan?.area==='park'&&!plan.busy&&plan.pose!=='sleep'),'each resident is scheduled in the park and free for the complete interval');
   for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++)assert.ok(Math.hypot(plans[i].point.x-plans[j].point.x,plans[i].point.y-plans[j].point.y)<=12,'resident schedules place the pair in the same park area');
  }
  assert.ok(gatherings.characterWindowAvailable(event.participants,iso(start),event.at,zone,[]));
  assert.ok(commitments.commitmentWindowAvailable(initial,event.participants,start,Date.parse(event.at)));
  assert.ok(day);
 }
 const byDay=new Map();for(const event of result.encounters){const day=event.id.split(':')[1],used=byDay.get(day)??new Set();assert.ok(event.participants.every(id=>!used.has(id)),'a resident has at most one recorded encounter per day');event.participants.forEach(id=>used.add(id));byDay.set(day,used);}
 const facts=relationships.validateSharedMemories(result.room.sharedMemories).filter(memory=>memory.id.startsWith('offline-encounter:'));
 assert.ok(facts.length>0);assert.ok(facts.every(memory=>memory.fact.includes('No conversation or specific activity was recorded.')));
 const repeated=continuity.advanceOfflineResidentEncounters(result.room,zone,from,to);assert.equal(repeated.encounters.length,0,'saved encounters are not generated again on the same checkpoint');
 assert.equal(repeated.room.sharedMemories.length,result.room.sharedMemories.length);
 const blockedPair=result.encounters[0].participants,blocked=continuity.advanceOfflineResidentEncounters({...initial,residentBoundaries:[{source:'audit-decline',first:blockedPair[0],second:blockedPair[1],at:iso(from),until:iso(to)}]},zone,from,to);
 assert.ok(blocked.encounters.every(event=>!blockedPair.every(id=>event.participants.includes(id))),'a pair with a recent decline is skipped');
 const resting=continuity.advanceOfflineResidentEncounters({...initial,freeTimeChoices:{[blockedPair[0]]:{mode:'rest',reason:'Audit rest',createdAt:iso(from),expiresAt:iso(to)}}},zone,from,to);
 assert.ok(resting.encounters.every(event=>!event.participants.includes(blockedPair[0])),'an active rest choice prevents an encounter');
});

test('a seven-day return saves encounter memories and a reopen does not replay them',()=>{
 const initial=rooms.validateRoom({townSimulationAt:iso(from),townNeedsAt:iso(from)}),result=returns.prepareManaverseReturn(initial,{checkpoint:{at:iso(from),timeZone:zone}},zone,new Date(to));
 assert.equal(result.reconciled,true);assert.ok(result.state.report.offlineResidentEncounters>0);
 assert.ok(result.state.report.activities.some(activity=>activity.kind==='encounter'));
 const validated=returns.validateManaverseReturn(JSON.parse(JSON.stringify(result.state)));
 assert.equal(validated.report.offlineResidentEncounters,result.state.report.offlineResidentEncounters);
 const restored=rooms.validateRoom(JSON.parse(JSON.stringify(result.room))),savedEncounters=relationships.validateSharedMemories(restored.sharedMemories).filter(memory=>memory.id.startsWith('offline-encounter:'));
 assert.ok(savedEncounters.length>0);
 const repeated=returns.prepareManaverseReturn(restored,validated,zone,new Date(to+60_000));
 assert.equal(repeated.reconciled,false);assert.equal(repeated.room.sharedMemories.length,restored.sharedMemories.length);
});

test('offline encounter memory retention stays bounded and preserves unrelated memories',()=>{
 const first=load('src/core/townCharacters.ts').townCharacterIds.slice(0,2),baseMemory={id:'keep-this-memory',owner:first[0],with:first[1],at:iso(from-30*86400000),activity:'A real shared activity',fact:'This unrelated memory stays.'};
 let history=[baseMemory];for(let index=0;index<20;index++)history=relationships.rememberSharedActivity(history,`offline-encounter:old-${String(index).padStart(2,'0')}:1200:${first.join('+')}`,'scheduled park encounter','Old factual encounter.',first,new Date(from-(20-index)*86400000));
 const end=from+24*60*60_000,room=rooms.validateRoom({townSimulationAt:iso(from),townNeedsAt:iso(from),sharedMemories:history}),result=continuity.advanceOfflineResidentEncounters(room,zone,from,end),encounterIds=new Set(result.room.sharedMemories.filter(memory=>memory.id.startsWith('offline-encounter:')).map(memory=>memory.id.split(':').slice(0,-2).join(':')));
 assert.ok(encounterIds.size<=14);assert.ok(result.room.sharedMemories.some(memory=>memory.id===baseMemory.id));
});
