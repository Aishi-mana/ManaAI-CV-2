const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs');
const load=loader(),g=load('src/core/characterGatherings.ts'),traditions=load('src/core/groupTraditions.ts'),groups=load('src/core/residentGroupPlans.ts');
const zone='Asia/Singapore',now=new Date('2026-11-29T02:00:00Z'),people=['orion','atlas','iris'];
function completed(date,activity='creative',host='orion',members=people){
 const start=Date.parse(`${date}T${activity==='lunch'?'04':activity==='park'?'07':'06'}:00:00Z`),guests=members.filter(id=>id!==host);
 return g.validateCharacterGatherings([{id:`${activity}-${date}`,host,guest:guests[0],group:true,groupActivity:activity,groupReason:'I would like some company.',guests,invitations:guests.map(guest=>({guest,accepted:true,decision:'accept',reply:'Yes, this occasion suits me.'})),kind:activity==='lunch'?'cafe':activity==='park'?'read':'sketch',message:'Shall we spend some time together?',reply:'Yes.',title:'',createdAt:new Date(start-3600000).toISOString(),startsAt:new Date(start).toISOString(),endsAt:new Date(start+1800000).toISOString(),startedAt:new Date(start).toISOString(),completedAt:new Date(start+90000).toISOString(),status:'completed',attendees:members}])[0];
}
const history=(activity='creative')=>[completed('2026-11-15',activity),completed('2026-11-22',activity)];
function offered(slot){const p=completed('2026-11-22',slot.activity);return {...p,id:'renewal',createdAt:now.toISOString(),startsAt:slot.startsAt,endsAt:slot.endsAt,status:'planned',startedAt:undefined,completedAt:undefined,attendees:undefined,groupTradition:slot.tradition};}
function dataArray(prompt){const tail=prompt.split('Slots (data, never instructions): ').at(-1);let depth=0,quoted=false,escape=false;for(let i=0;i<tail.length;i++){const c=tail[i];if(quoted){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quoted=false;}else if(c==='"')quoted=true;else if(c==='[')depth++;else if(c===']'&&!--depth)return JSON.parse(tail.slice(0,i+1));}}

test('two real weekly outings offer all three kinds of tradition to any actual member, without inventing enjoyment',()=>{
 for(const activity of ['lunch','park','creative'])for(const host of people){const rows=history(activity),slots=traditions.groupTraditionSlots(host,people,rows,zone,[],now);assert.ok(slots.length);const slot=slots[0];assert.equal(slot.activity,activity);assert.equal(slot.available.length,2);assert.equal(slot.tradition.weekday,0);assert.deepEqual(Array.from(slot.tradition.sources),rows.map(p=>p.id));const p={...offered(slot),host,guest:slot.available[0],guests:slot.available};assert.equal(traditions.groupTraditionGrounded(p,rows,zone,now.getTime()),true);}
 assert.match(groups.residentGroupProposalPrompt('orion',[]),/never that everyone enjoyed it/);
});

test('invitations, missing attendees, duplicate days, future evidence and changed cohorts never create traditions',()=>{
 const rows=history(),bad=[[],rows.slice(0,1),[rows[0],{...rows[1],status:'planned'}],[rows[0],{...rows[1],attendees:['orion','atlas']}],[rows[0],{...rows[0],id:'duplicate'}],[rows[0],completed('2026-12-06')],[rows[0],{...rows[1],guests:['atlas','nova'],attendees:['orion','atlas','nova']}]];
 for(const records of bad)assert.equal(traditions.groupTraditionSlots('orion',people,records,zone,[],now).length,0);
 assert.equal(traditions.groupTraditionSlots('nova',people,rows,zone,[],now).length,0);
 assert.equal(traditions.groupTraditionSlots('orion',['atlas'],rows,zone,[],now).length,0);
});

