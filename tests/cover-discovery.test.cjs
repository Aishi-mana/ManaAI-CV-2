const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function load(streamChat=async()=>{}){
 const exports={};
 const source=ts.transpileModule(fs.readFileSync('src/core/coverDiscovery.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
 }).outputText;
 vm.runInNewContext(source,{
  exports,JSON,Date,Math,Map,Set,Array,Object,Number,String,Error,URL,
  require:id=>id==='./animeCoverPreference'?{rankCoverCandidates:items=>items,coverPreferenceInstruction:()=>'',coverPreferenceSearchTheme:theme=>theme}:id==='./llm'?{streamChat}:id==='./musicScreening'?{evaluateMusicScreening:report=>report.rating==='adult'||report.explicitSexualContent||report.hateContent||report.extremeViolence?{decision:'block'}:report.rating!=='unknown'&&report.reviewComplete&&report.lyricsReviewed?{decision:'allow'}:{decision:'review'}}:id==='./musicStudio'?{generatedAudioPath:path=>typeof path==='string'&&path.startsWith('C:/AI/ManaAI-CV-2/exports/singing/')&&path.endsWith('.wav')?path:''}:(()=>{throw Error('Unexpected '+id);})(),
 },{filename:'src/core/coverDiscovery.ts'});
 return exports;
}
const plain=x=>JSON.parse(JSON.stringify(x));
const idea=(url='https://example.org/old-music')=>({
 id:'cover-example',createdAt:'2026-11-25T00:00:00.000Z',query:'old music',
 title:'Historical music archive',url,excerpt:'A description of songs',reason:'I enjoy this mood.',
});

