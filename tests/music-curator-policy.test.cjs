const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

function load(path){
  const exports={};
  const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  vm.runInNewContext(js,{exports,Object,Array,Number,String,Math,Error},{filename:path});
  return exports;
}
const policy=load('src/core/musicCuratorPolicy.ts');

test('Mana strongly prefers anime music while retaining other suitable music',()=>{
  const prefs=policy.DEFAULT_MUSIC_CURATOR_PREFERENCES;
  assert.equal(prefs.animePriority,8);
  assert.equal(prefs.allowNonAnime,true);
  assert.ok(prefs.animePriority>prefs.trendingPriority);
});

test('preference normalization preserves valid overrides and rejects invalid values',()=>{
  const prefs=policy.normalizeMusicCuratorPreferences({
    animePriority:10,trendingPriority:3,moodFitPriority:99,noveltyPriority:-1,
    repeatPenalty:4,allowNonAnime:false,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(prefs)),{
    animePriority:10,trendingPriority:3,moodFitPriority:6,noveltyPriority:4,
    repeatPenalty:4,allowNonAnime:false,
  });
  assert.equal(policy.normalizeMusicCuratorPreferences(null).allowNonAnime,true);
});

test('general and teen-rated songs pass only after a complete clean review',()=>{
  for(const rating of ['general','teen']){
    assert.equal(policy.assessMusicContent({
      rating,reviewComplete:true,explicitSexualContent:false,hateContent:false,extremeViolence:false,
    }),'allow');
  }
});

test('adult-rated and explicitly unsuitable songs are blocked',()=>{
  assert.equal(policy.assessMusicContent({
    rating:'adult',reviewComplete:true,explicitSexualContent:false,hateContent:false,extremeViolence:false,
  }),'block');
  for(const flag of ['explicitSexualContent','hateContent','extremeViolence']){
    assert.equal(policy.assessMusicContent({
      rating:'teen',reviewComplete:true,explicitSexualContent:false,hateContent:false,extremeViolence:false,
      [flag]:true,
    }),'block');
  }
});

test('unknown ratings, incomplete reviews, and malformed assessments require review',()=>{
  assert.equal(policy.assessMusicContent({
    rating:'unknown',reviewComplete:true,explicitSexualContent:false,hateContent:false,extremeViolence:false,
  }),'review');
  assert.equal(policy.assessMusicContent({
    rating:'teen',reviewComplete:false,explicitSexualContent:false,hateContent:false,extremeViolence:false,
  }),'review');
  assert.equal(policy.assessMusicContent({
    rating:'teen',reviewComplete:true,explicitSexualContent:false,hateContent:false,
  }),'review');
  assert.equal(policy.assessMusicContent(null),'review');
});
