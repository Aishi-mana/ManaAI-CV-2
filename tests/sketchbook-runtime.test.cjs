const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

// Test the real planner/runtime with the existing local-chat transport mocked.
// No GPU, Tauri, image generator or network call is started by these tests.
function transpile(file,requireModule){
 const exports={};
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
 }).outputText;
 vm.runInNewContext(code,{
  exports,require:requireModule,JSON,Date,Math,Number,String,Set,Error,AbortController,
 },{filename:file});
 return exports;
}
const planner=transpile('src/core/sketchbookIdeas.ts',name=>{
 if(name==='./validation')return transpile('src/core/validation.ts',require);
 throw Error('Unexpected planner import '+name);
});
function runtime(streamChat){
 return transpile('src/core/sketchbookRuntime.ts',name=>{
  if(name==='./llm')return {streamChat};
  if(name==='./sketchbookIdeas')return planner;
  throw Error('Unexpected runtime import '+name);
 });
}
const context={
 name:'Mana',personality:'Curious and creative',mood:'happy',energy:70,curiosity:80,
 interests:['sketching','cats'],recentDrawings:[],
};
const valid={
 title:'Moonlit Garden',concept:'An imaginary little garden floating on a cloud.',
 prompt:'Little moonlit cloud garden with blue flowers, a tiny teapot and pastel stars',
 inspiration:'imagination',relatedMemoryIds:[],
};
const plain=v=>JSON.parse(JSON.stringify(v));
const session=(signal=new AbortController().signal)=>({port:8080,context,signal});

test('Calls the already-running local chat model and prepares an ordinary picture request',async()=>{
 let call;
 const {prepareSketchbookDrawing}=runtime(async opts=>{
  call=opts;
  opts.onToken(JSON.stringify(valid));
 });
 const result=plain(await prepareSketchbookDrawing(session()));
 assert.equal(call.port,8080);
 assert.equal(call.temperature,.8);
 assert.equal(call.maxTokens,550);
 assert.equal(call.rejectTruncated,true);
 assert.deepEqual(plain(call.messages.map(m=>m.role)),['system','user']);
 assert.equal(result.idea.title,'Moonlit Garden');
 assert.equal(result.pictureRequest.backend,undefined);
 assert.equal(result.pictureRequest.referenceAvatar,undefined);
 assert.match(result.pictureRequest.prompt,/moonlit cloud garden/);
 assert.match(result.pictureRequest.prompt,/one clear focal|clear focal subject/);
 assert.match(result.pictureRequest.negative,/notebook, open sketchbook/);
 assert.match(result.pictureRequest.negative,/collage, moodboard/);
 assert.ok(result.pictureRequest.prompt.length<=1500);
});

test('Invalid model output fails without constructing a picture',async()=>{
 for(const invalid of ['No idea today',JSON.stringify({...valid,sourceType:'diary',title:'',prompt:''})]){
  const {prepareSketchbookDrawing}=runtime(async opts=>{opts.onToken(invalid);});
  await assert.rejects(prepareSketchbookDrawing(session()),/No image was generated/);
 }
});

test('Rejects an invalid port before contacting any model',async()=>{
 let contacted=false;
 const {prepareSketchbookDrawing}=runtime(async()=>{contacted=true;});
 await assert.rejects(prepareSketchbookDrawing({...session(),port:0}),/valid local chat-model port/);
 assert.equal(contacted,false);
});

test('Cancels an in-progress idea when the caller aborts',async()=>{
 const controller=new AbortController();
 let invoked=false;
 const {prepareSketchbookDrawing}=runtime(async opts=>{
  invoked=true;
  controller.abort();
  assert.equal(opts.signal.aborted,true);
  throw Error('Model request aborted');
 });
 await assert.rejects(prepareSketchbookDrawing(session(controller.signal)),/cancelled/);
 assert.equal(invoked,true);
});

test('Too much model output is cut off and never becomes an image prompt',async()=>{
 const {prepareSketchbookDrawing}=runtime(async opts=>{
  opts.onToken('x'.repeat(6501));
  assert.equal(opts.signal.aborted,true);
  throw Error('Model was stopped');
 });
 await assert.rejects(prepareSketchbookDrawing(session()),/oversized drawing idea/);
});

