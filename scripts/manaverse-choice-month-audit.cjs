const fs=require('node:fs'),path=require('node:path');
const {loader}=require('./manaverse-balance-audit.cjs');
const ZONE='Asia/Singapore',DAY=86400000,START=Date.parse('2026-12-01T00:00:00+08:00');
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function legacyPreferences(source,file){
 if(!file.endsWith('useActivityPreferences.ts'))return source;
 return source.replace('const current=useRef(', 'const legacyAttempts=useRef({});\n const current=useRef(')
  .replace('const attempts=validateActivityPreferenceAttempts(room.current.activityPreferenceAttempts);','const attempts=legacyAttempts.current;')
  .replace('return !saved||(attempt?attempt.key!==key:Date.now()-Date.parse(saved.updatedAt)>24*60*60_000);','return !saved||Date.now()-Date.parse(saved.updatedAt)>24*60*60_000;')
  .replace("}).sort((a,b)=>(Date.parse(attempts[a]?.at??'')||0)-(Date.parse(attempts[b]?.at??'')||0))[0];",'})[0];')
  .replace('room.current={...room.current,activityPreferenceAttempts:{...attempts,[owner]:{at:new Date().toISOString(),key}}};saveRoom(room.current);','legacyAttempts.current={...attempts,[owner]:{at:new Date().toISOString(),key}};');
}
async function choiceMonth(seed=1,legacy=false){
 let now=START,slots=[],cursor=0,tasks=[],controller,blocked,documentState='visible';
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const react={useRef:value=>{const i=cursor++;return slots[i]??(slots[i]={current:value});},useState:value=>{const i=cursor++;if(!(i in slots))slots[i]=typeof value==='function'?value():value;return [slots[i],next=>slots[i]=typeof next==='function'?next(slots[i]):next];}};
 const doc={get visibilityState(){return documentState;}};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_lease,run)=>tasks.push(run)},'../core/companionRoom':{saveRoom(){},roomSleepNight:(...args)=>roomApi.roomSleepNight(...args)}},{Date:Clock,document:doc},legacy?legacyPreferences:source=>source);
 const cast=local('src/core/townCharacters.ts').townCharacterIds,p=local('src/core/activityPreferences.ts'),f=local('src/core/freeTimeChoices.ts'),g=local('src/core/townPersonalGoals.ts'),w=local('src/core/workforce.ts'),r=local('src/core/manaverseRoutine.ts'),clock=local('src/core/clock.ts').journalClock,roomApi=local('src/core/companionRoom.ts');
 const rng=random(seed),source=Object.fromEntries(cast.map(id=>[id,[`I enjoy ${p.preferenceOptions(id).map(o=>o.label.toLowerCase()).join(' and ')}.`,`${id==='mira'?'Luna is my big sister.':id==='luna'?'Mira is my little sister.':'I respect my work and rest time.'}`]]));
 const room={current:{personalGoals:cast.map(id=>g.readTownGoal(JSON.stringify({choice:g.townGoalChoices[id][0].id,reason:'Explicit audit project fixture.'}),id,new Clock())),energy:65}};
 const metrics=Object.fromEntries(cast.map(id=>[id,{preferenceAttempts:0,preferencesSaved:0,freeAttempts:0,intentions:0,modes:{project:0,friends:0,quiet:0,rest:0},routineSamples:{},longestModeStreak:0,socialSuppressed:0}]));
 const responses={preferences:{},freeTime:{}},interruptions={preferences:0,freeTime:0},trace=[],streak={},supportedSourceKeys={};let prefApi,freeApi,day=0,unchangedSupportedPreferenceRefreshes=0;
 const behavior=(kind,id)=>{const count=kind==='preferences'?metrics[id].preferenceAttempts:metrics[id].freeAttempts;return ['valid','valid','decline','malformed','offline','abort','source-change','hidden','valid','busy'][(count+cast.indexOf(id)+seed)%10];};
 const remember=(kind,outcome)=>responses[kind][outcome]=(responses[kind][outcome]??0)+1;
 const options={room,enabled:true,ready:true,timeZone:ZONE,lease:{current:undefined},core:id=>source[id],preference:id=>p.activityPreferenceContext(id,room.current.activityPreferences??{},source[id]),free:id=>{
  if(blocked===id)return false;const when=new Clock(),c=clock(when,ZONE);
  if(w.isMobileResident(id)){const plan=w.workforcePlan(id,when,ZONE);return !plan.busy&&plan.area===local('src/core/residentProfiles.ts').residentProfiles[id].home;}
  return id==='mana'?['bedroom','living'].includes(r.manaRoutine(c).place):!r.residentOutingSlot(id,c);
 },choose:async(id,context,signal)=>{
  metrics[id].freeAttempts++;const result=behavior('freeTime',id);remember('freeTime',result);
  const weights=id==='mana'?[2,4,1,1]:id==='mira'?[1,4,2,1]:id==='luna'?[4,2,3,1]:id==='lyra'?[2,1,5,2]:id==='nova'?[5,2,2,1]:id==='atlas'?[2,1,4,3]:[3,2,3,2];
  let roll=rng()*weights.reduce((a,b)=>a+b,0),mode=['project','friends','quiet','rest'].find((_,i)=>(roll-=weights[i])<0);if(mode==='project'&&!context.project)mode='quiet';
  const answer=f.readFreeTimeChoice(JSON.stringify({mode,reason:`Fixture intention from ${id}'s weighted profile.`,sourceIndexes:[0]}),context,new Clock());
  if(result==='abort')controller.abort();if(result==='source-change')source[id]=[...source[id],`Audit source changed on day ${day}.`];if(result==='hidden')documentState='hidden';if(result==='busy')blocked=id;
  if(['abort','source-change','hidden','busy'].includes(result))interruptions.freeTime++;
  if(result==='offline')throw Error('Scripted unavailable model');
  if(result==='decline'||result==='malformed')return result==='malformed'?f.readFreeTimeChoice('{bad',context,new Clock()):undefined;
  return answer;
 }};
 const choosePreference=async(id,memories)=>{
  if(p.effectiveActivityPreference(id,room.current.activityPreferences??{},source[id])&&supportedSourceKeys[id]===p.activityPreferenceSourceKey(memories))unchangedSupportedPreferenceRefreshes++;
  metrics[id].preferenceAttempts++;const result=behavior('preferences',id);remember('preferences',result);
  const available=p.preferenceOptions(id),liked=available[(cast.indexOf(id)+day)%available.length].id;
  const answer=p.readActivityPreference(JSON.stringify({likes:[liked],avoid:available.length>1?[available.find(o=>o.id!==liked).id]:[],reason:'Fixture preference supported by my supplied activity memory.',memoryIndexes:[0]}),id,memories,new Clock());
  if(result==='abort')controller.abort();if(result==='source-change')source[id]=[...source[id],`Audit source changed on day ${day}.`];if(result==='hidden')documentState='hidden';
  if(['abort','source-change','hidden'].includes(result))interruptions.preferences++;
  if(result==='offline')throw Error('Scripted unavailable model');
  return result==='decline'||result==='malformed'?undefined:answer;
 };
 function render(){cursor=0;tasks=[];prefApi=local('src/components/useActivityPreferences.ts').useActivityPreferences(room,true,true,ZONE,options.lease,options.core,choosePreference);freeApi=local('src/components/useFreeTimeChoices.ts').useFreeTimeChoices(options);}
 for(day=0;day<30;day++){
  now=START+day*DAY+7*3600000;room.current=roomApi.validateRoom(JSON.parse(JSON.stringify(room.current)));slots=[];render();
  for(const hour of [7.25,12.25,17.5,20.25]){
   now=START+day*DAY+hour*3600000;
   for(const kind of ['preferences','freeTime']){
    render();controller=new AbortController();let owner,before,sourceKey;
    const original=kind==='preferences'?choosePreference:options.choose;
    // The real hooks choose the owner; the trace only observes which callback they invoke.
    const observe=async(id,...args)=>{owner=id;before=room.current.activityPreferences?.[id];sourceKey=p.activityPreferenceSourceKey(source[id]);return original(id,...args);};
    if(kind==='freeTime')options.choose=observe;
    if(kind==='preferences'){
     cursor=0;tasks=[];prefApi=local('src/components/useActivityPreferences.ts').useActivityPreferences(room,true,true,ZONE,options.lease,options.core,observe);freeApi=local('src/components/useFreeTimeChoices.ts').useFreeTimeChoices(options);
    }
    try{await tasks[kind==='preferences'?0:1](controller.signal);}catch(error){if(error.message!=='Scripted unavailable model')throw error;}
    if(kind==='freeTime')options.choose=original;
    if(owner){
     const committed=kind==='preferences'?room.current.activityPreferences?.[owner]!==before:!!freeApi.get(owner);
     if(kind==='preferences'&&committed){metrics[owner].preferencesSaved++;supportedSourceKeys[owner]=sourceKey;}
     if(kind==='freeTime'&&committed){
      const intention=freeApi.get(owner);metrics[owner].intentions++;metrics[owner].modes[intention.mode]++;
      streak[owner]=streak[owner]?.mode===intention.mode?{mode:intention.mode,count:streak[owner].count+1}:{mode:intention.mode,count:1};metrics[owner].longestModeStreak=Math.max(metrics[owner].longestModeStreak,streak[owner].count);
      if(!freeApi.socialAllowed(owner))metrics[owner].socialSuppressed++;
      if(owner!=='mana')for(let sample=0;sample<8;sample++){const activity=p.chooseResidentFreeActivity(owner,room.current.activityPreferences??{},source[owner],undefined,undefined,rng(),intention.mode);metrics[owner].routineSamples[activity.pose]=(metrics[owner].routineSamples[activity.pose]??0)+1;}
     }
     trace.push({day:day+1,kind,owner,committed,aborted:controller.signal.aborted,hidden:documentState!=='visible',becameBusy:blocked===owner});
    }
    blocked=undefined;documentState='visible';
   }
  }
 }
 return {seed,days:30,opportunitiesPerQueuePerDay:4,dailyReload:true,residents:metrics,responses,interruptions,trace,unchangedSupportedPreferenceRefreshes,completedProjectEvidence:room.current.personalGoals.reduce((n,g)=>n+g.evidence.length,0),inventedSharedMemories:(room.current.sharedMemories??[]).length};
}
function preferenceEffect(seed=1){
 const load=loader(),p=load('src/core/activityPreferences.ts'),profiles=load('src/core/residentProfiles.ts'),rng=random(seed),result={};
 for(const id of ['mana',...profiles.allResidentIds]){
  const available=p.preferenceOptions(id),like=available.at(-1).id,avoid=available[0].id,sources=[`Fixture: I like ${like} and prefer ${avoid} less often.`],now=new Date('2026-12-01T12:00:00Z');
  const preferences={[id]:p.readActivityPreference(JSON.stringify({likes:[like],avoid:[avoid],reason:'Explicit counterfactual fixture.',memoryIndexes:[0]}),id,sources,now)};
  let baseline=0,learned=0,forgotten=0;
  const room=load('src/core/companionRoom.ts'),pick=(prefs,memories,roll)=>id==='mana'?room.chooseRoomActivity({layout:2,energy:70,activityPreferences:prefs},now,ZONE,roll,memories):p.chooseResidentFreeActivity(id,prefs,memories,undefined,undefined,roll).pose;
  for(let i=0;i<2000;i++){const roll=rng();baseline+=pick({},sources,roll)===like;learned+=pick(preferences,sources,roll)===like;forgotten+=pick(preferences,[],roll)===like;}
  result[id]={likedActivity:like,samples:2000,baseline,learned,afterForgetting:forgotten};
 }return result;
}
async function invitationTrials(){
 let now=START;class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const load=loader({}, {Date:Clock,document:{visibilityState:'visible'}}),g=load('src/core/characterGatherings.ts'),changes=load('src/core/gatheringChanges.ts'),negotiate=load('src/components/negotiateGatheringChange.ts').negotiateGatheringChange;
 const adults=load('src/core/townCharacters.ts').townCharacterIds.filter(id=>load('src/core/characterAges.ts').characterAges[id]>=18),records=[];
 for(let day=0;day<30;day++){
  now=START+day*DAY+18*3600000+10*60000;const host=adults[day%adults.length],guest=adults.find((id,index)=>index>day%adults.length&&id!==host&&g.gatheringKindsForPair(host,id).includes('cafe'))??adults.find(id=>id!==host&&g.gatheringKindsForPair(host,id).includes('cafe')),scenario=['accept','decline','counteroffer','malformed','offline','abort','busy','withdrawn'][day%8];
  const slot=g.gatheringSlots(host,guest,ZONE,[],new Clock()).find(s=>s.kind==='cafe'&&Date.parse(s.startsAt)-now>=45*60000);if(!slot)throw Error('Missing valid café slot');
  const original={host,guest,...slot,id:`choice-audit-${day}`,style:'quiet',message:'A quiet café break?',reply:'Let us agree on the pace.',createdAt:new Clock().toISOString(),status:'planned'};
  const candidate=changes.gatheringAlternatives(original,ZONE,[],new Clock()).find(s=>s.kind===slot.kind&&s.startsAt===slot.startsAt&&s.style==='relaxed');if(!candidate)throw Error('Missing relaxed compromise');
  let plan=changes.requestGatheringChange(original,'preferences',new Clock(),candidate),busy=false,grounded=true,countered=false,calls=0,controller=new AbortController();
  const room={characterGatherings:[plan]},save=next=>{const checked=g.validateCharacterGatherings([next]);if(checked.length!==1)throw Error('Negotiation produced invalid plan');plan=checked[0];room.characterGatherings=[plan];};
  const context={room,enabled:true,busy:false,sheltering:false,timeZone:ZONE,events:[],free:()=>!busy,socialAllowed:()=>true,decide:async(owner)=>{
   calls++;if(scenario==='offline')throw Error('Scripted unavailable model');if(scenario==='malformed')return '{not-json';if(scenario==='abort')controller.abort();if(scenario==='busy')busy=true;if(scenario==='withdrawn')grounded=false;
   if(scenario==='counteroffer'&&!countered){countered=true;const other=changes.gatheringAlternatives(plan,ZONE,[],new Clock()).find(s=>s.startsAt===candidate.startsAt&&s.kind===candidate.kind&&s.style==='lively');return JSON.stringify({decision:'alternative',id:other.id,text:'Could we leave room for more conversation?'});}
   return JSON.stringify({decision:scenario==='decline'?'decline':'accept',text:scenario==='decline'?'I would rather rest today.':'That pace and time work for me.'});
  }};
  let errors=0;try{await negotiate(plan,controller.signal,{get:()=>context,save,grounded:()=>grounded});}catch(error){if(error.message!=='Scripted unavailable model')throw error;errors++;}
  const afterFirst=plan.status;
  if(scenario==='counteroffer'){now+=11*60000;controller=new AbortController();await negotiate(plan,controller.signal,{get:()=>context,save,grounded:()=>grounded});}
  records.push({day:day+1,host,guest,scenario,afterFirst,status:plan.status,style:plan.style,calls,errors,consents:plan.change?.messages.filter(m=>m.decision==='accept').length??0,completedAt:plan.completedAt??null});
 }return records;
}
async function run(){return {method:'Isolated actual decision hooks and activity selectors; scripted AI fixtures, no live model quality inference.',before:await choiceMonth(3,true),after:await Promise.all([3,17,91].map(seed=>choiceMonth(seed))),preferenceEffect:preferenceEffect(20261201),invitationTrials:await invitationTrials()};}
function reportText(report){
 const lines=['Resident choice month audit — 2026-12-01',report.method,'','30 days, four opportunities per queue per day, daily save validation and remount.','Preference attempt coverage (before / after seed 3):'];
 for(const [id,r] of Object.entries(report.after[0].residents))lines.push(`${id}: ${report.before.residents[id].preferenceAttempts} / ${r.preferenceAttempts}; saved preferences ${r.preferencesSaved}; accepted free intentions ${r.intentions}; modes ${JSON.stringify(r.modes)}; quiet/rest social blocks ${r.socialSuppressed}`);
 lines.push('','Repairs: least-recent eligible preference opportunities and six-hour same-source retry marks survive reload.','Supported preferences stay steady while their sources are unchanged; free-time intentions remain separate, temporary choices.','Full character biographies and current supported preference context reach free-time decisions; changed preference context invalidates stale answers.');
 lines.push(`Baseline preference requests: ${Object.values(report.before.residents).reduce((n,r)=>n+r.preferenceAttempts,0)}; unchanged supported preference refreshes: ${report.before.unchangedSupportedPreferenceRefreshes}.`);
 for(const month of report.after)lines.push(`Seed ${month.seed}: ${Object.values(month.residents).reduce((n,r)=>n+r.preferenceAttempts,0)} preference requests; unchanged supported preference refreshes ${month.unchangedSupportedPreferenceRefreshes}; no project evidence ${month.completedProjectEvidence===0} and no invented social memories ${month.inventedSharedMemories===0}.`);
 lines.push('','Counterfactual: identical random rolls, explicitly changed supported preference, then forgotten source.');
 for(const [id,r] of Object.entries(report.preferenceEffect))lines.push(`${id}: ${r.likedActivity}, baseline ${r.baseline}/2000, learned ${r.learned}/2000, after forgetting ${r.afterForgetting}/2000`);
 lines.push('','Thirty separate real negotiation trials, rotating adult pairs (not simulated completed visits):');
 for(const scenario of [...new Set(report.invitationTrials.map(r=>r.scenario))]){const trials=report.invitationTrials.filter(r=>r.scenario===scenario);lines.push(`${scenario}: ${trials.map(r=>r.status).join(', ')}${scenario==='counteroffer'?'; first round always '+trials.map(r=>r.afterFirst).join(', '):''}`);}
 lines.push('','Limits: scripted weighted profiles intentionally differ; this does not prove live AI personality or natural dialogue variety.','No completed work, family attendance, loneliness, or friendship debt is inferred from a preference or intention.','Activity samples are selector outputs, not observed completed routines. Persistent histories here contain no invented project or social completion.','Repeated choices are allowed. The simulation does not impose variety quotas, forced acceptance, or automatic new personality traits.');return lines.join('\n')+'\n';
}
module.exports={choiceMonth,preferenceEffect,invitationTrials,run,reportText};
if(require.main===module)run().then(report=>{const dir=path.resolve(__dirname,'../work/town-events');fs.writeFileSync(path.join(dir,'choice-month-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'choice-month-report.txt'),reportText(report));console.log(reportText(report));}).catch(error=>{console.error(error);process.exitCode=1;});
