const {test}=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('fs');
const a={};new Function('exports',ts.transpileModule(fs.readFileSync('src/core/characterArt.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(a);
const c={accessory:'pendant shaped like a firefly',face:'silver eyes',form:'woman',hair:'silver ponytail',outfit:'blue jacket',signature:'scar'};
const ok={hands:2,accessory:2,face:2,hair:2,outfit:2,signature:2,finish:2};
const run=(first,second)=>a.reviewCharacter(c,0,async i=>JSON.stringify(i?second:first),async()=>1,new AbortController().signal);
test('Keeps first if an accessory improves at the cost of hands',async()=>{
 assert.equal((await run({...ok,accessory:0},{...ok,hands:1})).image,0);
 assert.equal((await run({...ok,accessory:0},ok)).image,1);
 assert.equal((await run({...ok,hands:0},{})).image,0);
 assert.equal((await run(ok,ok)).image,0);
});
test('Corrections specify anatomy and the personal object',()=>{
 assert.match(a.gameArt(c,{...ok,hands:0,accessory:0}),/firefly-shaped pendant.*natural wrist/);
 assert.ok(a.artQuestion(c).length<=1000);
});
