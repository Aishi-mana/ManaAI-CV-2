const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),api=load('src/core/interestRoutines.ts'),interests=load('src/core/residentInterests.ts'),base=Date.parse('2026-11-29T06:00:00Z'),day=86400000,zone='Asia/Singapore';
function history(owner='atlas',times=[base,base+day],decisions=['again','again']){
 const plans=times.map((at,i)=>({id:`trial-${i}`,owner,choice:interests.interestExplorations(owner,{attempts:{},plans:[]},new Date(at))[0],reason:'A small exploration',createdAt:new Date(at).toISOString(),deadline:new Date(at+1200000).toISOString(),endedAt:new Date(at+90000).toISOString(),status:'completed'}));
 return {attempts:{},plans,interests:plans.map((p,i)=>interests.readInterestReflection(JSON.stringify({decision:decisions[i],reason:'I would like another small look.'}),p,new Date(Date.parse(p.endedAt)+1000)))};
}
test('only repeated own positive experiences on separate days gently shape free activities',()=>{
 const state=history(),now=base+2*day;
 assert.equal(api.interestRoutines(history('atlas',[base],['again']),'atlas',zone,now).length,0);
 assert.equal(api.interestRoutines(history('atlas',[base,base+600000]),'atlas',zone,now).length,0);
 assert.equal(api.interestRoutineWeight(state,'atlas','read',zone,now),1.6);
 assert.equal(api.interestRoutineWeight(state,'atlas','window',zone,now),1);
 assert.equal(api.interestRoutines(state,'mira',zone,now).length,0);
 assert.equal(api.interestRoutines({...state,interests:[]},'atlas',zone,now).length,0);
 assert.equal(api.interestRoutines({...state,plans:state.plans.map(p=>({...p,status:'interrupted'}))},'atlas',zone,now).length,0);
});
test('rest, projects, changing opinions, forgotten evidence and aging protect variety',()=>{
 const state=history(),now=base+2*day;
 for(const mode of ['rest','project'])assert.equal(api.interestRoutineWeight(state,'atlas','read',zone,now,mode),1);
 for(const decision of ['curious','not-now'])assert.equal(api.interestRoutines(history('atlas',[base,base+day],['again',decision]),'atlas',zone,now).length,0);
 assert.equal(api.interestRoutines(history('atlas',[base,base+day,base+2*day],['again','not-now','again']),'atlas',zone,base+3*day).length,0);
 assert.equal(api.interestRoutines({...state,plans:state.plans.slice(1)},'atlas',zone,now).length,0);
 assert.equal(api.interestRoutineWeight(state,'atlas','read',zone,base+10*day),1.35);
 assert.equal(api.interestRoutineWeight(state,'atlas','read',zone,base+20*day),1.1);
 assert.equal(api.interestRoutines(state,'atlas',zone,base+30*day).length,0);
 const roundtrip=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify({residentAfternoons:state})));
 assert.deepEqual(api.interestRoutines(roundtrip.residentAfternoons,'atlas',zone,now),api.interestRoutines(state,'atlas',zone,now));
});
test('all residents use supported native poses; context remains private and makes no completion claim',()=>{
 const profiles=load('src/core/residentProfiles.ts').residentProfiles;
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds){
  const state=history(owner),r=api.interestRoutines(state,owner,zone,base+2*day)[0];assert.ok(r,owner);
  assert.ok(owner==='mana'?r.activity==='read':profiles[owner].activities.some(a=>a.pose===r.activity),owner);
  assert.match(api.interestRoutineContext(state,owner,zone,base+2*day),/No new activity has happened yet/);
  assert.equal(api.interestRoutineContext(state,owner==='mana'?'atlas':'mana',zone,base+2*day),'');
 }
});
test('real native selectors change probabilities without forcing an activity or changing a schedule',()=>{
 const env=loader({}, {Date:class extends Date {constructor(...args){super(...(args.length?args:[base+2*day]));}static now(){return base+2*day;}}});
 const prefs=env('src/core/activityPreferences.ts'),room=env('src/core/companionRoom.ts');
 const count=(fn)=>{const result={};for(let i=0;i<1000;i++){const id=fn((i+.5)/1000);result[id]=(result[id]??0)+1;}return result;};
 const state=history('luna'),normal=count(roll=>prefs.chooseResidentFreeActivity('luna',{},[],undefined,undefined,roll).pose),growing=count(roll=>prefs.chooseResidentFreeActivity('luna',{},[],undefined,undefined,roll,undefined,undefined,state,zone).pose);
 assert.ok(growing.write>normal.write);assert.ok(growing.sketch>0&&growing.window>0);
 const mana=room.validateRoom({energy:100,residentAfternoons:history('mana')}),empty={...mana,residentAfternoons:undefined};
 const old=count(roll=>room.chooseRoomActivity(empty,new Date(base+2*day),zone,roll)),next=count(roll=>room.chooseRoomActivity(mana,new Date(base+2*day),zone,roll));assert.ok(next.read>old.read);assert.ok(next.play>0&&next.think>0);
});
test('long histories do not hide emerging interests and a late AI reply cannot retain forgotten sources',async()=>{
 const {runtime}=require('../scripts/manaverse-setback-audit.cjs'),env=runtime();env.advance(base+2*day-env.now);
 const room={current:env.load('src/core/companionRoom.ts').validateRoom({residentAfternoons:history('atlas'),energy:100})};let asked=false;
 const choices=env.load('src/core/freeTimeChoices.ts');
 env.load('src/components/useFreeTimeChoices.ts').useFreeTimeChoices({room,enabled:true,ready:true,timeZone:zone,lease:{current:undefined},core:()=>Array.from({length:30},(_,i)=>'Old fact '+i),free:owner=>owner==='atlas',choose:async(owner,context)=>{
  asked=true;const index=context.sources.findIndex(s=>s.includes('Your own emerging interests'));assert.ok(index>=0);assert.equal(owner,'atlas');
  const result=choices.readFreeTimeChoice(JSON.stringify({mode:'quiet',reason:'A little reading appeals to me.',sourceIndexes:[index]}),context,new Date(env.now));
  room.current={...room.current,residentAfternoons:undefined};return result;
 }});env.mount();await env.tasks[0](new AbortController().signal);assert.equal(asked,true);assert.equal(room.current.freeTimeChoices?.atlas,undefined);
});
