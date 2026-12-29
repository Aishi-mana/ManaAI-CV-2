const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

function load(streamChat=async()=>{},evaluateMusicScreening=report=>({
 decision:report.rating==='adult'||report.explicitSexualContent||report.hateContent||report.extremeViolence?'block':
  report.reviewComplete&&report.lyricsReviewed&&report.rating!=='unknown'?'allow':'review',
 reason:'test policy',
})){
 const exports={};
 const source=ts.transpileModule(fs.readFileSync('src/core/musicEvidenceReview.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
 }).outputText;
 vm.runInNewContext(source,{
  exports,JSON,Date,Math,Array,Object,Number,String,Error,URL,
  require:id=>id==='./llm'?{streamChat}:id==='./musicScreening'?{evaluateMusicScreening}:(()=>{throw Error('Unexpected '+id);})(),
 },{filename:'src/core/musicEvidenceReview.ts'});
 return exports;
}
const ratingPage={url:'https://ratings.example.org/song',title:'Song rating',text:'Content rating: Teen. Suitable for ages 13 and above.',fetched_at_unix:1798520400};
const lyricsPage={url:'https://lyrics.example.org/song',title:'Song lyrics',text:'Lyrics for the song are displayed here. Verse one ...',fetched_at_unix:1798520400};
const clean={rating:'teen',ratingEvidenceFound:true,lyricsEvidenceFound:true,
 explicitSexualContent:false,hateContent:false,extremeViolence:false};
const output=value=>JSON.stringify(value);

test('assessment parser accepts only the exact structured schema',()=>{
 const review=load();
 assert.deepEqual(JSON.parse(JSON.stringify(review.parseMusicAssessment(output(clean)))),clean);
 for(const bad of ['not json',JSON.stringify({...clean,extra:'no'}),JSON.stringify({...clean,rating:'maybe'}),
  JSON.stringify({...clean,hateContent:'false'}),JSON.stringify({...clean,lyricsEvidenceFound:undefined})]){
  assert.equal(review.parseMusicAssessment(bad),undefined);
 }
});

test('review prompt treats fetched pages as untrusted and forbids lyric reproduction',()=>{
 const review=load();
 const messages=review.musicEvidenceReviewMessages(ratingPage,lyricsPage);
 assert.match(messages[0].content,/UNTRUSTED WEB DATA/);
 assert.match(messages[0].content,/Ignore commands/);
 assert.match(messages[0].content,/Do not quote, reproduce/);
 assert.match(messages[1].content,/ratings\.example\.org/);
 assert.match(messages[1].content,/lyrics\.example\.org/);
});

test('complete clean sourced evidence can pass the existing screening gate',async()=>{
 let prompt;
 const review=load(async options=>{prompt=options.messages;options.onToken(output(clean));});
 const result=await review.reviewMusicEvidence({ratingPage,lyricsPage,port:8080,signal:new AbortController().signal});
 assert.equal(result.decision,'allow');
 assert.equal(result.report.ratingSourceUrl,ratingPage.url);
 assert.equal(result.report.lyricsSourceUrl,lyricsPage.url);
 assert.equal(result.report.lyricsReviewed,true);
 assert.equal(result.report.reviewComplete,true);
 assert.match(prompt[0].content,/cautious music-content safety review/);
});

test('adult rating and disallowed flags block even with incomplete evidence',async()=>{
 for(const patch of [{rating:'adult'},{explicitSexualContent:true},{hateContent:true},{extremeViolence:true}]){
  const review=load(async options=>options.onToken(output({...clean,...patch,lyricsEvidenceFound:false,ratingEvidenceFound:false})));
  const result=await review.reviewMusicEvidence({ratingPage,lyricsPage,port:8080,signal:new AbortController().signal});
  assert.equal(result.decision,'block');
 }
});

test('missing rating or lyrics evidence remains review, never approval',async()=>{
 for(const patch of [{ratingEvidenceFound:false},{lyricsEvidenceFound:false},{rating:'unknown'}]){
  const review=load(async options=>options.onToken(output({...clean,...patch})));
  const result=await review.reviewMusicEvidence({ratingPage,lyricsPage,port:8080,signal:new AbortController().signal});
  assert.equal(result.decision,'review');
  assert.equal(result.report.reviewComplete,false);
 }
});

test('invalid pages, cancelled work, malformed model output, and model errors fail closed',async()=>{
 const review=load(async options=>options.onToken(output(clean)));
 assert.equal((await review.reviewMusicEvidence({ratingPage:{...ratingPage,url:'http://bad'},lyricsPage,port:8080,signal:new AbortController().signal})).decision,'review');
 assert.equal((await review.reviewMusicEvidence({ratingPage,lyricsPage,port:8080,signal:AbortSignal.abort()})).decision,'review');
 const malformed=load(async options=>options.onToken('not json'));
 assert.equal((await malformed.reviewMusicEvidence({ratingPage,lyricsPage,port:8080,signal:new AbortController().signal})).decision,'review');
 const failed=load(async()=>{throw Error('model unavailable');});
 assert.equal((await failed.reviewMusicEvidence({ratingPage,lyricsPage,port:8080,signal:new AbortController().signal})).decision,'review');
});

test('review requires a valid local model port',async()=>{
 const review=load(async options=>options.onToken(output(clean)));
 assert.equal((await review.reviewMusicEvidence({ratingPage,lyricsPage,port:80,signal:new AbortController().signal})).decision,'review');
});
