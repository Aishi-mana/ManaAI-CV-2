const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{manaTownOutfit,manaTownAsset,MANA_SAILOR_OUTFIT,hasManaTownOutfit}=load('src/core/manaOutfits.ts'),assets=require('../src/core/manaOutfitAssets.json');
test('equipped identity switches the full set, independent of display names and with a safe unknown-outfit fallback',()=>{
 assert.equal(manaTownOutfit('default'),'default');assert.equal(manaTownOutfit(MANA_SAILOR_OUTFIT),'sailor');
 assert.equal(manaTownOutfit('renamed-cloud-sailor'),'default');assert.equal(hasManaTownOutfit('unreviewed-outfit'),false);
 for(const [slot,asset]of Object.entries(assets.default))assert.equal(manaTownAsset('sailor',asset.src).src,assets.sailor[slot].src,slot);
 for(const source of ['./companion-room/mana_sleep_2.webp','./companion-room/mana-template-v2/mana-sleep.webp'])assert.equal(manaTownAsset('sailor',source).src,assets.sailor.sleep.src);
 assert.equal(manaTownAsset('sailor','./companion-room/mana_drag_6.webp').src,assets.sailor.drag.src);
 assert.equal(manaTownAsset('sailor','./companion-room/child-walk-v4/mana/walk-pass-b.webp').src,assets.sailor['walk-07'].src);
});
test('all 48 installed drawings are the approved bytes; walk order, timing and size stay unchanged',()=>{
 const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 for(const outfit of ['default','sailor']){assert.equal(Object.keys(assets[outfit]).length,24);for(const [slot,a]of Object.entries(assets[outfit])){
  const installed='public/'+a.src.slice(2),review=`work/town-events/mana-outfit-prototype/full-sets-v1/${outfit}/${slot}.png`;
  assert.equal(hash(installed),hash(review));assert.equal(hash(installed),a.sha256);
  assert.ok(fs.readFileSync('public/'+a.mask.slice(2),'utf8').includes('<path fill="white"'));
 }}
 const sprites=load('src/core/spriteTemplate.ts');assert.equal(sprites.chibiWalkFrameMs('mana'),90);assert.equal(sprites.chibiWalkArt('mana').length,8);
 for(let i=0;i<8;i++)assert.equal(sprites.chibiWalkArt('mana')[i],assets.default[`walk-${String(i+1).padStart(2,'0')}`].src);
 const size=load('src/core/characterProportions.ts').avatarProportions('mana');assert.equal(size.standingHeight,300);assert.equal(size.canvas,443);assert.ok(Math.abs(size.visibleHeight-114.28571428571428)<.001);
});

test('original mode resolves the canonical loose-hair hoodie X-pin and headset set for every action',()=>{
 const original=require('../src/core/manaOriginalSpriteAssets.json'),{manaOriginalTownAsset}=load('src/core/manaOutfits.ts');
 assert.equal(Object.keys(original).length,24);
 for(const [slot,asset]of Object.entries(assets.default)){
  const restored=manaOriginalTownAsset(asset.src);assert.equal(restored.src,original[slot].src);assert.equal(restored.mask,undefined);
  assert.match(restored.src,/mana-template-v2/);assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public/'+restored.src.slice(2))).digest('hex'),original[slot].sha256);
  assert.equal(manaOriginalTownAsset(restored.src).src,restored.src);
 }
});
