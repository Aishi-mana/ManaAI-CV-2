const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),s=load('src/core/spriteTemplate.ts'),{townArt}=load('src/core/townArt.ts');

test('the child batch includes full distinct poses, approved-layout walks and measured child scale',()=>{
 const {avatarProportions}=load('src/core/characterProportions.ts');
 for(const id of ['mana','mira']){
  const m=JSON.parse(fs.readFileSync(`docs/manaverse/${id}-full-template-v2.json`,'utf8'));
  assert.equal(m.slots.length,id==='mana'?24:20);assert.equal(new Set(m.slots).size,m.slots.length);
  for(const pose of s.CHILD_SPRITE_TEMPLATE.slots)assert.ok(m.assets[pose],id+' '+pose);
  for(const [pose,file] of Object.entries(m.assets))assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public/'+file.slice(2))).digest('hex'),m.metrics[pose].sha256);
  // Mana's original-mode walk now uses the reviewed white-hoodie outfit atlas.
  const walk=id==='mana'?Array.from({length:8},(_,i)=>require('../src/core/manaOutfitAssets.json').default[`walk-${String(i+1).padStart(2,'0')}`].src):m.walk.frames;
  assert.deepEqual([...s.chibiWalkArt(id)],walk);assert.equal(new Set(walk).size,8);assert.equal(s.chibiWalkFrameMs(id),90);
  const p=avatarProportions(id);assert.equal(p.stage,'young-child');assert.equal(p.heads,2);assert.equal(p.standingHeight,300);assert.ok(Math.abs(p.width-avatarProportions('luna').width)<.001,'native shared canvas is not normalized to adult body height');assert.ok(Math.abs(p.visibleHeight-160*300/420)<.001);
 }
 assert.equal(s.chibiWalkArt('atlas').length,8,'Atlas now uses his reviewed eight-frame adult walk');
});

test('legacy home and drag frames resolve to the new child artwork without reusing a bed pose for chair naps',()=>{
 for(const pose of ['idle','drag','read','think','window','play','sleep','water'])for(let i=1;i<=(pose==='idle'?8:pose==='drag'?6:3);i++){
  const file=townArt(`./companion-room/mana_${pose}_${i}.webp`);assert.match(file,/mana-template-v2\//);assert.ok(fs.existsSync('public/'+file.slice(2)));
 }
 const water=s.chibiActionFrames('mana','water'),nap=s.chibiActionFrames('mana','nap');assert.equal(water.length,2);assert.equal(nap.length,2);
 assert.notEqual(nap[0],s.chibiActionArt('mana','sleep'));assert.match(townArt('./companion-room/children/mira-drag.webp'),/mira-template-v2\/mira-drag/);
 assert.equal(s.chibiActionArt('mana','cycles'),undefined);assert.equal(s.chibiActionArt('mana','walk'),undefined,'multi-frame metadata is not an image URL');
});

test('Mana mattress placement follows furniture movement and mirroring without changing navigation inputs',()=>{
 const {manaBedSpritePlacement:place}=load('src/core/manaBedSprite.ts'),bed={x:18,y:310,width:244},before={...bed},normal=place(bed),moved=place({...bed,x:118,y:330}),mirror=place({...bed,mirrored:true});
 assert.deepEqual(bed,before);assert.equal(moved.point.x-normal.point.x,100);assert.equal(moved.point.y-normal.point.y,20);
 assert.equal(normal.facing,1);assert.equal(mirror.facing,-1);assert.match(normal.transform,/rotate\(24deg\)/);assert.match(mirror.transform,/rotate\(-24deg\)/);
});
