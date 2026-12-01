const fs=require('node:fs'),path=require('node:path');
const {runtime}=require('./manaverse-setback-audit.cjs');
const zone='Asia/Singapore',day=86400000,base=Date.parse('2026-11-29T06:30:00Z');
const maps=['bedroom','mira-home','office','street','cafe','park','library'];
function initialRoom(env){
 const core=env.load('src/core/residentTownProjects.ts'),economy=env.load('src/core/townEconomy.ts'),clock=env.load('src/core/clock.ts').journalClock,iso=n=>new Date(n).toISOString();
 const project=core.proposeTownProject('luna','A quiet place for everyone.',iso(base-6*day));project.members=[{actor:'luna',roles:['plan','decorate','fund'],reason:'Planning and book cards.',at:project.proposedAt},{actor:'iris',roles:['build','fund'],reason:'Helping assemble the frame.',at:project.proposedAt},{actor:'atlas',roles:['build','fund'],reason:'Helping build carefully.',at:project.proposedAt}];
 let wallet=economy.postCoins(economy.validateTownEconomy(undefined),{id:'initial-fund',from:'aishi',to:'town-projects',amount:48,note:'Recorded earlier support',at:project.proposedAt});
 project.sessions=['luna','iris','atlas','luna'].map((actor,i)=>{const stage=i===0?0:i<3?1:2,at=base-(5-i)*day;if(!wallet.processed.includes(core.townProjectMaterialKey(stage)))wallet=economy.postCoins(wallet,{id:core.townProjectMaterialKey(stage),from:'town-projects',to:'supplies',amount:[6,30,12][stage],note:'Recorded earlier materials',at:iso(at-1000)});return {id:'earlier-'+i,actor,stage,day:clock(new Date(at),zone).date,startedAt:iso(at),completedAt:iso(at+45000)};});project.completedAt=project.sessions[3].completedAt;
 return {economy:wallet,residentTownProjects:{project,checked:{},uses:[]},sharedMemories:[7,8].flatMap(n=>['luna','lyra'].map((owner,i)=>({id:`earlier-park-${n}:${owner}:${i?'luna':'lyra'}`,owner,with:i?'luna':'lyra',at:iso(base-n*day),activity:'Park sketching',fact:'We spent a little quiet time together by the park.'})))};
}
async function runScenario(view){
 const env=runtime(),api=env.load('src/core/companionRoom.ts'),relationships=env.load('src/core/residentRelationships.ts'),room={current:api.validateRoom(initialRoom(env))},wallet=JSON.stringify(room.current.economy),rows=[];let switches=0,saves=0;
 const setTime=at=>env.advance(at-env.now),reopen=()=>{api.saveRoom(room.current);room.current=api.loadRoom();saves++;};
 for(let d=0;d<7;d++){
  const row={day:d+1};
  for(const [kind,offset] of [['teaching',0],['pavilion',110*60000],['quiet',180*60000]]){
   setTime(base+d*day+offset);env.reset();let completed=0,calls=0;
   const people=kind==='teaching'?{luna:{area:'park',point:{x:40,y:68},walking:false},mira:{area:'park',point:{x:52,y:68},walking:false}}:kind==='pavilion'?{luna:{area:'park',point:{x:40,y:68},walking:false}}:{luna:{area:'park',point:{x:30,y:65},walking:false},lyra:{area:'park',point:{x:40,y:68},walking:false}};
   const done=(id,title,fact,who)=>{completed++;room.current.sharedMemories=relationships.rememberSharedActivity(room.current.sharedMemories??[],id,title,fact,who,new env.Clock());};
   const opts={enabled:true,ready:true,busy:false,speechBusy:false,sheltering:false,area:view==='home'?'mira-home':'park',events:[],presence:()=>people,free:id=>!!people[id],social:()=>true,mode:()=>undefined,
    decide:async(_id,prompt)=>{calls++;if(view==='frequent'){opts.area=maps[switches++%maps.length];}
     if(kind==='teaching')return prompt.includes('offer one small lesson')?JSON.stringify({action:'offer',tip:Object.keys(env.load('src/core/residentTeaching.ts').teachingSubjects.sketch.tips).find(tip=>!(room.current.residentLessons?.lessons??[]).some(l=>l.result==='completed'&&l.learner==='mira'&&l.tip===tip)),text:'Would you like to try a small sketching tip?'}):'{"choice":"join","text":"Yes, I would like to try."}';
     if(kind==='pavilion')return prompt.includes('Choose YOUR own place preference')?'{"choice":"sometimes","reason":"An occasional reading pause is nice."}':'{"action":"read","reason":"I would enjoy a little reading time."}';
     return JSON.stringify({choice:prompt.includes('Choose welcome or space')?'welcome':'join'});
    }};
   if(kind==='teaching')env.load('src/components/useResidentTeaching.ts').useResidentTeaching(room,zone,{current:undefined},()=>({...opts,done:(id,fact,who)=>done(id,'Learning together',fact,who)}));
   else if(kind==='pavilion')env.load('src/components/useResidentTownProjects.ts').useResidentTownProjects(room,zone,{current:undefined},()=>({...opts,done}));
   else env.load('src/components/useQuietCompany.ts').useQuietCompany(room,zone,{current:undefined},()=>({...opts,done:(id,fact,who)=>done(id,'Quiet company',fact,who)}));
   let nativeCompletions=0;
   if(kind==='quiet')env.load('src/components/useWorkforce.ts').useWorkforce(zone,false,undefined,undefined,false,()=>nativeCompletions++);
   const cleanups=env.mount(),task=env.tasks[kind==='quiet'?1:0];
   await task(new AbortController().signal);if(kind==='pavilion'&&!env.states[0])await task(new AbortController().signal);
   const started=!!env.states[0];let ticks=0,walked=false;
   for(;ticks<800;ticks++){if(view==='frequent')opts.area=maps[switches++%maps.length];env.tick();const session=env.states[0];if(session?.actors)walked||=Object.values(session.actors).some(a=>a.walking);if(started&&!session)break;}
   if(kind==='quiet')for(let n=ticks;n<48000;n++){if(view==='frequent')opts.area=maps[switches++%maps.length];env.tick();}
   row[kind]={started,completed,modelCalls:calls,walked,released:!env.states[0],...(kind==='quiet'?{observedMinutes:120,nativeCompletions}: {})};cleanups.forEach(fn=>fn());reopen();
  }
  rows.push(row);
 }
 return {view,rows,switches,saves,walletUnchanged:JSON.stringify(room.current.economy)===wallet,projectCredits:room.current.residentTownProjects.project.sessions.length,lessons:room.current.residentLessons.lessons.filter(l=>l.result==='completed').length,pavilionUses:room.current.residentTownProjects.uses.length,quietMoments:room.current.quietCompany.filter(r=>r.result==='completed').length,memories:room.current.sharedMemories.length};
}
async function runAudit(){const scenarios=[];for(const view of ['park','frequent','home'])scenarios.push(await runScenario(view));const summary=s=>JSON.stringify({rows:s.rows,walletUnchanged:s.walletUnchanged,projectCredits:s.projectCredits,lessons:s.lessons,pavilionUses:s.pavilionUses,quietMoments:s.quietMoments,memories:s.memories});return {method:'Sampled seven-day replay through actual lesson, quiet-company and pavilion controllers, plus two hours per day of native workforce routines, real route ticks and in-memory save/load. Identical resident-presence fixtures and scripted own-model replies are replayed with three observer patterns. Gaps between observed windows earn no completion credit; this is not a continuous live-AI week.',scenarios,observerIndependent:scenarios.every(s=>summary(s)===summary(scenarios[0]))};}
module.exports={runAudit,runScenario};
if(require.main===module)runAudit().then(report=>{const dir=path.resolve(__dirname,'../work/town-events');fs.writeFileSync(path.join(dir,'offscreen-week-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'offscreen-week-report.txt'),['Manaverse observer-independence audit','',report.method,'',`Equivalent outcomes across observer patterns: ${report.observerIndependent}`,'',...report.scenarios.map(s=>JSON.stringify(s)),'','Scope: map observation while the app is active. Hidden-app suspension and interruptions still pause or cancel safely; no closed-app attendance is invented.',''].join('\n'));console.log(JSON.stringify(report,null,2));}).catch(error=>{console.error(error);process.exitCode=1;});
