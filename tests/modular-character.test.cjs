const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{modularLayers,modularOutfit,sampleModularPose,validateModularCharacter}=load('src/core/modularCharacter.ts');
const layer=(slot,bone='root',order=0)=>({slot,image:'test.webp',order,attachment:{bone,x:0,y:0,width:10,height:10}});
const rig={id:'fixture',name:'Fixture',version:1,release:'review',canvas:443,floor:435,standingHeight:420,bones:Object.fromEntries(['root','head','nearArm','farArm','nearLeg','farLeg'].map(bone=>[bone,{x:100,y:100}])),identity:[layer('head','head',5),layer('body')],outfits:[{id:'usual',name:'Usual',layers:[layer('dress','root',2),layer('nearSleeve','nearArm',4)]},{id:'dress-only',name:'Dress only',layers:[layer('dress','root',2)]}],defaultOutfit:'usual',supportedPoses:['idle','blink','walk']};
test('modular clothing changes without changing identity, attachment geometry or animation',()=>{
 assert.deepEqual([...validateModularCharacter(rig)],[]);
 assert.equal(modularOutfit(rig,'missing').id,'usual');
 const usual=modularLayers(rig),changed=modularLayers(rig,'dress-only');
 assert.equal(usual.find(l=>l.slot==='head'),changed.find(l=>l.slot==='head'));
 assert.ok(usual.some(l=>l.slot==='nearSleeve'));assert.ok(!changed.some(l=>l.slot==='nearSleeve'));
 assert.ok(usual.every((l,i)=>!i||l.order>=usual[i-1].order));
});
test('the shared gait locks head and torso while opposite limbs actually exchange the lead',()=>{
 const first=sampleModularPose(rig,true,0),opposite=sampleModularPose(rig,true,8),idle=sampleModularPose(rig,false);
 for(let frame=0;frame<16;frame++){
  const pose=sampleModularPose(rig,true,frame);assert.deepEqual({...pose.head},{...idle.head});assert.deepEqual({...pose.root},{...idle.root});
  assert.equal(pose.nearLeg.angle,-pose.farLeg.angle);assert.equal(pose.nearArm.angle,-pose.farArm.angle);
  assert.equal(Math.sign(pose.nearArm.angle),-Math.sign(pose.nearLeg.angle));
 }
 assert.equal(first.nearLeg.angle,-opposite.nearLeg.angle);assert.equal(first.farLeg.angle,-opposite.farLeg.angle);
 assert.deepEqual(sampleModularPose(rig,true,16),first);
});

test('right-facing walk moves planted feet left and lifts each forward recovery step',()=>{
 const idle=sampleModularPose(rig,false),footX=(pose,bone)=>pose[bone].x-80*Math.sin(pose[bone].angle*Math.PI/180);
 for(const [stance,recovery,frames]of [['farLeg','nearLeg',[1,2,3,4,5,6,7]],['nearLeg','farLeg',[9,10,11,12,13,14,15]]]){
  let previous;
  for(const frame of frames){const pose=sampleModularPose(rig,true,frame);
   assert.equal(pose[stance].y,idle[stance].y,'stance hip has no recovery lift');assert.ok(pose[recovery].y<idle[recovery].y,'forward foot is lifted');
   const x=footX(pose,stance);if(previous!==undefined)assert.ok(x<previous,'grounded foot travels toward screen-left');previous=x;
  }
 }
});
test('invalid modular outfit definitions are rejected before rendering',()=>{
 assert.ok(validateModularCharacter({...rig,defaultOutfit:'missing'}).length);
 assert.ok(validateModularCharacter({...rig,outfits:[{id:'usual',name:'Usual',layers:[layer('head')]}]}).some(e=>e.includes('duplicate head')));
 assert.ok(validateModularCharacter({...rig,outfits:[{id:'usual',name:'Usual',layers:[{...layer('dress'),attachment:{bone:'root',x:0,y:0,width:0,height:10}}]}]}).length);
});

test('Luna has real independent outfit assets and remains gated for review',()=>{
 const fs=require('node:fs'),{modularCharacterPrototypes,worldModularCharacter}=load('src/core/modularCharacters.ts'),luna=modularCharacterPrototypes.luna;
 assert.deepEqual([...validateModularCharacter(luna)],[]);assert.equal(luna.release,'review');assert.equal(worldModularCharacter('luna','idle',false),undefined);
 const identity=new Set(luna.identity.map(l=>l.slot));assert.ok(identity.has('head'));assert.ok(identity.has('body'));assert.ok(!identity.has('dress'));assert.ok(!identity.has('headwear'));
 for(const outfit of luna.outfits)for(const layer of modularLayers(luna,outfit.id)){
  assert.ok(fs.existsSync(layer.image.replace('./','public/')),layer.image);
  if(layer.blinkImage)assert.ok(fs.existsSync(layer.blinkImage.replace('./','public/')));
  assert.ok(Math.abs(layer.attachment.width/layer.attachment.height)>0);
 }
 const usual=modularLayers(luna,'usual'),dress=modularLayers(luna,'dress-only');
 assert.ok(usual.some(l=>l.slot==='top'));assert.ok(!dress.some(l=>l.slot==='top'));
 for(const slot of ['head','body','nearLeg','farLeg'])assert.equal(usual.find(l=>l.slot===slot),dress.find(l=>l.slot===slot));
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Sprite=load('src/components/ModularCharacterSprite.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Sprite,{character:luna,outfit:'missing',walking:true,frame:8,facing:-1}));
 assert.match(html,/data-outfit="usual"/);assert.match(html,/data-walking="true"/);assert.match(html,/scale:-1 1/);assert.match(html,/data-slot="headwear"/);
});
