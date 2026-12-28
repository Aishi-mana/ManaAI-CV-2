const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),s=load('src/core/spriteTemplate.ts'),{townArt}=load('src/core/townArt.ts'),{avatarProportions:p}=load('src/core/characterProportions.ts');
test('Lyra and Iris adopt all twenty adult slots and the shared world scale without inventing numeric ages',()=>{
 for(const id of ['lyra','iris','atlas','orion','nova','gem','banan','edda','bram','tessa']){
  const m=JSON.parse(fs.readFileSync(`docs/manaverse/${id}-full-template-v2.json`,'utf8'));
  assert.equal(m.age,'adult');assert.deepEqual(m.slots,[...s.LUNA_SPRITE_TEMPLATE.slots]);assert.equal(m.canvas,443);
  for(const [pose,file]of Object.entries(m.assets))assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public/'+file.slice(2))).digest('hex'),m.metrics[pose].sha256);
  for(const pose of m.slots.slice(0,12))assert.equal(s.chibiActionArt(id,pose),m.assets[pose]);
  assert.deepEqual(s.chibiWalkArt(id),m.walk.frames);assert.equal(new Set(m.walk.frames).size,8);assert.equal(s.chibiWalkFrameMs(id),id==='gem'?140:90);
  assert.deepEqual(m.walk.sourceFrameOrder,[0,1,2,3,4,5,6,7]);
  const walk=m.slots.filter(n=>n.startsWith('walk-'));assert.deepEqual(m.walk.frames,m.walk.sourceFrameOrder.map(i=>m.assets[walk[i]]));
  assert.equal(p(id).width,(id==='iris'?152:160)*443/p(id).standingHeight);assert.equal(p(id).visibleHeight,id==='iris'?152:p('luna').visibleHeight);assert.equal(p(id).standingHeight,id==='gem'?336:['iris','banan','edda','bram','tessa'].includes(id)?380:id==='nova'?416:420);assert.ok(p(id).visibleHeight>p('git-coffee').visibleHeight);
  const profile=load('src/core/residentProfiles.ts').residentProfiles[id];for(const [key,pose]of [['avatar','idle'],['blink','blink'],['drag','drag']])assert.equal(townArt(profile[key]),m.assets[pose]);
 }
 assert.equal(s.chibiActionArt('lyra','bottle'),s.chibiActionArt('lyra','play'));
});

test('Lyra full restart retains the approved master exactly and replaces the mixed revisions as one set',()=>{
 const m=JSON.parse(fs.readFileSync('docs/manaverse/lyra-full-template-v3.json','utf8'));
 assert.equal(m.version,3);assert.ok(Object.values(m.assets).every(file=>file.includes('/lyra-template-v3/')));
 const master=fs.readFileSync('work/town-events/lyra-restart-v1/lyra-proposed-master.webp');assert.deepEqual(fs.readFileSync('public/'+m.assets.idle.slice(2)),master);
 assert.equal(m.metrics.idle.approvedMasterRetainedExactly,true);
 assert.equal(new Set(Object.entries(m.metrics).filter(([n])=>n!=='idle').map(([,v])=>v.uniformSheetScale)).size,1,'all generated whole figures share one scale');
 assert.equal(s.chibiActionArt('lyra','bottle'),m.assets.play);assert.equal(new Set(m.walk.frames).size,8);
});

 test('Iris uses one unified full-body source and scale for all poses',()=>{
 const m=JSON.parse(fs.readFileSync('docs/manaverse/iris-full-template-v3.json','utf8'));
 assert.equal(m.version,18);assert.ok(Object.values(m.assets).every(file=>file.includes('/iris-template-v18/')));
 assert.equal(new Set(m.slots.map(n=>m.metrics[n].uniformSheetScale)).size,1);
 assert.equal(new Set(m.walk.frames).size,8);
 });

test('Orion full set uses one generated source and common scale',()=>{
 const m=JSON.parse(fs.readFileSync('docs/manaverse/orion-full-template-v2.json','utf8'));
 assert.equal(m.slots.length,20);assert.ok(Object.values(m.assets).every(f=>f.includes('/orion-template-v2/')));
 assert.equal(new Set(Object.values(m.metrics).map(v=>v.uniformSheetScale)).size,1);
});

test('Nova full set shares one whole-body source and scale',()=>{
 const m=JSON.parse(fs.readFileSync('docs/manaverse/nova-full-template-v2.json','utf8'));
 assert.equal(m.slots.length,20);assert.ok(Object.values(m.assets).every(f=>f.includes('/nova-template-v2/')));
 assert.equal(new Set(Object.values(m.metrics).map(v=>v.uniformSheetScale)).size,1);
});

test('Gem flat redraw uses all twenty fresh drawings from one source at one scale',()=>{
 const m=JSON.parse(fs.readFileSync('docs/manaverse/gem-full-template-v10.json','utf8'));
 assert.equal(m.slots.length,20);assert.ok(Object.values(m.assets).every(f=>f.includes('/gem-template-v10/')));
 assert.equal(new Set(Object.entries(m.metrics).filter(([n])=>n!=='idle').map(([,v])=>v.uniformSheetScale)).size,1);
 assert.deepEqual(fs.readFileSync('public/'+m.assets.idle.slice(2)),fs.readFileSync(m.masterReference));
 assert.equal(m.metrics.idle.lockedMasterRetainedExactly,true);
 assert.equal(s.chibiWalkFrameMs('gem'),140);assert.equal(m.walk.frameMs,140);
 assert.equal(m.walk.alignmentAudit.length,8);
 for(const f of m.walk.alignmentAudit){assert.deepEqual(f.residualOffset,[0,0]);assert.ok(f.wholeFrameTranslation.every(v=>Math.abs(v)<=3));}
});







