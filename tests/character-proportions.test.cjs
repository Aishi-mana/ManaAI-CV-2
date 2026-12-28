const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{avatarProportions}=load('src/core/characterProportions.ts'),{residentProfiles,allResidentIds}=load('src/core/residentProfiles.ts');
test('every human avatar and live walk resolves to the shared chibi set',()=>{
 const fs=require('node:fs'),crypto=require('node:crypto'),manifest=require('../docs/manaverse/chibi-template-manifest.json');
 const {townArt}=load('src/core/townArt.ts'),{townActorIds,townActors}=load('src/core/townCharacters.ts'),art=load('src/core/residentActivityArt.ts');
 assert.equal(manifest.jobs.length,16);assert.equal(manifest.actors.length,16);
 for(const id of townActorIds.filter(id=>id!=='pet-bot')){
  const folder=['neri','pax'].includes(id)?'coast-market-v1':['soren','mallow','fenn','rhea','corin','solene','tavi'].includes(id)?'coast-residents-v1':id==='ellis'?'ellis-template-v1':id==='aishi'?'aishi-standing-v15':id==='mana'?'mana-outfits-v1/default':id==='office-coffee'?'office-coffee-template-v3':id==='gem'?'gem-template-v10':['orion','nova'].includes(id)?`${id}-template-v2`:id==='atlas'?'atlas-template-v5':id==='tessa'?'tessa-template-v2':id==='bram'?'bram-template-v2':id==='edda'?'edda-template-v2':id==='banan'?'banan-template-v2':id==='iris'?'iris-template-v18':id==='lyra'?'lyra-template-v3':['mira','git-coffee'].includes(id)?`${id}-template-v2`:id==='luna'?'luna-template-v1':'chibi-template-v1';
  assert.ok(townArt(townActors[id].mapImage).startsWith(`./companion-room/${folder}/`),id);
 }
 for(const asset of manifest.assets)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(asset.path.replace('./','public/'))).digest('hex'),asset.sha256,asset.path);
 const walk=Array.from({length:8},(_,frame)=>townArt(art.residentActivityArt('office-coffee','idle',true,frame)));
 assert.equal(new Set(walk).size,8);assert.deepEqual(walk,[...load('src/core/spriteTemplate.ts').chibiWalkArt('office-coffee')]);
 assert.equal(townArt(art.residentActivityArt('office-coffee','idle',true,8)),walk[0]);
});
test('visual ages follow known profiles without guessing numeric adult ages',()=>{
 for(const id of allResidentIds)assert.equal(avatarProportions(id).age,residentProfiles[id].age);
 assert.equal(avatarProportions('mana').age,'7–8');assert.equal(avatarProportions('aishi').age,'adult');
 for(const id of allResidentIds.filter(id=>residentProfiles[id].age==='adult'))assert.equal(avatarProportions(id).stage,'adult');
});
test('child peers, older twins and adults have distinct anatomy and measured heights',()=>{
 const mana=avatarProportions('mana'),mira=avatarProportions('mira'),git=avatarProportions('git-coffee'),office=avatarProportions('office-coffee'),adult=avatarProportions('atlas');
 assert.equal(mana.heads,mira.heads);assert.equal(mana.visibleHeight,mira.visibleHeight);
 assert.equal(git.heads,office.heads);assert.equal(git.visibleHeight,office.visibleHeight);
 assert.ok(mana.heads<git.heads&&git.heads<adult.heads);assert.ok(mana.visibleHeight<git.visibleHeight&&git.visibleHeight<adult.visibleHeight);
 assert.ok(mana.visibleHeight>=110,'the reference child remains taller than the small home plant');
 assert.ok(mana.visibleHeight/adult.visibleHeight>.70&&mana.visibleHeight/adult.visibleHeight<.74,'reference height is baked into the sprite');
 assert.equal(mana.width,avatarProportions('luna').width,'same whole-canvas render width, no child height normalization');
 for(const id of ['mana',...allResidentIds,'aishi']){const p=avatarProportions(id);assert.ok(Math.abs(p.width*p.standingHeight/p.canvas-p.visibleHeight)<.001,id);}
 assert.equal(avatarProportions('pet-bot').width,48);assert.equal(avatarProportions('pet-bot').heads,undefined);
});







