const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const audit=require('../scripts/manaverse-choice-month-audit.cjs');
const load=loader(),p=load('src/core/activityPreferences.ts'),f=load('src/core/freeTimeChoices.ts'),cast=load('src/core/townCharacters.ts').townCharacterIds;
test('a month of scarce, interrupted and declined decisions gives every resident opportunities without fabricated completion',async()=>{
 const report=await audit.run();
 assert.ok(Object.values(report.before.residents).filter(r=>r.preferenceAttempts===0).length>=6);
 for(const month of report.after){
  for(const id of cast){const r=month.residents[id];assert.ok(r.preferenceAttempts>0,id+' opportunity coverage');assert.ok(r.preferencesSaved>0,id+' valid preferences can stick');assert.ok(r.freeAttempts>0,id+' free intention opportunity');}
  assert.equal(month.unchangedSupportedPreferenceRefreshes,0,'unchanged supported tastes are not rerolled daily');
  assert.ok(month.interruptions.freeTime>0);assert.ok(month.interruptions.preferences>0);
  assert.equal(month.trace.filter(r=>r.committed&&(r.aborted||r.hidden||r.becameBusy)).length,0);
  assert.equal(month.completedProjectEvidence,0);assert.equal(month.inventedSharedMemories,0);
  assert.ok(Object.values(month.residents).some(r=>r.socialSuppressed>0));
  for(const kind of ['preferences','freeTime'])for(const response of ['decline','malformed','offline','abort','source-change','hidden'])assert.ok(month.responses[kind][response]>0);
 }
 for(const [id,effect] of Object.entries(report.preferenceEffect)){assert.ok(effect.learned>effect.baseline,id+' changed preference affects real selector');assert.equal(effect.afterForgetting,effect.baseline,id+' forgetting removes its effect with identical rolls');}
 for(const trial of report.invitationTrials){
  assert.equal(trial.completedAt,null);
  if(trial.scenario==='accept'){assert.equal(trial.status,'planned');assert.equal(trial.style,'relaxed');assert.equal(trial.consents,2);}
  else if(trial.scenario==='decline')assert.equal(trial.status,'cancelled');
  else if(trial.scenario==='counteroffer'){assert.equal(trial.afterFirst,'pending');assert.equal(trial.status,'planned');assert.equal(trial.style,'lively');}
  else assert.equal(trial.status,'pending',trial.scenario+' does not grant consent');
 }
});
test('preference retry sources and least-recent ordering survive reload, while changed and forgotten sources stay meaningful',async()=>{
 let now=Date.parse('2026-12-01T02:00:00Z'),run,calls=0;
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const sources=Object.fromEntries(cast.map(id=>[id,['I enjoy reading and a quiet window break.']])),room={current:{}};
 const local=loader({react:{useRef:current=>({current}),useState:v=>[typeof v==='function'?v():v,()=>{}]},'./useSceneTask':{useSceneTask:(_a,_b,_c,_d,task)=>run=task},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>undefined}},{Date:Clock,document:{visibilityState:'visible'}}),roomApi=local('src/core/companionRoom.ts');
 const mount=()=>local('src/components/useActivityPreferences.ts').useActivityPreferences(room,true,true,'Asia/Singapore',{current:undefined},id=>sources[id],async()=>{calls++;return undefined;});
 const asked=[];
 for(let i=0;i<cast.length;i++){mount();await run(new AbortController().signal);asked.push(Object.entries(room.current.activityPreferenceAttempts).sort((a,b)=>Date.parse(b[1].at)-Date.parse(a[1].at))[0][0]);now+=60000;room.current=roomApi.validateRoom(JSON.parse(JSON.stringify(room.current)));}
 assert.equal(new Set(asked).size,cast.length);const before=calls;mount();await run(new AbortController().signal);assert.equal(calls,before,'same sources retain six-hour cooldown across remounts');
 sources.mana=['I now enjoy games.'];mount();await run(new AbortController().signal);assert.equal(calls,before+1,'changed sources can be considered immediately');
 assert.ok(!JSON.stringify(room.current.activityPreferenceAttempts).includes('I now enjoy games.'));
 assert.equal(Object.keys(p.validateActivityPreferenceAttempts({mana:{at:new Date(now+1000).toISOString(),key:p.activityPreferenceSourceKey(sources.mana)}},now)).length,0);
 assert.equal(Object.keys(p.validateActivityPreferenceAttempts({mana:{at:new Date(now).toISOString(),key:'not a source fingerprint'}},now)).length,0);
});
test('full character identities and supported preferences reach the choice prompt and changed preferences invalidate an intention',()=>{
 const context={sources:['I enjoy drawing.'],preference:'I prefer a quiet sketching break.'},at=new Date('2026-12-01T10:00:00Z');
 const choice=f.readFreeTimeChoice(JSON.stringify({mode:'quiet',reason:'A peaceful break.',sourceIndexes:[0]}),context,at);
 assert.equal(f.effectiveFreeTimeChoice(choice,context,at.getTime()),choice);
 assert.equal(f.effectiveFreeTimeChoice(choice,{...context,preference:'I would like a social break.'},at.getTime()),undefined);
 assert.equal(f.effectiveFreeTimeChoice(choice,{sources:context.sources},at.getTime()),undefined);
 for(const id of cast){const prompt=f.freeTimePrompt(id,context);assert.ok(prompt.includes(context.preference));if(id==='mana')assert.match(prompt,/seven-to-eight-year-old/);else assert.ok(prompt.includes(load('src/core/residentProfiles.ts').residentProfiles[id].description));}
});
test('a late free-time reply cannot apply after a supported preference changes during the request',async()=>{
 let run,resolve;const now=Date.parse('2026-12-01T10:00:00Z');class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 let preference='I enjoy a quiet break.';
 const local=loader({react:{useRef:current=>({current}),useState:v=>[typeof v==='function'?v():v,()=>{}]},'./useSceneTask':{useSceneTask:(_a,_b,_c,_d,task)=>run=task},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>undefined}},{Date:Clock,document:{visibilityState:'visible'}});
 const room={current:{}},api=local('src/components/useFreeTimeChoices.ts').useFreeTimeChoices({room,enabled:true,ready:true,timeZone:'Asia/Singapore',lease:{current:undefined},core:()=>[],free:id=>id==='mana',preference:()=>preference,choose:(_id,context)=>new Promise(done=>resolve=()=>done(f.readFreeTimeChoice(JSON.stringify({mode:'quiet',reason:'Quiet today.',sourceIndexes:[]}),context,new Clock())))});
 const pending=run(new AbortController().signal);preference='I prefer some company.';resolve();await pending;assert.equal(api.get('mana'),undefined);assert.ok(room.current.townDecisionAttempts.freeTime.mana);
});