test('Discovery query is bounded and explores music beyond a public-domain catalog',()=>{
 const cover=load();
 assert.match(cover.coverSearchQuery(''),/songs and music across genres artists and languages/);
 assert.match(cover.coverSearchQuery('gentle piano'),/gentle piano/);
 assert.doesNotMatch(cover.coverSearchQuery('gentle piano'),/public domain|licensing rights/);
 assert.throws(()=>cover.coverSearchQuery('x'.repeat(121)),/up to 120/);
});
test('Untrusted and duplicate web URLs cannot enter the idea shelf',()=>{
 const cover=load();
 for(const url of ['javascript:alert(1)','http://example.org/music','https://localhost/','https://127.0.0.1/',
  'https://alice:pass@example.org','file:///etc/passwd','https://example.org/music#section']){
  assert.equal(cover.safeCoverUrl(url),'');
  assert.equal(cover.normalizeCoverIdea(idea(url)),undefined);
 }
 const list=cover.verifiedCoverSources([
  {url:'https://example.org/a',title:'Traditional songs',snippets:['A source']},
  {url:'https://example.org/a',title:'Duplicate',snippets:['Ignore']},
  {url:'https://localhost/secret',title:'Private',snippets:['No']},
  {url:'http://example.org/b',title:'Plain HTTP',snippets:['No']},
 ]);
 assert.equal(list.length,1);
 assert.equal(list[0].title,'Traditional songs');
 const state={coverIdeas:[]};
 const one=cover.addCoverIdea(state,idea());
 assert.equal(one.coverIdeas.length,1);
 assert.equal(state.coverIdeas.length,0);
 assert.throws(()=>cover.addCoverIdea(one,idea()),/already saved/);
 assert.equal(cover.removeCoverIdea(one,'cover-example').coverIdeas.length,0);
});
test('Mana picks only a web-provided source, not imaginary audio or a guessed title',async()=>{
 let messages;
 const cover=load(async options=>{
  messages=options.messages;
  options.onToken('{"index":1,"reason":"I like the quiet melody this page describes."}');
 });
 const chosen=await cover.pickCoverSource({
  sources:[{url:'https://example.org/song',title:'Historical tune page',snippets:['A traditional work']}],
  theme:'gentle songs',name:'Mana',port:8080,signal:new AbortController().signal,
 });
 assert.equal(chosen.source.title,'Historical tune page');
 assert.equal(chosen.source.url,'https://example.org/song');
 assert.match(chosen.reason,/quiet melody/);
 assert.match(messages[0].content,/not verifying a song/);
 assert.match(messages[0].content,/Never claim that audio is downloaded/);
 assert.equal(cover.readCoverPick('{"index":1,"reason":"Good fit."}',1).index,1);
 const withIntent=cover.readCoverPick('{"index":1,"reason":"A promising page.","intent":"I wonder what story this opening hints at."}',1);
 assert.equal(withIntent.intent,'I wonder what story this opening hints at.');
 assert.throws(()=>cover.readCoverPick('{"index":1,"reason":"Good fit.","intent":"'+('x'.repeat(201))+'"}',1),/invalid cover source choice/);
 for(const text of ['{"index":2,"reason":"Bad"}','{"index":-1,"reason":"Bad"}',
  '{"index":1,"reason":""}','{"index":"1","reason":"Bad"}','not json']){
  assert.throws(()=>cover.readCoverPick(text,1));
 }
});
test('No relevant source fails without saving a fabricated cover',async()=>{
 const cover=load(async options=>options.onToken('{"index":0,"reason":"Nothing looks like a song."}'));
 await assert.rejects(()=>cover.pickCoverSource({
  sources:[{url:'https://example.org/page',title:'Unrelated source',snippets:['Unrelated']}],
  theme:'piano',name:'Mana',port:8080,signal:new AbortController().signal,
 }),/did not find/);
});
test('Manual cover discovery searches multiple public download candidates and reports blocked states',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const discover=app.slice(app.indexOf('async function discoverCoverIdea'),app.indexOf('async function convertRecordedSongToManaVoice'));
 assert.match(discover,/invoke<CoverSearchSource\[\]>\('search_web',\{query\}\)/);
 assert.match(discover,/free public audio download MP3 OGG FLAC WAV M4A/);
 assert.match(discover,/pickCoverSource\(/);
 assert.match(discover,/public_music_import/);
 assert.match(discover,/for\(let index=0;index<candidates.length;index\+\+\)/);
 assert.match(discover,/public\/downloaded-songs/);
 assert.match(discover,/content and rights review/);
 assert.match(discover,/if\(blocked\)\{setSongbookStatus\(blocked\);return;\}/);
 assert.doesNotMatch(discover,/invoke\('singing_start'|invoke\('original_song_start'/);
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/open_web_source/);
 assert.match(ui,/Find a cover idea/);
 assert.match(ui,/type="submit" disabled=\{busy\}>Explore music/);
});
test('Previously saved pages are excluded before numbering choices',async()=>{
 const cover=load(async options=>options.onToken('{"index":1,"reason":"New song"}'));
 const sources=['old','new'].map(title=>({title,url:'https://example.org/'+title,snippets:[title]}));
 const args={sources,exclude:[sources[0].url],theme:'folk',name:'Mana',port:8080,signal:new AbortController().signal};
 assert.equal((await cover.pickCoverSource(args)).source.title,'new');
 await assert.rejects(()=>cover.pickCoverSource({...args,exclude:sources.map(x=>x.url)}),/No new/);
});

test('Content screening evidence is persisted, recomputed, and required before queueing audio',()=>{
 const cover=load();
 const report={
  rating:'teen',ratingSourceUrl:'https://ratings.example.org/song',
  lyricsSourceUrl:'https://lyrics.example.org/song',lyricsReviewed:true,reviewComplete:true,
  explicitSexualContent:false,hateContent:false,extremeViolence:false,
  checkedAt:'2026-12-29T05:00:00.000Z',
 };
 const state={coverIdeas:[idea()]};
 const reviewed=cover.recordCoverScreening(state,'cover-example',report);
 assert.equal(reviewed.coverIdeas[0].screeningReport.rating,'teen');
 assert.equal(cover.normalizeCoverIdea(reviewed.coverIdeas[0]).screeningReport.ratingSourceUrl,report.ratingSourceUrl);
 assert.equal(cover.recordCoverScreening(reviewed,'cover-example').coverIdeas[0].screeningReport,undefined);
 assert.throws(()=>cover.approveWebCoverAudio(state,'cover-example',{
  path:'C:/AI/ManaAI-CV-2/exports/singing/guide.wav',seconds:20,name:'Guide',
 },'owned'),/content review/);
 const approved=cover.approveWebCoverAudio(reviewed,'cover-example',{
  path:'C:/AI/ManaAI-CV-2/exports/singing/guide.wav',seconds:20,name:'Guide',
 },'owned');
 assert.equal(approved.coverIdeas[0].approvedAudio.name,'Guide');
 assert.equal(cover.normalizeCoverIdea({...idea(),approvedAudio:approved.coverIdeas[0].approvedAudio}).approvedAudio,undefined);
 assert.equal(cover.recordCoverScreening(approved,'cover-example',report).coverIdeas[0].approvedAudio,undefined);
 assert.equal(cover.recordCoverScreening({...reviewed,coverIdeas:[{...reviewed.coverIdeas[0],screeningReport:report}]},
  'cover-example',{...report,rating:'unknown'}).coverIdeas[0].screeningReport.rating,'unknown');
});

test('Cover UI and app require a clean review before either manual or scheduled handoff',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/invoke<MusicEvidencePage>\('fetch_music_evidence'/);
 assert.match(app,/reviewMusicEvidence\(/);
 assert.match(app,/evaluateMusicScreening\(idea\.screeningReport\)\.decision!==\x27allow\x27/);
 assert.match(app,/onReviewCover=\{/);
 assert.match(ui,/Fetch evidence &amp; review/);
 assert.equal((ui.match(/!screeningAllowed/g)||[]).length,2);
});

test('Evidence page selection only accepts an indexed public search result',async()=>{
 const cover=load(async options=>options.onToken('{"index":1,"reason":"This appears to be the song lyrics page."}'));
 const sources=[
  {url:'https://example.org/lyrics',title:'Song lyrics',snippets:['Lyrics for this song']},
  {url:'https://example.org/other',title:'Other song',snippets:['Unrelated']},
 ];
 assert.equal(cover.readEvidencePagePick('{"index":1,"reason":"Relevant."}',2).index,1);
 for(const raw of ['{"index":3,"reason":"Bad"}','{"index":-1,"reason":"Bad"}',
  '{"index":1,"reason":""}','{"index":"1","reason":"Bad"}','not json']){
  assert.throws(()=>cover.readEvidencePagePick(raw,2));
 }
 const picked=await cover.pickMusicEvidencePage({
  sources,songTitle:'Example Song',kind:'lyrics',port:8080,signal:new AbortController().signal,
 });
 assert.equal(picked.url,'https://example.org/lyrics');
});
test('Evidence discovery is optional and never bypasses fetched-page review',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/const ratingQueries=\[/);
 assert.match(app,/parental advisory explicit clean version/);
 assert.match(app,/album content advisory age rating parental guide/);
 assert.match(app,/ratingBatches\.flat\(\)/);
 assert.match(app,/const lyricsQueries=\[/);
 assert.match(app,/official lyrics/);
 assert.match(app,/song lyrics full text/);
 assert.match(app,/lyricsBatches\.flat\(\)/);
 assert.match(app,/pickMusicEvidencePage\(/);
 assert.match(ui,/onReviewCover\(idea\.id,found\.ratingUrl,found\.lyricsUrl\)/);
 assert.match(ui,/Find pages &amp; review/);
 assert.match(ui,/Fetch evidence &amp; review/);
});

test('User-requested cover ideas are marked and survive normalization',()=>{
 const cover=load();
 const requested=cover.normalizeCoverIdea({...idea(),requestedByUser:true});
 assert.equal(requested.requestedByUser,true);
 const ordinary=cover.normalizeCoverIdea(idea());
 assert.equal(ordinary.requestedByUser,undefined);
 const state=cover.addCoverIdea({coverIdeas:[]},{...idea(),requestedByUser:true});
 assert.equal(state.coverIdeas[0].requestedByUser,true);
});
test('Songbook exposes a distinct user-request action and routes it as a request',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/async function discoverCoverIdea\(theme:string,requestedByUser=false\)/);
 assert.match(app,/requestedByUser\?'any'/);
 assert.match(app,/requestedByUser,\s*\}\);/);
 assert.match(ui,/Request this song/);
 assert.match(ui,/onDiscoverCover\(coverTheme,true\)/);
});

