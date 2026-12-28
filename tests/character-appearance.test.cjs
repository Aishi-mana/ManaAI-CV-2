const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const stored=new Map(),load=loader({'./persistence':{readStored:k=>stored.get(k)??null,writeStored:(k,v)=>stored.set(k,v)}}),b=load('src/core/characterBuilder.ts'),a=load('src/core/characterAppearance.ts');
function fixture(){
 const p=b.defaultCharacterLibrary().projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID),base=p.character.outfits[1];
 p.character.outfits.push({...JSON.parse(JSON.stringify(base)),id:'second',name:'Second'});
 p.appearanceMatches={hair:{default:base.id,items:{newhair:'second'}},backHair:{default:base.id,items:{}},outfit:{default:base.id,items:{newclothes:'second'}},accessory:{items:{clip:base.id}}};
 return p;
}
test('equipped categories combine independently, missing items fall back, and no accessory means no clip',()=>{
 const p=fixture(),look={hairstyle:'newhair',outfit:'unknown',accessories:[]},result=a.resolveCharacterAppearance(p.character,p.appearanceMatches,look);
 assert.equal(result.sources['hair:newhair'],'second');assert.equal(result.sources['backHair:newhair'],p.character.outfits[1].id);assert.equal(result.sources['outfit:unknown'],p.character.outfits[1].id);
 assert.ok(!result.character.identity.some(l=>l.slot==='hairClip'));
 const changed=a.resolveCharacterAppearance(p.character,p.appearanceMatches,{...look,outfit:'newclothes',backHairstyle:'different',accessories:['clip','clip','unmatched']});
 assert.equal(changed.sources['outfit:newclothes'],'second');assert.equal(changed.character.identity.filter(l=>l.slot==='hairClip').length,1);
 assert.equal(changed.character.bones,p.character.bones);assert.equal(changed.character.identity.find(l=>l.slot==='body'),p.character.identity.find(l=>l.slot==='body'));
});
test('links persist and fitted source changes appear immediately without changing animation',()=>{
 const p=fixture(),animation=JSON.stringify(p.animations);b.saveCharacterBuilder({version:1,projects:[p],selected:p.id});
 const reopened=b.loadCharacterBuilder().projects[0];assert.equal(JSON.stringify(reopened.appearanceMatches),JSON.stringify(p.appearanceMatches));
 reopened.character.outfits.find(o=>o.id==='second').layers.find(l=>l.slot==='frontHair').attachment.x=123;
 const result=a.resolveCharacterAppearance(reopened.character,reopened.appearanceMatches,{hairstyle:'newhair',outfit:'unknown',accessories:[]});
 assert.equal(result.character.identity.find(l=>l.slot==='frontHair').attachment.x,123);assert.equal(JSON.stringify(reopened.animations),animation);
});
test('invalid and dangling matches are rejected when importing or saving',()=>{
 const p=fixture();for(const value of [{outfit:{default:'deleted',items:{}}},{hair:{items:{x:'missing'}}},{other:{items:{}}},[],null]){
  p.appearanceMatches=value;assert.equal(b.validCharacterProject(p),false);
 }
});

test('generated hair copies fitted clothes into a new set without changing the cleaned base or walk',()=>{
 const p=fixture(),before=JSON.stringify(p);p.character.outfits[1].layers.find(l=>l.slot==='top').attachment.x=125;
 p.character.outfits[1].layers.find(l=>l.slot==='frontHair').attachment.x=-71;
 const original=JSON.stringify(p),result=b.addGeneratedManaHair(p);
 assert.equal(JSON.stringify(p),original);assert.equal(result.character.identity,p.character.identity);assert.equal(result.animations,p.animations);
 assert.equal(result.character.outfits.at(-1).layers.find(l=>l.slot==='top').attachment.x,125);
 assert.equal(result.character.outfits.at(-1).layers.find(l=>l.slot==='frontHair').attachment.x,-71);
 assert.equal(result.appearanceMatches.hair.items.default,result.outfit);assert.ok(b.validCharacterProject(result));
 assert.equal(b.addGeneratedManaHair(result).character.outfits.length,result.character.outfits.length);
 assert.notEqual(before,original);
});

