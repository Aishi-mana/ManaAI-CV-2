const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const ts=require('typescript');
const code=ts.transpileModule(require('fs').readFileSync('src/core/openingExplorer.ts','utf8'),
 {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function explorer(replies,inputs){
 const exports={};
 vm.runInNewContext(code,{exports,TextEncoder,require:()=>({streamChat:async args=>{
  inputs.push(JSON.parse(args.messages[1].content));
  args.onToken(JSON.stringify(replies.shift()));
 }})});
 return exports.exploreOpenings;
}
test('Mana chooses from real titles, excludes repeats and dislikes, and passes positive feedback to the local model',async()=>{
 const inputs=[],queries=[];
 const plan=explorer([{shows:['New Series','Avoid','Recent','https://bad']},
  {picks:[{index:1,song:'Invented'},{index:1,song:'Opening'},{index:1,song:'Real Song',why:'I like the rhythm.'}]}],inputs);
 const history=Array.from({length:8},()=>({show:'Recent',song:'Old Song',result:'miss',vote:'more'}));
 history.push({show:'Avoid',song:'Other',vote:'less'});
 const r=await plan(8080,new AbortController().signal,history,async(q,v)=>{
  queries.push(q);
  return v?[{title:'New Series "Real Song" OP1 English cover'},{title:'New Series Opening English remix'}]:[];
 },[]);
 assert.equal(inputs[0].history[0].vote,'more');
 assert.equal(inputs[1].pages.length,1);
 assert.deepEqual(queries,['New Series opening English cover','New Series opening English cover']);
 assert.deepEqual(JSON.parse(JSON.stringify(r.pairs)),[['Real Song','New Series']]);
 assert.equal(r.attempts[0].why,'I like the rhythm.');
});
test('Cancellation prevents further web requests',async()=>{
 const c=new AbortController();
 let count=0;
 await assert.rejects(explorer([{shows:['Series']}],[])(1,c.signal,[],async()=>{count++;c.abort();return []},[]),/abort/i);
 assert.equal(count,1);
});
test('Search retries an empty show, recognizes alternate English metadata and skips repeats',async()=>{
 const queries=[],inputs=[];
 const plan=explorer([{shows:['Earlier']},{shows:['Bright City']},{picks:[{index:1,song:'Star Waltz'}]}],inputs);
 const result=await plan(1,new AbortController().signal,[{show:'Earlier',song:'Old',result:'miss'}],async q=>{
  queries.push(q);
  return q.includes('version')?[{title:'Bright City OP 2 Star Waltz ENG ver.'},{title:'Bright City OP 2 Star Waltz ENG ver. - YouTube'},{title:'Bright City OP 2 ENG cover reaction'}]:[];
 },[]);
 assert.equal(queries.length,3);
 assert.equal(inputs.at(-1).pages.length,1);
 assert.equal(result.pairs[0][0],'Star Waltz');
});
test('Opening metadata search stays bounded during misses',async()=>{
 let count=0;
 const run=explorer([{shows:['North','South','West','East','Sky','Sea']}],[]);
 const r=await run(1,new AbortController().signal,[],async()=>{count++;return []},[]);
 assert.equal(count,12);
 assert.equal(r.attempts.length,5);
 assert.equal(r.pairs.length,0);
});