test('User request status follows screening evidence and fails closed',()=>{
 const cover=load();
 const requested=cover.normalizeCoverIdea({...idea(),requestedByUser:true});
 assert.equal(cover.coverRequestStatus(requested),'found');
 const report={
  rating:'general',ratingSourceUrl:'https://example.org/rating',
  lyricsSourceUrl:'https://example.org/lyrics',lyricsReviewed:true,reviewComplete:true,
  explicitSexualContent:false,hateContent:false,extremeViolence:false,
  checkedAt:'2026-12-29T00:00:00.000Z',
 };
 assert.equal(cover.coverRequestStatus({...requested,screeningReport:{...report,reviewComplete:false}}),'needs-review');
 assert.equal(cover.coverRequestStatus({...requested,screeningReport:report}),'approved');
 assert.equal(cover.coverRequestStatus({...requested,screeningReport:{...report,rating:'adult'}}),'blocked');
});
test('Songbook displays distinct lifecycle labels for user requests',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/Request · Found — awaiting review/);
 assert.match(ui,/Request · Needs review/);
 assert.match(ui,/Request · Approved/);
 assert.match(ui,/Request · Blocked/);
 assert.match(ui,/coverRequestStatus\(idea\)/);
});


test('Like and skip feedback persists, toggles off, and produces stable counts',()=>{
 const cover=load();const first=idea('https://example.org/first');
 const second={...idea('https://example.org/second'),id:'cover-second',title:'Second song'};
 const state={coverIdeas:[first,second]};const liked=cover.recordCoverFeedback(state,'cover-example','liked');
 assert.equal(liked.coverIdeas[0].feedback,'liked');assert.equal(state.coverIdeas[0].feedback,undefined);
 const skipped=cover.recordCoverFeedback(liked,'cover-second','skipped');
 assert.deepEqual(plain(cover.coverFeedbackCounts(skipped.coverIdeas)),{liked:1,skipped:1});
 const cleared=cover.recordCoverFeedback(skipped,'cover-example');assert.equal(cleared.coverIdeas[0].feedback,undefined);
 assert.deepEqual(plain(cover.coverFeedbackCounts(cleared.coverIdeas)),{liked:0,skipped:1});
 assert.equal(cover.normalizeCoverIdea({...first,feedback:'liked'}).feedback,'liked');
 assert.equal(cover.normalizeCoverIdea({...first,feedback:'invalid'}).feedback,undefined);
 assert.throws(()=>cover.recordCoverFeedback(state,'missing','liked'),/removed/);
});
test('Songbook exposes explicit Like and Skip feedback controls',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');const app=fs.readFileSync('src/App.tsx','utf8');
 assert.match(ui,/aria-label="Music taste feedback"/);assert.match(ui,/♥ Like/);assert.match(ui,/>Skip</);
 assert.match(app,/recordCoverFeedback\(songbookRef\.current,id,feedback\)/);
});


test('Saved likes and skips reorder matching discovery candidates without disturbing neutral ties',()=>{
 const cover=load();
 const sources=[
  {title:'Neutral Song',url:'https://example.org/neutral',snippets:[]},
  {title:'Skipped Song',url:'https://example.org/skipped',snippets:[]},
  {title:'Liked Song',url:'https://example.org/liked',snippets:[]},
  {title:'Another Neutral',url:'https://example.org/other',snippets:[]},
 ];
 const feedback=[
  {title:'Skipped Song',url:'https://example.org/skipped',feedback:'skipped'},
  {title:'Liked Song',url:'https://example.org/liked',feedback:'liked'},
 ];
 const ranked=cover.rankCoverSourcesByFeedback(sources,feedback);
 assert.deepEqual(plain(ranked.map(item=>item.title)),['Liked Song','Neutral Song','Another Neutral','Skipped Song']);
 assert.deepEqual(plain(cover.rankCoverSourcesByFeedback(sources,[]).map(item=>item.title)),sources.map(item=>item.title));
});
test('User-requested discovery does not pass automatic taste feedback into source selection',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 assert.match(app,/feedback:requestedByUser\?\[\]:songbookRef\.current\.coverIdeas/);
});


