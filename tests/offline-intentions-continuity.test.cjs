const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),rooms=load('src/core/companionRoom.ts'),returns=load('src/core/manaverseReturn.ts');
const zone='Asia/Singapore',from=Date.parse('2026-12-01T05:00:00Z'),iso=value=>new Date(value).toISOString();
function savedProject(){return rooms.validateRoom({townSimulationAt:iso(from),townNeedsAt:iso(from),personalGoals:[{id:'goal-mana-offline-intentions',owner:'mana',choice:'wind-up-collection',reason:'I want to make a few little things.',createdAt:iso(from-60*60_000),evidence:[]}]});}

test('already saved intentions advance only in full matching windows and survive a multi-day reopen once',()=>{
 const to=Date.parse('2026-12-05T09:00:00Z'),first=returns.prepareManaverseReturn(savedProject(),{checkpoint:{at:iso(from),timeZone:zone}},zone,new Date(to));
 assert.equal(first.reconciled,true);
 const goal=first.room.personalGoals.find(item=>item.id==='goal-mana-offline-intentions');
 assert.equal(goal.evidence.length,3,'the saved three-session intention reaches only its existing target');
 assert.ok(goal.completedAt);assert.equal(goal.sessions.length,3);
 assert.ok(goal.sessions.every(session=>session.action==='offline-tinker'&&session.at.endsWith('06:30:00.000Z')));
 assert.equal(goal.creation,undefined,'offline sessions do not fabricate a finished creation');
 assert.equal(goal.creationPending,true,'a completed session plan can request its normal creation after reopening');
 assert.equal(first.state.report.offlinePersonalProjectSessions,3);
 assert.equal(JSON.stringify(first.state.report.offlineIntentions.map(({owner,sessions,progress,target,completed})=>({owner,sessions,progress,target,completed}))),JSON.stringify([{owner:'mana',sessions:3,progress:3,target:3,completed:true}]));
 assert.ok(first.state.report.activityCount>=first.state.report.activities.length,'the bounded activity list keeps an accurate total even when busy weeks exceed its detail limit');

 const restoredRoom=rooms.validateRoom(JSON.parse(JSON.stringify(first.room))),restoredReturn=returns.validateManaverseReturn(JSON.parse(JSON.stringify(first.state)));
 assert.equal(restoredRoom.personalGoals[0].sessions.length,3);
 assert.equal(restoredReturn.report.offlinePersonalProjectSessions,3);
 assert.equal(JSON.stringify(restoredReturn.report.offlineIntentions),JSON.stringify(first.state.report.offlineIntentions),'the resident-specific progress survives report serialization');
 const replay=returns.prepareManaverseReturn(restoredRoom,restoredReturn,zone,new Date(to+60_000));
 assert.equal(replay.reconciled,false,'the saved recovery watermark prevents the completed intervals from replaying');
 assert.equal(replay.room.personalGoals[0].evidence.length,3);
});

test('a return during a partial intention window records nothing and the next return starts after that interruption',()=>{
 const checkpoint={checkpoint:{at:iso(from),timeZone:zone}},partialAt=new Date('2026-12-01T06:20:00Z'),partial=returns.prepareManaverseReturn(savedProject(),checkpoint,zone,partialAt);
 assert.equal(partial.room.personalGoals[0].sessions?.length??0,0,'a 14:00–14:30 session is not claimed when reopening at 14:20');

 const reopened=rooms.validateRoom(JSON.parse(JSON.stringify(partial.room))),savedReturn=returns.validateManaverseReturn(JSON.parse(JSON.stringify(partial.state)));
 const resumed=returns.prepareManaverseReturn(reopened,savedReturn,zone,new Date('2026-12-01T07:00:00Z'));
 assert.equal(resumed.room.personalGoals[0].sessions.length,1);
 assert.equal(resumed.room.personalGoals[0].sessions[0].at,'2026-12-01T07:00:00.000Z','only the next complete 14:30–15:00 slot is recorded');
 assert.equal(resumed.state.report.offlinePersonalProjectSessions,1);
 assert.equal(JSON.stringify(resumed.state.report.offlineIntentions.map(({owner,sessions,progress,target,completed})=>({owner,sessions,progress,target,completed}))),JSON.stringify([{owner:'mana',sessions:1,progress:1,target:3,completed:false}]));

 const afterSave=rooms.validateRoom(JSON.parse(JSON.stringify(resumed.room))),afterReturn=returns.validateManaverseReturn(JSON.parse(JSON.stringify(resumed.state)));
 const replay=returns.prepareManaverseReturn(afterSave,afterReturn,zone,new Date('2026-12-01T07:01:00Z'));
 assert.equal(replay.reconciled,false);assert.equal(replay.room.personalGoals[0].sessions.length,1);
});