test('headset keeps fitted parts untouched and toggles independently from the clip',()=>{
 const p=fixture(),before=JSON.stringify(p),result=b.addGeneratedManaHeadset(p);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.animations,p.animations);
 const old=p.character.outfits.find(o=>o.id===p.outfit),next=result.character.outfits.find(o=>o.id===result.outfit);
 assert.equal(JSON.stringify(next.layers.slice(0,-1)),JSON.stringify(old.layers));assert.ok(b.validCharacterProject(result));
 const look={hairstyle:'unknown',outfit:'unknown',accessories:['cat_ear_headset']};
 let rendered=a.resolveCharacterAppearance(result.character,result.appearanceMatches,look).character.identity;
 assert.ok(rendered.some(l=>l.slot==='headwear'));assert.ok(!rendered.some(l=>l.slot==='hairClip'));
 result.appearanceMatches.accessory.items.cross_hairclip=result.outfit;
 rendered=a.resolveCharacterAppearance(result.character,result.appearanceMatches,{...look,accessories:['cross_hairclip']}).character.identity;
 assert.ok(rendered.some(l=>l.slot==='hairClip'));assert.ok(!rendered.some(l=>l.slot==='headwear'));
 rendered=a.resolveCharacterAppearance(result.character,result.appearanceMatches,{...look,accessories:['cross_hairclip','cat_ear_headset']}).character.identity;
 assert.equal(rendered.filter(l=>l.slot==='headwear').length,1);assert.equal(rendered.filter(l=>l.slot==='hairClip').length,1);
 const again=b.addGeneratedManaHeadset(result);assert.equal(again.character,result.character);
});

test('glasses preserve fitted hair, headset and clip and all three accessories toggle separately',()=>{
 const p=b.addGeneratedManaHeadset(fixture());
 p.character.outfits.find(o=>o.id===p.outfit).layers.find(l=>l.slot==='headwear').attachment.x=22;
 const before=JSON.stringify(p),result=b.addGeneratedManaGlasses(p);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.animations,p.animations);
 assert.equal(result.character.outfits.find(o=>o.id===result.outfit).layers.find(l=>l.slot==='headwear').attachment.x,22);
 assert.ok(b.validCharacterProject(result));result.appearanceMatches.accessory.items.cross_hairclip=result.outfit;
 for(let mask=0;mask<8;mask++){
  const ids=['glasses','cat_ear_headset','cross_hairclip'],slots=['facewear','headwear','hairClip'];
  const accessories=ids.filter((_,i)=>mask&(1<<i));
  const layers=a.resolveCharacterAppearance(result.character,result.appearanceMatches,{hairstyle:'unknown',outfit:'unknown',accessories}).character.identity;
  for(let i=0;i<3;i++)assert.equal(layers.some(l=>l.slot===slots[i]),!!(mask&(1<<i)));
 }
 const again=b.addGeneratedManaGlasses(result);assert.equal(again.character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});
 const saved=b.loadCharacterBuilder().projects[0];assert.ok(saved.character.outfits.find(o=>o.id===saved.outfit).layers.some(l=>l.slot==='facewear'));
});

test('rose bow preserves all fitted layers and four accessories switch independently',()=>{
 const p=b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture()));
 const outfit=p.character.outfits.find(o=>o.id===p.outfit);outfit.layers.find(l=>l.slot==='facewear').attachment.x=37;
 const original=JSON.stringify(p),result=b.addGeneratedManaRoseBow(p),next=result.character.outfits.find(o=>o.id===result.outfit);
 assert.equal(JSON.stringify(p),original);assert.equal(JSON.stringify(next.layers.slice(0,-1)),JSON.stringify(outfit.layers));
 assert.equal(result.character.identity,p.character.identity);assert.equal(result.animations,p.animations);assert.ok(b.validCharacterProject(result));
 result.appearanceMatches.accessory.items.cross_hairclip=result.outfit;
 for(let mask=0;mask<16;mask++){
  const ids=['glasses','cat_ear_headset','cross_hairclip',b.MANA_ROSE_BOW_ID],slots=['facewear','headwear','hairClip','hairBow'];
  const layers=a.resolveCharacterAppearance(result.character,result.appearanceMatches,{hairstyle:'default',outfit:'unknown',accessories:ids.filter((_,i)=>mask&(1<<i))}).character.identity;
  for(let i=0;i<4;i++)assert.equal(layers.some(l=>l.slot===slots[i]),!!(mask&(1<<i)));
 }
 assert.equal(b.addGeneratedManaRoseBow(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});
 const saved=b.loadCharacterBuilder().projects[0];assert.equal(saved.character.outfits.find(o=>o.id===saved.outfit).layers.find(l=>l.slot==='facewear').attachment.x,37);
});

