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
  const sandbox={exports,require:(name)=>dependencies[name]??{},Object,Array,Number,String,Math,Error,Date,URL};
  vm.runInNewContext(js,sandbox,{filename:path});
  return exports;
}
const policy=load('src/core/musicCuratorPolicy.ts');
const screening=load('src/core/musicScreening.ts',{'./musicCuratorPolicy':policy});
const clean={
  rating:'teen',
  ratingSourceUrl:'https://ratings.example.org/song',
  lyricsSourceUrl:'https://lyrics.example.org/song',
  lyricsReviewed:true,
  reviewComplete:true,
  explicitSexualContent:false,
  hateContent:false,
  extremeViolence:false,
  checkedAt:'2026-12-29T05:00:00.000Z',
};

test('complete sourced clean lyric and rating review may pass',()=>{
  assert.equal(screening.evaluateMusicScreening(clean).decision,'allow');
});

test('adult rating and disallowed content are blocked even if other evidence is incomplete',()=>{
  assert.equal(screening.evaluateMusicScreening({...clean,rating:'adult',lyricsReviewed:false}).decision,'block');
  for(const flag of ['explicitSexualContent','hateContent','extremeViolence']){
    assert.equal(screening.evaluateMusicScreening({...clean,[flag]:true}).decision,'block');
  }
});

test('missing lyrics, rating source, or incomplete review requires review',()=>{
  assert.equal(screening.evaluateMusicScreening({...clean,lyricsReviewed:false}).decision,'review');
  assert.equal(screening.evaluateMusicScreening({...clean,ratingSourceUrl:''}).decision,'review');
  assert.equal(screening.evaluateMusicScreening({...clean,reviewComplete:false}).decision,'review');
  assert.equal(screening.evaluateMusicScreening(null).decision,'review');
});

test('non-HTTPS, credentialed, or malformed source evidence is rejected',()=>{
  for(const url of ['http://lyrics.example.org/song','https://user:pass@lyrics.example.org/song','not-a-url']){
    assert.equal(screening.evaluateMusicScreening({...clean,lyricsSourceUrl:url}).decision,'review');
  }
});

test('unknown rating cannot pass even with otherwise complete evidence',()=>{
  assert.equal(screening.evaluateMusicScreening({...clean,rating:'unknown'}).decision,'review');
});