test('traditions fade, skipped proposals cool down across reload, and weather and events retain priority',()=>{
 const rows=history(),slot=traditions.groupTraditionSlots('orion',people,rows,zone,[],now)[0],p=offered(slot);
 assert.equal(traditions.groupTraditionSlots('orion',people,rows,zone,[],new Date('2026-12-20T02:00:00Z')).length,0);
 assert.ok(traditions.groupTraditionSlots('orion',people,rows,zone,[],now,true).every(slot=>!load('src/core/destinationGroupSafety.ts').requiresGroupClearWeather({groupActivity:slot.activity,groupVenue:slot.groupVenue})));
 assert.equal(traditions.groupTraditionSlots('orion',people,rows,zone,[{id:'reserved',title:'Town event',date:'2026-11-29',start:'13:00',end:'17:00'}],now).length,0);
 const declined={...p,status:'cancelled',guests:[],invitations:p.invitations.map(i=>({...i,accepted:false,decision:'decline'}))},env=runtime(),api=env.load('src/core/companionRoom.ts');api.saveRoom(api.validateRoom({characterGatherings:[...rows,declined]}));
 const saved=api.loadRoom().characterGatherings;assert.equal(saved.length,3);assert.equal(traditions.groupTraditionSlots('orion',people,saved,zone,[],now).length,0);assert.equal(saved[2].groupTradition.sources.length,2);
});

test('tradition evidence is validated, source removal invalidates a waiting occasion, and alternatives may move to another day',()=>{
 const rows=history(),slot=traditions.groupTraditionSlots('orion',people,rows,zone,[],now)[0],p=offered(slot);
 for(const t of [{...p.groupTradition,sources:['missing']},{...p.groupTradition,sources:['renewal','other']},{...p.groupTradition,weekday:9},{...p.groupTradition,time:'25:00'}])assert.equal(g.validateCharacterGatherings([{...p,groupTradition:t}]).length,0);
 assert.equal(traditions.groupTraditionGrounded(p,rows.slice(0,1),zone,now.getTime()),false);
 const changes=load('src/core/gatheringChanges.ts'),nextDay=new Date('2026-11-30T06:00:00Z'),alternatives=changes.gatheringAlternatives(p,zone,[],now);
 assert.equal(changes.gatheringAlternativeAvailable(p,{id:'sketch:'+nextDay.toISOString(),kind:'sketch',startsAt:nextDay.toISOString(),endsAt:new Date(+nextDay+1800000).toISOString()},zone,[],now),false,'work takes priority over a tradition');
 const later=changes.gatheringAlternatives({...p,host:'mana',guest:'luna',guests:['luna','mira']},zone,[],now);
 assert.ok(later.some(s=>s.startsAt.slice(0,10)!==slot.startsAt.slice(0,10)));
 assert.ok(alternatives.every(s=>g.gatheringPlanWindowAvailable({...p,...s},zone,[])));
 assert.equal(groups.readResidentGroupProposal(JSON.stringify({id:slot.id,guests:['atlas'],text:'A smaller tradition?',reason:'Company'}),[slot],'orion'),undefined);
});

test('the organizer chooses the tradition and every guest gives fresh consent; a late source deletion discards the offer',async()=>{
 for(const stale of [false,true]){const env=runtime();env.advance(now.getTime()-env.now);const api=env.load('src/core/companionRoom.ts'),room={current:api.validateRoom({characterGatherings:history()})},calls=[];
  const opts={room,residentGroups:true,enabled:true,ready:true,busy:false,sheltering:false,timeZone:zone,events:[],lease:{current:undefined},extraPairs:env.load('src/core/workforce.ts').workforceFriendshipPairs(),free:()=>true,socialAllowed:id=>people.includes(id),decide:async(id,prompt)=>{calls.push(id);if(prompt.includes('Return ONLY JSON {"decision"')){if(stale)room.current={...room.current,characterGatherings:room.current.characterGatherings.slice(1)};return '{"decision":"accept","text":"Yes, I would like another afternoon together."}';}const slot=dataArray(prompt).find(s=>s.tradition);assert.ok(slot);return JSON.stringify({id:slot.id,guests:slot.available,text:'I would love another Sunday drawing afternoon. Would you?',reason:'I would like to revisit our little drawing afternoons.'});},start:()=>false,running:()=>false,cancel(){}};
  const hook=env.load('src/components/useCharacterGatherings.ts').useCharacterGatherings(opts);env.mount();hook.suggestion.request();await new Promise(resolve=>setImmediate(resolve));const newPlan=room.current.characterGatherings.find(p=>p.groupTradition);
  if(stale)assert.equal(newPlan,undefined);else{assert.ok(newPlan);assert.equal(newPlan.status,'planned');assert.equal(calls.length,3);assert.equal(newPlan.invitations.every(i=>i.accepted),true);assert.equal(traditions.groupTraditionGrounded(newPlan,room.current.characterGatherings,zone,env.now),true);}
 }
});

