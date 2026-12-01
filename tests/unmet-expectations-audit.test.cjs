const test=require('node:test'),assert=require('node:assert/strict');
const {harness,fixture,runAudit}=require('../scripts/manaverse-expectations-audit.cjs');
const minute=60000,day=86400000;
function primed(decide){const h=harness(),p=h.load('src/core/characterGatherings.ts').validateCharacterGatherings([fixture(h.now,'recorded-preparation')])[0],source=h.core.repairSources([p])[0];
 h.focus([source.first,source.second]);h.room.current=h.api.validateRoom({...h.room.current,characterGatherings:[p],friendshipRepair:{since:new Date(h.now-day).toISOString(),checked:[source.id],worries:[{sourceId:source.id,first:source.first,second:source.second,at:new Date(h.now-30*minute).toISOString(),concern:'I wondered whether our plans had changed.',evidence:source.fact,status:'open',attempts:0}]}});
 h.reply(decide??((_id,prompt)=>prompt.includes('Choose talk')?{action:'talk',text:'Could we clarify our earlier plan?'}:prompt.includes('Choose understand')?{action:'understand',text:'Okay.'}:{action:'still-open',text:'I still need a little time with my own concern.'}));h.reopen();h.step(30000);return h;
}

test('mixed week preserves unresolved concerns without turning missed windows, withdrawals or brief replies into conflict or mutual resolution',async()=>{
 const r=await runAudit();assert.equal(r.rows.length,8);assert.equal(r.saves,13);assert.equal(r.withdrawnSourceCount,0);assert.equal(r.missedSourceCount,0);assert.equal(r.walletUnchanged,true);assert.equal(r.continuedFromShownLine,true);assert.equal(r.resolutions.length,1);
 for(const row of r.rows.slice(0,3)){assert.equal(row.publicMemories,0);assert.equal(row.worries.length,0);}
 assert.equal(r.rows[3].worries[0].status,'open');assert.equal(r.rows[3].publicMemories,0);assert.equal(r.rows[4].worries[1].shownLines,1);assert.equal(r.rows[4].publicMemories,0);
 assert.equal(r.rows[6].worries[2].status,'let-go');assert.equal(r.rows[7].worries.length,3);assert.equal(r.rows[7].publicMemories,1);assert.doesNotMatch(r.resolutions[0].fact,/felt reassured|forgiv|ignored|blame/i);
});

test('interrupted one-line and two-line displays survive actual save/load without storing unseen endings or restarting that day',async()=>{
 for(const seconds of [6,12]){const h=primed();await h.run();h.step(seconds*1000);h.doc.modal=true;h.step(1000);h.reopen();const worry=h.room.current.friendshipRepair.worries[0];
  assert.equal(worry.status,'open');assert.equal(worry.lines.length,seconds/6);assert.equal(worry.lines[0].action,'talk');assert.ok(!worry.lines.some(l=>l.action==='still-open'),'the unseen ending was not saved');assert.equal(h.done.length,0);
  h.step(30000);const before=h.calls.length;await h.run();assert.equal(h.calls.length,before);assert.equal(h.done.length,0);
 }
});

test('a brief acknowledgment leaves a concern open and the next attempt receives only previously shown dialogue',async()=>{
 const h=primed();await h.run();h.step(18000);h.reopen();assert.equal(h.room.current.friendshipRepair.worries[0].status,'open');assert.equal(h.done.length,0);assert.equal(h.room.current.friendshipRepair.worries[0].lines[2].action,'still-open');
 h.setTime(h.now+day);h.reopen();h.step(30000);h.reply(()=>({action:'not-now'}));const before=h.calls.length;await h.run();assert.equal(h.calls.length,before+1);assert.match(h.calls.at(-1).prompt,/earlierRecordedDialogue/);assert.match(h.calls.at(-1).prompt,/Okay\./);assert.match(h.calls.at(-1).prompt,/still-open/);assert.equal(h.room.current.friendshipRepair.worries[0].attempts,2);assert.equal(h.done.length,0);
});

test('stored resolution requires the owner’s explicit closing choice, and preserves legacy completed records',async()=>{
 const h=primed();await h.run();h.step(18000);const raw=h.room.current.friendshipRepair,p=h.room.current.characterGatherings;
 assert.equal(h.core.validateFriendshipRepair({...raw,worries:raw.worries.map(w=>({...w,status:'resolved',finishedAt:new Date(h.now).toISOString()}))},p).worries.length,0,'still-open is not a completed resolution');
 const old={...raw,worries:raw.worries.map(w=>({...w,status:'resolved',finishedAt:new Date(h.now).toISOString(),lines:w.lines.map(({speaker,text})=>({speaker,text}))}))};assert.equal(h.core.validateFriendshipRepair(old,p).worries.length,1,'older already-saved completed records remain readable');
});

test('space closes the owner’s concern immediately and reopening before display cannot restart questioning',async()=>{
 const h=primed((_id,prompt)=>prompt.includes('Choose talk')?{action:'talk',text:'Could I check our earlier plan?'}:{action:'need-space',text:'I would prefer some space.'});await h.run();h.reopen();assert.equal(h.room.current.friendshipRepair.worries[0].status,'let-go');assert.equal(h.room.current.residentBoundaries.length,1);h.setTime(h.now+day+minute);h.reopen();h.step(30000);const before=h.calls.length;await h.run();assert.equal(h.calls.length,before);assert.equal(h.done.length,0);
});

test('a late repair reply cannot attach to a replaced attempt even when the source is unchanged',async()=>{
 let release;const h=primed(()=>new Promise(resolve=>release=resolve)),pending=h.run();await new Promise(resolve=>setImmediate(resolve));h.room.current.friendshipRepair.worries[0].attemptedAt=new Date(h.now+1000).toISOString();release({action:'talk',text:'A late opening.'});await pending;assert.equal(h.calls.length,1);assert.equal(h.tree,null);assert.equal(h.done.length,0);
});