test('Mana taste summary reflects explicit likes and skips without inventing genres',()=>{
 const cover=load();
 const ideas=[
  {...idea('https://example.org/a'),title:'  Blue Bird  ',feedback:'liked'},
  {...idea('https://example.org/b'),id:'cover-b',title:'Blue Bird',feedback:'liked'},
  {...idea('https://example.org/c'),id:'cover-c',title:'Quiet Song',feedback:'skipped'},
  {...idea('https://example.org/d'),id:'cover-d',title:'Neutral Song'},
 ];
 assert.deepEqual(plain(cover.summarizeCoverTaste(ideas)),{
  likedCount:2,skippedCount:1,likedTitles:['Blue Bird'],skippedTitles:['Quiet Song'],
 });
 assert.deepEqual(plain(cover.summarizeCoverTaste(ideas,0)),{
  likedCount:2,skippedCount:1,likedTitles:[],skippedTitles:[],
 });
});
test('Songbook shows a compact taste summary only after explicit feedback exists',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/summarizeCoverTaste\(state\.coverIdeas\)/);
 assert.match(ui,/Mana's current taste/);
 assert.match(ui,/Based only on your explicit feedback/);
});


test('General discovery gives Mana explicit taste only as exact-match context for her explanation',async()=>{
 let messages;
 const cover=load(async options=>{messages=options.messages;options.onToken('{"index":1,"reason":"This matches a song you liked."}');});
 await cover.pickCoverSource({
  sources:[{url:'https://example.org/liked',title:'Blue Bird',snippets:['A song page']}],
  theme:'anime songs',name:'Mana',port:8080,signal:new AbortController().signal,
  feedback:[{title:'Blue Bird',url:'https://example.org/liked',feedback:'liked'},
   {title:'Quiet Song',url:'https://example.org/skip',feedback:'skipped'}],
 });
 assert.match(messages[0].content,/exactly matches a listed liked or skipped title/);
 const payload=JSON.parse(messages[1].content);
 assert.deepEqual(plain(payload.explicitTaste),{likedTitles:['Blue Bird'],skippedTitles:['Quiet Song']});
 assert.equal(payload.sources[0].title,'Blue Bird');
});
test('No-feedback and explicit-request discovery do not invent a taste explanation',async()=>{
 let payload;
 const cover=load(async options=>{payload=JSON.parse(options.messages[1].content);options.onToken('{"index":1,"reason":"This page looks interesting."}');});
 await cover.pickCoverSource({
  sources:[{url:'https://example.org/new',title:'New Song',snippets:['A song page']}],
  theme:'new music',name:'Mana',port:8080,signal:new AbortController().signal,feedback:[],
 });
 assert.equal(payload.explicitTaste,null);
});


test('Mana source-pick explanations use a warm expressive voice without claiming she heard audio',async()=>{
 let messages;
 const cover=load(async options=>{messages=options.messages;options.onToken('{"index":1,"reason":"Ooh, this page looks like a fun one to explore!"}');});
 const picked=await cover.pickCoverSource({
  sources:[{url:'https://example.org/song',title:'A song page',snippets:['A music release']}],
  theme:'anime music',name:'Mana',port:8080,signal:new AbortController().signal,
 });
 assert.equal(picked.reason,'Ooh, this page looks like a fun one to explore!');
 assert.match(messages[0].content,/warm, playful, curious, energetic voice/);
 assert.match(messages[0].content,/not claiming you listened to the song/);
 assert.match(messages[0].content,/one concise, natural first-person reason/);
 assert.match(messages[0].content,/Occasionally share one small musical curiosity/);
 assert.match(messages[0].content,/directly stated in the candidate title or excerpt/);
 assert.match(messages[0].content,/If the source gives no such detail, skip the curiosity/);
 assert.match(messages[0].content,/Never invent personal listening experiences, artist\/song facts, genres, instruments, history, or musical qualities/);
 assert.match(messages[0].content,/one short first-person thought about what I hope to discover/);
 assert.match(messages[0].content,/intent must be a modest hope or question grounded in that candidate's title or excerpt/);
});

 
test('Saved curiosity history is bounded, distinct, and uses only explicit saved intent',()=>{
 const cover=load();
 const ideas=[
  {...idea('https://example.org/a'),intent:'I wonder what story this opening hints at.'},
  {...idea('https://example.org/b'),id:'cover-b',intent:'I wonder what story this opening hints at.'},
  {...idea('https://example.org/c'),id:'cover-c',intent:'I hope to explore the folk instruments mentioned here.'},
  {...idea('https://example.org/d'),id:'cover-d'},
 ];
 assert.deepEqual(plain(cover.recentCoverCuriosities(ideas)),[
  'I wonder what story this opening hints at.',
  'I hope to explore the folk instruments mentioned here.',
 ]);
 assert.deepEqual(plain(cover.recentCoverCuriosities(ideas,1)),['I wonder what story this opening hints at.']);
 assert.deepEqual(plain(cover.recentCoverCuriosities(ideas,0)),[]);
});
test('General discovery receives saved curiosity history but explicit requests do not',async()=>{
 let payload;
 const cover=load(async options=>{payload=JSON.parse(options.messages[1].content);options.onToken('{"index":1,"reason":"This page looks interesting."}');});
 const base={
  sources:[{url:'https://example.org/new',title:'New Song',snippets:['A song page']}],
  theme:'new music',name:'Mana',port:8080,signal:new AbortController().signal,
 };
 await cover.pickCoverSource({...base,curiosityHistory:['I wonder what story this opening hints at.']});
 assert.deepEqual(plain(payload.curiosityHistory),['I wonder what story this opening hints at.']);
 assert.match((await Promise.resolve(cover.coverPickPersonalityInstruction)),/directly stated in the candidate title or excerpt/);
 await cover.pickCoverSource({...base,curiosityHistory:[]});
 assert.deepEqual(plain(payload.curiosityHistory),[]);
});
test('App passes curiosity history only to general Explore music',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 assert.match(app,/curiosityHistory:requestedByUser\?\[\]:recentCoverCuriosities\(songbookRef\.current\.coverIdeas\)/);
});
test('Mana discovery intent is saved only when supplied and displayed separately from her pick reason',()=>{
 const cover=load();
 const withIntent=cover.normalizeCoverIdea({...idea(),intent:'I wonder what story this opening hints at.'});
 assert.equal(withIntent.intent,'I wonder what story this opening hints at.');
 assert.equal(cover.normalizeCoverIdea(idea()).intent,undefined);
 assert.equal(cover.normalizeCoverIdea({...idea(),intent:'x'.repeat(240)}).intent.length,200);
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/\.\.\.\(chosen\.intent\?\{intent:chosen\.intent\}:\{\}\)/);
 assert.match(ui,/What I hope to discover:/);
 assert.match(ui,/idea\.intent/);
});