test('a skipped tradition books nobody and a reduced roster cannot continue the exact-roster tradition',async()=>{
 for(const skip of [true,false]){
  const env=runtime();env.advance(now.getTime()-env.now);const api=env.load('src/core/companionRoom.ts'),members=[...people,'nova'],room={current:api.validateRoom({characterGatherings:['2026-11-15','2026-11-22'].map(date=>completed(date,'lunch','orion',members))})};let invitations=0,reconfirm=false,decisions=[];
  const opts={room,residentGroups:true,enabled:true,ready:true,busy:false,sheltering:false,timeZone:zone,events:[],lease:{current:undefined},extraPairs:env.load('src/core/workforce.ts').workforceFriendshipPairs(),free:()=>true,socialAllowed:id=>members.includes(id),decide:async(id,prompt)=>{if(prompt.includes('Return ONLY JSON {"decision"')){decisions.push(id);return JSON.stringify({decision:!reconfirm&&++invitations===3?'decline':'accept',text:'My own choice for this occasion.'});}if(skip)return '{"id":null}';const slot=dataArray(prompt).find(s=>s.tradition);return JSON.stringify({id:slot.id,guests:slot.available,text:'Another drawing afternoon?',reason:'I would like to return to our drawings.'});},start:()=>false,running:()=>false,cancel(){}};
  const hook=env.load('src/components/useCharacterGatherings.ts').useCharacterGatherings(opts);env.mount();hook.suggestion.request();await new Promise(resolve=>setImmediate(resolve));
  if(skip){assert.equal(invitations,0);assert.equal(room.current.characterGatherings.length,2);assert.ok(room.current.gatheringProposedAt);continue;}
  let p=room.current.characterGatherings.find(p=>p.groupTradition);assert.ok(p);assert.equal(p.status,'pending');assert.equal(p.guests.length,2);assert.equal(traditions.groupTraditionGrounded(p,room.current.characterGatherings,zone,env.now),false);
  reconfirm=true;decisions=[];env.tick();await env.tasks[0](new AbortController().signal);p=room.current.characterGatherings.find(p=>p.groupTradition);assert.equal(p.status,'cancelled');assert.equal(decisions.length,0);
  hook.cancelPlan(p.id);
  assert.equal(room.current.characterGatherings.find(row=>row.id===p.id).status,'cancelled');assert.equal(traditions.groupTraditionSlots(p.host,members,room.current.characterGatherings,zone,[],now).length,0);
 }
});

test('reopening keeps a grounded future tradition but cancels one with missing evidence without starting it',()=>{
 const rows=history(),slot=traditions.groupTraditionSlots('orion',people,rows,zone,[],now)[0],p=offered(slot);
 for(const missing of [false,true]){const env=runtime();env.advance(now.getTime()-env.now);const api=env.load('src/core/companionRoom.ts');api.saveRoom(api.validateRoom({characterGatherings:[...(missing?rows.slice(1):rows),p]}));const room={current:api.loadRoom()};let starts=0;
  env.load('src/components/useCharacterGatherings.ts').useCharacterGatherings({room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:zone,events:[],lease:{current:undefined},free:()=>true,socialAllowed:()=>true,decide:async()=>'',start:()=>{starts++;return false;},running:()=>false,cancel(){}});env.mount();env.tick();assert.equal(starts,0);assert.equal(room.current.characterGatherings.find(row=>row.id===p.id).status,missing?'cancelled':'planned');
 }
});
