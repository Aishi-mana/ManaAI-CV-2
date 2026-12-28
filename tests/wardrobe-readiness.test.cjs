const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),catalog=load('src/core/wardrobeCatalog.ts');
const outfit=catalog.wardrobeItem('tavi:outfit-1'),swimsuit=catalog.wardrobeItem('tavi:swimsuit-1');
function withArt(item,change,check){
 const original=catalog.wardrobeAssets[item.id];
 try{catalog.wardrobeAssets[item.id]=change(original);check();}
 finally{catalog.wardrobeAssets[item.id]=original;}
}

test('paid art stays unavailable until blink and all stationary actions are supplied',()=>{
 assert.ok(catalog.wearableArt(outfit));
 for(const action of ['think','wave','read','sketch','work','window','sleep','drag','rest','play']){
  withArt(outfit,art=>({...art,poses:{...art.poses,[action]:undefined}}),()=>assert.equal(catalog.wearableArt(outfit),undefined,action));
 }
 for(const blink of [undefined,'','   '])withArt(outfit,art=>({...art,blink}),()=>assert.equal(catalog.wearableArt(outfit),undefined));
 withArt(outfit,art=>({...art,landActionsPending:true}),()=>assert.equal(catalog.wearableArt(outfit),undefined));
});

test('eight animation slots must be populated distinct source paths rather than holes or duplicate placeholders',()=>{
 for(const [item,key]of [[outfit,'walk'],[swimsuit,'walk'],[swimsuit,'swim']]){
  for(const frames of [new Array(8),Array(8).fill('same.png'),[' ',...catalog.wardrobeAssets[item.id][key].slice(1)],catalog.wardrobeAssets[item.id][key].slice(1)]){
   withArt(item,art=>({...art,[key]:frames}),()=>assert.equal(catalog.wearableArt(item),undefined,item.id+' '+key));
  }
 }
});

test('a paid set cannot opt into the explicit starter-only partial-land exception',()=>{
 withArt(swimsuit,art=>({...art,landActionsPending:true,walk:[],blink:undefined,poses:{}}),()=>assert.equal(catalog.wearableArt(swimsuit),undefined));
 const starter=catalog.wardrobeItem('tavi:beach-default');
 withArt(starter,art=>({...art,landActionsPending:true,walk:[],blink:undefined,poses:{}}),()=>assert.ok(catalog.wearableArt(starter)));
 withArt(starter,art=>({...art,landActionsPending:true,walk:[],swim:new Array(8)}),()=>assert.equal(catalog.wearableArt(starter),undefined));
});

test('all currently installed items still satisfy the stricter readiness gate',()=>{
 for(const item of catalog.wardrobeCatalog)assert.ok(catalog.wearableArt(item),item.id);
});

test('an incomplete paid outfit cannot charge coins or record ownership at the real purchase boundary',()=>{
 const {validateRoom}=load('src/core/companionRoom.ts'),{buyClothing}=load('src/core/townWardrobe.ts');
 const {coastResidents}=load('src/core/coastResidents.ts');
 const room=validateRoom(null),before=JSON.stringify(room),presence={active:true,area:'market',point:{x:42,y:76},walking:false};
 withArt(outfit,art=>({...art,poses:{...art.poses,read:undefined}}),()=>{
  const result=buyClothing(room,outfit.id,'clothing:readiness-missing-action','aishi',presence,'2026-12-18T04:00:00Z',{solene:{...presence,point:coastResidents.solene.point}});
  assert.match(result.error,/not available/);
  assert.equal(result.room,room);
  assert.equal(JSON.stringify(room),before,'no money, ownership, receipt or processed-key mutation');
 });
});
