const {test}=require('node:test'),assert=require('node:assert/strict');
const {validateStage,frameNames}=require('../scripts/wardrobe-stage-validation.cjs');
const frames=frameNames.map((name,i)=>({name,pngSha256:'hash-'+i}));
const record={item:'ellis:outfit-2',frames};
const verified={item:record.item,frames:20,canvas:512,walkFloor:495,walkHeightSpread:3,allCornersTransparent:true,noClippedFigures:true,framesMeasured:frames.map(frame=>({name:frame.name,sha256:frame.pngSha256,bounds:[100,frame.name==='walk-8'?72:75,300,495],height:frame.name==='walk-8'?423:420}))};
test('installation accepts the exact measured package',()=>assert.doesNotThrow(()=>validateStage(record,verified)));
test('installation rejects failed or incomplete raster evidence',()=>{
 for(const patch of [{walkHeightSpread:8},{walkHeightSpread:NaN},{frames:19},{canvas:443},{walkFloor:435},{allCornersTransparent:false},{noClippedFigures:false},{item:'corin:outfit-2'}])assert.throws(()=>validateStage(record,{...verified,...patch}));
});
test('installation rejects invalid measured bounds despite passing summary flags',()=>{
 for(const patch of [{bounds:[0,75,300,495]},{bounds:[100,75,300,494],height:419},{bounds:[100,NaN,300,495]},{height:0}]){
  const framesMeasured=verified.framesMeasured.map((frame,i)=>i===0?{...frame,...patch}:frame);
  assert.throws(()=>validateStage(record,{...verified,framesMeasured}),/Invalid measured geometry/);
 }
});
test('installation derives height spread from measurements instead of trusting the summary',()=>{
 const framesMeasured=verified.framesMeasured.map(frame=>frame.name==='walk-8'?{...frame,bounds:[100,65,300,495],height:430}:frame);
 assert.throws(()=>validateStage(record,{...verified,framesMeasured}),/Inconsistent measured walking cycle/);
 assert.throws(()=>validateStage(record,{...verified,walkHeightSpread:-1}),/Inconsistent measured walking cycle/);
});
test('installation rejects repeated walking raster hashes even when evidence matches',()=>{
 const duplicate=record.frames.find(frame=>frame.name==='walk-1').pngSha256;
 const repeated={...record,frames:record.frames.map(frame=>frame.name==='walk-8'?{...frame,pngSha256:duplicate}:frame)};
 const framesMeasured=verified.framesMeasured.map(frame=>frame.name==='walk-8'?{...frame,sha256:duplicate}:frame);
 assert.throws(()=>validateStage(repeated,{...verified,framesMeasured}),/Inconsistent measured walking cycle/);
});
test('installation rejects stale hashes and duplicate or missing frames',()=>{
 assert.throws(()=>validateStage({...record,frames:frames.map((frame,i)=>i===0?{...frame,pngSha256:'changed'}:frame)},verified),/Stale/);
 assert.throws(()=>validateStage({...record,frames:frames.slice(1)},verified),/Incomplete/);
 assert.throws(()=>validateStage({...record,frames:frames.map((frame,i)=>i===0?frames[1]:frame)},verified),/Incomplete/);
 assert.throws(()=>validateStage({...record,frames:frames.map((frame,i)=>i===0?{...frame,name:'unknown'}:frame)},verified),/Incomplete/);
 assert.throws(()=>validateStage(record,{...verified,framesMeasured:verified.framesMeasured.slice(1)}),/Incomplete/);
});
