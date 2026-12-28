const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const vm=require('node:vm');

// Exercise the same orchestration as the two Songbook controls, without a live user library.
const app=fs.readFileSync('src/App.tsx','utf8');
const code=ts.transpileModule(app.slice(app.indexOf('async function runScheduledCover('),
 app.indexOf('// Local songs on Tuesday')), {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const track={id:'jamendo-125536',title:'Josh Woodward - Memory Replaced (Single)',url:'https://archive.org/details/jamendo-125536'};
const opening={id:'op0-'+'a'.repeat(64),song:'The Day',title:'The Day · My Hero Academia · English cover by Test',url:'https://archive.org/details/example'};
async function run({round=0,openings=false,expand=false,empty=false,anime=false,manual=false,queued=false,stop=false,fail=false,previous=false,profile="mousey-trained-v2",returned=profile}={}){
 const calls=[],noop=()=>{};
 const weeklyCovers={musicPreference:anime?'english-anime':'any',web:{...(round?{hunt:{round}}:{}),openingPicks:openings,enabled:!manual,licensedImports:!manual&&!openings},records:[]};
 const coverIdeas=queued?[{id:'queued',title:'Queued',url:'https://example.org/song',reason:'Test',
  approvedAudio:{path:'queued.wav',rightsBasis:'owned',name:'Queued'}}]:[];
 const ctx={
  artisticFeedback:projects=>{assert.ok(Array.isArray(projects));return {listening:{'original-1':[{at:1.8,issue:'robotic'}]}}},
  AbortController,Date,inTauri:true,songbookRunning:{},abortRef:{},songbookRunningMode:{},songbookController:{},
  storage:{},sketchbookPlanning:{},sketchbookJob:false,showSinging:false,busy:false,reflecting:false,
  llama:{status:'ready',pauseForImage:async()=>async()=>calls.push('resume')},mediaOccupied:()=>false,
  STUDIO_PROJECT_LIMIT:20,initiativeRef:{current:{studio:{projects:previous?[{coverAttribution:{sourceUrl:track.url}}]:[]}}},
  songbookRef:{current:{weeklyCovers,coverIdeas}},setSongbookBusy:noop,setReflecting:noop,
  setSongbookStatus:s=>ctx.status=s,settings:{charName:'Mana'},flushPersistence:async()=>{},
  advanceOpeningSearch:s=>({...s,web:{...s.web,hunt:{round:round+1}}}),
  reserveWeeklyCover:s=>{calls.push('reserve');return s},setSongbookState:s=>ctx.songbookRef.current=s,
  changeInitiative:i=>ctx.initiativeRef.current=i,recordWeeklyCover:(s,r)=>({...s,records:[r]}),
  recordCoverOutcome:(s,message)=>({...s,lastOutcome:{message}}),retryWebDiscovery:s=>({...s,retry:true}),
  exploreOpenings:async()=>expand?{pairs:[['New Song','Show']],attempts:[{song:'New Song',show:'Show',result:'checking'}]}:{pairs:[],attempts:[]},
  planDelivery:async()=>[],loadWhisper:()=>({}),singingChoices:()=>[],
  chooseReadyWebCover:async ({ideas})=>ideas[0].id,generatedAudioPath:p=>p,
  loadCustomVoice:()=>({singingVoiceProfile:profile,singingPython:"python",singingRepo:"repo"}),singingVoiceReference:config=>config.singingVoiceProfile+'.pth',uid:()=> '123',setTimeout:fn=>fn(),
  invoke:async(command,args)=>{
   calls.push(command);
   switch(command){
    case 'licensed_cover_search':
     assert.equal(args.openings,openings);
     if(args.pairs)return [{...opening,song:'New Song',title:'New Song · Show · Artist'}];
     if(openings)return empty?[]:[opening];
     assert.equal(args.anime,anime);
     return anime?[{id:'commons-scarborough-fair',title:'Scarborough Fair',url:'https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg'}]:[track];
    case 'licensed_cover_import':
     if(expand)assert.deepEqual(args.pairs,[['New Song','Show']]);
     else assert.deepEqual(Object.keys(args),['id']);
     assert.equal(args.id,openings?opening.id:anime?'commons-scarborough-fair':track.id);
     if(stop)ctx.songbookController.current.abort();
     if(fail)throw Error('Recording changed');
     return {path:'licensed.wav',seconds:120};
    case 'singing_start':ctx.job=args;return;
    case 'singing_poll':return {done:true,result:{voiceProfile:{profileId:returned},mix:'mix.wav',vocal:'voice.wav',seconds:120}};
    default:throw Error(command);
   }
  }
 };
 vm.runInNewContext(code,ctx);
 if(manual)await ctx.runCover('web','',true);
 else await ctx.runScheduledCover('web','2026-12-20');
 return {calls,job:ctx.job,projects:ctx.initiativeRef.current.studio.projects,
  state:ctx.songbookRef.current.weeklyCovers,status:ctx.status};
}
test('Friday imports a catalog ID and saves one credited trained voice cover',async()=>{
 const r=await run();
 assert.deepEqual(r.calls,['reserve','licensed_cover_search','licensed_cover_import','singing_start','singing_poll','resume']);
 assert.equal(r.job.voiceProfile,'mousey-trained-v2');
 assert.equal(r.job.reference,'mousey-trained-v2.pth');
 assert.equal(r.job.wholeSong,true);
 assert.equal(r.job.artisticFeedback.listening['original-1'][0].issue,'robotic');
 assert.equal(r.projects[0].coverAttribution.licenseUrl,'https://creativecommons.org/licenses/by/3.0/');
 assert.equal(r.state.records[0].sourceUrl,track.url);
});
test('One-off covers leave the Friday reservation and recording queue alone',async()=>{
 const r=await run({manual:true,queued:true});
 assert.equal(r.job.source,'licensed.wav');
 assert.equal(r.calls.includes('reserve'),false);
 assert.equal(r.state.records.length,0);
 assert.equal(r.projects.length,1);
});
test('Approved queue takes precedence on Friday',async()=>{
 const r=await run({queued:true});
 assert.equal(r.job.source,'queued.wav');
 assert.equal(r.calls.includes('licensed_cover_search'),false);
});
test('Cancellation, failed validation and catalog exhaustion never start rendering',async()=>{
 for(const opts of [{stop:true},{fail:true},{previous:true}]){
  const r=await run(opts);
  assert.equal(r.job,undefined);
  assert.equal(r.projects.length,opts.previous?1:0);
  assert.equal(r.state.records.length,0);
  assert.ok(!r.state.retry);
 }
});

test('Both trained profiles follow the saved singing selection and a wrong result cannot be saved',async()=>{
 for(const profile of ['mousey-trained-v2','mana-trained-v1']){
  for(const opts of [{manual:true},{queued:true},{}]){
   const r=await run({...opts,profile});
   assert.equal(r.job.voiceProfile,profile);
   assert.equal(r.projects[0].settings.reference,profile+'.pth');
  }
 }
 const mismatch=await run({returned:'mana-trained-v1'});
 assert.equal(mismatch.projects.length,0);
 assert.equal(mismatch.state.records.length,0);
 assert.match(mismatch.status,/does not match/);
});

test('Anime preference selects the reviewed English source with share-alike attribution',async()=>{
 const r=await run({anime:true});
 assert.equal(r.projects[0].coverAttribution.licenseUrl,'https://creativecommons.org/licenses/by-sa/3.0/');
 assert.equal(r.state.records[0].sourceUrl,'https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg');
});

test('Targeted checks never substitute an unrelated track for missing opening licenses',async()=>{
 for(const manual of [false,true]){
  const r=await run({openings:true,empty:true,manual});
  assert.deepEqual(r.calls,manual?['licensed_cover_search']:['reserve','licensed_cover_search']);
  assert.equal(r.projects.length,0);
  assert.match(r.status,/Nothing downloaded/);
  if(!manual)assert.equal(r.state.lastOutcome.message,r.status);
 }
});
test('Targeted Friday uses one checked opening and keeps the uploader credit',async()=>{
 const r=await run({openings:true});
 assert.equal(r.projects[0].coverAttribution.sourceUrl,opening.url);
 assert.equal(r.projects[0].coverAttribution.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
 assert.equal(r.state.records[0].sourceLabel,opening.title);
 const changed=await run({openings:true,fail:true});
 assert.equal(changed.projects.length,0);
 assert.ok(!changed.calls.includes('singing_start'));
 const queued=await run({openings:true,queued:true});
 assert.equal(queued.job.source,'queued.wav');
});

test('A fresh suggestion goes through a second license lookup and import with matching names',async()=>{
 const r=await run({openings:true,empty:true,expand:true});
 assert.equal(r.calls.filter(c=>c==='licensed_cover_search').length,2);
 assert.equal(r.state.web.explored[0].result,'eligible');
 assert.equal(r.projects[0].coverAttribution.sourceTitle,'New Song · Show · Artist');
});

test('Opening searches persist after misses and errors, skip seeds on resume and end on cancellation or a saved render',async()=>{
 const opts={manual:true,openings:true};
 assert.equal((await run({...opts,empty:true})).state.web.hunt.round,1);
 assert.equal((await run({...opts,fail:true})).state.web.hunt.round,1);
 assert.equal((await run({...opts,returned:'wrong'})).state.web.hunt.round,1);
 assert.equal((await run({...opts,stop:true})).state.web.hunt,undefined);
 const resumed=await run({...opts,round:1,expand:true});
 assert.equal(resumed.calls.filter(c=>c==='licensed_cover_search').length,1);
 assert.equal(resumed.projects.length,1);
 assert.equal(resumed.state.web.hunt,undefined);
});