test('Crimson Bloom Clip preserves fitting and all five accessories toggle independently',()=>{
 const p=b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture())));
 const current=p.character.outfits.find(o=>o.id===p.outfit);current.layers.find(l=>l.slot==='hairBow').attachment.x=42;
 const original=JSON.stringify(p),result=b.addGeneratedManaBloomClip(p),outfit=result.character.outfits.find(o=>o.id===result.outfit);
 assert.equal(JSON.stringify(p),original);assert.equal(JSON.stringify(outfit.layers.slice(0,-1)),JSON.stringify(current.layers));
 assert.equal(result.character.identity,p.character.identity);assert.equal(result.animations,p.animations);assert.ok(b.validCharacterProject(result));
 result.appearanceMatches.accessory.items.cross_hairclip=result.outfit;
 const ids=['glasses','cat_ear_headset','cross_hairclip',b.MANA_ROSE_BOW_ID,b.MANA_BLOOM_CLIP_ID],slots=['facewear','headwear','hairClip','hairBow','hairFlower'];
 for(let mask=0;mask<32;mask++){
  const layers=a.resolveCharacterAppearance(result.character,result.appearanceMatches,{hairstyle:'default',outfit:'unknown',accessories:ids.filter((_,i)=>mask&(1<<i))}).character.identity;
  for(let i=0;i<5;i++)assert.equal(layers.some(l=>l.slot===slots[i]),!!(mask&(1<<i)));
 }
 assert.equal(b.addGeneratedManaBloomClip(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});
 const reopened=b.loadCharacterBuilder().projects[0];assert.equal(reopened.character.outfits.find(o=>o.id===reopened.outfit).layers.find(l=>l.slot==='hairBow').attachment.x,42);
});

