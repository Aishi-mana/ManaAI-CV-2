const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{CHIBI_SPRITE_TEMPLATE:template,characterMannerisms,chibiActionArt,chibiWalkArt,hasWorkPose}=load('src/core/spriteTemplate.ts');
test('all humans use one chibi layout with their own four action drawings',()=>{
 const {townActorIds}=load('src/core/townCharacters.ts'),{avatarProportions}=load('src/core/characterProportions.ts');
 assert.equal(template.slots.length,16);assert.equal(new Set(template.slots).size,16);
 for(const id of townActorIds.filter(id=>id!=='pet-bot')){
  const p=avatarProportions(id);assert.equal(p.style,'chibi');assert.ok(p.heads<=3.5,id);
  const drawings=['read','think','sketch','work'].map(pose=>chibiActionArt(id,pose));
  assert.equal(new Set(drawings).size,4,id);assert.ok(drawings.every(Boolean),id);
  assert.ok(characterMannerisms[id].sketch.length>20,id);
 }
 for(const id of ['gem','nova','orion','atlas','mana','mira','git-coffee','lyra','iris'])assert.equal(new Set(chibiWalkArt(id)).size,8,id);
 assert.equal(new Set(chibiWalkArt('office-coffee')).size,8);
 assert.equal(new Set(chibiWalkArt('luna')).size,8,'Luna alone uses the smoother review cycle');
});
test('occupational props require actual stationary work, never a visit or a trip',()=>{
 const actor={id:'atlas',area:'office',status:'Atlas is reviewing a design at the office.',pose:'read',walking:false};
 assert.equal(hasWorkPose(actor),true);
 for(const change of [{walking:true},{companion:'mana'},{area:'park'},{pose:'sleep'},{status:'Having lunch with a friend.'}])assert.equal(hasWorkPose({...actor,...change}),false);
 assert.equal(chibiActionArt('luna','write'),chibiActionArt('luna','work'));
 assert.equal(chibiActionArt('mana','write'),chibiActionArt('mana','sketch'));
});

test('Luna full review sheet covers twenty slots while preserving her approved walk',()=>{
 const fs=require('node:fs'),crypto=require('node:crypto'),{LUNA_SPRITE_TEMPLATE:t}=load('src/core/spriteTemplate.ts');
 const m=JSON.parse(fs.readFileSync('docs/manaverse/luna-full-template-v1.json','utf8'));
 assert.equal(t.columns*t.rows,20);assert.equal(new Set(t.slots).size,20);assert.equal(m.slots.length,20);
 assert.deepEqual([...chibiWalkArt('luna')],m.walk.frames);
 for(const pose of ['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play']){
  const file=chibiActionArt('luna',pose);assert.equal(file,m.assets[pose]);
  const bytes=fs.readFileSync('public/'+file.slice(2));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.metrics[pose].sha256);
 }
 assert.equal(chibiActionArt('luna','write'),m.assets.work);
 assert.equal(chibiActionArt('atlas','sleep'),'./companion-room/atlas-template-v5/atlas-sleep.webp','Atlas uses his separately generated full set');
});