test('Music discovery journal is a read-only chronological summary of saved discoveries',()=>{
 const cover=load();
 const older={...idea('https://example.org/older'),id:'cover-older',title:'Older Song',createdAt:'2026-11-01T00:00:00.000Z',requestedByUser:true,feedback:'liked',intent:'I wonder about its story.'};
 const newer={...idea('https://example.org/newer'),id:'cover-newer',title:'Newer Song',createdAt:'2026-12-20T00:00:00.000Z',feedback:'skipped'};
 const newest={...idea('https://example.org/newest'),id:'cover-newest',title:'Newest Song',createdAt:'2026-12-28T00:00:00.000Z'};
 const ideas=[older,newer,newest];
 const journal=cover.summarizeMusicDiscoveryJournal(ideas);
 assert.deepEqual(plain({total:journal.total,requestedCount:journal.requestedCount,likedCount:journal.likedCount,skippedCount:journal.skippedCount}),
  {total:3,requestedCount:1,likedCount:1,skippedCount:1});
 assert.deepEqual(plain(journal.entries.map(entry=>entry.title)),['Newest Song','Newer Song','Older Song']);
 assert.equal(journal.entries[2].intent,'I wonder about its story.');
 assert.equal(journal.entries[2].requestStatus,'found');
 assert.deepEqual(plain(cover.summarizeMusicDiscoveryJournal(ideas,1).entries.map(entry=>entry.title)),['Newest Song']);
 assert.deepEqual(plain(cover.summarizeMusicDiscoveryJournal(ideas,0).entries),[]);
 assert.equal(ideas[0].title,'Older Song');
});
test('Songbook displays the discovery journal from existing saved cover ideas',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/summarizeMusicDiscoveryJournal\(state\.coverIdeas\)/);
 assert.match(ui,/Mana's discovery journal/);
 assert.match(ui,/entry\.reason/);
 assert.match(ui,/entry\.intent/);
});


test('Music journal search finds older discoveries by title, theme, reason, or curiosity',()=>{
 const cover=load();
 const ideas=[
  {...idea('https://example.org/a'),id:'cover-a',title:'Newest Pop Song',query:'summer pop',createdAt:'2026-12-28T00:00:00.000Z'},
  {...idea('https://example.org/b'),id:'cover-b',title:'Old Anime Opening',query:'classic anime',createdAt:'2026-10-01T00:00:00.000Z',reason:'I want to explore its story.',intent:'I wonder how this opening connects to the series.'},
  {...idea('https://example.org/c'),id:'cover-c',title:'Quiet Piano',query:'calm mood',createdAt:'2026-11-01T00:00:00.000Z'},
 ];
 const title=cover.summarizeMusicDiscoveryJournal(ideas,20,'anime');
 assert.deepEqual(plain(title.entries.map(entry=>entry.title)),['Old Anime Opening']);
 assert.equal(cover.summarizeMusicDiscoveryJournal(ideas,20,'story').entries[0].title,'Old Anime Opening');
 assert.equal(cover.summarizeMusicDiscoveryJournal(ideas,20,'series').entries[0].title,'Old Anime Opening');
 assert.equal(cover.summarizeMusicDiscoveryJournal(ideas,20,'summer').entries[0].title,'Newest Pop Song');
 assert.equal(cover.summarizeMusicDiscoveryJournal(ideas,20,'not found').entries.length,0);
 assert.equal(cover.summarizeMusicDiscoveryJournal(ideas,5,'').entries.length,3);
});
test('Songbook journal search is wired to the saved discovery list',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/journalSearch/);
 assert.match(ui,/type="search"/);
 assert.match(ui,/summarizeMusicDiscoveryJournal\(state\.coverIdeas, journalSearch\.trim\(\)\?20:5, journalSearch\)/);
 assert.match(ui,/No saved discoveries match that search/);
});


test('Personal journal notes are trimmed, bounded, persisted, editable, and searchable',()=>{
 const cover=load();const original=idea();const state={coverIdeas:[original]};
 const saved=cover.recordCoverJournalNote(state,'cover-example','  I want to revisit this song later.  ');
 assert.equal(saved.coverIdeas[0].journalNote,'I want to revisit this song later.');
 assert.equal(state.coverIdeas[0].journalNote,undefined);
 assert.equal(cover.normalizeCoverIdea(saved.coverIdeas[0]).journalNote,'I want to revisit this song later.');
 assert.equal(cover.summarizeMusicDiscoveryJournal(saved.coverIdeas,20,'revisit').entries[0].journalNote,'I want to revisit this song later.');
 const cleared=cover.recordCoverJournalNote(saved,'cover-example','   ');
 assert.equal(cleared.coverIdeas[0].journalNote,undefined);
 assert.throws(()=>cover.recordCoverJournalNote(state,'missing','note'),/removed/);
 assert.throws(()=>cover.recordCoverJournalNote(state,'cover-example','x'.repeat(2001)),/500 characters/);
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/recordCoverJournalNote\(songbookRef\.current,id,note\)/);
 assert.match(ui,/Personal follow-up note/);
 assert.match(ui,/onCoverJournalNote\(entry\.id,event\.target\.value\)/);
});


