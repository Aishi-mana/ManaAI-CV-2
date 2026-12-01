const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const ROOT=path.resolve(__dirname,'..'),ZONE='Asia/Singapore',DAY=86400000,START=Date.parse('2026-12-01T00:00:00+08:00');
function loader(mocks={},globals={},sourceTransform=source=>source){
 const cache=new Map();
 function load(file){
  file=path.resolve(ROOT,file);if(cache.has(file))return cache.get(file);
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  const module={exports:{}};cache.set(file,module.exports);
  const code=ts.transpileModule(sourceTransform(fs.readFileSync(file,'utf8'),file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2021,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const req=id=>{if(Object.hasOwn(mocks,id))return mocks[id];if(!id.startsWith('.'))return require(id);let target=path.resolve(path.dirname(file),id);if(!path.extname(target))target+=fs.existsSync(target+'.ts')?'.ts':'.tsx';return load(target);};
  vm.runInNewContext(code,{module,exports:module.exports,require:req,console,TextDecoder,TextEncoder,AbortController,AbortSignal,DOMException,...globals},{filename:file});return module.exports;
 }return load;
}
function clockHarness(){let at=START;class Clock extends Date{constructor(...args){super(...(args.length?args:[at]));}static now(){return at;}}return {Clock,set:value=>at=value,get:()=>at};}
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function counts(ids){return Object.fromEntries(ids.map(id=>[id,0]));}

/** Run the actual two decision hooks; AI fixtures may wait, and each day remounts them after validation. */
async function decisionMonth({legacy=false,scarce=true,days=30}={}){
 const clock=clockHarness(),doc={visibilityState:'visible'},tasks=[];
 const react={useRef:current=>({current}),useState:value=>[typeof value==='function'?value():value,()=>{}]};
 const mocks={react,'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false},'./useSceneTask':{useSceneTask:(_e,_r,_ms,_lease,run)=>tasks.push(run)},'./persistence':{readStored:()=>null,writeStored(){}}};
 let oldAttempts={};
 if(legacy)mocks['../core/townDecisionFairness']={nextTownDecisionOwner:(_state,kind,eligible,now=clock.get())=>eligible.find(id=>now-(oldAttempts[kind+id]??0)>=1800000),recordTownDecisionAttempt:(_state,kind,id,now=clock.get())=>{oldAttempts[kind+id]=now;return {};}};
 const load=loader(mocks,{Date:clock.Clock,document:doc}),cast=load('src/core/townCharacters.ts').townCharacterIds,workforce=load('src/core/workforce.ts'),routine=load('src/core/manaverseRoutine.ts'),freeTime=load('src/core/freeTimeChoices.ts');
 const roomApi=load('src/core/companionRoom.ts'),room={current:{}},freeCounts=counts(cast),goalCounts=counts(cast),eligibleCounts=counts(cast),modeCounts={friends:0,quiet:0,rest:0};
 for(let day=0;day<days;day++){
  clock.set(START+day*DAY+18*3600000);room.current=roomApi.validateRoom(JSON.parse(JSON.stringify(room.current)));oldAttempts={};tasks.length=0;
  const free=id=>{const now=new clock.Clock(),local=load('src/core/clock.ts').journalClock(now,ZONE);return workforce.isMobileResident(id)?!workforce.workforcePlan(id,now,ZONE).busy:id==='mana'?!['office','workshop'].includes(routine.manaRoutine(local).place):!routine.residentOfficeHours(id,local);};
  load('src/components/useFreeTimeChoices.ts').useFreeTimeChoices({room,enabled:true,ready:true,timeZone:ZONE,lease:{current:undefined},core:()=>[],free,choose:async(id,context)=>{freeCounts[id]++;const mode=['friends','quiet','rest'][(freeCounts[id]-1)%3];modeCounts[mode]++;return freeTime.readFreeTimeChoice(JSON.stringify({mode,reason:'Scripted balance fixture.',sourceIndexes:[]}),context,new clock.Clock());}});
  load('src/components/useTownPersonalGoals.ts').useTownPersonalGoals(room,true,true,{current:undefined},async id=>{goalCounts[id]++;return undefined;},{timeZone:ZONE});
  for(let slot=0;slot<(scarce?4:24);slot++){
   clock.set(START+day*DAY+18*3600000+slot*(scarce?35:2)*60000);
   for(const id of cast)if(free(id))eligibleCounts[id]++;
   await tasks[0](new AbortController().signal);await tasks[1](new AbortController().signal);
  }
 }
 return {days,opportunitiesPerQueuePerDay:scarce?4:24,freeTime:freeCounts,goalOffers:goalCounts,eligibleFreeTimeWindows:eligibleCounts,modes:modeCounts};
}

/** Controlled progression, not offline rewards: each wage tick represents observed work at its real scheduled job. */
function progressionMonth(days=30){
 const clock=clockHarness(),load=loader({react:{useRef:current=>({current}),useState:value=>[typeof value==='function'?value():value,()=>{}]},'./useSceneTask':{useSceneTask(){}},'../core/companionRoom':{saveRoom(){}},'./persistence':{readStored:()=>null,writeStored(){}}},{Date:clock.Clock});
 const cast=load('src/core/townCharacters.ts').townCharacterIds,profiles=load('src/core/residentProfiles.ts').residentProfiles,e=load('src/core/townEconomy.ts'),g=load('src/core/townPersonalGoals.ts'),w=load('src/core/workforce.ts'),r=load('src/core/manaverseRoutine.ts'),h=load('src/core/homeImprovements.ts'),prefs=load('src/core/activityPreferences.ts'),journal=load('src/core/clock.ts').journalClock,roomApi=load('src/core/companionRoom.ts');
 const room={current:{economy:e.validateTownEconomy(undefined),personalGoals:[],homeImprovements:{goals:[],checked:{}}}},initialTotal=Object.values(room.current.economy.balances).reduce((a,b)=>a+b,0),rng=seeded(20261201),initialBalances={...room.current.economy.balances};
 const metrics=Object.fromEntries(cast.map(id=>[id,{wages:0,projects:0,projectSessions:0,cafePurchases:0,homePurchasedDay:null,restDays:0}]));
 const api=load('src/components/useTownPersonalGoals.ts').useTownPersonalGoals(room,true,true,{current:undefined},async()=>undefined,{timeZone:ZONE});let progress={day:'',elapsed:{}};
 for(let day=0;day<days;day++){
  clock.set(START+day*DAY+6*3600000);
  for(const id of cast){if(g.canChooseTownGoal(room.current.personalGoals,id,clock.get())){const choice=g.townGoalChoices[id][0].id,goal=g.readTownGoal(JSON.stringify({choice,reason:'Scripted project choice for balance measurement.'}),id,new clock.Clock());room.current.personalGoals.push(goal);}if(id!=='mira'&&!room.current.homeImprovements.goals.some(goal=>goal.owner===id))room.current.homeImprovements.goals.push({id:`audit-lamp-${id}`,owner:id,item:'lamp',spot:'left',reason:'Scripted savings target.',createdAt:new clock.Clock().toISOString()});}
  const paidToday=new Set();
  for(let hour=6;hour<=19;hour++){
   clock.set(START+day*DAY+hour*3600000);const now=new clock.Clock(),local=journal(now,ZONE),date=local.date;
   const working=cast.filter(id=>!paidToday.has(id)&&(w.isMobileResident(id)?(()=>{const p=w.workforcePlan(id,now,ZONE);return p.busy&&p.pose!=='sleep';})():id==='mana'?['office','workshop'].includes(r.manaRoutine(local).place):id==='lyra'&&r.residentOfficeHours(id,local)));
   if(working.length){const before=room.current.economy;for(let tick=0;tick<660;tick++){const result=e.observeTownWork(room.current.economy,progress,date,2000,working,new Date(clock.get()+tick*2000).toISOString());room.current.economy=result.wallet;progress=result.progress;}for(const id of working){metrics[id].wages+=room.current.economy.balances[id]-before.balances[id];paidToday.add(id);}}
   if(day%5===4)continue; // Five-day scenario cycle deliberately leaves a project-free rest day.
   for(const id of cast){
    const goal=room.current.personalGoals.find(goal=>goal.owner===id&&!goal.completedAt);if(!goal)continue;
    let pose,area;
    if(w.isMobileResident(id)){const p=w.workforcePlan(id,now,ZONE);area=p.area;pose=p.pose;if(area===profiles[id].home&&!p.busy)pose=prefs.chooseResidentFreeActivity(id,{},[],undefined,g.townGoalChoice(goal).activity,rng()).pose;}
    else if(id==='mana'){area=r.manaRoutine(local).place;pose=area==='workshop'?'think':area==='office'?'think':'idle';}
    else {const slot=r.residentOutingSlot(id,local);area=slot?.place??profiles[id].home;pose=!slot&&!r.residentOfficeHours(id,local)?prefs.chooseResidentFreeActivity(id,{},[],undefined,g.townGoalChoice(goal).activity,rng()).pose:'idle';}
    const action=area==='workshop'&&pose==='think'?'workshop-tinkering':pose==='read'?'home-read':pose==='sketch'?'home-sketch':pose==='bottle'?'home-bottle':undefined;
    if(action){const advanced=api.record(`audit-session-${id}-${day}-${hour}`,action,'Scripted observed supported session.',[id]);for(const changed of advanced){metrics[id].projectSessions++;if(changed.completedAt)metrics[id].projects++;}}
   }
  }
  clock.set(START+day*DAY+19.5*3600000);const at=new clock.Clock().toISOString();
  for(const id of cast){
   if(day%5===4)metrics[id].restDays++;
   const goal=room.current.homeImprovements.goals.find(goal=>goal.owner===id);
   if(goal&&!goal.purchasedAt&&h.improvementWindow(id,new clock.Clock(),ZONE,[])){const paid=e.purchaseHomeImprovement(room.current,goal,at);if(paid){room.current.economy=paid.economy;Object.assign(goal,paid.goal);metrics[id].homePurchasedDay=day+1;}}
   const paid=e.chargeActor(room.current,id,'cafe-till',e.CAFE_SERVING_PRICE,`audit-treat-${id}-${day}`,'Scripted café purchase',at);if(paid){room.current.economy=paid;metrics[id].cafePurchases++;}
  }
  room.current=roomApi.validateRoom(JSON.parse(JSON.stringify(room.current)));
 }
 const wallet=room.current.economy,minted=cast.reduce((sum,id)=>sum+metrics[id].wages+metrics[id].projects*20,0),finalTotal=Object.values(wallet.balances).reduce((a,b)=>a+b,0);
 return {days,residents:Object.fromEntries(cast.map(id=>[id,{...metrics[id],startingCoins:initialBalances[id],endingCoins:wallet.balances[id]}])),totalCoins:{initial:initialTotal,minted,final:finalTotal,conserved:initialTotal+minted===finalTotal},retainedReceipts:wallet.receipts.length,retainedPaymentProofs:wallet.processed.length};
}

function socialMonth(seed,days=30){
 const load=loader(),cast=load('src/core/townCharacters.ts').townCharacterIds,f=load('src/core/friendshipHabits.ts'),rel=load('src/core/residentRelationships.ts'),g=load('src/core/characterGatherings.ts'),w=load('src/core/workforce.ts'),family=load('src/core/townFamilies.ts'),rng=seeded(seed),countsByResident=counts(cast),pairs={},activities={read:0,sketch:0,cafe:0};let memories=[],held=0,previous='',longestRepeat=0,repeat=0;
 const candidates=[...f.availableFriendshipPairs(true,true),...w.workforceFriendshipPairs()].filter(p=>family.supervisedPair(p.first,p.second));
 for(let day=0;day<days;day++){
  const at=START+day*DAY+[10,12,16,18][day%4]*3600000,start=new Date(at).toISOString(),end=new Date(at+1800000).toISOString();
  const free=new Set(cast.filter(id=>g.characterWindowAvailable([id],start,end,ZONE,[]))),eligible=candidates.filter(p=>free.has(p.first)&&free.has(p.second));
  const pair=f.chooseFriendshipPair(memories,eligible,rng(),at);if(!pair)continue;
  const kinds=g.gatheringKindsForPair(pair.first,pair.second),kind=f.chooseFriendActivity(memories,pair.first,pair.second,kinds,rng(),at),key=[pair.first,pair.second].sort().join('/');
  countsByResident[pair.first]++;countsByResident[pair.second]++;pairs[key]=(pairs[key]??0)+1;activities[kind]++;held++;
  repeat=key===previous?repeat+1:1;longestRepeat=Math.max(longestRepeat,repeat);previous=key;
  memories=rel.rememberSharedActivity(memories,`audit-${seed}-${day}`,kind==='read'?'Reading':kind==='sketch'?'Sketching':'Café break','Scripted accepted and physically arrived pair.',[pair.first,pair.second],new Date(at+120000));
 }
 return {seed,scriptedGatherings:held,residents:countsByResident,distinctPairs:Object.keys(pairs).length,largestPairShare:held?Math.max(...Object.values(pairs))/held:0,longestConsecutivePair:longestRepeat,activities,childRestriction:'Mira is eligible only with Luna and within her supported daytime window; family time is not counted here.'};
}

function festivalAudit(){
 const load=loader(),events=load('src/core/sharedTownEvents.ts'),after=load('src/core/eventAftercare.ts'),cast=load('src/core/townCharacters.ts').townCharacterIds,e=load('src/core/townEconomy.ts');
 let event=events.createSharedTownEvent('winter-lantern','2026-12-21',new Date('2026-12-14T09:00:00+08:00')),wallet=e.validateTownEconomy(undefined);
 const initial=wallet.balances.festival;
 for(const task of events.sharedEventDefinitions[event.definition].tasks){
  const at=new Date(Date.parse(event.date+'T17:30:00+08:00')-task.daysBefore*DAY),id=`audit-festival:${event.id}:${task.id}`;
  const cost=task.cost??e.festivalSupplyPrice[task.id]??0;
  if(cost)wallet=e.postCoins(wallet,{id,from:'festival',to:'supplies',amount:cost,note:'Scripted festival supplies',at:at.toISOString()});
  event={...event,tasks:event.tasks.map(t=>t.id===task.id?{...t,acceptedAt:at.toISOString()}:t)};
  event=events.completeEventTask(event,task.id,task.owner,{area:task.area,point:task.point,walking:false},new Date(at.getTime()+60000));
 }
 event=events.advanceSharedTownEvent(event,{date:event.date,time:'18:10'},false);
 const presence=Object.fromEntries(cast.map(id=>[id,{area:event.venue,point:events.festivalPoint(id,event.venue),walking:false}]));let progress;
 for(let i=0;i<80;i++)progress=events.advanceFestivalSession(progress?.state,event,presence,500,{date:event.date,time:'18:10'},true);
 const completionTime=Date.parse('2026-12-21T18:11:00+08:00');
 if(progress.completed)event={...event,status:'completed',completedAt:new Date(completionTime).toISOString(),attendees:progress.attendees};
 const now=new Date('2026-12-22T10:00:00+08:00'),pairs=[{first:'mana',second:'luna'}],offers=after.afterEventChoices([event],pairs,[],ZONE,[],now);
 const reserved=offers.length?[{afterEvent:{eventId:event.id}}]:[];
 const recall=after.validateEventAftercare({conversations:[{eventId:event.id,first:'mana',second:'luna',at:now.toISOString()}]},now.getTime());
 const reloaded=after.validateEventAftercare(JSON.parse(JSON.stringify(recall)),now.getTime());
 return {completed:event.status==='completed',attendees:event.attendees?.length??0,supplyCost:initial-wallet.balances.festival,followupOptions:offers.length,optionsAfterOneReservedPlan:after.afterEventChoices([event],pairs,reserved,ZONE,[],now).length,repeatedPairRecallAllowed:after.canRecallEvent(reloaded,event.id,'luna','mana'),optionsAfterRecallWindow:after.afterEventChoices([event],pairs,[],ZONE,[],new Date(completionTime+15*DAY)).length};
}

async function runBalanceAudit(){
 return {period:{from:'2026-12-01',through:'2026-12-30',days:30,timeZone:ZONE},assumptions:[
  'Isolated deterministic simulation of production core rules and decision hooks; no live save or model is used.',
  'Decision queues remount after a validated reload every day. Scarce mode gives each queue four AI opportunities per day; normal mode gives 24.',
  'Free-time AI fixtures rotate friends, quiet and rest. Goal-queue fixtures deliberately decline to test starvation without forcing acceptance.',
  'Economic scenario assumes 22 observed minutes at each available scheduled job, at most one supported project session per day, a project-free day every fifth day, one daily café purchase attempt, and an optional 96-coin lamp goal for adults and Mana. Mira has no solo home-shopping goal.',
  'Project choices, successful work sessions and purchases are scripted fixtures. These are conditional progression bounds, not a prediction of live AI choices or offline earnings. Garden sales and other incidental income are omitted. No home installation or artifact generation is inferred.',
  'Social scenarios use production availability and weighted choices with three fixed seeds, at most one scripted consensual gathering per day. They omit travel duration and ambient family/support conversations.'
 ],queues:{beforeScarce:await decisionMonth({legacy:true}),afterScarce:await decisionMonth(),afterNormal:await decisionMonth({scarce:false})},progression:progressionMonth(),social:[7,23,101].map(seed=>socialMonth(seed)),festival:festivalAudit()};
}
function textReport(report){
 const lines=['MANAVERSE: 30-DAY BALANCE AUDIT',`${report.period.from} through ${report.period.through} (${ZONE})`,'',...report.assumptions.map(s=>'- '+s),'','AI OPPORTUNITIES (scarce, daily reloads)','Resident | Free-time before -> after | Goal offer before -> after'];
 for(const id of Object.keys(report.queues.afterScarce.freeTime))lines.push(`${id} | ${report.queues.beforeScarce.freeTime[id]} -> ${report.queues.afterScarce.freeTime[id]} | ${report.queues.beforeScarce.goalOffers[id]} -> ${report.queues.afterScarce.goalOffers[id]}`);
 lines.push('','CONDITIONAL ECONOMY AND PROJECT PROGRESSION','Resident | Work income | Projects finished | Project sessions | Cafe purchases | Lamp purchased on day | Ending coins');
 for(const [id,r]of Object.entries(report.progression.residents))lines.push(`${id} | ${r.wages} | ${r.projects} | ${r.projectSessions} | ${r.cafePurchases} | ${r.homePurchasedDay??'not purchased'} | ${r.endingCoins}`);
 lines.push(`Coin conservation: ${JSON.stringify(report.progression.totalCoins)}`,`Receipt journal: ${report.progression.retainedReceipts}; durable payment proofs: ${report.progression.retainedPaymentProofs}`,'','SCRIPTED FRIENDSHIP VARIETY');
 for(const s of report.social)lines.push(`Seed ${s.seed}: ${s.scriptedGatherings} gatherings, ${s.distinctPairs} pairs, largest pair share ${(s.largestPairShare*100).toFixed(1)}%, longest repeated pair ${s.longestConsecutivePair}; activities ${JSON.stringify(s.activities)}; attendance ${JSON.stringify(s.residents)}`);
 lines.push('','FESTIVAL AND FOLLOW-UP BOUNDS',JSON.stringify(report.festival),'','INTERPRETATION','The fixed-order scarce queue starved later residents. Persisted least-recently-asked selection repairs opportunity coverage without forcing any AI acceptance.','The project-and-treat loop exposed a supply shortfall after a home purchase for a resident without job income. A small materials reserve now prevents discretionary purchases from exhausting the next project kit; it does not mint coins or charge twice for supplies.','Workers accumulate spare coins in this active-play scenario. Prices and wages are unchanged; future optional spending goals may be more useful than simply raising prices.','Social attendance varies with availability and seed. A resident can miss formal gatherings in a sparse one-gathering-per-day month; family time, spontaneous visits and support are outside this model. This is not proof of live social neglect.','The winter event fixture scripts preparation consent and real attendance checks. Follow-up limits survive reload and the recollection window expires. No live model dialogue, actual navigation, ambient scheduler contention or live player attention is predicted.');
 return lines.join('\n')+'\n';
}
module.exports={loader,decisionMonth,progressionMonth,socialMonth,festivalAudit,runBalanceAudit,textReport};
if(require.main===module)runBalanceAudit().then(report=>{const dir=path.join(ROOT,'work/town-events');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'month-balance-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'month-balance-report.txt'),textReport(report));process.stdout.write(textReport(report));}).catch(error=>{console.error(error);process.exitCode=1;});
