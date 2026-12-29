const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

function load(path,dependencies={}){
 const exports={};
 const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
 }).outputText;
 vm.runInNewContext(js,{exports,require:key=>{
  if(key in dependencies)return dependencies[key];
  throw Error('Unexpected dependency '+key);
 },JSON,Date,Intl,Number,String,Math,Map,Set,Object,Array,Error},{filename:path});
 return exports;
}
const policy=load('src/core/musicCuratorPolicy.ts');
const anime=load('src/core/animeCoverPreference.ts');
const curator=load('src/core/musicCurator.ts',{
 './animeCoverPreference':anime,'./musicCuratorPolicy':policy,
});
const selection=load('src/core/coverSelection.ts',{
 './animeCoverPreference':anime,'./musicCurator':curator,
 './llm':{streamChat:async()=>{}},
});
const plain=value=>JSON.parse(JSON.stringify(value));
const now='2026-12-29T12:00:00.000Z';

test('Local song ranking uses anime preference while keeping non-anime tracks eligible',()=>{
 const tracks=[
  {path:'C:/Music/pop.mp3',name:'Current Pop Hit.mp3'},
  {path:'C:/Music/anime.mp3',name:'Anime Opening Theme.wav'},
 ];
 const ranked=selection.eligibleCoverTracks(tracks,[],'any');
 assert.equal(ranked[0].path,tracks[1].path);
 assert.equal(ranked.length,2);
});

test('Mana mood can favor explicit title descriptors without guessing audio content',()=>{
 const tracks=[
  {path:'C:/Music/dance.mp3',name:'Fast Dance Pop.mp3'},
  {path:'C:/Music/soft.mp3',name:'Soft Piano Ballad.mp3'},
 ];
 const ranked=selection.eligibleCoverTracks(tracks,[],'any',{mood:'gentle'});
 assert.equal(ranked[0].path,tracks[1].path);
 assert.deepEqual(plain(curator.musicMoodTagsFor('gentle','Soft Piano Ballad')),['gentle']);
 assert.deepEqual(plain(curator.musicMoodTagsFor('gentle','Unknown Song')),[]);
});

test('Listening history penalizes a recently selected title',()=>{
 const tracks=[
  {path:'C:/Music/soft.mp3',name:'Soft Piano Ballad.mp3'},
  {path:'C:/Music/dance.mp3',name:'Fast Dance Pop.mp3'},
 ];
 const history=[{title:'Soft Piano Ballad.mp3',at:now}];
 const ranked=selection.eligibleCoverTracks(tracks,[],'any',{mood:'gentle',history});
 assert.equal(ranked[0].path,tracks[1].path);
});

test('Web candidate selection receives mood/history ranking before Mana chooses',async()=>{
 let prompt='';
 const web=load('src/core/coverSelection.ts',{
  './animeCoverPreference':anime,'./musicCurator':curator,
  './llm':{streamChat:async options=>{
   prompt=options.messages[1].content;
   options.onToken('{"index":1}');
  }},
 });
 const ideas=[
  {id:'soft',title:'Soft Piano Ballad',reason:'A quiet song'},
  {id:'dance',title:'Fast Dance Pop',reason:'An energetic song'},
 ];
 const id=await web.chooseReadyWebCover({
  ideas,name:'Mana',port:8080,signal:new AbortController().signal,
  mood:'gentle',history:[],
 });
 assert.equal(id,'soft');
 assert.match(prompt,/Soft Piano Ballad/);
 const repeated=await web.chooseReadyWebCover({
  ideas,name:'Mana',port:8080,signal:new AbortController().signal,
  mood:'gentle',history:[{title:'Soft Piano Ballad',at:now}],
 });
 assert.equal(repeated,'dance');
});

test('Invalid and duplicate candidates are still safely filtered by the ranking layer',()=>{
 const tracks=[
  {path:'C:/Music/one.mp3',name:'One Song.mp3'},
  {path:'C:/Music/one.mp3',name:'Duplicate Path.mp3'},
  {path:'C:/Music/bad.exe',name:'Unsupported.exe'},
  null,
 ];
 assert.deepEqual(plain(selection.eligibleCoverTracks(tracks,[]).map(track=>track.name)),['One Song.mp3']);
});
