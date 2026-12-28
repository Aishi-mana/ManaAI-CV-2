const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const vm=require('node:vm');

const app=fs.readFileSync('src/App.tsx','utf8');
const code=ts.transpileModule(app.slice(app.indexOf('async function runScheduledCover('),
 app.indexOf('// Local songs on Tuesday')), {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText);
const page={url:'https://music.example.org/song-page',title:'A song with a free download',snippets:['Free download MP3']};

async function run({anime=false,openings=false,manual=false,queued=false,empty=false,stop=false,fail=false,
 profile='mousey-trained-v2',returned=profile,round=0}={}){
 const calls=[],noop=()=>{};
 const weeklyCovers={musicPreference:anime?'english-anime':'any',
  web:{...(round?{hunt:{round,next:new Date(0).toISOString()}}:{}),openingPicks:openings,
   enabled:!manual,licensedImports:true},records:[]};
 const coverIdeas=queued?[{id:'queued',title:'Queued song',url:'https://example.org/song',reason:'Queue choice',
  approvedAudio:{path:'queued.wav',rightsBasis:'owned',name:'Queued recording'}}]:[];
 const ctx={
  artisticFeedback:projects=>({listening:{'original-1':[{at:1.8,issue:'robotic'}]}}),
  AbortController,Date,inTauri:true,songbookRunning:{},abortRef:{},songbookRunningMode:{},songbookController:{},
  storage:{},sketchbookPlanning:{},sketchbookJob:false,showSinging:false,busy:false,reflecting:false,
  llama:{status:'ready',pauseForImage:async()=>async()=>calls.push('resume')},mediaOccupied:()=>false,
  STUDIO_PROJECT_LIMIT:20,initiativeRef:{current:{studio:{projects:[]}}},
  songbookRef:{current:{weeklyCovers,coverIdeas}},setSongbookBusy:noop,setReflecting:noop,
  setSongbookStatus:s=>ctx.status=s,settings:{charName:'Mana'},flushPersistence:async()=>{},
  advanceOpeningSearch:s=>({...s,web:{...s.web,hunt:{round:(s.web.hunt?.round??0)+1,next:new Date(Date.now()+300000).toISOString()}}}),
  reserveWeeklyCover:s=>{calls.push('reserve');return s},setSongbookState:s=>ctx.songbookRef.current=s,
  changeInitiative:i=>ctx.initiativeRef.current=i,recordWeeklyCover:(s,r)=>({...s,records:[r]}),
  recordCoverOutcome:(s,message)=>({...s,lastOutcome:{message}}),
  retryWebDiscovery:s=>({...s,retry:true}),
  planDelivery:async()=>[],loadWhisper:()=>({}),singingChoices:()=>[],
  chooseReadyWebCover:async ({ideas})=>ideas[0].id,generatedAudioPath:p=>p,
  loadCustomVoice:()=>({singingVoiceProfile:profile,singingPython:'python',singingRepo:'repo'}),
  singingVoiceReference:config=>config.singingVoiceProfile+'.pth',uid:()=> '123',setTimeout:fn=>fn(),
  invoke:async(command,args)=>{
   calls.push(command);
   switch(command){
    case 'search_web':
     assert.match(args.query,/free public audio download/i);
     if(openings)assert.match(args.query,/anime opening/i);
     if(anime)assert.match(args.query,/English anime/i);
     return empty?[]:[page];
    case 'public_music_import':
     assert.equal(args.url,page.url);
     assert.equal(args.title,page.title);
     if(stop)ctx.songbookController.current.abort();
     if(fail)throw Error('No free public download found');
     return {path:'public-song.wav',seconds:120,name:'Free Song'};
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
  state:ctx.songbookRef.current.weeklyCovers,status:ctx.status,query:ctx.status};
}

test('Friday searches broad music sources and imports a free public download into Mana singing',async()=>{
 const r=await run();
 assert.deepEqual(r.calls.slice(0,3),['reserve','search_web','public_music_import']);
 assert.equal(r.job.voiceProfile,'mousey-trained-v2');
 assert.equal(r.job.reference,'mousey-trained-v2.pth');
 assert.equal(r.job.wholeSong,true);
 assert.equal(r.projects.length,1);
 assert.equal(r.projects[0].coverAttribution,undefined);
 assert.equal(r.state.records[0].sourceUrl,page.url);
 assert.match(r.state.lastOutcome.message,/free public download/i);
});
test('One-off covers can search without changing the Friday reservation',async()=>{
 const r=await run({manual:true});
 assert.equal(r.calls.includes('reserve'),false);
 assert.ok(r.calls.includes('public_music_import'));
 assert.equal(r.state.records.length,0);
 assert.equal(r.projects.length,1);
});
test('An already queued recording takes precedence on Friday',async()=>{
 const r=await run({queued:true});
 assert.equal(r.job.source,'queued.wav');
 assert.equal(r.calls.includes('search_web'),false);
 assert.equal(r.calls.includes('public_music_import'),false);
});
test('No-result, failed-download and cancelled imports never start singing',async()=>{
 for(const opts of [{empty:true},{fail:true},{stop:true}]){
  const r=await run(opts);
  assert.equal(r.job,undefined);
  assert.equal(r.projects.length,0);
  assert.equal(r.state.records.length,0);
  assert.ok(!r.calls.includes('singing_start'));
 }
});
test('Music preferences guide search without restoring a song whitelist',async()=>{
 const anime=await run({anime:true});
 assert.equal(anime.projects.length,1);
 assert.equal(anime.state.records[0].sourceUrl,page.url);
 const opening=await run({openings:true});
 assert.equal(opening.projects.length,1);
 assert.ok(opening.calls.includes('public_music_import'));
});
test('Both trained profiles follow the saved singing selection and mismatches are rejected',async()=>{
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
test('A legacy opening hunt now retries the general free-public search, not the fixed catalog',async()=>{
 const r=await run({round:1,openings:true});
 assert.ok(r.calls.includes('search_web'));
 assert.ok(r.calls.includes('public_music_import'));
 assert.equal(r.projects.length,1);
 assert.equal(r.state.web.hunt,undefined);
});
