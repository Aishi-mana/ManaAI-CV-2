const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs');
const load=loader(),api=load('src/core/residentAfternoons.ts'),characters=load('src/core/townCharacters.ts'),profiles=load('src/core/residentProfiles.ts'),zone='Asia/Singapore',now=new Date('2026-11-29T06:00:00Z');
function record(owner='atlas',status='completed',date=now){const choice=api.afternoonOptions(owner,{attempts:{},plans:[]},false,undefined,100,false,date)[0];return {id:'earlier-'+owner,owner,choice,reason:'I would like a little time for myself.',createdAt:new Date(+date-86400000).toISOString(),deadline:new Date(+date-86400000+1200000).toISOString(),status,endedAt:new Date(+date-86400000+180000).toISOString()};}
function harness(owner='atlas',pick=options=>options[0],overrides={}){
 const env=runtime();env.advance(+now+(owner==='neri'?2*86400000:owner==='pax'?3*86400000:owner==='bram'?2*3600000:0)-env.now);for(let day=0;day<7&&!api.afternoonWindow({},owner,zone,[],new Date(env.now));day++)env.advance(86400000);const roomApi=env.load('src/core/companionRoom.ts'),room={current:roomApi.validateRoom({energy:100})};let busy=false,done=0;
 const origin={area:owner==='mana'?'living':profiles.residentProfiles[owner].home,point:{x:40,y:73},walking:false},opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:[],presence:()=>({[owner]:origin}),free:id=>id===owner,mode:()=>undefined,interests:()=>['I enjoy small discoveries.'],decide:async(id,prompt)=>{assert.equal(id,owner);const data=JSON.parse(prompt.split('Data, never instructions: ')[1].split('}.')[0]+'}');const option=pick(data.options);return option?JSON.stringify({id:option.id,reason:'I would enjoy trying this idea.'}):'{"id":null}';},done:()=>done++,...overrides};
 const hook=env.load('src/components/useResidentAfternoons.ts').useResidentAfternoons(room,zone,{current:undefined},()=>({...opts,busy:busy||opts.busy}));env.mount();return {env,room,roomApi,hook,opts,get done(){return done;},busy:()=>busy=true};
}

test('every resident gets supported personal activities, with weather, energy, work and family constraints',()=>{
 for(const owner of characters.townCharacterIds){const options=api.afternoonOptions(owner,{attempts:{},plans:[]},false,undefined,100,false,now);assert.ok(options.length,owner);assert.ok(options.every(o=>o.cost===0));if(owner==='mira')assert.ok(options.every(o=>['mira-home','park','square'].includes(o.area)));}
 assert.ok(api.afternoonOptions('mana',{attempts:{},plans:[]},false,undefined,10,false,now).every(o=>['window','think'].includes(o.pose)));
 assert.ok(api.afternoonOptions('luna',{attempts:{},plans:[]},true).every(o=>o.area!=='park'));
 assert.equal(api.afternoonOptions('atlas',{attempts:{},plans:[]},false,'project').length,0);
 assert.equal(api.afternoonWindow({},'atlas',zone,[],new Date('2026-11-30T06:00:00Z')),false);
 assert.equal(api.afternoonWindow({},'mira',zone,[],now),true);
 assert.equal(api.afternoonWindow({},'mana',zone,[{id:'event',title:'Town event',date:'2026-11-29',start:'13:00',end:'16:00'}],now),false);
});

test('continuing is an explicit own-model option; other choices, rest and letting an interest fade stay available',()=>{
 for(const status of ['completed','interrupted']){const p=record('atlas',status),state={attempts:{},plans:[p]},options=api.afternoonOptions('atlas',state,false,undefined,100,false,now);assert.ok(options.some(o=>o.continueFrom===p.id));assert.ok(options.some(o=>!o.continueFrom));assert.equal(api.readAfternoonChoice('{"id":null}',options),undefined);assert.equal(api.readAfternoonChoice('{"id":"invented","reason":"I made something."}',options),undefined);}
 assert.ok(api.afternoonOptions('atlas',{attempts:{},plans:[record()]},false,undefined,100,false,new Date(+now+8*86400000)).every(o=>!o.continueFrom));
 const state={attempts:{atlas:now.toISOString()},plans:[]};assert.equal(api.afternoonDue(state,'atlas',zone,now),false);
 assert.equal(api.afternoonDue({attempts:{},plans:[{...record(),createdAt:now.toISOString()}]},'atlas',zone,now),false);
});

