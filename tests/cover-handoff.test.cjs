const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

test('listening feedback is scoped to saved scores and reversible',()=>{
 const item={kind:'original',status:'ready',vocal:'C:/exports/singing/original-123/Mana-score.wav',
  listening:[{at:1.25,issue:'metallic',private:'ignored'},{at:-1,issue:'robotic'}]};
 assert.deepEqual(JSON.parse(JSON.stringify(music.artisticFeedback([item]).listening)),{'original-123':[{at:1.25,issue:'metallic'}]});
 const project={...item,id:'studio-123',title:'Example',createdAt:'2026-12-01',mix:item.vocal};
 const reloaded=music.validateStudio(JSON.parse(JSON.stringify(music.validateStudio({projects:[project]}))));
 assert.deepEqual(JSON.parse(JSON.stringify(reloaded.projects[0].listening)),[{at:1.25,issue:'metallic'}]);
 assert.equal(music.artisticFeedback([{...item,listening:[]}]).listening,undefined);
});

test('songwriting feedback sends only job IDs, vote directions and musical categories',()=>{
 const saved={kind:'original',status:'ready',title:'Private title',artisticVote:'more',
  mix:'C:\\AI\\ManaAI-CV-2\\exports\\singing\\original-123\\Mana-score.wav'};
 const cover={kind:'cover',status:'ready',settings:{genre:'jazz'},singingTake:{preset:'gentle'},
  passages:[{vote:'less'}]};
 const feedback=music.artisticFeedback([saved,cover,{...saved,status:'error',artisticVote:'less'}]);
 assert.deepEqual(JSON.parse(JSON.stringify(feedback)),{
  songs:{'original-123':'more'},covers:[{style:'jazz',preset:'gentle',vote:'less'}]});
 assert.equal(Object.keys(music.artisticFeedback([{...saved,artisticVote:undefined}]).songs).length,0);
});

function load(path,mocks={}){
 const exports={};
 const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
 }).outputText;
 vm.runInNewContext(js,{exports,JSON,Date,Math,Map,Set,Number,String,Object,Array,Error,URL,
  require:name=>{if(name in mocks)return mocks[name];throw Error('Unmocked '+name);}},
  {filename:path});
 return exports;
}
const music=load('src/core/musicStudio.ts',{
 './musicGenres':{checkedBandSource:()=>undefined,checkedGenreLead:()=>undefined,isBandStyle:()=>false},
 './voiceProfiles':{TRAINED_MANA_MODEL:'model.pth'},
 './lyrics':{validateLyrics:()=>[]},
 './originalSong':{validateOriginalBrief:()=>undefined},
 './coverBuilder':{validateBuilderTracks:()=>[]},
});
const discovery=load('src/core/coverDiscovery.ts',{'./llm':{streamChat:async()=>{}},'./musicStudio':music,
 './animeCoverPreference':{rankCoverCandidates:items=>items,coverPreferenceInstruction:()=>'',coverPreferenceSearchTheme:theme=>theme}});
const cover=load('src/core/coverHandoff.ts',{
 './musicStudio':music,'./coverDiscovery':discovery,
});
const idea={
 id:'cover-good',createdAt:'2026-11-25T00:00:00.000Z',
 query:'traditional piano',title:'Archive of songs',url:'https://example.org/songs',
 excerpt:'Sheet music overview',reason:'I like this melody.',
};
const imported={path:'C:/AI/ManaAI-CV-2/exports/singing/import-101/track.wav',seconds:84,name:'Old song'};
const input=(patch={})=>({
 idea,rightsBasis:'licensed',acknowledged:true,imported,
 token:'coverjob-12345',now:new Date('2026-11-25T00:00:00.000Z'),...patch,
});
const plain=x=>JSON.parse(JSON.stringify(x));

