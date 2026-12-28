const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs');
const load=loader(),api=load('src/core/interestPerspectives.ts'),afternoons=load('src/core/residentAfternoons.ts'),interests=load('src/core/residentInterests.ts'),steps=load('src/core/interestSteps.ts');
const now=Date.parse('2026-12-06T06:00:00Z'),day=86400000,zone='Asia/Singapore',iso=n=>new Date(n).toISOString(),basis='a softer curve',reply='Maybe look for a softer curve; I am not sure.';
function fixture(owner='atlas'){
 const root={id:'trial-'+owner,owner,choice:interests.interestExplorations(owner,{attempts:{},plans:[]},new Date(now-4*day))[0],reason:'PRIVATE_SESSION_REASON',createdAt:iso(now-4*day),deadline:iso(now-4*day+1200000),status:'completed',endedAt:iso(now-4*day+90000)};
 const r=interests.readInterestReflection('{"decision":"again","reason":"PRIVATE_REACTION"}',root,new Date(now-4*day+100000)),state={attempts:{},plans:[root],interests:[r]};
 const p={...root,id:'return-'+owner,choice:steps.interestNextSteps(owner,state,new Date(now-2*day))[0],createdAt:iso(now-2*day),deadline:iso(now-2*day+1200000),endedAt:iso(now-2*day+90000)};
 const note=interests.readInterestReflection('{"decision":"again","reason":"PRIVATE_STEP_REASON","note":"Which curve would I look at again? PRIVATE_UNSHARED_NOTE"}',p,new Date(now-2*day+100000));
 const friend=owner==='iris'?'mana':'iris',thought='Which curve would I look at again?';
 return {residentAfternoons:afternoons.validateResidentAfternoons({...state,plans:[root,p],interests:[r,note]}),smallNews:[{id:'heard-'+owner,source:{id:'interest:'+p.id,owner,kind:'interest',fact:'I kept a personal thought.',topic:p.choice.interest,at:note.at,thought},friend,channel:'phone',attemptedAt:iso(now-4*3600000),sharedAt:iso(now-3*3600000),lines:[thought,reply],thoughtExcerpt:thought}],energy:100};
}
const options=(room,owner='atlas',at=now)=>afternoons.afternoonOptions(owner,room.residentAfternoons,false,undefined,100,false,new Date(at));
function selection(room,owner='atlas',approach='try',choice=options(room,owner).find(o=>o.step)){
 const offered=api.interestPerspectives(room,owner,options(room,owner),now);
 return afternoons.readAfternoonChoice(JSON.stringify({id:choice.id,reason:'I want to consider that perspective in my own way.',perspective:{newsId:offered[0].newsId,approach,basis,focus:approach==='adapt'?'I will compare a softer curve with a sharper one while reading.':approach==='aside'?'I would rather follow my own question today.':'I will look for a softer curve in my reading.'}}),options(room,owner),offered);
}
function plan(room,owner='atlas',approach='try',status='completed',at=now){const pick=selection(room,owner,approach);return {id:'chosen-'+owner,owner,...pick,createdAt:iso(at),deadline:iso(at+1200000),status,...(status==='doing'?{}:{endedAt:iso(at+90000)})};}
test('only a completed delivered reply to this resident becomes a same-topic optional perspective',()=>{
 const room=fixture(),offered=api.interestPerspectives(room,'atlas',options(room),now);assert.equal(offered.length,1);assert.equal(offered[0].reply,reply);assert.doesNotMatch(JSON.stringify(offered),/PRIVATE/);
 assert.equal(api.interestPerspectives(room,'iris',options(room,'iris'),now).length,0);assert.equal(api.interestPerspectives(room,'mira',options(room,'mira'),now).length,0);
 for(const patch of [{sharedAt:undefined},{sharedAt:iso(now+1000)},{source:{...room.smallNews[0].source,kind:'work'}},{thoughtExcerpt:'Invented excerpt'}])assert.equal(api.interestPerspectives({...room,smallNews:[{...room.smallNews[0],...patch}]},'atlas',options(room),now).length,0);
 assert.equal(api.interestPerspectives(room,'atlas',options(room),now+15*day).length,0);
 assert.equal(api.interestPerspectives(room,'atlas',afternoons.afternoonOptions('atlas',room.residentAfternoons,false,'rest'),now).length,0);
 const prompt=api.interestPerspectiveContext(offered);assert.match(prompt,/acknowledgement/);assert.match(prompt,/never assume it contains advice/);assert.match(prompt,/set it aside/);assert.match(prompt,/Reading is never physical drawing/);
});
test('try and adapt must cite actual words on the selected topic, while aside and independent choices remain available',()=>{
 const room=fixture();for(const approach of ['try','adapt','aside'])assert.equal(selection(room,'atlas',approach).perspective.approach,approach);
 const ordinary=options(room).find(o=>!o.interest),aside=selection(room,'atlas','aside',ordinary);assert.ok(aside);assert.equal(aside.choice.id,ordinary.id);assert.equal(selection(room,'atlas','try',ordinary),undefined);
 const offered=api.interestPerspectives(room,'atlas',options(room),now),c=options(room).find(o=>o.step),valid={newsId:offered[0].newsId,approach:'try',basis,focus:'I will look more closely during reading.'};
 for(const patch of [{newsId:'someone-else'},{basis:'Something never said'},{approach:'must'},{focus:''},{focus:'x'.repeat(161)}])assert.equal(afternoons.readAfternoonChoice(JSON.stringify({id:c.id,reason:'I want to think.',perspective:{...valid,...patch}}),options(room),offered),undefined);
 assert.ok(afternoons.readAfternoonChoice(JSON.stringify({id:c.id,reason:'I will follow my own question.'}),options(room),offered));assert.equal(afternoons.readAfternoonChoice('{"id":null}',options(room),offered),undefined);
 const brief={...offered[0],reply:'Thanks.'};assert.ok(api.readInterestPerspective({...valid,approach:'aside',basis:'Thanks.'},[brief]));assert.equal(api.readInterestPerspective({...valid,basis:'Thanks.'},[brief],brief.topic),undefined);
});
test('validated saves keep the exact delivered source and an intention; missing or edited dialogue removes only the influence',()=>{
 const room=fixture(),p=plan(room),raw={...room,residentAfternoons:{...room.residentAfternoons,plans:[...room.residentAfternoons.plans,p]}},roomApi=load('src/core/companionRoom.ts');
 const saved=roomApi.validateRoom(JSON.parse(JSON.stringify(raw)));assert.deepEqual(saved.residentAfternoons.plans[2].perspective,p.perspective);assert.equal(saved.residentAfternoons.plans[2].status,'completed');assert.match(api.interestPerspectiveSessionContext(p),/does not prove a suggestion worked/);
 for(const news of [[],[{...room.smallNews[0],lines:[room.smallNews[0].lines[0],'An edited and different reply.']}],[{...room.smallNews[0],sharedAt:iso(now+day)}]]){
  const removed=roomApi.validateRoom({...raw,smallNews:news});assert.equal(removed.residentAfternoons.plans[2].perspective,undefined);assert.equal(removed.residentAfternoons.plans[2].status,'completed','real reading history is retained');
 }
 const privateContext=afternoons.afternoonContext(saved.residentAfternoons,'atlas',now+100000,zone);assert.match(privateContext,/softer curve/);assert.doesNotMatch(afternoons.afternoonContext(saved.residentAfternoons,'iris',now+100000,zone),/softer curve/);
 const knowledge=load('src/core/newsKnowledge.ts');assert.doesNotMatch(knowledge.newsKnowledgeContext(saved,'iris','atlas',now+100000),/I will look for|I will compare|PRIVATE/,'friend does not learn the later private plan');
});
test('completed, set-aside and repeatedly interrupted choices stop reoffering an old perspective; newer words replace older ones',()=>{
 const room=fixture();for(const p of [plan(room),plan(room,'atlas','aside','interrupted')]){
  const r={...room,residentAfternoons:{...room.residentAfternoons,plans:[...room.residentAfternoons.plans,p]}};assert.equal(api.interestPerspectives(r,'atlas',options(r),now+day).length,0);
 }
 const interrupted=plan(room,'atlas','adapt','interrupted'),retryRoom={...room,residentAfternoons:{...room.residentAfternoons,plans:[...room.residentAfternoons.plans,interrupted]}};assert.equal(api.interestPerspectives(retryRoom,'atlas',options(retryRoom),now+day).length,1);
 retryRoom.residentAfternoons.plans.push({...interrupted,id:'retry',createdAt:iso(now+day),endedAt:iso(now+day+90000),deadline:iso(now+day+1200000)});assert.equal(api.interestPerspectives(retryRoom,'atlas',options(retryRoom),now+2*day).length,0);
 const fresh={...room.smallNews[0],id:'newer-heard',attemptedAt:iso(now-7200000),sharedAt:iso(now-3600000),lines:[room.smallNews[0].lines[0],'Maybe compare a sharper curve instead.']};const newer={...room,smallNews:[...room.smallNews,fresh]};assert.equal(api.interestPerspectives(newer,'atlas',options(newer),now)[0].newsId,'newer-heard');
});
function harness(owner='atlas',approach='try',config={}){
 const env=runtime();env.advance(now+(owner==='neri'?2*86400000:owner==='pax'?3*86400000:owner==='bram'?2*3600000:0)-env.now);for(let day=0;day<7&&!env.load('src/core/residentAfternoons.ts').afternoonWindow({},owner,zone,[],new Date(env.now));day++)env.advance(86400000);const roomApi=env.load('src/core/companionRoom.ts'),room={current:roomApi.validateRoom(fixture(owner))};let done=0,reflections=0;const calls=[];
 const opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:[],presence:()=>({[owner]:{area:owner==='mana'?'living':env.load('src/core/residentProfiles.ts').residentProfiles[owner].home,point:{x:40,y:73},walking:false}}),free:id=>id===owner,mode:()=>undefined,interests:()=>Array.from({length:30},(_,i)=>'Old fact '+i),decide:async(id,prompt,signal)=>{
  calls.push({id,prompt});assert.equal(id,owner);
  if(prompt.includes('Reflect only on YOUR')){reflections++;assert.match(prompt,/Your own decision about/);assert.match(prompt,/softer curve/);config.reflect?.({room,env,opts});return '{"decision":"curious","reason":"I am still unsure whether this approach suits me.","note":"I wonder which curve I would compare next."}';}
  assert.match(prompt,/Friends' perspectives you actually heard/);assert.match(prompt,/Maybe look for a softer curve/);assert.doesNotMatch(prompt.split("Friends' perspectives you actually heard")[1],/PRIVATE_UNSHARED_NOTE/,'the spoken excerpt never exposes the unshared note remainder');
  // The owner can also see their own private afternoon context, so only the offered perspective section is disclosure-limited.
  const choices=afternoons.afternoonOptions(owner,room.current.residentAfternoons,false,undefined,100,false,new Date(env.now)),offered=api.interestPerspectives(room.current,owner,choices,env.now),choice=approach==='aside'?choices.find(o=>!o.interest):choices.find(o=>o.step);
  config.choose?.({room,env,opts});return JSON.stringify({id:choice.id,reason:'I would like a small afternoon in my own way.',perspective:{newsId:offered[0].newsId,approach,basis,focus:approach==='aside'?'I would rather follow my own direction.':approach==='adapt'?'I will compare a softer curve with another one in my reading.':'I will look for a softer curve during my reading.'}});
 },done:()=>done++};
 env.load('src/components/useResidentAfternoons.ts').useResidentAfternoons(room,zone,{current:undefined},()=>opts);env.mount();return {env,room,roomApi,opts,calls,get done(){return done;},get reflections(){return reflections;}};
}
test('all residents choose their own approach and actually travel and finish before reflecting, with no shared progress or automatic improvement',async()=>{
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds){const h=harness(owner,owner==='luna'?'adapt':'try');await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0],owner);assert.equal(h.done,0);const p=h.room.current.residentAfternoons.plans[2];assert.equal(p.status,'doing');assert.ok(p.perspective);assert.ok(['read','write'].includes(p.choice.pose));assert.equal(h.reflections,0);
  for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,1,owner);assert.equal(h.room.current.residentAfternoons.plans[2].status,'completed');await h.env.tasks[0](new AbortController().signal);assert.equal(h.reflections,1);const reaction=h.room.current.residentAfternoons.interests.find(r=>r.planId===p.id);assert.equal(reaction.decision,'curious');assert.match(reaction.reason,/still unsure/);assert.equal((h.room.current.sharedMemories??[]).length,0);assert.equal((h.room.current.personalGoals??[]).length,0);
 }
});
test('late AI choices and forgotten or changed dialogue cannot become real attempts; interrupted and reopened attempts never count as completed',async()=>{
 for(const choose of [({room})=>{room.current.smallNews=[];},({room})=>{room.current.smallNews[0].lines[1]='Different words while thinking.';},({opts})=>{opts.mode=()=> 'rest';}]){
  const h=harness('atlas','try',{choose});await h.env.tasks[0](new AbortController().signal);assert.equal(h.env.states[0],undefined);assert.equal(h.done,0);
 }
 for(const change of [h=>h.opts.busy=true,h=>h.opts.mode=()=> 'rest',h=>h.room.current.smallNews=[],h=>h.env.advance(60000)]){
  const h=harness();await h.env.tasks[0](new AbortController().signal);for(let n=0;n<5;n++)h.env.tick();change(h);for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,0);assert.equal(h.room.current.residentAfternoons.plans[2].status,'interrupted');assert.equal(h.reflections,0);
 }
 const h=harness();await h.env.tasks[0](new AbortController().signal);h.roomApi.saveRoom(h.room.current);h.room.current=h.roomApi.loadRoom();h.env.mount();assert.equal(h.room.current.residentAfternoons.plans[2].status,'interrupted');assert.equal(h.done,0);assert.ok(h.room.current.residentAfternoons.plans[2].perspective);
});
test('setting a perspective aside leaves the resident’s own activity intact and never invents conflict or tells the friend',async()=>{
 const h=harness('atlas','aside');await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0]);const p=h.room.current.residentAfternoons.plans[2];assert.equal(p.perspective.approach,'aside');assert.equal(p.choice.interest,undefined);
 for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,1);assert.equal(h.reflections,0);assert.equal(api.interestPerspectives(h.room.current,'atlas',options(h.room.current),h.env.now+day).length,0);assert.equal((h.room.current.residentBoundaries??[]).length,0);assert.equal((h.room.current.sharedMemories??[]).length,0);
});
test('late reflection cannot credit edited dialogue, and large histories validate the conversation ledger once',async()=>{
 const h=harness('atlas','try',{reflect:({room})=>{room.current.smallNews[0].lines[1]='An edited reply after the session.';}});await h.env.tasks[0](new AbortController().signal);for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,1);await h.env.tasks[0](new AbortController().signal);assert.ok(!h.room.current.residentAfternoons.interests.some(r=>r.planId===h.room.current.residentAfternoons.plans[2].id));
 const room=fixture(),p=plan(room),choice=options(room).find(o=>o.interest===p.choice.interest&&!o.step&&!o.continueFrom);let validations=0;
 const fresh=loader({'./smallNews':{validateSmallNews:raw=>{validations++;return load('src/core/smallNews.ts').validateSmallNews(raw);}}}),core=fresh('src/core/residentAfternoons.ts');
 const raw={attempts:{},plans:Array.from({length:120},(_,i)=>({...p,id:'history-'+i,choice,createdAt:iso(now+i*day),endedAt:iso(now+i*day+90000),deadline:iso(now+i*day+1200000)}))};
 const saved=core.validateResidentAfternoons(raw,room.smallNews);assert.equal(saved.plans.length,120);assert.ok(saved.plans.every(p=>p.perspective));assert.equal(validations,1,'the ledger is indexed once, rather than for each saved session');
});
