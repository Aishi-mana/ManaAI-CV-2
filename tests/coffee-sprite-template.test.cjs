const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),s=load('src/core/spriteTemplate.ts'),{townArt}=load('src/core/townArt.ts'),{avatarProportions:p}=load('src/core/characterProportions.ts');
test('both nine-to-ten-year-old twins use the rightmost reference on the common canvas',()=>{
 for(const id of ['git-coffee','office-coffee']){
  const m=JSON.parse(fs.readFileSync(`docs/manaverse/${id}-full-template-v2.json`,'utf8'));
  assert.deepEqual(m.slots,[...s.LUNA_SPRITE_TEMPLATE.slots]);assert.equal(m.age,'9–10');assert.equal(m.slots.length,20);
  for(const [pose,file]of Object.entries(m.assets))assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public/'+file.slice(2))).digest('hex'),m.metrics[pose].sha256);
  for(const pose of m.slots.slice(0,12))assert.equal(s.chibiActionArt(id,pose),m.assets[pose]);
  assert.deepEqual(s.chibiWalkArt(id),m.walk.frames);assert.equal(s.chibiWalkFrameMs(id),90);assert.equal(new Set(m.walk.frames).size,8);
  assert.equal(p(id).heads,2.5);assert.equal(p(id).standingHeight,350);assert.equal(p(id).width,p('mana').width);assert.equal(p(id).width,p('luna').width);
  assert.ok(p('mana').visibleHeight<p(id).visibleHeight&&p(id).visibleHeight<p('luna').visibleHeight);
  const profile=load('src/core/residentProfiles.ts').residentProfiles[id];
  for(const [key,pose]of [['avatar','idle'],['blink','blink'],['drag','drag']])assert.equal(townArt(profile[key]),m.assets[pose]);
 }
});

test('Office uses new opposite-leg artwork in forward order while retaining her accepted design and first half',()=>{
 const m=JSON.parse(fs.readFileSync('docs/manaverse/office-coffee-full-template-v2.json','utf8'));
 const order=m.slots.filter(n=>n.startsWith('walk-'));
 assert.deepEqual(m.walk.sourceFrameOrder,[0,1,2,3,5,6,7,4]);assert.deepEqual(m.walk.newHalfOrder,[2,3,4,1]);
 assert.deepEqual(m.walk.frames,m.walk.sourceFrameOrder.map(i=>m.assets[order[i]]));
 for(const n of [...m.slots.slice(0,12),...order.slice(0,4)]){
  const original=`public/companion-room/office-coffee-template-v3/office-coffee-${n}.webp`;
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(original)).digest('hex'),m.metrics[n].sha256,n+' retained');
 }
 for(const n of order.slice(4)){
  assert.match(m.assets[n],/office-coffee-walk-v[45]\//);
  const old=fs.readFileSync(`public/companion-room/office-coffee-template-v3/office-coffee-${n}.webp`);
  assert.notEqual(crypto.createHash('sha256').update(old).digest('hex'),m.metrics[n].sha256,n+' is a corrected drawing');
 }
 assert.equal(s.chibiWalkFrameMs('office-coffee'),90);
});