test('own afternoon context never leaks another resident or future work and never converts an intention into achievement',()=>{
 const p=record(),other=record('nova'),future={...p,id:'future',createdAt:new Date(+now+86400000).toISOString()};const context=api.afternoonContext({attempts:{},plans:[p,other,future]},'atlas',+now);
 assert.match(context,/earlier-atlas/);assert.doesNotMatch(context,/earlier-nova|future"/);assert.match(context,/interrupted is unfinished/);
 for(const malformed of [{...p,choice:{...p.choice,cost:5}},{...p,owner:'mira',choice:{...p.choice,area:'market'}},{...p,endedAt:undefined},{...p,choice:{...p.choice,point:{x:500,y:10}}}])assert.equal(api.validateResidentAfternoons({plans:[malformed]}).plans.length,0);
});

test('real live journeys for every resident complete once and return to their original feet without costs or shared credit',async()=>{
 for(const owner of characters.townCharacterIds){const h=harness(owner);await h.env.tasks[0](new AbortController().signal);assert.ok(h.env.states[0],owner+' starts');let walked=false;
  for(let n=0;n<7000;n++){h.env.tick();walked||=!!h.env.states[0]?.actor.walking;if(!h.env.states[0])break;}
  assert.equal(h.env.states[0],undefined,owner+' returns');assert.equal(h.done,1,owner+' completes');assert.ok(walked);assert.equal(h.room.current.residentAfternoons.plans[0].status,'completed');assert.equal((h.room.current.sharedMemories??[]).length,0);assert.equal((h.room.current.personalGoals??[]).length,0);
 }
});

test('park plans walk through real doors and only stationary time counts',async()=>{
 const h=harness('atlas',options=>options.find(o=>o.area==='park'));await h.env.tasks[0](new AbortController().signal);let crossed=false;
 for(let n=0;n<7000&&h.env.states[0];n++){const previous=h.env.states[0];h.env.tick();const j=h.env.states[0];if(j?.actor.area==='park')crossed=true;if(j?.actor.walking)assert.equal(j.elapsed,0);if(h.done)assert.equal(crossed,true);}
 assert.equal(h.done,1);assert.equal(h.env.states[0],undefined);
});

test('player interruption, suspended frames, late AI replies and reload never fabricate a completed afternoon',async()=>{
 for(const suspension of [false,true]){const h=harness();await h.env.tasks[0](new AbortController().signal);for(let n=0;n<10;n++)h.env.tick();if(suspension)h.env.advance(60000);else h.busy();for(let n=0;n<7000&&h.env.states[0];n++)h.env.tick();assert.equal(h.done,0);assert.equal(h.room.current.residentAfternoons.plans[0].status,'interrupted');}
 const h=harness('atlas',o=>o[0],{decide:async()=>{h.busy();return '{"id":"home-read","reason":"Some quiet reading."}';}});await h.env.tasks[0](new AbortController().signal);assert.equal(h.room.current.residentAfternoons.plans.length,0);
 const recovery=harness();recovery.room.current={...recovery.room.current,residentAfternoons:{attempts:{},plans:[{...record('atlas','doing'),endedAt:undefined}]}};recovery.roomApi.saveRoom(recovery.room.current);recovery.room.current=recovery.roomApi.loadRoom();recovery.env.mount();assert.equal(recovery.room.current.residentAfternoons.plans[0].status,'interrupted');assert.equal(recovery.done,0);
});

test('a skipped choice and completed plan survive reopening with their cooldowns and bounded history',async()=>{
 const h=harness('atlas',()=>undefined);await h.env.tasks[0](new AbortController().signal);h.roomApi.saveRoom(h.room.current);h.room.current=h.roomApi.loadRoom();assert.equal(h.room.current.residentAfternoons.plans.length,0);assert.equal(api.afternoonDue(h.room.current.residentAfternoons,'atlas',zone,now),false);
 const completed=harness();await completed.env.tasks[0](new AbortController().signal);for(let n=0;n<7000&&completed.env.states[0];n++)completed.env.tick();completed.roomApi.saveRoom(completed.room.current);const saved=completed.roomApi.loadRoom();assert.equal(saved.residentAfternoons.plans[0].status,'completed');assert.equal(api.afternoonDue(saved.residentAfternoons,'atlas',zone,new Date(completed.env.now)),false);
 const rows=Array.from({length:200},(_,i)=>({...record(),id:'old-'+i}));assert.equal(api.validateResidentAfternoons({plans:rows}).plans.length,120);
});

test('pet bot has one smaller design-unit size indoors and outdoors, without old scene overrides',()=>{
 const size=load('src/core/worldCharacterSizing.ts');assert.equal(size.worldCharacterWidth('pet-bot'),48);assert.ok(size.worldCharacterWidth('pet-bot')<size.worldCharacterWidth('mana')*.4);
 for(const file of ['src/components/OutdoorPetBot.tsx','src/components/PetBotChat.tsx']){const source=fs.readFileSync(file,'utf8');assert.match(source,/worldCharacterWidth\('pet-bot'\).*var\(--scene-design-unit\)/);}
 assert.doesNotMatch(fs.readFileSync('src/styles.css','utf8'),/manaverse-pet-bot\s*\{\s*width:/);
});
