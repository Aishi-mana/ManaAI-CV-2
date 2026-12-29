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
 './animeCoverPreference':anime,
 './musicCuratorPolicy':policy,
});
const now=new Date('2026-12-29T12:00:00.000Z');
const plain=value=>JSON.parse(JSON.stringify(value));
const song=(id,title,extra={})=>({id,title,...extra});

test('Anime candidates rank strongly while suitable non-anime music remains eligible',()=>{
 const ranked=curator.rankMusicCandidates([
  song('pop','Current Pop Hit',{trendingScore:10}),
  song('anime','Anime Opening - Vocal Theme'),
 ],{now});
 assert.equal(ranked[0].candidate.id,'anime');
 assert.ok(ranked.some(item=>item.candidate.id==='pop'));
});

test('Trend and mood fit influence ranking using normalized preferences',()=>{
 const ranked=curator.rankMusicCandidates([
  song('calm','Quiet Piano',{trendingScore:2,moodTags:['Relaxed']}),
  song('trend','Popular Dance Track',{trendingScore:10,moodTags:['excited']}),
 ],{mood:' relaxed ',now,preferences:{
  animePriority:0,trendingPriority:2,moodFitPriority:8,noveltyPriority:0,
  repeatPenalty:0,allowNonAnime:true,
 }});
 assert.equal(ranked[0].candidate.id,'calm');
 assert.ok(ranked[0].reasons.includes('mood match'));
});

test('Recent repeats are penalized and older listening history decays',()=>{
 const ranked=curator.rankMusicCandidates([
  song('recent','Anime Opening Theme',{lastSelectedAt:'2026-12-28T12:00:00.000Z',selectionCount:4}),
  song('fresh','Anime Ending Theme',{selectionCount:0}),
 ],{now});
 assert.equal(ranked[0].candidate.id,'fresh');
 assert.ok(ranked[1].reasons.includes('recently selected'));
});

test('Non-anime candidates can be disabled without changing default behavior',()=>{
 const candidates=[song('anime','Anime Ending Theme'),song('pop','Pop Ballad'),song('english','English Ballad')];
 assert.equal(curator.rankMusicCandidates(candidates,{now}).length,2);
 assert.deepEqual(plain(curator.rankMusicCandidates(candidates,{
  now,preferences:{...policy.DEFAULT_MUSIC_CURATOR_PREFERENCES,allowNonAnime:false},
 }).map(item=>item.candidate.id)),['anime']);
});

test('Malformed candidates are skipped, duplicate IDs are ignored, and ties stay stable',()=>{
 const ranked=curator.rankMusicCandidates([
  song('same','First Song'),song('same','Duplicate Song'),null,{id:'bad'},song('other','Second Song'),
 ],{now,preferences:{
  animePriority:0,trendingPriority:0,moodFitPriority:0,noveltyPriority:0,
  repeatPenalty:0,allowNonAnime:true,
 }});
 assert.deepEqual(plain(ranked.map(item=>item.candidate.title)),['First Song','Second Song']);
});

test('Invalid ranking dates fail clearly and ranking does not claim content approval',()=>{
 assert.throws(()=>curator.rankMusicCandidates([], {now:new Date('invalid')}),/Invalid music ranking time/);
 const result=curator.rankMusicCandidates([song('one','Anime Opening')],{now})[0];
 assert.equal('contentDecision' in result,false);
 assert.equal('approved' in result,false);
});
