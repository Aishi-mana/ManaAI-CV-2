const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs');
const load=loader(),api=load('src/core/interestSteps.ts'),afternoons=load('src/core/residentAfternoons.ts'),interests=load('src/core/residentInterests.ts');
const base=Date.parse('2026-11-29T06:00:00Z'),day=86400000,zone='Asia/Singapore';
function session(owner,choice,at,id,status='completed'){return {id,owner,choice,reason:'I would like to look a little closer.',createdAt:new Date(at).toISOString(),deadline:new Date(at+1200000).toISOString(),status,...(status==='doing'?{}:{endedAt:new Date(at+90000).toISOString()})};}
function react(p,decision='again',note){return interests.readInterestReflection(JSON.stringify({decision,reason:'I would like to return to this idea.',note}),p,new Date(Date.parse(p.endedAt)+1000));}
function seed(owner='atlas'){
 const p=session(owner,interests.interestExplorations(owner,{attempts:{},plans:[]},new Date(base))[0],base,'first-'+owner);
 return {attempts:{},plans:[p],interests:[react(p)]};
}
function advance(state,owner,at,note){
 const choice=api.interestNextSteps(owner,state,new Date(at))[0];assert.ok(choice,'a next step is available');
 const p=session(owner,choice,at,'step-'+state.plans.length);
 return afternoons.validateResidentAfternoons({...state,plans:[...state.plans,p],interests:[...state.interests,react(p,'again',note)]});
}
test('every resident can explicitly revisit, compare and reflect on their own actual interest without unsupported art',()=>{
 const art=load('src/core/residentActivityArt.ts'),cast=load('src/core/townCharacters.ts').townCharacterIds;
 for(const owner of cast){let state=seed(owner);
  for(let i=0;i<3;i++){
   const at=base+(i+1)*(day+1000000),options=afternoons.afternoonOptions(owner,state,true,undefined,100,new Date(at)),step=options.find(o=>o.step);assert.equal(step.step.key,api.interestStepKeys[i]);assert.equal(step.continueFrom,state.plans[state.plans.length-1].id);assert.equal(step.cost,0);assert.notEqual(step.area,'park');assert.equal(step.pose,owner==='luna'?'write':'read');
   if(owner!=='mana')assert.ok(fs.existsSync(art.residentActivityArt(owner,step.pose).replace('./','public/')));
   assert.ok(options.some(o=>!o.step),'ordinary free time remains an option');assert.equal(afternoons.readAfternoonChoice('{"id":null}',options),undefined);
   state=advance(state,owner,at,i===2?'What small detail would I like to revisit?':undefined);
  }
  assert.equal(state.plans.length,4);assert.equal(api.interestNextSteps(owner,state,new Date(base+5*day)).length,0,'no endless automatic ladder');
  assert.ok(state.interests[state.interests.length-1].note);
 }
});
test('progress requires completed same-owner sources and a reaction; rest, low energy and pauses take priority',()=>{
 const state=seed(),at=base+2*day;
 for(const patch of [{...state,interests:[]},{...state,plans:state.plans.map(p=>({...p,status:'interrupted'}))}])assert.equal(api.interestNextSteps('atlas',patch,new Date(at)).length,0);
 assert.equal(api.interestNextSteps('mira',state,new Date(at)).length,0);
 assert.equal(api.interestNextSteps('atlas',state,new Date(base+5000)).length,0);
 const paused={...state,interests:[react(state.plans[0],'not-now')]};assert.equal(api.interestNextSteps('atlas',paused,new Date(at)).length,0);assert.equal(api.interestNextSteps('atlas',paused,new Date(base+15*day)).length,1);
 assert.equal(api.interestNextSteps('atlas',state,new Date(base+30*day)).length,0);
 for(const mode of ['rest','project'])assert.ok(afternoons.afternoonOptions('atlas',state,false,mode,100,new Date(at)).every(o=>!o.step));
 assert.ok(afternoons.afternoonOptions('mana',seed('mana'),false,undefined,10,new Date(at)).every(o=>!o.step));
});
test('interruptions retry the same step, never skip ahead, and malformed or forgotten ancestry is removed on reload',()=>{
 const state=seed(),at=base+2*day,choice=api.interestNextSteps('atlas',state,new Date(at))[0],unfinished=session('atlas',choice,at,'unfinished','interrupted');
 const retry=api.interestNextSteps('atlas',{...state,plans:[...state.plans,unfinished]},new Date(at+day))[0];assert.equal(retry.step.key,'detail');assert.equal(retry.step.sourceId,state.plans[0].id);
 const completed=advance(state,'atlas',at,'I wonder about the shape of that detail.'),next=advance(completed,'atlas',at+day+1000000);
 for(const bad of [
  {...completed.plans[1],choice:{...choice,step:{...choice.step,key:'takeaway'}}},
  {...completed.plans[1],choice:{...choice,step:{...choice.step,sourceId:'someone-else'}}},
  {...completed.plans[1],choice:{...choice,area:'park'}},
  {...completed.plans[1],choice:{...choice,title:'I finished an invention'}}
 ])assert.equal(afternoons.validateResidentAfternoons({...state,plans:[...state.plans,bad]}).plans.length,1);
 const missing=afternoons.validateResidentAfternoons({...next,plans:next.plans.slice(1)});assert.equal(missing.plans.length,0);assert.equal(missing.interests,undefined);
 const roundtrip=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify({residentAfternoons:completed})));assert.deepEqual(roundtrip.residentAfternoons,completed);
});
test('private kept thoughts reach only the owner’s next-step context and never become physical work or shared knowledge',()=>{
 const first=seed(),state=advance(first,'atlas',base+2*day,'PRIVATE_QUESTION: Which shape would I look at again?'),options=afternoons.afternoonOptions('atlas',state,false,undefined,100,new Date(base+4*day));
 assert.match(api.interestStepContext(state,'atlas',options,base+4*day),/PRIVATE_QUESTION/);assert.doesNotMatch(api.interestStepContext(state,'mira',options,base+4*day),/PRIVATE_QUESTION/);
 assert.match(afternoons.afternoonContext(state,'atlas',base+4*day,zone),/PRIVATE_QUESTION/);assert.doesNotMatch(afternoons.afternoonContext(state,'mira',base+4*day,zone),/PRIVATE_QUESTION/);
 assert.match(interests.interestReflectionPrompt(state.plans[1]),/no physical notebook page/);
 assert.equal(interests.readInterestReflection(JSON.stringify({decision:'again',reason:'One more look.',note:'x'.repeat(241)}),state.plans[1],new Date(base+2*day+100000)).note,undefined);
 assert.equal(react(first.plans[0],'again','Cannot invent a note from a baseline trial.').note,undefined);
});
function harness(owner='atlas',config={}){
 const env=runtime();env.advance(base+7*day+(owner==='neri'?2*86400000:owner==='pax'?3*86400000:owner==='bram'?2*3600000:0)-env.now);for(let day=0;day<7&&!env.load('src/core/residentAfternoons.ts').afternoonWindow({},owner,zone,[],new Date(env.now));day++)env.advance(86400000);const roomApi=env.load('src/core/companionRoom.ts'),saved=seed(owner),room={current:roomApi.validateRoom({energy:100,residentAfternoons:saved})};let done=0,reflection=0;
 const opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:[],presence:()=>({[owner]:{area:owner==='mana'?'living':env.load('src/core/residentProfiles.ts').residentProfiles[owner].home,point:{x:40,y:73},walking:false}}),free:id=>id===owner,mode:()=>undefined,interests:()=>Array.from({length:30},(_,i)=>'Old fact '+i),decide:async(id,prompt)=>{
  assert.equal(id,owner);if(prompt.includes('Reflect only on YOUR')){reflection++;config.reflect?.({room,env});return '{"decision":"again","reason":"I would like another small look.","note":"I wonder which detail I would compare next."}';}
  assert.match(prompt,/Your own earlier interest sessions/);config.choose?.({room,env,opts});return JSON.stringify({id:'interest-step:'+saved.plans[0].choice.interest+':detail',reason:'I want to return to one detail.'});
 },done:()=>done++};
 env.load('src/components/useResidentAfternoons.ts').useResidentAfternoons(room,zone,{current:undefined},()=>opts);env.mount();return {env,room,roomApi,opts,get done(){return done;},get reflection(){return reflection;}};
}
test('all resident next steps travel and really finish before a once-only optional thought is saved',async()=>{
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds){const h=harness(owner);await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0],owner);assert.equal(h.done,0);assert.equal(h.reflection,0);
  for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,1,owner);assert.equal(h.env.states[0],undefined);assert.equal(h.room.current.residentAfternoons.plans[1].status,'completed');
  await h.env.tasks[0](new AbortController().signal);assert.equal(h.reflection,1);const r=h.room.current.residentAfternoons.interests.find(r=>r.planId===h.room.current.residentAfternoons.plans[1].id);assert.ok(r.note);await h.env.tasks[0](new AbortController().signal);assert.equal(h.reflection,1);
  assert.equal((h.room.current.personalGoals??[]).length,0);assert.equal((h.room.current.sharedMemories??[]).length,0);
 }
});
test('late choices, source removal, interruptions, rest and reopening never create a completed step or note',async()=>{
 const stale=harness('atlas',{choose:({room})=>{room.current={...room.current,residentAfternoons:{attempts:{},plans:[]}};}});await stale.env.tasks[0](new AbortController().signal);assert.equal(stale.env.states[0],undefined);
 for(const change of [h=>h.opts.busy=true,h=>h.opts.mode=()=> 'rest',h=>h.env.advance(60000),h=>{h.room.current.residentAfternoons.plans=h.room.current.residentAfternoons.plans.slice(1);}]){
  const h=harness();await h.env.tasks[0](new AbortController().signal);for(let n=0;n<5;n++)h.env.tick();change(h);for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,0);assert.ok(afternoons.validateResidentAfternoons(h.room.current.residentAfternoons).plans.every(p=>!p.choice.step||p.status==='interrupted'));assert.equal(h.reflection,0);
 }
 const reopen=harness();await reopen.env.tasks[0](new AbortController().signal);reopen.roomApi.saveRoom(reopen.room.current);reopen.room.current=reopen.roomApi.loadRoom();reopen.env.mount();assert.equal(reopen.room.current.residentAfternoons.plans[1].status,'interrupted');assert.equal(reopen.done,0);
 const late=harness('atlas',{reflect:({room})=>{room.current.residentAfternoons.plans=[];}});await late.env.tasks[0](new AbortController().signal);for(let n=0;n<7000&&late.env.states[0];n++)late.env.tick();await late.env.tasks[0](new AbortController().signal);assert.equal(afternoons.validateResidentAfternoons(late.room.current.residentAfternoons).interests,undefined);
});
test('a resident’s own model can carry a specific question through all three real returns and saving',async()=>{
 const h=harness();let decisions=0;
 h.opts.decide=async(owner,prompt)=>{
  assert.equal(owner,'atlas');
  if(prompt.includes('Reflect only on YOUR'))return JSON.stringify({decision:'again',reason:'I would like to look again.',note:'My own question '+decisions});
  const current=h.room.current.residentAfternoons,step=api.interestNextSteps(owner,current,new Date(h.env.now))[0];assert.ok(step);
  assert.equal(step.step.key,api.interestStepKeys[decisions]);if(decisions)assert.match(prompt,new RegExp('My own question '+decisions));
  decisions++;return JSON.stringify({id:step.id,reason:'I want to return to that question.'});
 };
 for(let i=0;i<3;i++){
  await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0]);for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,i+1);
  await h.env.tasks[0](new AbortController().signal);h.roomApi.saveRoom(h.room.current);h.room.current=h.roomApi.loadRoom();assert.equal(h.room.current.residentAfternoons.interests.filter(r=>r.note).length,i+1);
  h.env.advance(7*day);h.env.tick();
 }
 assert.equal(decisions,3);assert.equal(api.interestNextSteps('atlas',h.room.current.residentAfternoons,new Date(h.env.now)).length,0);
 assert.equal((h.room.current.personalGoals??[]).length,0);assert.equal((h.room.current.sharedMemories??[]).length,0);
 const state=h.room.current.residentAfternoons,last=state.plans[state.plans.length-1];assert.equal(interests.interestNote(state,'atlas',last.id,h.env.now),'My own question 3');
 assert.equal(interests.interestNote(state,'atlas',last.id,Date.parse(last.createdAt)),undefined,'no knowledge of a future reflection');
});