test('Mana music memories use only explicit saved notes, likes, and curiosities',()=>{
 const cover=load();
 const ideas=[
  {...idea('https://example.org/a'),id:'cover-a',title:'Newest Note',createdAt:'2026-12-28T00:00:00.000Z',journalNote:'I want to remember this discovery.'},
  {...idea('https://example.org/b'),id:'cover-b',title:'Liked Song',createdAt:'2026-12-20T00:00:00.000Z',feedback:'liked'},
  {...idea('https://example.org/c'),id:'cover-c',title:'Curious Song',createdAt:'2026-12-10T00:00:00.000Z',intent:'I wonder what story this opening hints at.'},
  {...idea('https://example.org/d'),id:'cover-d',title:'Skipped Song',createdAt:'2026-12-01T00:00:00.000Z',feedback:'skipped'},
  {...idea('https://example.org/e'),id:'cover-e',title:'No Extra Memory',createdAt:'2026-11-01T00:00:00.000Z'},
 ];
 const memories=cover.summarizeMusicMemories(ideas);
 assert.deepEqual(plain({
  discoveryCount:memories.discoveryCount,likedCount:memories.likedCount,skippedCount:memories.skippedCount,
  personalNoteCount:memories.personalNoteCount,curiosityCount:memories.curiosityCount,
 }),{discoveryCount:5,likedCount:1,skippedCount:1,personalNoteCount:1,curiosityCount:1});
 assert.deepEqual(plain(memories.highlights.map(item=>({title:item.title,kind:item.kind,detail:item.detail}))),[
  {title:'Newest Note',kind:'personal-note',detail:'I want to remember this discovery.'},
  {title:'Liked Song',kind:'liked',detail:'You marked this discovery as liked.'},
  {title:'Curious Song',kind:'curiosity',detail:'I wonder what story this opening hints at.'},
 ]);
 assert.deepEqual(plain(cover.summarizeMusicMemories(ideas,1).highlights.map(item=>item.title)),['Newest Note']);
 assert.deepEqual(plain(cover.summarizeMusicMemories(ideas,0).highlights),[]);
});
test('Songbook displays read-only music memories from saved cover ideas',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/summarizeMusicMemories\(state\.coverIdeas\)/);
 assert.match(ui,/Mana's music memories/);
 assert.match(ui,/memory\.kind==='personal-note'/);
 assert.match(ui,/memory\.detail/);
});


test('Friday automatic downloads persist audio before optional evidence screening',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const start=app.indexOf("const ratingQueries=[");
 const download=app.lastIndexOf("'public_music_import'",start);
 const persist=app.indexOf('setSongbookState(idea)',download);
 const rating=app.indexOf('const ratingBatches=',persist);
 const review=app.indexOf('const screening=await reviewMusicEvidence',rating);
 const screeningPersist=app.indexOf('recordCoverScreening(songbookRef.current,ideaId,screening.report)',review);
 const gate=app.indexOf("if(screening.decision!=='allow')",screeningPersist);
 assert.ok(download>=0&&persist>download&&rating>persist&&review>rating&&screeningPersist>review&&gate>screeningPersist,
  'public audio must be saved before evidence lookup; screening remains required before singing');
 assert.match(app,/Evidence lookup is a singing-clearance gate, not a download gate/);
 const subjectDeclaration=app.indexOf('const subject=animeIdea',download);
 const subjectUse=app.indexOf("for '+subject",subjectDeclaration);
 assert.ok(subjectDeclaration>download&&subjectUse>subjectDeclaration,'selected song subject must be defined before status and import use');
 assert.match(app,/Downloaded audio was retained, but content screening returned/);
 assert.match(app,/evaluateMusicScreening\(idea\.screeningReport\)\.decision==='allow'/);
});

test('Manual music search acknowledges the click beside the search controls',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/Search request sent for/);
 assert.match(ui,/Song request sent for/);
 assert.match(ui,/role="status" aria-live="polite">{status||coverSourceError}/);
 assert.match(ui,/onDiscoverCover(request,true)/);
});

test('Manual weekly web cover persists exact blocker and failure messages',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const start=app.indexOf('async function runCover(');
 const end=app.indexOf('// Local songs on Tuesday',start);
 const body=app.slice(start,end);
 assert.match(body,/const manualBlock=/);
 assert.match(body,/Starting public music search/);
 assert.match(body,/recordCoverOutcome\(book\.weeklyCovers,manualBlock\)/);
 assert.match(body,/recordCoverOutcome\(book\.weeklyCovers,msg\)/);
 assert.match(body,/Public music cover unavailable:/);
});

test('Weekly public music search remains clickable without a configured singing voice and immediately persists status',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 const app=fs.readFileSync('src/App.tsx','utf8');
 assert.match(ui,/disabled=\{busy\} onClick=\{onPublicMusicCover\}/);
 assert.doesNotMatch(ui,/disabled=\{busy\|\|!!voiceUnavailableReason\} onClick=\{onPublicMusicCover\}/);
 const start=app.indexOf('async function runCover(');
 const end=app.indexOf('// Local songs on Tuesday',start);
 const body=app.slice(start,end);
 assert.match(body,/Starting public music search/);
 assert.match(body,/recordCoverOutcome\(book\.weeklyCovers,message\)/);
});

