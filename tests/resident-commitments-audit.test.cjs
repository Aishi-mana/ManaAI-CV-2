const test=require('node:test'),assert=require('node:assert/strict');
const {runtime}=require('../scripts/manaverse-setback-audit.cjs'),{runAudit}=require('../scripts/manaverse-commitment-audit.cjs');
const minute=60000,zone='Asia/Singapore';
function plan(now,extra={}){return {id:'earlier',host:'mana',guest:'orion',kind:'read',title:'',message:'A reading break?',reply:'Yes.',createdAt:new Date(now-minute).toISOString(),startsAt:new Date(now+30*minute).toISOString(),endsAt:new Date(now+60*minute).toISOString(),status:'planned',...extra};}

test('optimistic busy-week requests respect work, events, daily optional load, recovery gaps and child supervision after repeated reopen checkpoints',()=>{
 const r=runAudit();assert.equal(r.week.length,7);assert.ok(r.saves>14);assert.equal(r.walletMatchesContinuity,true);assert.equal(r.noInventedCompletion,true);
 for(const d of r.week){assert.equal(d.restoredBreaks,true);assert.equal(d.limitsRespected,true);assert.equal(d.childSupervision,true);assert.equal(d.recoveryGaps,true);assert.equal(d.completedGatherings,0);assert.ok(d.refused.schedule>0);assert.ok(d.refused.loadOrRecovery>0);assert.ok(d.acceptedGatherings>0);}
});

test('accepted pair and group commitments reserve only their actual participants, and cancelled or pending offers consume no time',()=>{
 const env=runtime(),c=env.load('src/core/residentCommitments.ts'),now=env.now,p=plan(now),room={characterGatherings:[p]};
 assert.equal(c.commitmentWindowAvailable(room,['orion'],now,now+20*minute),false);assert.equal(c.commitmentWindowAvailable(room,['iris'],now,now+20*minute),true);assert.equal(c.commitmentWindowAvailable(room,['orion'],now+75*minute,now+80*minute),true);
 for(const status of ['cancelled','pending'])assert.equal(c.commitmentWindowAvailable({characterGatherings:[{...p,status}]},['orion'],now,now+20*minute),true);
 const group={...p,group:true,guests:['orion','iris'],invitations:[{guest:'nova',accepted:false,reply:'No.'}]};assert.equal(c.commitmentWindowAvailable({characterGatherings:[group]},['iris'],now,now+20*minute),false);assert.equal(c.commitmentWindowAvailable({characterGatherings:[group]},['nova'],now,now+20*minute),true);
});

test('daily optional limits protect helpers and children, reset on the town day, and preserve earlier bookings from a conflicting old save',()=>{
 const env=runtime(),c=env.load('src/core/residentCommitments.ts'),now=Date.parse('2026-11-29T02:00:00Z'),old=[0,90,180].map((n,i)=>plan(now,{id:'old-'+i,host:'orion',guest:'iris',createdAt:new Date(now-10*minute+i).toISOString(),startsAt:new Date(now+n*minute).toISOString(),endsAt:new Date(now+(n+30)*minute).toISOString()})),room={characterGatherings:old};
 assert.equal(c.residentBookingAvailable(room,['orion','iris'],now+300*minute,now+330*minute,zone),false);assert.equal(c.residentBookingAvailable(room,['orion','iris'],now+86400000,now+86400000+30*minute,zone),true);
 assert.equal(c.residentBookingAvailable({characterGatherings:[plan(now)]},['mana','luna'],now+180*minute,now+210*minute,zone),false);assert.equal(c.commitmentWindowAvailable(room,['orion'],now+300*minute,now+302*minute),true,'ordinary hobbies do not consume the formal booking allowance');
 const a=plan(now),b={...a,id:'later',createdAt:new Date(now).toISOString()};assert.equal(c.residentBookingAvailable({characterGatherings:[a,b]},['mana','orion'],Date.parse(a.startsAt),Date.parse(a.endsAt),zone,a.id),true);assert.equal(c.residentBookingAvailable({characterGatherings:[a,b]},['mana','orion'],Date.parse(b.startsAt),Date.parse(b.endsAt),zone,b.id),false);
 const changed={...b,startsAt:new Date(now+180*minute).toISOString(),endsAt:new Date(now+210*minute).toISOString()};assert.equal(c.residentBookingAvailable({characterGatherings:[a,changed]},['mana','orion'],Date.parse(changed.startsAt),Date.parse(changed.endsAt),zone,a.id),false,'moving an older plan cannot displace a later accepted plan');
});

