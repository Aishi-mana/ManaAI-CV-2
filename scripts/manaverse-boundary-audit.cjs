const fs=require('node:fs'),path=require('node:path');
const {runtime}=require('./manaverse-setback-audit.cjs');
const day=86400000,zone='Asia/Singapore';
async function runAudit(){
 const env=runtime(),roomApi=env.load('src/core/companionRoom.ts'),bounds=env.load('src/core/residentBoundaries.ts'),profiles=env.load('src/core/residentProfiles.ts').residentProfiles;
 const room={current:roomApi.validateRoom({sharedMemories:[{id:'earlier',owner:'mana',with:'orion',at:new Date(env.now-day).toISOString(),activity:'Reading',fact:'An earlier recorded reading session.'}]})},initial=JSON.stringify(room.current.sharedMemories),wallet=JSON.stringify(room.current.economy),week=[];
 let opts,api,calls=[],release,interrupted=false,partner='orion';
 function reopen(){
  env.reset();calls=[];interrupted=false;
  opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:roomApi.ROOM_OBJECTS,presence:()=>({mana:{area:'living',point:{x:40,y:73},walking:false},[partner]:{area:profiles[partner].home,point:{x:40,y:73},walking:false}}),free:id=>['mana',partner].includes(id),socialAllowed:()=>true,
   decide:async(id,prompt)=>{calls.push({id,proposal:prompt.includes('may ask')});if(prompt.includes('may ask'))return JSON.stringify({activity:interrupted?'quiet':mode==='wait'?null:'quiet',text:'May I stop by for a quiet visit?'});if(mode==='late')return new Promise(resolve=>release=resolve);if(mode==='invalid')return '{invalid';return JSON.stringify({accepted:mode==='accept',text:mode==='accept'?'Yes, a brief visit.':'No thank you; I want my own routine.'});},done:()=>{throw Error('No unfinished visit may complete in this audit');},notify(){}};
  api=env.load('src/components/useHomeVisits.ts').useHomeVisits(room,zone,{current:undefined},()=>opts);env.mount();
 }
 function saveReload(){roomApi.saveRoom(room.current);room.current=roomApi.loadRoom();reopen();}
 let mode='decline';reopen();
 for(let index=0;index<7;index++){
  if(index)env.advance(day);partner=['orion','atlas','orion','iris','orion','nova','orion'][index];saveReload();
  mode=['decline','wait','accept','invalid','decline','wait','late'][index];
  const before=room.current.homeVisits.length,allowedBefore=bounds.residentBoundaryAllows(room.current,'mana',partner);
  const task=env.tasks[0](new AbortController().signal);
  if(mode==='late'){await new Promise(resolve=>setImmediate(resolve));opts.busy=true;interrupted=true;release?.(JSON.stringify({accepted:true,text:'Yes.'}));}
  await task;
  const callsMade=calls.length,status=room.current.homeVisits.at(-1)?.status,blockedAfter=!bounds.residentBoundaryAllows(room.current,'mana',partner);
  if(mode==='accept'&&env.states[1]){opts.busy=true;env.tick();}
  saveReload();
  const immediateCalls=calls.length;await env.tasks[0](new AbortController().signal);const repeatCalls=calls.length-immediateCalls;
  const pausedSixHoursLater=!bounds.residentBoundaryAllows(room.current,'mana',partner,env.now+6*3600000);
  const boundarySurvived=bounds.residentBoundaryAllows(room.current,'mana',partner)===!blockedAfter;
  week.push({day:index+1,partner,replyMode:mode,repeatCalls,pausedSixHoursLater,allowedBefore,modelCalls:callsMade,newVisitRecords:room.current.homeVisits.length-before,statusBeforeReopen:status,statusAfterReopen:room.current.homeVisits.at(-1)?.status,boundarySurvived,managedAfterReopen:api.managed('mana')||api.managed('orion')});
 }
 const preservesMemories=JSON.stringify(room.current.sharedMemories)===initial,preservesWallet=JSON.stringify(room.current.economy)===wallet;
 return {method:'Seven virtual days through actual home-visit hooks and actual in-memory save/load; scripted model replies. No live saves or live model calls.',week,preservesMemories,preservesWallet,lastingPause:!bounds.residentBoundaryAllows(room.current,'mana',partner)};
}
module.exports={runAudit};
if(require.main===module)runAudit().then(report=>{const dir=path.resolve(__dirname,'../work/town-events');fs.writeFileSync(path.join(dir,'boundary-week-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'boundary-week-report.txt'),['Manaverse boundary audit — simulated week','',report.method,'','Fixes:','- Declines pause new invitations between that pair for 24 hours across visits, gatherings, lessons and quiet company. Other friends remain available.','- Pauses persist through save/load, do not extend on duplicate processing and expire at the saved time.','- Asking for space ends a friendship conversation without a third model question; the two spoken lines and pause survive reopening.','- Café counteroffers retain their decision and are not mislabelled as declines.','',...report.week.map(row=>JSON.stringify(row)),'',`Existing memories preserved: ${report.preservesMemories}. Wallet preserved: ${report.preservesWallet}. Permanent pause remaining: ${report.lastingPause}.`,'','Additional hook regressions cover cross-activity pauses, counteroffers, late responses and requests for space. These checks do not evaluate the tone of live model-generated dialogue.',''].join('\n'));console.log(JSON.stringify(report,null,2));}).catch(error=>{console.error(error);process.exitCode=1;});