test('Rating evidence selection falls back to public advisory metadata candidates',async()=>{
 const cover=load(async options=>options.onToken('{"index":0,"reason":"No obvious result."}'));
 const sources=[
  {url:'https://example.org/song',title:'Song page',snippets:['A music page']},
  {url:'https://example.org/album',title:'Album parental advisory information',snippets:['Explicit content advisory for this album']},
 ];
 const picked=await cover.pickMusicEvidencePage({
  sources,songTitle:'Example Song',kind:'rating',port:8080,signal:new AbortController().signal,
 });
 assert.equal(picked.url,'https://example.org/album');
});

test('Rating evidence selection keeps merged results from all targeted searches',()=>{
 const cover=load();
 const sources=Array.from({length:12},(_,i)=>({url:'https://example.org/r'+i,title:'Ordinary music result '+i,snippets:['Music result']}));
 sources[10]={url:'https://example.org/advisory',title:'Album parental advisory',snippets:['Explicit content advisory']};
 assert.equal(cover.verifiedCoverSources(sources).length,5);
 assert.equal(cover.verifiedCoverSources(sources,15).length,12);
});

test('Lyrics evidence selection falls back to a relevant public lyrics candidate',async()=>{
 const cover=load(async options=>options.onToken('{"index":0,"reason":"No confident model pick."}'));
 const sources=[
  {url:'https://example.org/other',title:'Artist biography',snippets:['About the artist']},
  {url:'https://example.org/lyrics',title:'Example Song lyrics',snippets:['Full song lyrics and translation']},
 ];
 const picked=await cover.pickMusicEvidencePage({
  sources,songTitle:'Example Song',kind:'lyrics',port:8080,signal:new AbortController().signal,
 });
 assert.equal(picked.url,'https://example.org/lyrics');
});

test('Weekly public music discovery checks five preferred catalogs before broad fallback',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const start=app.indexOf('async function runCover(');
 const end=app.indexOf('// Local songs on Tuesday',start);
 const body=app.slice(start,end);
 assert.match(body,/const prioritySites=\[/);
 for(const site of ['Free Music Archive','Pixabay Music','Internet Archive Audio','Bandcamp','SoundClick']){
  assert.ok(body.includes("name:'"+site+"'"),'missing preferred source '+site);
 }
 assert.match(body,/for\(const site of prioritySites\)await runMusicQuery/);
 assert.ok(body.indexOf('for(const site of prioritySites)')<body.indexOf('for(const \[index,query\] of specialtyQueries'));
 assert.ok(body.indexOf('for(const \[index,query\] of specialtyQueries')<body.indexOf('for(const \[index,query\] of animeQueries'));
 assert.match(body,/queryDiagnostics/);
 assert.match(body,/No new usable public music pages were found/);
 assert.doesNotMatch(body,/site:freemusicarchive/);
 assert.doesNotMatch(body,/site:pixabay/);
});

test('Weekly music discovery uses the dedicated expanded SearXNG command',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const rust=fs.readFileSync('src-tauri/src/web_search.rs','utf8');
 const lib=fs.readFileSync('src-tauri/src/lib.rs','utf8');
 assert.match(app,/search_public_music/);
 assert.match(rust,/fn parse_music_sources/);
 assert.match(rust,/\.take\(20\)/);
 assert.match(rust,/snippet\.is_empty\(\) \{ vec!\[\] \}/);
 assert.match(lib,/web_search::search_public_music/);
});