test('soft bob adds its own linked hair set, preserves fittings and omits the old ahoge',()=>{
 const p=b.addGeneratedManaBloomClip(b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture()))));
 const current=p.character.outfits.find(o=>o.id===p.outfit);current.layers.find(l=>l.slot==='frontHair').attachment.x=-73;
 current.layers.find(l=>l.slot==='hairFlower').attachment.x=31;
 const before=JSON.stringify(p),result=b.addGeneratedManaSoftBob(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.animations,p.animations);assert.equal(result.character.bones,p.character.bones);
 const hair=['frontHair','backHair','ahoge'];assert.equal(JSON.stringify(added.layers.filter(l=>!hair.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!hair.includes(l.slot))));
 assert.equal(added.layers.find(l=>l.slot==='frontHair').attachment.x,-73);assert.ok(!added.layers.some(l=>l.slot==='ahoge'));assert.ok(b.validCharacterProject(result));
 assert.equal(result.appearanceMatches.hair.items[b.MANA_SOFT_BOB_ID],added.id);assert.equal(result.appearanceMatches.backHair.items[b.MANA_SOFT_BOB_ID],added.id);
 assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 assert.equal(b.addGeneratedManaSoftBob(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('twin tails keep the fitted soft bob and independently link front/back without changing accessories',()=>{
 const p=b.addGeneratedManaSoftBob(b.addGeneratedManaBloomClip(b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture())))));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='frontHair').attachment.x=-77;current.layers.find(l=>l.slot==='headwear').attachment.y=-145;
 const before=JSON.stringify(p),result=b.addGeneratedManaTwinTails(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 assert.equal(added.layers.filter(l=>['frontHair','backHair'].includes(l.slot)).length,2);assert.ok(!added.layers.some(l=>l.slot==='ahoge'));
 assert.equal(added.layers.find(l=>l.slot==='frontHair').attachment.x,-77);assert.equal(added.layers.find(l=>l.slot==='headwear').attachment.y,-145);
 assert.equal(result.appearanceMatches.hair.items[b.MANA_TWIN_TAILS_ID],added.id);assert.equal(result.appearanceMatches.backHair.items[b.MANA_TWIN_TAILS_ID],added.id);
 assert.equal(result.appearanceMatches.hair.items[b.MANA_SOFT_BOB_ID],current.id);assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));assert.ok(b.validCharacterProject(result));
 assert.equal(b.addGeneratedManaTwinTails(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('silver waves retain all fitted sets and bind only their own hairstyle identity',()=>{
 const p=b.addGeneratedManaTwinTails(b.addGeneratedManaSoftBob(b.addGeneratedManaBloomClip(b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture()))))));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='frontHair').attachment.x=-81;current.layers.find(l=>l.slot==='hairFlower').attachment.y=-94;
 const before=JSON.stringify(p),result=b.addGeneratedManaSilverWaves(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const hair=['frontHair','backHair','ahoge'];assert.equal(JSON.stringify(added.layers.filter(l=>!hair.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!hair.includes(l.slot))));
 assert.equal(added.layers.find(l=>l.slot==='frontHair').attachment.x,-81);assert.ok(!added.layers.some(l=>l.slot==='ahoge'));assert.ok(b.validCharacterProject(result));
 assert.equal(result.appearanceMatches.hair.items[b.MANA_SILVER_WAVES_ID],added.id);assert.equal(result.appearanceMatches.backHair.items[b.MANA_SILVER_WAVES_ID],added.id);
 assert.equal(result.appearanceMatches.hair.items[b.MANA_TWIN_TAILS_ID],current.id);assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 assert.equal(b.addGeneratedManaSilverWaves(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('reopening an empty waves set repairs only missing hair and keeps saved fittings',()=>{
 const p=b.addGeneratedManaSilverWaves(b.addGeneratedManaTwinTails(fixture())),empty=p.character.outfits.at(-1);
 empty.layers=empty.layers.filter(l=>!['frontHair','backHair'].includes(l.slot));
 empty.layers.find(l=>l.slot==='top').attachment.x=111;
 const before=JSON.stringify(p),repaired=b.addGeneratedManaSilverWaves(p),fixed=repaired.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(repaired.character.outfits.length,p.character.outfits.length);
 assert.equal(fixed.layers.filter(l=>['frontHair','backHair'].includes(l.slot)).length,2);assert.equal(fixed.layers.find(l=>l.slot==='top').attachment.x,111);
 assert.equal(repaired.character.identity,p.character.identity);assert.equal(repaired.animations,p.animations);assert.ok(b.validCharacterProject(repaired));
 fixed.layers.find(l=>l.slot==='frontHair').attachment.x=-85;
 fixed.layers=fixed.layers.filter(l=>l.slot!=='backHair');
 const partial=b.addGeneratedManaSilverWaves(repaired).character.outfits.at(-1);
 assert.equal(partial.layers.find(l=>l.slot==='frontHair').attachment.x,-85);assert.equal(partial.layers.filter(l=>l.slot==='backHair').length,1);
});

test('kimono hair adds an independent exact-ID match while preserving fitted waves and accessories',()=>{
 const p=b.addGeneratedManaSilverWaves(b.addGeneratedManaTwinTails(b.addGeneratedManaSoftBob(b.addGeneratedManaBloomClip(b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture())))))));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='frontHair').attachment.x=-79;current.layers.find(l=>l.slot==='hairFlower').attachment.y=-92;
 const before=JSON.stringify(p),result=b.addGeneratedManaKimonoHair(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 assert.equal(added.layers.filter(l=>['frontHair','backHair'].includes(l.slot)).length,2);assert.ok(!added.layers.some(l=>l.slot==='ahoge'));
 assert.equal(added.layers.find(l=>l.slot==='frontHair').attachment.x,-79);assert.equal(added.layers.find(l=>l.slot==='hairFlower').attachment.y,-92);
 assert.equal(result.appearanceMatches.hair.items[b.MANA_KIMONO_HAIR_ID],added.id);assert.equal(result.appearanceMatches.backHair.items[b.MANA_KIMONO_HAIR_ID],added.id);
 assert.equal(result.appearanceMatches.hair.items[b.MANA_SILVER_WAVES_ID],current.id);assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));assert.ok(b.validCharacterProject(result));
 assert.equal(b.addGeneratedManaKimonoHair(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('default outfit adds separate garments with fixed sock sides and preserves hair, accessories and gait',()=>{
 const p=b.addGeneratedManaKimonoHair(b.addGeneratedManaSilverWaves(b.addGeneratedManaTwinTails(b.addGeneratedManaSoftBob(b.addGeneratedManaBloomClip(b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture()))))))));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='frontHair').attachment.x=-74;
 const before=JSON.stringify(p),result=b.addGeneratedManaDefaultOutfit(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const clothes=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 assert.equal(JSON.stringify(added.layers.filter(l=>!clothes.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!clothes.includes(l.slot))));
 assert.equal(added.layers.filter(l=>clothes.includes(l.slot)).length,6);assert.ok(b.validCharacterProject(result));
 const near=added.layers.find(l=>l.slot==='nearShoe'),far=added.layers.find(l=>l.slot==='farShoe');
 assert.match(near.image,/white-sock-shoe/);assert.match(far.image,/black-sock-shoe/);
 assert.equal(near.attachment.bone,'nearLeg');assert.equal(far.attachment.bone,'farLeg');
 assert.equal(result.appearanceMatches.outfit.items.default,added.id);assert.equal(JSON.stringify(result.appearanceMatches.hair),JSON.stringify(p.appearanceMatches.hair));
 assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 for(let f=0;f<16;f++)assert.equal(JSON.stringify(b.sampleCharacterAnimation(result.character,result.animations[0],f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 assert.equal(b.addGeneratedManaDefaultOutfit(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('Cloud sailor 2 uses its exact wardrobe identity and preserves the fitted hoodie and all other layers',()=>{
 const p=b.addGeneratedManaDefaultOutfit(b.addGeneratedManaKimonoHair(b.addGeneratedManaSilverWaves(b.addGeneratedManaTwinTails(b.addGeneratedManaSoftBob(b.addGeneratedManaBloomClip(b.addGeneratedManaRoseBow(b.addGeneratedManaGlasses(b.addGeneratedManaHeadset(fixture())))))))));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='nearShoe').attachment.y=33;
 const before=JSON.stringify(p),result=b.addGeneratedManaCloudSailor(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const clothes=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 assert.equal(JSON.stringify(added.layers.filter(l=>!clothes.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!clothes.includes(l.slot))));
 assert.equal(added.layers.filter(l=>clothes.includes(l.slot)).length,6);assert.ok(b.validCharacterProject(result));
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_CLOUD_SAILOR_ID],added.id);assert.equal(result.appearanceMatches.outfit.items.default,current.id);
 assert.equal(JSON.stringify(result.appearanceMatches.hair),JSON.stringify(p.appearanceMatches.hair));assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 for(const slot of ['nearShoe','farShoe']){
  const old=current.layers.find(l=>l.slot===slot).attachment,next=added.layers.find(l=>l.slot===slot).attachment;
  assert.ok(Math.abs(old.y+old.height-next.y-next.height)<1e-8);
 }
 for(let f=0;f<16;f++)assert.equal(JSON.stringify(b.sampleCharacterAnimation(result.character,result.animations[0],f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 assert.equal(b.addGeneratedManaCloudSailor(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('original Cloud sailor gets a distinct match and preserves the fitted Cloud sailor 2 set',()=>{
 const p=b.addGeneratedManaCloudSailor(b.addGeneratedManaDefaultOutfit(fixture()));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='top').attachment.x=193;
 current.layers.find(l=>l.slot==='frontHair').attachment.x=-82;
 const before=JSON.stringify(p),result=b.addGeneratedManaCloudSailorOne(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const clothes=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 assert.equal(JSON.stringify(added.layers.filter(l=>!clothes.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!clothes.includes(l.slot))));
 assert.equal(added.layers.filter(l=>clothes.includes(l.slot)).length,6);assert.equal(added.layers.find(l=>l.slot==='top').attachment.x,193);assert.ok(b.validCharacterProject(result));
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_CLOUD_SAILOR_ONE_ID],added.id);assert.equal(result.appearanceMatches.outfit.items[b.MANA_CLOUD_SAILOR_ID],current.id);assert.notEqual(added.id,current.id);
 assert.equal(JSON.stringify(result.appearanceMatches.hair),JSON.stringify(p.appearanceMatches.hair));assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 for(const slot of ['nearShoe','farShoe']){
  const old=current.layers.find(l=>l.slot===slot).attachment,next=added.layers.find(l=>l.slot===slot).attachment;
  assert.ok(Math.abs(old.y+old.height-next.y-next.height)<1e-8);
 }
 assert.equal(b.addGeneratedManaCloudSailorOne(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('summer dress replaces blouse and skirt with one dress while preserving fitted hair and accessories',()=>{
 const p=b.addGeneratedManaCloudSailorOne(b.addGeneratedManaCloudSailor(b.addGeneratedManaDefaultOutfit(fixture())));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='frontHair').attachment.x=-83;
 const before=JSON.stringify(p),result=b.addGeneratedManaSummerOutfit(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const clothes=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 assert.equal(JSON.stringify(added.layers.filter(l=>!clothes.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!clothes.includes(l.slot))));
 assert.equal(added.layers.filter(l=>clothes.includes(l.slot)).length,5);assert.ok(added.layers.some(l=>l.slot==='dress'));assert.ok(!added.layers.some(l=>l.slot==='top'||l.slot==='bottom'));assert.ok(b.validCharacterProject(result));
 for(const slot of ['nearShoe','farShoe'])assert.match(added.layers.find(l=>l.slot===slot).image,/sandal/);
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_SUMMER_OUTFIT_ID],added.id);assert.equal(result.appearanceMatches.outfit.items[b.MANA_CLOUD_SAILOR_ONE_ID],current.id);
 assert.equal(JSON.stringify(result.appearanceMatches.hair),JSON.stringify(p.appearanceMatches.hair));assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 for(let f=0;f<16;f++)assert.equal(JSON.stringify(b.sampleCharacterAnimation(result.character,result.animations[0],f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 assert.equal(b.addGeneratedManaSummerOutfit(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('kimono gets its own clothing match without changing fitted summer dress or the shared body',()=>{
 const p=b.addGeneratedManaSummerOutfit(b.addGeneratedManaCloudSailorOne(b.addGeneratedManaCloudSailor(b.addGeneratedManaDefaultOutfit(fixture()))));
 const current=p.character.outfits.at(-1);current.layers.find(l=>l.slot==='dress').attachment.x=181;current.layers.find(l=>l.slot==='frontHair').attachment.y=-129;
 const before=JSON.stringify(p),result=b.addGeneratedManaKimonoOutfit(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const clothes=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 assert.equal(JSON.stringify(added.layers.filter(l=>!clothes.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!clothes.includes(l.slot))));
 assert.equal(added.layers.filter(l=>clothes.includes(l.slot)).length,5);assert.equal(added.layers.find(l=>l.slot==='dress').attachment.x,181);assert.ok(b.validCharacterProject(result));
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_KIMONO_OUTFIT_ID],added.id);assert.equal(result.appearanceMatches.outfit.items[b.MANA_SUMMER_OUTFIT_ID],current.id);
 assert.equal(JSON.stringify(result.appearanceMatches.hair),JSON.stringify(p.appearanceMatches.hair));assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 for(let f=0;f<16;f++)assert.equal(JSON.stringify(b.sampleCharacterAnimation(result.character,result.animations[0],f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 assert.equal(b.addGeneratedManaKimonoOutfit(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].outfit,result.outfit);
});

test('Lavender Mist can be added beyond the old twelve-set limit without replacing fitted sets',()=>{
 const p=b.addGeneratedManaKimonoOutfit(b.addGeneratedManaSummerOutfit(b.addGeneratedManaDefaultOutfit(fixture())));
 const source=p.character.outfits.at(-1);
 while(p.character.outfits.length<12)p.character.outfits.push({...JSON.parse(JSON.stringify(source)),id:'retained-'+p.character.outfits.length});
 const current=p.character.outfits.find(o=>o.id===p.outfit);current.layers.find(l=>l.slot==='frontHair').attachment.x=-76;
 const before=JSON.stringify(p),result=b.addGeneratedManaLavenderMist(p),added=result.character.outfits.at(-1);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character.outfits.length,13);assert.equal(result.character.identity,p.character.identity);assert.equal(result.character.bones,p.character.bones);assert.equal(result.animations,p.animations);
 const clothes=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 assert.equal(JSON.stringify(added.layers.filter(l=>!clothes.includes(l.slot))),JSON.stringify(current.layers.filter(l=>!clothes.includes(l.slot))));
 assert.equal(added.layers.filter(l=>clothes.includes(l.slot)).length,6);assert.ok(!added.layers.some(l=>l.slot==='dress'));assert.ok(b.validCharacterProject(result));
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_LAVENDER_MIST_ID],added.id);assert.equal(result.appearanceMatches.outfit.items[b.MANA_KIMONO_OUTFIT_ID],current.id);
 assert.equal(JSON.stringify(result.appearanceMatches.hair),JSON.stringify(p.appearanceMatches.hair));assert.equal(JSON.stringify(result.appearanceMatches.accessory),JSON.stringify(p.appearanceMatches.accessory));
 assert.equal(b.addGeneratedManaLavenderMist(result).character,result.character);
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].character.outfits.length,13);
 while(result.character.outfits.length<b.MAX_CHARACTER_OUTFITS)result.character.outfits.push({...JSON.parse(JSON.stringify(added)),id:'extra-'+result.character.outfits.length});
 assert.ok(b.validCharacterProject(result));result.character.outfits.push({...JSON.parse(JSON.stringify(added)),id:'too-many'});assert.equal(b.validCharacterProject(result),false);
});

test('remaining wardrobe IDs reuse fitted layers and the older kimono does not acquire footwear',()=>{
 const p=b.addGeneratedManaKimonoOutfit(b.addGeneratedManaDefaultOutfit(fixture())),before=JSON.stringify(p);
 const result=b.linkRemainingManaOutfits(p);
 assert.equal(JSON.stringify(p),before);assert.equal(result.character,p.character);assert.equal(result.animations,p.animations);assert.equal(result.outfit,p.outfit);
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_CASUAL_OUTFIT_ID],'mana-layered-cardigan-v1');
 assert.equal(result.appearanceMatches.outfit.items[b.MANA_ORIGINAL_KIMONO_ID],'mana-kimono-outfit-match-v1');assert.ok(b.validCharacterProject(result));
 const resolved=a.resolveCharacterAppearance(result.character,result.appearanceMatches,{hairstyle:'default',outfit:b.MANA_ORIGINAL_KIMONO_ID,accessories:[]}).character.identity;
 assert.ok(resolved.some(l=>l.slot==='dress'));assert.ok(!resolved.some(l=>l.slot==='nearShoe'||l.slot==='farShoe'));
 result.appearanceMatches.outfit.items[b.MANA_CASUAL_OUTFIT_ID]='second';assert.equal(b.linkRemainingManaOutfits(result).appearanceMatches.outfit.items[b.MANA_CASUAL_OUTFIT_ID],'second');
 b.saveCharacterBuilder({version:1,projects:[result],selected:result.id});assert.equal(b.loadCharacterBuilder().projects[0].appearanceMatches.outfit.items[b.MANA_CASUAL_OUTFIT_ID],'second');
});

test('an unmatched hair or outfit falls back to the linked default wardrobe item without phantom accessories',()=>{
 const p=b.addGeneratedManaDefaultOutfit(b.addGeneratedManaHair(b.newCharacterProject('mana','Mana')));
 const result=a.resolveCharacterAppearance(p.character,p.appearanceMatches,{hairstyle:'unmatched-hair',outfit:'unmatched-outfit',accessories:[]});
 assert.equal(result.sources['hair:unmatched-hair'],'mana-default-hair-match-v1');assert.equal(result.sources['backHair:unmatched-hair'],'mana-default-hair-match-v1');
 assert.equal(result.sources['outfit:unmatched-outfit'],'mana-default-outfit-match-v1');assert.ok(!result.character.identity.some(l=>['hairClip','headwear','facewear','hairBow','hairFlower'].includes(l.slot)));
});