test('Unapproved memories are rejected even if the local model invents a reference',async()=>{
 const withMemory={...valid,inspiration:'memory',relatedMemoryIds:['forged']};
 const {prepareSketchbookDrawing}=runtime(async opts=>{opts.onToken(JSON.stringify(withMemory));});
 await assert.rejects(prepareSketchbookDrawing(session()),/unapproved or inconsistent memory/);
});


test('Retries one incomplete local-model JSON response without invoking image generation',async()=>{
 const calls=[];
 const {prepareSketchbookDrawing}=runtime(async opts=>{
  calls.push(opts);
  opts.onToken(JSON.stringify(calls.length===1?
   {title:'Cloud garden',concept:'An imaginary garden with stars',inspiration:'imagination'}:
   valid));
 });
 const result=plain(await prepareSketchbookDrawing(session()));
 assert.equal(calls.length,2);
 assert.equal(calls[0].temperature,.8);
 assert.equal(calls[1].temperature,.35);
 assert.equal(calls[1].maxTokens,650);
 assert.match(calls[1].messages.at(-1).content,/complete JSON object/);
 assert.equal(result.idea.title,valid.title);
 assert.match(result.pictureRequest.prompt,/moonlit cloud garden/);
});

test('A malformed second attempt is rejected rather than saving a made-up picture',async()=>{
 let attempts=0;
 const {prepareSketchbookDrawing}=runtime(async opts=>{
  attempts++;
  opts.onToken(JSON.stringify({title:'Cloud garden',concept:'A dream of clouds'}));
 });
 await assert.rejects(prepareSketchbookDrawing(session()),/No image was generated/);
 assert.equal(attempts,2);
});

test('Do not retry transport failures or cancellation as a second local-model call',async()=>{
 let count=0;
 const {prepareSketchbookDrawing}=runtime(async()=>{
  count++;
  throw Error('Local chat model disconnected');
 });
 await assert.rejects(prepareSketchbookDrawing(session()),/disconnected/);
 assert.equal(count,1);
});


test('Runtime saves a creative explanation, visual motifs and a verified older-art reference',async()=>{
 const creative={...valid,
  creativeReason:'I wanted to give an earlier garden a brighter moon.',
  motifs:['moon garden','blue light'],
  revisitedDrawingId:'older123'};
 const {prepareSketchbookDrawing}=runtime(async opts=>{opts.onToken(JSON.stringify(creative));});
 const result=plain(await prepareSketchbookDrawing({...session(),
  context:{...context,revisitDrawing:{id:'older123',title:'Earlier Garden',concept:'A small flower garden'}},
 }));
 assert.equal(result.idea.creativeReason,creative.creativeReason);
 assert.deepEqual(result.idea.motifs,['moon garden','blue light']);
 assert.equal(result.idea.revisitedDrawingId,'older123');
 assert.match(result.pictureRequest.prompt,/moonlit cloud garden/);
});

test('Runtime does not allow fabricated drawing links outside actual saved artwork',async()=>{
 const creative={...valid,revisitedDrawingId:'fake_drawing'};
 const {prepareSketchbookDrawing}=runtime(async opts=>{opts.onToken(JSON.stringify(creative));});
 const result=plain(await prepareSketchbookDrawing({...session(),
  context:{...context,revisitDrawing:{id:'genuine123',title:'Real Previous Picture',concept:'Cozy garden'}},
 }));
 assert.equal(result.idea.revisitedDrawingId,undefined);
});

test('Character day retries a mascot and renders the named humanoid with design details',async()=>{
 const character={name:'Neri',world:'Sea',goal:'Explore',personality:'Bold',lore:'Lost at sea',signature:'Pearl earrings',form:'woman',face:'Gold eyes',hair:'Red curls',outfit:'Blue coat',accessory:'Shell brooch',designReason:'A gift from a sailor'};
 const good={...valid,title:'Neri',concept:'Neri pilots a boat',prompt:'Neri steering a boat',character};
 for(const bad of [{...good,character:{...character,form:'fox'}},{...good,prompt:'A flower'},{...good,character:{...character,hair:''}}]){
  let attempts=0;
  const api=runtime(async o=>o.onToken(JSON.stringify(++attempts===1?bad:good)));
  const result=await api.prepareSketchbookDrawing({...session(),context:{...context,characterDay:true}});
  assert.equal(attempts,2);
  assert.deepEqual(plain(result.idea.character),character);
  assert.match(result.pictureRequest.prompt,/Gold eyes.*Red curls.*Shell brooch.*Blue coat/);
 }
});
