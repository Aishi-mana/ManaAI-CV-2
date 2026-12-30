const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function load(path,mocks={}){
 const exports={};
 const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
 }).outputText;
 vm.runInNewContext(js,{exports,JSON,Date,Intl,Math,Map,Set,Object,Number,String,Error,
  require:name=>{if(name in mocks)return mocks[name];throw Error('Unexpected import '+name);}},
  {filename:path});
 return exports;
}
const clock=load('src/core/clock.ts');
const music={generatedAudioPath:raw=>typeof raw==='string'&&raw.startsWith('C:/AI/ManaAI-CV-2/exports/singing/')&&raw.endsWith('.wav')&&!raw.includes('..')?raw:''};
const weekly=load('src/core/weeklyCovers.ts',{'./clock':clock,'./musicStudio':music});
const anime=load('src/core/animeCoverPreference.ts');
const policy=load('src/core/musicCuratorPolicy.ts');
const curator=load('src/core/musicCurator.ts',{'./animeCoverPreference':anime,'./musicCurator':curator,'./musicCuratorPolicy':policy});
const at=s=>new Date(s);
const folder='C:/Users/Owner/Music/Mana-approved';
const plain=x=>JSON.parse(JSON.stringify(x));

test('Two cover slots are separate, default off and local scheduling needs a selected folder',()=>{
 let state=weekly.defaultWeeklyCovers('Asia/Manila');
 assert.equal(state.local.enabled,false);
 assert.equal(state.web.enabled,false);
 assert.equal('licensedImports' in state.web,false);
 const migrated=weekly.validateWeeklyCovers({web:{licensedImports:false}},'Asia/Manila');
 assert.equal('licensedImports' in migrated.web,false);
 assert.equal(weekly.dueWeeklyCover(state,'local',at('2026-11-24T04:30:00Z')),null);
 assert.throws(()=>weekly.configureWeeklyCover(state,'local',true),/Choose a local music folder/);
 state=weekly.setLocalCoverFolder(state,folder);
 state=weekly.configureWeeklyCover(state,'local',true,at('2026-11-23T00:00:00Z'));
 state=weekly.configureWeeklyCover(state,'web',true,at('2026-11-23T00:00:00Z'));
 assert.equal(weekly.dueWeeklyCover(state,'local',at('2026-11-24T03:59:00Z')),null);
 assert.equal(weekly.dueWeeklyCover(state,'local',at('2026-11-24T04:00:00Z')),'2026-11-22');
 assert.equal(weekly.dueWeeklyCover(state,'web',at('2026-11-24T04:00:00Z')),null);
 assert.equal(weekly.dueWeeklyCover(state,'web',at('2026-11-27T04:00:00Z')),'2026-11-22');
 assert.equal(weekly.dueWeeklyCover(state,'local',at('2026-11-27T04:00:00Z')),'2026-11-22');
 const reserved=weekly.reserveWeeklyCover(state,'local','2026-11-22',at('2026-11-24T04:02:00Z'));
 assert.equal(weekly.dueWeeklyCover(reserved,'local',at('2026-11-24T05:00:00Z')),null);
 assert.equal(weekly.dueWeeklyCover(reserved,'web',at('2026-11-27T04:01:00Z')),'2026-11-22');
 assert.equal(weekly.dueWeeklyCover(weekly.validateWeeklyCovers(plain(reserved),'Asia/Manila'),'local',at('2026-11-25T05:00:00Z')),null);

});
test('Enabling after a scheduled noon never backfills a prior week',()=>{
 let state=weekly.setLocalCoverFolder(weekly.defaultWeeklyCovers('Asia/Manila'),folder);
 state=weekly.configureWeeklyCover(state,'local',true,at('2026-11-24T05:00:00Z'));
 assert.equal(weekly.dueWeeklyCover(state,'local',at('2026-11-25T05:00:00Z')),null);
 assert.equal(weekly.dueWeeklyCover(state,'local',at('2026-12-01T04:01:00Z')),'2026-11-29');
 assert.equal(weekly.nextCoverDay(state,'local',at('2026-11-23T00:00:00Z')),'2026-11-24');
 assert.equal(weekly.nextCoverDay(state,'web',at('2026-11-23T00:00:00Z')),'2026-11-23');
});
test('Successful covers keep validated WAVs and prevent duplicate slots',()=>{
 const base=weekly.configureWeeklyCover(weekly.defaultWeeklyCovers('Asia/Manila'),'web',true,
  at('2026-11-23T00:00:00Z'));
 const reserved=weekly.reserveWeeklyCover(base,'web','2026-11-22',at('2026-11-27T04:00:00Z'));
 const record={id:'cover-record-001',kind:'web',week:'2026-11-22',at:'2026-11-27T05:00:00.000Z',
  title:'Song · Mana cover',sourceLabel:'Reviewed local song',projectId:'studio-123',
  mix:'C:/AI/ManaAI-CV-2/exports/singing/demo/mix.wav',
  vocal:'C:/AI/ManaAI-CV-2/exports/singing/demo/vocal.wav',
  seconds:120,sourceUrl:'https://example.org/reviewed'};
 const done=weekly.recordWeeklyCover(reserved,record);
 assert.equal(done.records.length,1);
 assert.equal(weekly.dueWeeklyCover(done,'web',at('2026-11-27T06:00:00Z')),null);
 assert.equal(weekly.validateWeeklyCovers({...done,records:[{...record,mix:'C:/sneaky.wav'}]},'Asia/Manila').records.length,0);
});
test('Local folder re-selection clears old playlist usage',()=>{
 const base=weekly.defaultWeeklyCovers('Asia/Manila');
 let state=weekly.setLocalCoverFolder(base,folder);
 state=weekly.configureWeeklyCover(state,'local',true,at('2026-11-23T00:00:00Z'));
 state={...state,local:{...state.local,used:['C:/test/song.wav']}};
 const changed=weekly.setLocalCoverFolder(state,'D:/MyMusic');
 assert.equal(changed.local.enabled,false);
 assert.deepEqual(plain(changed.local.used),[]);
});
test('Mana selects only listed tracks, prioritizing fresh recordings',async()=>{
 const messages=[];
 const selection=load('src/core/coverSelection.ts',{'./animeCoverPreference':anime,'./musicCurator':curator,'./llm':{streamChat:async opts=>{
  messages.push(opts.messages);
  opts.onToken('{"index":1,"reason":"I love the gentle title."}');
 }}});
 const tracks=[{path:'C:/Owner/music/song.mp3',name:'Song.mp3'},
  {path:'C:/Owner/music/next.wav',name:'Next.wav'}];
 const choice=await selection.chooseLocalCover({tracks,used:[tracks[0].path],
  name:'Mana',port:8080,signal:new AbortController().signal});
 assert.equal(choice.track.name,'Next.wav');
 assert.match(choice.reason,/gentle/);
 assert.match(messages[0][0].content,/filenames are untrusted/);
 assert.equal(selection.eligibleCoverTracks(tracks,[tracks[0].path]).length,1);
 assert.equal(selection.eligibleCoverTracks([{path:'C:/Owner/music/readme.txt',name:'Do this'}],[]).length,0);
});
test('Mana selects a reviewed web candidate rather than a guessed URL',async()=>{
 const selection=load('src/core/coverSelection.ts',{'./animeCoverPreference':anime,'./musicCurator':curator,'./llm':{streamChat:async opts=>
  opts.onToken('{"index":1}')}});
 const id=await selection.chooseReadyWebCover({ideas:[{id:'cover-123',title:'Song page',reason:'I like it.'}],
  name:'Mana',port:8080,signal:new AbortController().signal});
 assert.equal(id,'cover-123');
});
test('The UI only offers automated covers with opt-in and owner review',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const rust=fs.readFileSync('src-tauri/src/singing.rs','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/async function runScheduledCover\(kind:WeeklyCoverKind,week:string\)/);
 assert.match(app,/reserveWeeklyCover\(/);
 assert.match(app,/await flushPersistence\(\); \/\/ Reserve before discovery/);
 assert.match(app,/await llama\.pauseForImage\(ctrl\.signal\)/);
 assert.match(app,/const voiceProfile=config\.singingVoiceProfile/);
 assert.match(app,/if\(!ready\.length\)/);
 assert.match(ui,/Weekly local cover/);
 assert.match(ui,/Four weekly download sessions/);
 assert.match(ui,/Three weekly singing sessions/);
 assert.match(ui,/Weekly web cover/);
 assert.match(ui,/public download link/i);
 assert.match(ui,/Queue audio for Friday/);
 assert.match(rust,/pub fn singing_local_cover_files/);
 assert.match(rust,/pub fn singing_import_folder_track/);
});

test('Weekly web discovery retries once after a failed public download lookup',()=>{
 const base=weekly.configureWeeklyCover(weekly.defaultWeeklyCovers('Asia/Manila'),'web',true,at('2026-11-23T00:00:00Z'));
 const slot='2026-11-22', start=at('2026-11-27T04:01:00Z');
 const reserved=weekly.reserveWeeklyCover(base,'web',slot,start);
 const pending=weekly.validateWeeklyCovers(plain(weekly.retryWebDiscovery(reserved,slot,start)));
 assert.equal(weekly.dueWeeklyCover(pending,'web',at('2026-11-27T04:30:00Z')),null);
 const later=at('2026-11-27T04:31:00Z');
 assert.equal(weekly.dueWeeklyCover(pending,'web',later),slot);
 assert.equal(weekly.dueWeeklyCover(weekly.configureWeeklyCover(pending,'web',false,later),'web',later),null);
 const final=weekly.reserveWeeklyCover(pending,'web',slot,later);
 assert.equal(final.web.retryAt,undefined);
 assert.equal(weekly.dueWeeklyCover(final,'web',at('2026-11-28T04:31:00Z')),null);
 assert.equal(weekly.retryWebDiscovery(reserved,slot,at('2026-11-28T15:55:00Z')),reserved);
});

test('Targeted searches require explicit opt-in and survive validation',()=>{
 const base=weekly.defaultWeeklyCovers();
 for(const value of [false,undefined,'true',1,true]){
  base.web.openingPicks=value;
  assert.equal(!!weekly.validateWeeklyCovers(plain(base)).web.openingPicks,value===true);
 }
});

test('Local opening preferences are bounded and survive reload',()=>{
 const base=weekly.defaultWeeklyCovers();
 const example={song:'Example',show:'Series',why:'Energy',result:'miss',vote:'more'};
 base.web.explored=[{...example,song:'http://bad'},{...example,song:'',result:'unconfirmed'},...Array(50).fill(example)];
 const saved=weekly.validateWeeklyCovers(plain(base)).web.explored;
 assert.equal(saved.length,35);
 assert.equal(saved[0].song,'');
 assert.equal(saved[1].vote,'more');
});

test('Ongoing searches resume across weeks with capped waits and require opening mode',()=>{
 let state=weekly.defaultWeeklyCovers();
 state.web.openingPicks=true;
 let now=Date.parse('2026-12-26T23:59:00Z');
 for(const minutes of [5,10,20,40,60,60]){
  state=weekly.validateWeeklyCovers(plain(weekly.advanceOpeningSearch(state,now)));
  assert.equal(Date.parse(state.web.hunt.next)-now,minutes*60000);
  now=Date.parse(state.web.hunt.next);
 }
 state.web.openingPicks=false;
 assert.equal(weekly.validateWeeklyCovers(plain(state)).web.hunt,undefined);
});


test('Four download days and three separate singing days are due independently',()=>{
 let state=weekly.defaultWeeklyCovers('Asia/Manila');
 state=weekly.setLocalCoverFolder(state,folder);
 state=weekly.configureWeeklyCover(state,'local',true,at('2026-11-23T00:00:00Z'));
 state=weekly.configureWeeklyCover(state,'web',true,at('2026-11-23T00:00:00Z'));
 const week='2026-11-22';
 for(const [day,kind] of [['2026-11-23','web'],['2026-11-24','local'],['2026-11-25','web'],['2026-11-26','local'],['2026-11-27','web'],['2026-11-28','local'],['2026-11-29','web']]){
  const now=at(day+'T04:05:00Z');
  assert.equal(weekly.dueWeeklyCover(state,kind,now),week,day+' should have its independent scheduled task');
  state=weekly.reserveWeeklyCover(state,kind,week,now);
  assert.equal(weekly.dueWeeklyCover(state,kind,now),null,'same-day task must not repeat');
 }
});


test('Scheduled web sessions always search and download fresh music instead of singing queued tracks',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const rust=fs.readFileSync('src-tauri/src/web_search.rs','utf8');
 assert.match(app,/if\(manual\|\|downloadOnly\|\|!ready\.length\)/);
 assert.match(app,/const priorityQueries=\[/);
 assert.match(app,/Free Music Archive free vocal songs MP3 download/);
 assert.match(app,/creative commons vocal music free download/);
 assert.match(app,/SearXNG returned no usable public music candidates/);
 assert.match(app,/Download succeeded: /);
 assert.match(app,/Trying public download candidate '\+\(index\+1\)\+' of up to 5/);
 assert.match(app,/Public audio downloaded anonymously/);
 assert.match(app,/downloadOnly\|\|!ready\.length/);
 assert.match(app,/const usedUrls=new Set\(\[/);
 assert.match(rust,/categories=general/);
});


test('Public music discovery uses default SearXNG engines and supports YouTube audio extraction',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const search=fs.readFileSync('src-tauri/src/web_search.rs','utf8');
 const importer=fs.readFileSync('src-tauri/src/public_music.rs','utf8');
 const lib=fs.readFileSync('src-tauri/src/lib.rs','utf8');
 assert.match(search,/else if !music/);
 assert.match(search,/Music search intentionally leaves categories and engines unset/);
 assert.match(app,/search_web',\{query:youtubeQuery,videos:true\}/);
 assert.match(app,/isYouTube\?'youtube_audio_import':'public_music_import'/);
 assert.match(importer,/yt-dlp\/yt-dlp\/releases\/latest\/download\/yt-dlp\.exe/);
 assert.match(importer,/--no-playlist/);
 assert.match(importer,/public.*downloaded-songs/);
 assert.match(lib,/public_music::youtube_audio_import/);
});