test('Dedicated public music search is not restricted to general SearXNG category',()=>{
 const rust=fs.readFileSync('src-tauri/src/web_search.rs','utf8');
 assert.match(rust,/else if !music \{\s*args\.extend\(\["--data-urlencode"\.into\(\), "categories=general"\.into\(\)\]\);/);
});
test('Evidence search errors report received and retained result counts',()=>{
 const cover=load();
 assert.throws(()=>cover.pickMusicEvidencePage({
  sources:[{url:'http://insecure.example/song',title:'Song lyrics',snippets:[]}],
  songTitle:'Song',kind:'lyrics',port:8080,signal:new AbortController().signal,
 }),/Search returned 1 results; 0 had a usable HTTPS URL and title/);
});

test('Public music importer supports bounded ZIP archives and documents extracted audio',()=>{
 const rust=fs.readFileSync('src-tauri/src/public_music.rs','utf8');
 const cargo=fs.readFileSync('src-tauri/Cargo.toml','utf8');
 assert.match(cargo,/zip = \{ version = "2\.2"/);
 assert.match(rust,/fn import_audio_zip/);
 assert.match(rust,/const MAX_ENTRIES: usize = 40/);
 assert.match(rust,/const MAX_TOTAL_AUDIO: usize = 128_000_000/);
 assert.match(rust,/entry\.enclosed_name\(\)/);
 assert.match(rust,/entry\.name\(\)\.rsplit\('\/'\)\.next\(\)\.unwrap_or\("Song"\)\.trim\(\)\.to_string\(\)/);
 assert.match(rust,/archiveAdditionalSongs/);
 assert.match(rust,/zip_signature\(&page\)/);
 assert.match(rust,/zip_signature\(&bytes\)/);
});

test('Weekly anime preference asks Mana for a real OP or ED search lead and searches its anime title',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const selector=fs.readFileSync('src/core/coverSelection.ts','utf8');
 const start=app.indexOf('async function runCover(');
 const end=app.indexOf('// Local songs on Tuesday',start);
 const body=app.slice(start,end);
 assert.match(selector,/suggestAnimeSongSearch/);
 assert.match(selector,/real, well-known anime series and one real opening or ending vocal song/);
 assert.match(body,/animeIdea\.song/);
 assert.match(body,/animeIdea\.anime/);
 assert.match(body,/opening ending vocal song MP3 public download/);
 assert.match(body,/allowArchive:false/);
 assert.match(body,/recentSongs:recentSongNames/);
 assert.match(body,/The exact-song searches returned no usable pages/);
 assert.match(body,/free music download MP3 public vocal songs/);
 assert.match(body,/after broad fallback searches/);
 assert.match(body,/No repeat was downloaded/);
 assert.match(body,/downloadedPath/);
});

test('Public ZIP importer extracts supported audio entries into the download library',()=>{
 const rust=fs.readFileSync('src-tauri/src/public_music.rs','utf8');
 assert.match(rust,/fn import_audio_zip/);
 assert.match(rust,/const MAX_ENTRIES: usize = 40/);
 assert.match(rust,/audio_signature\(&audio\)/);
 assert.match(rust,/import_bytes\(audio, &song_title/);
 assert.match(rust,/archiveAdditionalSongs/);
 assert.match(rust,/public.*downloaded-songs/);
});


test('native importer scans a bounded prefix of large catalog pages instead of rejecting them',()=>{
 const native=fs.readFileSync('src-tauri/src/public_music.rs','utf8');
 assert.match(native,/const PAGE_LIMIT: usize = 8_000_000/);
 assert.match(native,/String::from_utf8_lossy\(&page\[\.\.page\.len\(\)\.min\(PAGE_LIMIT\)\]\)/);
 assert.doesNotMatch(native,/The music source page is too large to inspect safely/);
});


test('public music fetch follows HTTPS-only CDN redirects',()=>{
 const native=fs.readFileSync('src-tauri/src/public_music.rs','utf8');
 assert.match(native,/"--location", "--max-redirs", "5", "--proto", "=https", "--proto-redir", "=https"/);
});


test('manual discovery never saves a duplicate source when downloads fail',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const start=app.indexOf('async function discoverCoverIdea(');
 const end=app.indexOf('async function ',start+30);
 const body=app.slice(start,end);
 assert.match(body,/normalizeSourceUrl/);
 assert.match(body,/existing\.has\(key\)/);
 assert.match(body,/if\(imported\)\{/);
 assert.match(body,/No duplicate discovery was saved/);
 assert.ok(body.indexOf('if(imported){')<body.indexOf('addCoverIdea(songbookRef.current'), 'only confirmed downloads may add a new discovery');
});


test('manual public music search exposes each discovery and download stage',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(app,/Search completed: SearXNG returned/);
 assert.match(app,/Asking Mana to rank/);
 assert.match(app,/Mana selected:/);
 assert.match(app,/Prepared .* fresh candidate/);
 assert.match(app,/Candidate .* failed:/);
 assert.match(app,/Download validated:/);
 assert.match(ui,/Public music search progress/);
 assert.match(ui,/Search and download steps/);
 assert.match(ui,/aria-live="polite"/);
});


test('successful weekly downloads reuse an existing discovery instead of failing as duplicate',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 assert.match(app,/const existingIdea=songbookRef\.current\.coverIdeas\.find/);
 assert.match(app,/Audio download succeeded\. This source was already in Mana’s discoveries/);
 assert.match(app,/existingIdea\?\.id\?\?'cover-'/);
});


test('public music progress history resets when a new task starts',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 assert.match(ui,/const wasCoverBusy=useRef\(false\)/);
 assert.match(ui,/if\(busy&&!wasCoverBusy\.current\)/);
 assert.match(ui,/setCoverProgress\(\[\]\)/);
 assert.match(ui,/wasCoverBusy\.current=busy/);
});


test('scheduled web cover reports a confirmed archive download as success when later screening fails',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 assert.match(app,/let downloadedArchive:\{name:string;path:string;songs:number\}\|undefined/);
 assert.match(app,/downloadedArchive=\{name:imported\.name\|\|subject,path:imported\.downloadedPath,songs:imported\.archiveSongs\?\?1\}/);
 assert.match(app,/if\(downloadedArchive\)\{/);
 assert.match(app,/Download succeeded: '\+downloadedArchive\.name/);
 assert.match(app,/Not yet cleared for singing\./);
});

test('local weekly cover needs only a selected folder and has no agreement checkbox',()=>{
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 const core=fs.readFileSync('src/core/weeklyCovers.ts','utf8');
 assert.match(ui,/disabled=\{busy\|\|!state\.weeklyCovers\.local\.folder\}/);
 assert.doesNotMatch(ui,/rightsApproved|onApproveLocalCoverFolder|songbook-cover-ack/);
 assert.doesNotMatch(core,/rightsApproved|approveLocalCoverFolder/);
});


test('scheduled discovery rejects irrelevant, instrumental and archive music results',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const rust=fs.readFileSync('src-tauri/src/public_music.rs','utf8');
 assert.match(app,/instrumental\|karaoke\|backing track\|off vocal/);
 assert.match(app,/const related=/);
 assert.match(app,/matched<Math\.min\(2,tokens\.length\)/);
 assert.match(app,/allowArchive:false/);
 assert.match(rust,/let allow_archive = allow_archive\.unwrap_or\(false\)/);
 assert.match(rust,/Archives are skipped to avoid unrelated or instrumental tracks/);
});