test('a resident’s chosen rest survives actual save/reopen without another model request, then expires normally',async()=>{
 const env=runtime(),api=env.load('src/core/companionRoom.ts'),f=env.load('src/core/freeTimeChoices.ts'),room={current:api.validateRoom({})};let calls=0;
 const opts={room,enabled:true,ready:true,timeZone:zone,lease:{current:undefined},core:()=>[],free:id=>id==='mana',choose:async(_id,context)=>{calls++;return f.readFreeTimeChoice('{"mode":"rest","reason":"A little rest first.","sourceIndexes":[]}',context,new env.Clock());}};
 let hook=env.load('src/components/useFreeTimeChoices.ts').useFreeTimeChoices(opts);await env.tasks[0](new AbortController().signal);assert.equal(hook.get('mana').mode,'rest');const until=hook.get('mana').expiresAt;
 api.saveRoom(room.current);room.current=api.loadRoom();env.reset();hook=env.load('src/components/useFreeTimeChoices.ts').useFreeTimeChoices(opts);assert.equal(hook.get('mana').expiresAt,until);await env.tasks[0](new AbortController().signal);assert.equal(calls,1);assert.equal(hook.socialAllowed('mana'),false);
 env.advance(30*minute);assert.equal(hook.get('mana'),undefined);await env.tasks[0](new AbortController().signal);assert.equal(calls,2);assert.notEqual(hook.get('mana').expiresAt,until);
 const bad={mana:{...room.current.freeTimeChoices.mana,expiresAt:'2099-01-01'}};assert.equal(Object.keys(f.validateFreeTimeChoices(bad,env.now)).length,0);
});

function visitHarness(){const env=runtime();env.advance(-10*3600000);const api=env.load('src/core/companionRoom.ts'),room={current:api.validateRoom({})},calls=[];
 const opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:api.ROOM_OBJECTS,presence:()=>({mana:{area:'living',point:{x:40,y:73},walking:false},orion:{area:'orion-home',point:{x:40,y:73},walking:false}}),free:id=>['mana','orion'].includes(id),socialAllowed:()=>true,decide:async(id,prompt)=>{calls.push(id);return JSON.stringify(prompt.includes('may ask')?{activity:'quiet',text:'May I visit?'}:{accepted:true,text:'Yes.'});},done(){throw Error('No completion is allowed');},notify(){}};
 env.load('src/components/useHomeVisits.ts').useHomeVisits(room,zone,{current:undefined},()=>opts);env.mount();return {env,room,opts,calls,run:()=>env.tasks[0](new AbortController().signal)};}

test('a twenty-minute visit cannot start just before an accepted gathering, including a late reply after that gathering is booked',async()=>{
 const h=visitHarness();h.room.current.characterGatherings=[plan(h.env.now)];await h.run();assert.equal(h.calls.length,0);assert.equal(h.room.current.homeVisits.length,0);
 const late=visitHarness(),answer=late.opts.decide;late.opts.decide=async(id,prompt)=>{const reply=await answer(id,prompt);if(!prompt.includes('may ask'))late.room.current.characterGatherings=[plan(late.env.now)];return reply;};await late.run();assert.equal(late.calls.length,2);assert.equal(late.room.current.homeVisits.length,0);
});

test('an overbooked restored plan seeks fresh agreement instead of starting or silently changing its time',()=>{
 const env=runtime();env.advance(-3*3600000);const api=env.load('src/core/companionRoom.ts'),now=env.now;
 const earlier=[6,4,2].map((hours,i)=>{const start=now-hours*60*minute;return plan(now,{id:'finished-'+i,host:'orion',guest:'iris',createdAt:new Date(start-30*minute).toISOString(),startsAt:new Date(start).toISOString(),endsAt:new Date(start+30*minute).toISOString(),startedAt:new Date(start).toISOString(),completedAt:new Date(start+30*minute).toISOString(),status:'completed'});});
 const upcoming=plan(now,{id:'too-much',host:'orion',guest:'iris'}),room={current:api.validateRoom({characterGatherings:[...earlier,upcoming]})};let starts=0;
 env.load('src/components/useCharacterGatherings.ts').useCharacterGatherings({room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:zone,events:[],lease:{current:undefined},socialAllowed:()=>true,free:()=>true,decide:async()=>{throw Error('No agreement may be invented');},start:()=>{starts++;return true;},running:()=>false,cancel(){}});env.mount();
 const pending=room.current.characterGatherings.find(p=>p.id==='too-much');assert.equal(pending.status,'pending');assert.equal(pending.change.reason,'schedule');assert.equal(pending.change.original.startsAt,upcoming.startsAt);assert.equal(starts,0);
 api.saveRoom(room.current);room.current=api.loadRoom();assert.equal(room.current.characterGatherings.find(p=>p.id==='too-much').status,'pending');assert.equal(room.current.characterGatherings.filter(p=>p.status==='completed').length,3);
});