test('Cover handoff requires explicit rights basis and independent acknowledgment',()=>{
 for(const rights of ['','unknown',null]){
  assert.throws(()=>cover.prepareCoverHandoff(input({rightsBasis:rights})),/Review rights/);
 }
 assert.throws(()=>cover.prepareCoverHandoff(input({acknowledged:false})),/Review rights/);
 assert.throws(()=>cover.prepareCoverHandoff(input({idea:{...idea,url:'http://localhost/file'}})),/saved cover inspiration/);
 for(const basis of ['owned','licensed','public-domain']){
  const result=cover.prepareCoverHandoff(input({rightsBasis:basis}));
  assert.equal(result.attribution.rightsBasis,basis);
  assert.equal(result.attribution.sourceUrl,idea.url);
  assert.equal(result.localAudio,imported.path);
  assert.equal(result.title,'Old song · Mana cover');
 }
});
test('Only a validated native imported local WAV can be handed to Studio',()=>{
 for(const path of ['C:/private/song.mp3','https://example.org/audio.wav',
  'C:/AI/ManaAI-CV-2/exports/singing/../../secret.wav','C:/other/file.wav']){
  assert.throws(()=>cover.prepareCoverHandoff(input({imported:{...imported,path}})),/not imported/);
 }
 for(const seconds of [0,3601,NaN]){
  assert.throws(()=>cover.prepareCoverHandoff(input({imported:{...imported,seconds}})),/not imported/);
 }
 assert.throws(()=>cover.prepareCoverHandoff(input({token:'../bad'})),/Invalid cover handoff/);
});
test('Studio reload keeps rated tone profiles and drops invalid features',()=>{
 const part={start:0,end:3,mood:'calm',gesture:'hold',vote:'more',tone:[-14,-23,6]};
 const project={id:'studio-1234',kind:'cover',title:'Example',createdAt:'2026-11-25T00:00:00.000Z',
  status:'ready',source:imported.path,vocal:'C:/AI/ManaAI-CV-2/exports/singing/cover-1/vocal.wav',
  mix:'C:/AI/ManaAI-CV-2/exports/singing/cover-1/mix.wav',seconds:84,settings:{wholeSong:true},
  passages:[part,{...part,start:3,end:6,tone:[0,NaN,1]}]};
 const state=music.validateStudio({projects:[project]});
 const saved=music.validateStudio(plain(state)).projects[0].passages;
 assert.deepEqual(plain(saved[0]),part);
 assert.equal(saved[1].tone,undefined);
 assert.equal(saved[1].vote,'more');
});
test('Saved covers preserve vetted provenance without claiming verification',()=>{
 const handoff=plain(cover.prepareCoverHandoff(input()));
 const project={
  id:'studio-1234',kind:'cover',title:handoff.title,createdAt:'2026-11-25T00:00:00.000Z',
  status:'ready',source:handoff.localAudio,
  vocal:'C:/AI/ManaAI-CV-2/exports/singing/cover-1/vocal.wav',
  mix:'C:/AI/ManaAI-CV-2/exports/singing/cover-1/mix.wav',
  instrumental:'',seconds:84,artwork:'',error:'',
  settings:{wholeSong:true,start:0,seconds:1,separate:true,backingGain:1,reference:'model.pth'},
  coverAttribution:handoff.attribution,
 };
 const valid=music.validateStudio({projects:[project]});
 assert.deepEqual(plain(valid.projects[0].coverAttribution),handoff.attribution);
 assert.equal(valid.projects[0].source,imported.path);
 for(const bad of ['https://localhost/source','javascript:alert(1)','https://example.org/#fragment']){
  const rejected=music.validateStudio({projects:[{...project,coverAttribution:{...handoff.attribution,sourceUrl:bad}}]});
  assert.equal(rejected.projects[0].coverAttribution,undefined);
 }
});
test('Phase 2B never fetches or auto-starts cover from web excerpts',()=>{
 const app=fs.readFileSync('src/App.tsx','utf8');
 const ui=fs.readFileSync('src/components/SongbookWorkspace.tsx','utf8');
 const studio=fs.readFileSync('src/components/SingingDrawer.tsx','utf8');
 const step=app.slice(app.indexOf('async function prepareReviewedCover('),app.indexOf('async function discoverCoverIdea('));
 assert.match(step,/await open\(\{multiple:false/);
 assert.match(step,/invoke<\{path:string;seconds:number;name:string\}>\('singing_import_track',\{source\}\)/);
 assert.match(step,/prepareCoverHandoff/);
 assert.doesNotMatch(step,/invoke\('singing_start'|invoke\('original_song_start'|fetch\(/);
 assert.match(ui,/I have reviewed this source/);
 assert.match(ui,/Make cover now/);
 assert.match(ui,/Queue audio for Friday/);
 assert.match(studio,/setSingingProfile\(loadCustomVoice\(\)\.singingVoiceProfile\)/);
 assert.match(studio,/const targetProfile=singingProfile;/);
 assert.doesNotMatch(studio,/setSingingProfile\('mana-trained-v1'\)/);
 assert.match(studio,/setCoverDraft\(\{project:.*?status:'ready'/s);
 assert.match(studio,/saved:false/);
});

test('Archive adaptation retains artist, license and source through validation',()=>{
 const credit={ideaId:'cover-jamendo-125536',sourceTitle:'Josh Woodward - Memory Replaced (Single)',
 sourceUrl:'https://archive.org/details/jamendo-125536',licenseUrl:'https://creativecommons.org/licenses/by/3.0/',
 reviewedAt:'2026-12-20T04:00:00Z',rightsBasis:'licensed'};
 assert.deepEqual(plain(music.validateCoverAttribution(credit)),credit);
 for(const change of [{sourceUrl:'https://example.org/test'},{rightsBasis:'owned'},{licenseUrl:'https://example.org'}])
  assert.equal(music.validateCoverAttribution({...credit,...change}).licenseUrl,undefined);
});

test('Scarborough Fair keeps its specific share-alike license on reload',()=>{
 const credit={ideaId:'cover-commons-scarborough-fair',sourceTitle:'Scarborough Fair · Makemi',
 sourceUrl:'https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',
 reviewedAt:'2026-12-20T04:00:00Z',rightsBasis:'licensed'};
 assert.deepEqual(plain(music.validateCoverAttribution(credit)),credit);
 assert.equal(music.validateCoverAttribution({...credit,sourceUrl:'https://example.org/'}).licenseUrl,undefined);
});

test('Opening credits survive Studio reload and reject unrelated license labels',()=>{
 const credit={ideaId:'cover-op0-'+'a'.repeat(64),sourceTitle:'The Day · My Hero Academia · English cover by Test',
 sourceUrl:'https://archive.org/details/example',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
 reviewedAt:'2026-12-20T04:00:00Z',rightsBasis:'licensed'};
 assert.deepEqual(plain(music.validateCoverAttribution(credit)),credit);
 assert.equal(music.validateCoverAttribution({...credit,sourceUrl:'https://example.com/'}).licenseUrl,undefined);
});
