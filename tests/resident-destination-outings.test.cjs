const{test}=require('node:test'),assert=require('node:assert/strict');
const{loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs');
const load=loader(),api=load('src/core/residentAfternoons.ts'),dest=load('src/core/residentDestinationOutings.ts'),profiles=load('src/core/residentProfiles.ts'),cast=load('src/core/townCharacters.ts'),ages=load('src/core/characterAges.ts').characterAges,zone='Asia/Singapore';
const base=Date.parse('2026-11-29T06:00:00Z'),adults=cast.townCharacterIds.filter(id=>ages[id]>=18);
function harness(owner,area,decide){
 const env=runtime();env.advance(base+(owner==='neri'?2*86400000:owner==='pax'?3*86400000:owner==='bram'?2*3600000:0)-env.now);
 for(let day=0;day<7&&!api.afternoonWindow({},owner,zone,[],new Date(env.now));day++)env.advance(86400000);const roomApi=env.load('src/core/companionRoom.ts'),room={current:roomApi.validateRoom({energy:100})},option=dest.destinationOutingOptions(owner).find(o=>o.area===area);let done=0;
 const origin={area:profiles.residentProfiles[owner].home,point:{x:40,y:73},walking:false};
 const opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:[],presence:()=>({[owner]:origin}),free:id=>id===owner,mode:()=>undefined,interests:()=>[],decide:async(id,prompt)=>{assert.equal(id,owner);assert.ok(prompt.includes(option.title));return decide?decide():JSON.stringify({id:option.id,reason:'I would like a little change of scenery.'});},done:()=>done++};
 env.load('src/components/useResidentAfternoons.ts').useResidentAfternoons(room,zone,{current:undefined},()=>opts);env.mount();return {env,room,roomApi,option,opts,origin,get done(){return done;}};
}
test('new outings preserve personal activities, familiar options, ages, rest and weather boundaries',()=>{
 for(const owner of adults){const choices=api.afternoonOptions(owner,{attempts:{},plans:[]},false,undefined,100,false,new Date(base));assert.ok(choices.some(o=>o.area==='beach'),owner);assert.ok(choices.some(o=>o.area==='market'),owner);assert.ok(choices.some(o=>o.id.startsWith('home-')),owner);for(const o of dest.destinationOutingOptions(owner))assert.ok(profiles.residentProfiles[owner].activities.some(a=>a.pose===o.pose));
  for(const args of [[true,undefined],[false,'rest'],[false,'project']])assert.ok(api.afternoonOptions(owner,{attempts:{},plans:[]},...args,100,false,new Date(base)).every(o=>!dest.isDestinationOuting(o.area)));
 }
 for(const owner of ['mana','mira','git-coffee','office-coffee'])assert.ok(dest.destinationOutingOptions(owner).every(option=>option.area==='square'));
 const prompt=api.afternoonPrompt('iris',dest.destinationOutingOptions('iris'),[],[]);assert.match(prompt,/never invite or move a friend/);assert.match(prompt,/Browsing is looking around/);assert.match(prompt,/choose home/);
});
test('every adult really travels to both destinations, finishes, returns and retains only their own outcome',async()=>{
 for(const owner of adults)for(const area of ['beach','market']){const h=harness(owner,area);await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0],owner+' '+area);let seen=false,used=false;
  for(let n=0;n<9000&&h.env.states[0];n++){h.env.tick();const s=h.env.states[0];seen||=s?.actor.area===area;used||=s?.phase==='using'&&s.actor.area===area;}
  assert.equal(h.env.states[0],undefined,owner+' returned from '+area);assert.ok(seen&&used,owner+' actually used '+area);assert.equal(h.done,1,owner);const plan=h.room.current.residentAfternoons.plans[0];assert.equal(plan.status,'completed');assert.equal(plan.choice.area,area);
  const restored=h.roomApi.validateRoom(JSON.parse(JSON.stringify(h.room.current)));assert.equal(restored.residentAfternoons.plans[0].status,'completed');assert.equal(restored.sharedMemories?.length??0,0);assert.equal(restored.market.purchases.length,0);assert.equal(restored.beachJournal.records.length,0);assert.equal(restored.economy.balances[owner],60);
 }
});
test('invented locations, new skills, child solo visits and purchases cannot become valid outing records',()=>{
 const at=new Date(base).toISOString(),choice=dest.destinationOutingOptions('iris')[0],p={id:'outing',owner:'iris',choice,reason:'A little quiet time.',createdAt:at,deadline:new Date(base+1200000).toISOString(),status:'doing'};
 assert.equal(api.validateResidentAfternoons({plans:[p]}).plans.length,1);
 for(const patch of [{owner:'mira'},{choice:{...choice,point:{x:1,y:1}}},{choice:{...choice,activity:'play',pose:'play'}},{choice:{...choice,cost:4}},{choice:{...choice,interest:'drawing'}}])assert.equal(api.validateResidentAfternoons({plans:[{...p,...patch}]}).plans.length,0);
});
test('a late choice is dropped after weather changes, and a resident may choose no outing',async()=>{
 let finish;const h=harness('iris','beach',()=>new Promise(r=>finish=r)),pending=h.env.tasks[0](new AbortController().signal);assert.ok(finish);h.opts.sheltering=true;finish(JSON.stringify({id:h.option.id,reason:'A look outside.'}));await pending;assert.equal(h.env.states[0],undefined);assert.equal(h.room.current.residentAfternoons.plans.length,0);
 const no=harness('iris','market',()=>'{"id":null}');await no.env.tasks[0](new AbortController().signal);assert.equal(no.env.states[0],undefined);assert.equal(no.done,0);
});
test('rain interrupts a beach outing but a resident already using the covered market can finish',async()=>{
 for(const area of ['beach','market']){const h=harness('iris',area);await h.env.tasks[0](new AbortController().signal);for(let n=0;n<7000&&h.env.states[0]?.phase!=='using';n++)h.env.tick();assert.equal(h.env.states[0]?.phase,'using');h.opts.sheltering=true;for(let n=0;n<9000&&h.env.states[0];n++)h.env.tick();assert.equal(h.env.states[0],undefined);assert.equal(h.room.current.residentAfternoons.plans[0].status,area==='beach'?'interrupted':'completed');}
});
test('player interruptions, suspended time and reopening cannot turn an unfinished trip into an outcome',async()=>{
 for(const area of ['beach','market'])for(const pause of [false,true]){const h=harness('iris',area);await h.env.tasks[0](new AbortController().signal);for(let i=0;i<10;i++)h.env.tick();if(pause)h.env.advance(60000);else h.opts.busy=true;for(let n=0;n<9000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,0);assert.equal(h.room.current.residentAfternoons.plans[0].status,'interrupted');assert.equal(h.env.states[0],undefined);}
 const h=harness('iris','beach');await h.env.tasks[0](new AbortController().signal);h.roomApi.saveRoom(h.room.current);h.room.current=h.roomApi.loadRoom();h.env.mount();assert.equal(h.room.current.residentAfternoons.plans[0].status,'interrupted');assert.equal(h.done,0);
});
