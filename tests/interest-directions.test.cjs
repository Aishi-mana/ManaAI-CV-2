const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs');
const load=loader(),api=load('src/core/interestDirections.ts'),afternoons=load('src/core/residentAfternoons.ts'),interests=load('src/core/residentInterests.ts');
const now=Date.parse('2026-11-29T06:00:00Z'),day=86400000,zone='Asia/Singapore';
function history(owner='atlas',times=[now-4*day,now-2*day],decisions=['again','again']){
 const plans=times.map((at,i)=>({id:'actual-'+owner+'-'+i,owner,choice:interests.interestExplorations(owner,{attempts:{},plans:[]},new Date(at))[0],reason:'I wanted a small look.',createdAt:new Date(at).toISOString(),deadline:new Date(at+1200000).toISOString(),status:'completed',endedAt:new Date(at+90000).toISOString()}));
 return afternoons.validateResidentAfternoons({attempts:{},plans,interests:plans.map((p,i)=>interests.readInterestReflection(JSON.stringify({decision:decisions[i],reason:'PRIVATE_OWN_REACTION '+i}),p,new Date(Date.parse(p.endedAt)+10000)))});
}
function chosen(state,owner='atlas',path='details',at=now){const candidates=api.interestDirectionCandidates(state,owner,zone,at);assert.ok(candidates.length);return api.readInterestDirection({topic:candidates[0].topic,path,reason:'I would like to study small details for a while.'},candidates,zone,new Date(at));}
test('a personal direction needs actual own experiences and reflections on separate local dates, with supported paths for each resident',()=>{
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds){const state=history(owner),c=api.interestDirectionCandidates(state,owner,zone,now);assert.equal(c.length,1);assert.equal(c[0].owner,owner);assert.equal(c[0].paths.includes('sketchbook'),['luna','mira'].includes(owner));assert.equal(c[0].sources.length,2);assert.equal(api.interestDirectionCandidates(state,owner==='mana'?'atlas':'mana',zone,now).length,0);
  for(const patch of [{...state,interests:[]},{...state,plans:state.plans.map(p=>({...p,status:'interrupted'}))}])assert.equal(api.interestDirectionCandidates(patch,owner,zone,now).length,0);
 }
 assert.equal(api.interestDirectionCandidates(history('atlas',[now-2*day],['again']),'atlas',zone,now).length,0);assert.equal(api.interestDirectionCandidates(history('atlas',[now-day,now-day+600000]),'atlas',zone,now).length,0);
 const paused=history('atlas',undefined,['again','not-now']);assert.deepEqual(Array.from(api.interestDirectionCandidates(paused,'atlas',zone,now)[0].paths),['pause']);
});
test('directions shape real future options without removing ordinary interests; sketches use actual supported artwork',()=>{
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds){const state=history(owner);for(const path of ['details','compare','questions',...(['luna','mira'].includes(owner)?['sketchbook']:[])]){
  const d=chosen(state,owner,path),saved=afternoons.validateResidentAfternoons({...state,directions:[d]}),options=afternoons.afternoonOptions(owner,saved,true,undefined,100,false,new Date(now+day)),option=options.find(o=>o.directionId===d.id);assert.ok(option,owner+' '+path);assert.equal(option.cost,0);assert.notEqual(option.area,'park');assert.equal(option.pose,path==='sketchbook'?'sketch':owner==='luna'?'write':'read');assert.ok(options.some(o=>!o.interest));assert.ok(options.some(o=>o.interest&&!o.directionId));
  if(owner!=='mana')assert.ok(fs.existsSync(load('src/core/residentActivityArt.ts').residentActivityArt(owner,option.pose).replace('./','public/')));
  assert.ok(afternoons.afternoonOptions(owner,saved,false,'rest',100,false,new Date(now+day)).every(o=>!o.directionId));assert.ok(afternoons.afternoonOptions(owner,saved,false,'project',100,false,new Date(now+day)).every(o=>!o.directionId));
 }
 }
});
test('a pause suppresses only that guided subject and its routine bias; newer negative experiences and aging stop an old direction',()=>{
 const state=history(),d=chosen(state,'atlas','pause'),paused={...state,directions:[d]},options=afternoons.afternoonOptions('atlas',paused,false,undefined,100,false,new Date(now+day));assert.ok(options.every(o=>o.interest!==d.topic));assert.ok(options.some(o=>o.pose==='read'));assert.equal(load('src/core/interestRoutines.ts').interestRoutines(paused,'atlas',zone,now+day).length,0);
 assert.equal(api.activeInterestDirections(paused,'atlas',now+14*day).length,0);
 const direction=chosen(state),later=history('atlas',[now+day],['not-now']),changed={...state,directions:[direction],plans:[...state.plans,...later.plans.map(p=>({...p,id:'new-negative'}))],interests:[...state.interests,...later.interests.map(r=>({...r,planId:'new-negative'}))]};assert.equal(api.activeInterestDirections(changed,'atlas',now+2*day).length,0);
 assert.equal(api.interestDirectionCandidates({...state,directions:[direction]},'atlas',zone,now+8*day).length,0,'old evidence cannot renew a direction forever');
});
test('save/reload validates exact private evidence, source ownership and timezone; forgotten sources remove the direction',()=>{
 const state=history(),d=chosen(state),room=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify({residentAfternoons:{...state,directions:[d]}})));assert.deepEqual(JSON.parse(JSON.stringify(room.residentAfternoons.directions[0])),JSON.parse(JSON.stringify(d)));
 for(const bad of [{...d,owner:'mira'},{...d,path:'mastered'},{...d,zone:'invalid-zone'},{...d,sources:[d.sources[0],d.sources[0]]},{...d,sources:d.sources.map(s=>({...s,reason:'Invented reaction'}))}])assert.equal(api.validateInterestDirections([bad],state).length,0);
 assert.equal(api.activeInterestDirections({...state,directions:[d],plans:state.plans.slice(1)},'atlas',now).length,0);assert.match(afternoons.afternoonContext(room.residentAfternoons,'atlas',now,zone),/current personal directions/);assert.doesNotMatch(afternoons.afternoonContext(room.residentAfternoons,'mira',now,zone),/study small details for a while/);
 assert.equal(api.validateInterestDirections(Array.from({length:200},()=>d),state).length,1);
});
function harness(owner='atlas',config={}){
 const env=runtime();env.advance(now+(owner==='neri'?2*86400000:owner==='pax'?3*86400000:owner==='bram'?2*3600000:0)-env.now);for(let day=0;day<7&&!env.load('src/core/residentAfternoons.ts').afternoonWindow({},owner,zone,[],new Date(env.now));day++)env.advance(86400000);const roomApi=env.load('src/core/companionRoom.ts'),room={current:roomApi.validateRoom({energy:100,residentAfternoons:history(owner)})};let calls=0,done=0,second=false;
 const opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:[],presence:()=>({[owner]:{area:owner==='mana'?'living':env.load('src/core/residentProfiles.ts').residentProfiles[owner].home,point:{x:40,y:73},walking:false}}),free:id=>id===owner,mode:()=>undefined,interests:()=>[],decide:async(id,prompt)=>{
  calls++;assert.equal(id,owner);if(prompt.includes('Reflect only on YOUR'))return '{"decision":"curious","reason":"I would like more time to think."}';
  const options=afternoons.afternoonOptions(owner,room.current.residentAfternoons,false,undefined,100,false,new Date(env.now));if(second){const option=options.find(o=>o.directionId);assert.ok(option);return JSON.stringify({id:option.id,reason:'I would like to follow my own direction.'});}
  assert.match(prompt,/personal direction/);const candidates=api.interestDirectionCandidates(room.current.residentAfternoons,owner,zone,env.now),option=options.find(o=>!o.interest);config.choose?.({room,opts,env});return JSON.stringify({id:option.id,reason:'A little quiet time today.',direction:{topic:candidates[0].topic,path:config.path??(['luna','mira'].includes(owner)?'sketchbook':'details'),reason:'I prefer exploring details in my own way for now.'}});
 },done:()=>done++};
 env.load('src/components/useResidentAfternoons.ts').useResidentAfternoons(room,zone,{current:undefined},()=>opts);env.mount();return {env,room,roomApi,opts,get calls(){return calls;},get done(){return done;},next:()=>second=true};
}
test('every resident chooses a direction through their existing model call and can follow it in a real later session',async()=>{
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds){const h=harness(owner);await h.env.tasks[0](new AbortController().signal);assert.equal(h.calls,1);assert.equal(h.room.current.residentAfternoons.directions.length,1);assert.equal(h.done,0);for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,1);
  h.roomApi.saveRoom(h.room.current);h.room.current=h.roomApi.loadRoom();h.env.advance(7*day);h.env.tick();h.next();await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0],owner);assert.ok(h.room.current.residentAfternoons.plans[3].choice.directionId);for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,2,owner);assert.equal(h.room.current.residentAfternoons.plans[3].status,'completed');assert.equal((h.room.current.sharedMemories??[]).length,0);assert.equal((h.room.current.personalGoals??[]).length,0);
 }
});
test('late choices, low energy, interruption and reopening never turn direction selection into completed practice',async()=>{
 for(const choose of [({room})=>room.current.residentAfternoons.plans.pop(),({opts})=>opts.mode=()=> 'rest']){const h=harness('atlas',{choose});await h.env.tasks[0](new AbortController().signal);assert.equal(h.env.states[0],undefined);assert.equal(h.room.current.residentAfternoons.directions,undefined);}
 const h=harness('mana');await h.env.tasks[0](new AbortController().signal);assert.equal(h.done,0);h.roomApi.saveRoom(h.room.current);h.room.current=h.roomApi.loadRoom();h.env.mount();assert.equal(h.room.current.residentAfternoons.plans[2].status,'interrupted');assert.equal(h.done,0);assert.ok(h.room.current.residentAfternoons.directions.length);
 const state=history('mana'),d=chosen(state,'mana'),options=afternoons.afternoonOptions('mana',{...state,directions:[d]},false,undefined,10,false,new Date(now+day));assert.ok(options.every(o=>!o.directionId));
 const paused=harness('atlas',{path:'pause'});await paused.env.tasks[0](new AbortController().signal);assert.equal(paused.room.current.residentAfternoons.directions[0].path,'pause');assert.equal(paused.done,0);
});
test('new real experience permits a weekly change of direction, while a pause cannot accompany the same subject',()=>{
 const state=history(),old=chosen(state),choice=api.interestDirectionOption(old),p={id:'followed-own-path',owner:'atlas',choice,reason:'I wanted to study details.',createdAt:new Date(now+8*day).toISOString(),deadline:new Date(now+8*day+1200000).toISOString(),status:'completed',endedAt:new Date(now+8*day+90000).toISOString()},r=interests.readInterestReflection('{"decision":"curious","reason":"I would rather compare two ideas now."}',p,new Date(now+8*day+100000));
 const experienced=afternoons.validateResidentAfternoons({...state,directions:[old],plans:[...state.plans,p],interests:[...state.interests,r]}),candidates=api.interestDirectionCandidates(experienced,'atlas',zone,now+9*day);assert.equal(candidates.length,1);assert.ok(candidates[0].sources.some(s=>s.id===p.id));
 const changed=api.readInterestDirection({topic:old.topic,path:'compare',reason:'I prefer comparing ideas for now.'},candidates,zone,new Date(now+9*day)),saved=afternoons.validateResidentAfternoons({...experienced,directions:[old,changed]});assert.equal(saved.directions.length,1);assert.equal(saved.directions[0].path,'compare');assert.match(afternoons.afternoonOptions('atlas',saved,true,undefined,100,false,new Date(now+10*day)).find(o=>o.directionId).title,/Comparing/);
 const options=afternoons.afternoonOptions('atlas',state,false,undefined,100,false,new Date(now));assert.equal(afternoons.readAfternoonChoice(JSON.stringify({id:options.find(o=>o.interest===old.topic).id,reason:'I will read.',direction:{topic:old.topic,path:'pause',reason:'I prefer a pause.'}}),options,[],api.interestDirectionCandidates(state,'atlas',zone,now),zone),undefined);
});
