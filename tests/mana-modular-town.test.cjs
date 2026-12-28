const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const stored=new Map(),load=loader({'./persistence':{readStored:k=>stored.get(k)??null,writeStored:(k,v)=>stored.set(k,v),subscribePersistence:()=>()=>{}}});
const b=load('src/core/characterBuilder.ts'),town=load('src/core/manaModularTown.ts');
function project(){return b.addGeneratedManaDefaultOutfit(b.addGeneratedManaHair(b.defaultCharacterLibrary().projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID)));}
const look={hairstyle:'default',outfit:'default',accessories:[]};
test('town composition uses fitted layers and all sixteen original walk keys without mutation',()=>{
 const p=project();p.animations[0].keys={3:{nearArm:{x:192,y:269,angle:7}},11:{nearArm:{x:192,y:269,angle:-7}}};
 const before=JSON.stringify(p),result=town.manaModularTownLook(p,look);
 assert.ok(result);assert.equal(result.character.bones,p.character.bones);assert.equal(result.character.floor,p.character.floor);
 for(let f=0;f<16;f++)assert.equal(JSON.stringify(town.manaTownActionPose(p,'walk',f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 assert.equal(town.manaTownAction(p,'walk').clip.frameMs,70);assert.equal(JSON.stringify(p),before);
});
test('unmatched categories use defaults and an unlinked body is never shown alone',()=>{
 const p=project();assert.ok(town.manaModularTownLook(p,{...look,hairstyle:'new-hair',outfit:'new-outfit'}));
 p.appearanceMatches={};assert.equal(town.manaModularTownLook(p,look),undefined);
});

test('the original fitted X clip is reused even when it was fitted before appearance links existed',()=>{
 const p=project(),before=JSON.stringify(p);
 const result=town.manaModularTownLook(p,{...look,accessories:['cross_hairclip']});
 assert.equal(result.character.identity.filter(l=>l.slot==='hairClip').length,1);assert.equal(JSON.stringify(p),before);
 assert.ok(!town.manaModularTownLook(p,look).character.identity.some(l=>l.slot==='hairClip'));
});
test('unfinished actions use raster fallback and saved action clips can be linked independently',()=>{
 const p=project();assert.equal(town.manaTownAction(p,'unmapped'),undefined);
 p.animations.push({id:'custom-reading',name:'Reading',base:'idle',frames:16,frameMs:130,keys:{},townAction:'read'});
 assert.equal(town.manaTownAction(p,'read').builtin,'read');
 p.animations[1].keys={0:{nearArm:{x:190,y:270,angle:-25}},8:{nearArm:{x:190,y:270,angle:-22}}};
 assert.equal(town.manaTownAction(p,'read').clip.id,'custom-reading');assert.equal(town.manaTownAction(p,'walk').clip.id,'walk');
 assert.ok(b.validCharacterProject(p));b.saveCharacterBuilder({version:1,projects:[p],selected:p.id});assert.equal(b.loadCharacterBuilder().projects[0].animations[1].townAction,'read');
});
test('town renderer uses approved modular actions while original mode and modular nap retain outer transforms',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),ui=load('src/components/ManaTownImage.tsx'),p=project();
 const render=(mode,pose='idle',style={scale:'-1 1'})=>renderToStaticMarkup(React.createElement(ui.ManaTownAppearanceContext.Provider,{value:{mode,project:p,look:town.manaModularTownLook(p,look)}},React.createElement(ui.default,{'data-activity-pose':pose,src:`./companion-room/mana_${pose}_1.webp`,alt:'Mini Mana',style})));
 const idle=render('modular');assert.match(idle,/data-modular-town="mana"/);assert.match(idle,/data-slot="frontHair"/);assert.match(idle,/scale:-1 1/);
 assert.match(render('modular','walk'),/data-animation-ms="70"/);
 const reading=render('modular','read');assert.match(reading,/data-animation-ms="160"/);assert.match(reading,/data-slot="heldProp"/);assert.match(reading,/mana-reading-v1\/book.png/);
 assert.doesNotMatch(render('original','read'),/data-slot="heldProp"/);
 const original=render('original');assert.doesNotMatch(original,/data-modular-town=/);assert.match(original,/mana-template-v2\/mana-idle.webp/);
 const sleep=render('modular','sleep',{transform:'rotate(12deg)'});assert.match(sleep,/data-modular-town=/);assert.match(sleep,/rotate\(12deg\)/);assert.match(sleep,/data-animation-ms="220"/);assert.match(sleep,/mana-sleep-v1\/closed-eyes.png/);
 const originalSleep=render('original','sleep',{transform:'rotate(12deg)'});assert.doesNotMatch(originalSleep,/data-modular-town=/);assert.match(originalSleep,/mana-template-v2\/mana-sleep.webp/);
 const nap=render('modular','nap',{transform:'rotate(12deg)'});assert.match(nap,/data-modular-town=/);assert.match(nap,/rotate\(12deg\)/);
 const blink=render('modular','blink');assert.match(blink,/closed-eyes.png/);assert.doesNotMatch(blink,/rotate\(-90\)/);
});

test('approved reading exactly retains preview movements and never changes saved fittings or walk',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character;
 const reading=town.manaTownActionCharacter(looked,'read');
 assert.equal(town.manaTownActionCharacter(looked,'walk'),looked);
 assert.equal(reading.identity.filter(l=>l.slot==='heldProp').length,1);
 const prop=reading.identity.find(l=>l.slot==='heldProp');assert.equal(prop.attachment.x,246);assert.equal(prop.attachment.y,287);assert.equal(prop.attachment.width,74);assert.equal(prop.order,12.2);
 for(const original of looked.identity){const active=reading.identity.find(l=>l.slot===original.slot);assert.equal(active.image,original.image);assert.equal(active.attachment,original.attachment);}
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'read',f),base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false),sway=Math.sin(f/16*Math.PI*2);
  assert.equal(pose.nearArm.angle,base.nearArm.angle-65+sway*.25);assert.equal(pose.farArm.angle,base.farArm.angle-55+sway*.25);assert.equal(pose.head.angle,base.head.angle+8+sway*.35);
  for(const bone of ['root','nearLeg','farLeg'])assert.equal(JSON.stringify(pose[bone]),JSON.stringify(base[bone]));
  assert.equal(JSON.stringify(town.manaTownActionPose(p,'walk',f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 }
 assert.equal(town.manaTownAction(p,'read').frameMs,160);assert.equal(JSON.stringify(p),before);
});

test('Mana rendering preference survives validation and defaults to the requested modular mode',()=>{
 const settings=load('src/core/settings.ts');
 assert.equal(settings.validateSettings({manaTownAvatar:'original'}).manaTownAvatar,'original');
 assert.equal(settings.validateSettings({manaTownAvatar:'modular'}).manaTownAvatar,'modular');
 assert.equal(settings.validateSettings({manaTownAvatar:'invalid'}).manaTownAvatar,'modular');
});

test('approved sleep and blink reuse the closed-eye expression without touching saved fittings or walk',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character;
 const head=looked.identity.find(l=>l.slot==='head'),sleep=town.manaTownActionCharacter(looked,'sleep');
 assert.match(head.blinkImage,/mana-sleep-v1\/closed-eyes.png/);assert.equal(head.image,p.character.identity.find(l=>l.slot==='head').image);
 for(const original of looked.identity){const active=sleep.identity.find(l=>l.slot===original.slot);assert.equal(active.attachment,original.attachment);assert.equal(active.order,original.order);if(original.slot!=='head')assert.equal(active.image,original.image);}
 assert.equal(sleep.identity.find(l=>l.slot==='head').image,head.blinkImage);assert.equal(sleep.identity.find(l=>l.slot==='head').blinkImage,undefined);
 assert.equal(town.manaTownActionTransform(p,'sleep'),'translate(221.5 221.5) rotate(-90) translate(-225 -300)');assert.equal(town.manaTownActionTransform(p,'walk'),undefined);assert.equal(town.manaTownActionTransform(p,'blink'),undefined);
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'sleep',f),base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false),breath=Math.sin(f/16*Math.PI*2);
  assert.equal(pose.root.y,base.root.y-breath*.35);assert.equal(pose.head.angle,base.head.angle+35+breath*.1);assert.equal(pose.nearArm.angle,base.nearArm.angle-12+breath*.12);assert.equal(pose.farArm.angle,base.farArm.angle+8-breath*.12);
  for(const bone of ['nearLeg','farLeg'])assert.equal(JSON.stringify(pose[bone]),JSON.stringify(base[bone]));
  assert.equal(JSON.stringify(town.manaTownActionPose(p,'walk',f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 }
 assert.equal(town.manaTownAction(p,'sleep').frameMs,220);assert.equal(JSON.stringify(p),before);
 assert.equal(JSON.stringify(town.manaTownActionPose(p,'blink',0)),JSON.stringify(town.manaTownActionPose(p,'idle',0)));
});

test('corrected wave matches the approved poses and leaves original fittings, arm and walk untouched',()=>{
 const p=project(),before=JSON.stringify(p),base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false),looked=town.manaModularTownLook(p,look).character;
 const wave=town.manaTownActionCharacter(looked,'wave');assert.equal(town.manaTownAction(p,'wave').frameMs,130);assert.equal(town.manaTownActionTransform(p,'wave'),undefined);
 assert.match(wave.identity.find(l=>l.slot==='nearArm').image,/mana-wave-v1\/open-palm-arm.png/);
 for(const original of looked.identity){const active=wave.identity.find(l=>l.slot===original.slot);assert.equal(active.attachment,original.attachment);assert.equal(active.order,original.order);if(original.slot!=='nearArm')assert.equal(active.image,original.image);}
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'wave',f);assert.equal(pose.nearArm.angle,base.nearArm.angle+115+Math.sin(f/16*Math.PI*2)*4.5);
  for(const bone of ['root','head','farArm','nearLeg','farLeg'])assert.equal(JSON.stringify(pose[bone]),JSON.stringify(base[bone]));
  assert.equal(town.manaTownActionBlink(p,'wave',f),f===11);assert.equal(town.manaTownActionBlink(p,'walk',f),false);
  assert.equal(JSON.stringify(town.manaTownActionPose(p,'walk',f)),JSON.stringify(b.sampleCharacterAnimation(p.character,p.animations[0],f)));
 }
 assert.equal(town.manaTownActionCharacter(looked,'idle'),looked);assert.equal(JSON.stringify(p),before);
 const fs=require('fs');assert.equal(fs.readFileSync('public/companion-room/modular-v1/mana-wave-v1/open-palm-arm.png').toString('base64'),fs.readFileSync('work/town-events/mana-modular-wave-preview-v2/wave-arm.png').toString('base64'));
});

test('approved thinking keeps all fitted pictures and attachments, matches all poses and preserves walk',()=>{
 const p=project(),before=JSON.stringify(p),base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false),looked=town.manaModularTownLook(p,look).character,thinking=town.manaTownActionCharacter(looked,'think');
 assert.equal(town.manaTownAction(p,'think').frameMs,180);assert.equal(town.manaTownActionTransform(p,'think'),undefined);
 for(const original of looked.identity){const active=thinking.identity.find(l=>l.slot===original.slot);assert.equal(active.image,original.image);assert.equal(active.attachment,original.attachment);assert.equal(active.order,original.slot==='nearArm'?14:original.slot==='nearSleeve'?14.1:original.order);}
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'think',f),sway=Math.sin(f/16*Math.PI*2);
  assert.equal(pose.nearArm.angle,base.nearArm.angle-(140+sway*.8));assert.equal(pose.head.angle,base.head.angle+4+sway*.25);
  for(const bone of ['root','farArm','nearLeg','farLeg'])assert.deepEqual(pose[bone],base[bone]);
  assert.equal(town.manaTownActionBlink(p,'think',f),f===11);
  assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(town.manaTownActionCharacter(looked,'walk'),looked);assert.equal(JSON.stringify(p),before);
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),ui=load('src/components/ManaTownImage.tsx');
 const render=mode=>renderToStaticMarkup(React.createElement(ui.ManaTownAppearanceContext.Provider,{value:{mode,project:p,look:town.manaModularTownLook(p,look)}},React.createElement(ui.default,{'data-activity-pose':'think',src:'./companion-room/mana_think_1.webp',alt:'Mini Mana'})));
 assert.match(render('modular'),/data-animation-ms="180"/);assert.doesNotMatch(render('original'),/data-modular-town=/);
});

test('approved watering preserves fitted artwork and all walking keys while animating the can and stream',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false);
 assert.equal(town.manaTownAction(p,'water').frameMs,180);assert.equal(town.manaTownActionTransform(p,'water'),undefined);
 for(let f=0;f<16;f++){
  const active=town.manaTownActionCharacter(looked,'water',f),pose=town.manaTownActionPose(p,'water',f),sway=Math.sin(f/16*Math.PI*2);
  for(const original of looked.identity){const l=active.identity.find(l=>l.slot===original.slot);assert.equal(l.image,original.image);assert.equal(l.attachment,original.attachment);}
  assert.equal(pose.nearArm.angle,base.nearArm.angle-(90+sway*1.2));assert.equal(pose.head.angle,base.head.angle+5+sway*.2);
  for(const bone of ['root','farArm','nearLeg','farLeg'])assert.deepEqual(pose[bone],base[bone]);
  assert.equal(active.identity.find(l=>l.slot==='heldProp').attachment.angle,30+sway*1.2);assert.ok(active.identity.find(l=>l.slot==='waterStream').image.startsWith('data:image/svg+xml,'));
  assert.equal(town.manaTownActionBlink(p,'water',f),f===11);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(town.manaTownActionCharacter(looked,'idle'),looked);assert.equal(JSON.stringify(p),before);
 const fs=require('fs');assert.ok(fs.readFileSync('public/companion-room/modular-v1/mana-water-v1/watering-can.png').equals(fs.readFileSync('work/town-events/mana-modular-water-preview-v1/watering-can.png')));
});

test('approved sketching retains all fitted artwork, animates the pencil with the hand and preserves walk',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false);
 assert.equal(town.manaTownAction(p,'sketch').frameMs,180);assert.equal(town.manaTownActionTransform(p,'sketch'),undefined);
 for(let f=0;f<16;f++){
  const active=town.manaTownActionCharacter(looked,'sketch',f),pose=town.manaTownActionPose(p,'sketch',f),phase=f/16*Math.PI*2,stroke=Math.sin(phase*2)*1.5;
  for(const original of looked.identity){const l=active.identity.find(l=>l.slot===original.slot);assert.equal(l.image,original.image);assert.equal(l.attachment,original.attachment);}
  assert.equal(pose.nearArm.angle,base.nearArm.angle-(90+stroke));assert.equal(pose.head.angle,base.head.angle+8+Math.sin(phase)*.2);
  for(const bone of ['root','farArm','nearLeg','farLeg'])assert.deepEqual(pose[bone],base[bone]);
  const pencil=active.identity.find(l=>l.slot==='sketchPencil'),a=-stroke*Math.PI/180;
  assert.equal(pencil.attachment.x,249+(60*Math.cos(a)-28*Math.sin(a)-60));assert.ok(pencil.image.startsWith('data:image/svg+xml,'));
  assert.equal(town.manaTownActionBlink(p,'sketch',f),f===11);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(town.manaTownActionCharacter(looked,'idle'),looked);assert.equal(JSON.stringify(p),before);
 const fs=require('fs');assert.ok(fs.readFileSync('public/companion-room/modular-v1/mana-sketch-v1/sketchbook.png').equals(fs.readFileSync('work/town-events/mana-modular-sketch-preview-v1/sketchbook.png')));
});


test('approved working retains fittings, supports the laptop and preserves every saved walk frame',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false);
 assert.equal(town.manaTownAction(p,'work').frameMs,180);assert.equal(town.manaTownActionTransform(p,'work'),undefined);
 const active=town.manaTownActionCharacter(looked,'work');
 for(const original of looked.identity){const l=active.identity.find(l=>l.slot===original.slot);assert.equal(l.image,original.image);assert.equal(l.attachment,original.attachment);}
 const laptop=active.identity.find(l=>l.slot==='heldProp');assert.equal(laptop.attachment.x,225);assert.equal(laptop.attachment.y,285);assert.equal(laptop.attachment.width,103);
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'work',f),phase=f/16*Math.PI*2;
  assert.equal(pose.nearArm.angle,base.nearArm.angle-(75+Math.sin(phase*2)*1.2));assert.equal(pose.head.angle,base.head.angle+6+Math.sin(phase)*.2);
  for(const bone of ['root','farArm','nearLeg','farLeg'])assert.deepEqual(pose[bone],base[bone]);
  assert.equal(town.manaTownActionBlink(p,'work',f),f===11);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(town.manaTownActionCharacter(looked,'idle'),looked);assert.equal(JSON.stringify(p),before);
 const fs=require('fs');assert.ok(fs.readFileSync('public/companion-room/modular-v1/mana-work-v1/laptop.png').equals(fs.readFileSync('work/town-events/mana-modular-work-preview-v1/laptop.png')));
});

test('window-gazing retains all layers and fittings and preserves every saved walk frame',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false);
 assert.equal(town.manaTownAction(p,'window').frameMs,220);assert.equal(town.manaTownActionTransform(p,'window'),undefined);assert.equal(town.manaTownActionCharacter(looked,'window'),looked);
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'window',f),breath=Math.sin(f/16*Math.PI*2);
  assert.equal(pose.head.angle,base.head.angle-(4+breath*.2));assert.equal(pose.nearArm.angle,base.nearArm.angle-(8+breath*.2));assert.equal(pose.farArm.angle,base.farArm.angle+3);
  for(const bone of ['root','nearLeg','farLeg'])assert.deepEqual(pose[bone],base[bone]);
  assert.equal(town.manaTownActionBlink(p,'window',f),f===11);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(JSON.stringify(p),before);
});

test('approved playing retains fitted parts and leaves every walking frame unchanged',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false),active=town.manaTownActionCharacter(looked,'play');
 assert.equal(town.manaTownAction(p,'play').frameMs,180);assert.equal(town.manaTownActionTransform(p,'play'),undefined);
 for(const original of looked.identity){const l=active.identity.find(l=>l.slot===original.slot);assert.equal(l.image,original.image);assert.equal(l.attachment,original.attachment);assert.equal(l.order,original.slot==='nearArm'?14:original.slot==='nearSleeve'?14.1:original.order);}
 const prop=active.identity.find(l=>l.slot==='heldProp');assert.equal(prop.attachment.x,245);assert.equal(prop.attachment.y,316);assert.equal(prop.attachment.width,60);
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'play',f),phase=f/16*Math.PI*2;
  assert.equal(pose.nearArm.angle,base.nearArm.angle-(75+Math.sin(phase*2)*.5));assert.equal(pose.head.angle,base.head.angle+7+Math.sin(phase)*.2);
  for(const bone of ['root','farArm','nearLeg','farLeg'])assert.deepEqual(pose[bone],base[bone]);
  assert.equal(town.manaTownActionBlink(p,'play',f),f===11);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(town.manaTownActionCharacter(looked,'idle'),looked);assert.equal(JSON.stringify(p),before);
 const fs=require('fs');assert.ok(fs.readFileSync('public/companion-room/modular-v1/mana-play-v1/console.png').equals(fs.readFileSync('work/town-events/mana-modular-play-preview-v1/console.png')));
});

test('approved dragging reuses every fitted layer and preserves walking and original mode',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false);
 assert.equal(town.manaTownAction(p,'drag').frameMs,150);assert.equal(town.manaTownActionCharacter(looked,'drag'),looked);
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'drag',f),sway=Math.sin(f/16*Math.PI*2);
  assert.equal(pose.nearArm.angle,base.nearArm.angle+22+sway*1.5);assert.equal(pose.farArm.angle,base.farArm.angle-(18-sway*1.5));
  assert.equal(pose.nearLeg.angle,base.nearLeg.angle+6+sway*1.2);assert.equal(pose.farLeg.angle,base.farLeg.angle-(4-sway*1.2));
  for(const bone of ['root','head'])assert.deepEqual(pose[bone],base[bone]);
  assert.equal(town.manaTownActionTransform(p,'drag',f),`translate(0 ${-4+sway*.5}) rotate(${sway*1.5} 225 250)`);
  assert.equal(town.manaTownActionBlink(p,'drag',f),f===11);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(town.manaTownActionTransform(p,'walk'),undefined);assert.equal(JSON.stringify(p),before);
});

test('napping keeps the approved head nod, closed eyes and chair tilt without altering fittings or walking',()=>{
 const p=project(),before=JSON.stringify(p),looked=town.manaModularTownLook(p,look).character,base=load('src/core/modularCharacter.ts').sampleModularPose(p.character,false),active=town.manaTownActionCharacter(looked,'nap');
 assert.equal(town.manaTownAction(p,'nap').frameMs,240);assert.equal(town.manaTownActionTransform(p,'nap'),'rotate(-6 225 335)');
 for(const original of looked.identity){const l=active.identity.find(l=>l.slot===original.slot);assert.equal(l.image,original.image);assert.equal(l.attachment,original.attachment);}
 for(let f=0;f<16;f++){
  const pose=town.manaTownActionPose(p,'nap',f),breath=Math.sin(f/16*Math.PI*2);
  assert.equal(pose.head.angle,base.head.angle+12+breath*.3);assert.equal(pose.nearArm.angle,base.nearArm.angle-(50+breath*.2));assert.equal(pose.farArm.angle,base.farArm.angle-breath*.15);
  assert.equal(pose.nearLeg.angle,base.nearLeg.angle-15);assert.equal(pose.farLeg.angle,base.farLeg.angle-15);assert.deepEqual(pose.root,base.root);
  assert.equal(town.manaTownActionBlink(p,'nap',f),true);assert.deepEqual(town.manaTownActionPose(p,'walk',f),b.sampleCharacterAnimation(p.character,p.animations[0],f));
 }
 assert.equal(JSON.stringify(p),before);
});

test('Mana chair registration follows moved, resized and mirrored seats without changing routes',()=>{
 const {manaChairSpritePlacement}=load('src/core/manaBedSprite.ts'),a=manaChairSpritePlacement({x:576,y:295,width:113}),b=manaChairSpritePlacement({x:600,y:365,width:150,mirrored:true});
 assert.ok(Math.abs(a.point.x-632)<1);assert.ok(Math.abs(a.point.y-358)<1);assert.equal(b.point.x,675);assert.equal(b.point.y,449);assert.equal(b.facing,-1);assert.equal(a.facing,1);assert.equal(a.transform,'translate(-50%, -80%)');
 const rest=manaChairSpritePlacement({x:576,y:295,width:113},'rest');
 assert.deepEqual(rest.point,a.point);assert.equal(rest.transform,'translate(-50%, -88%)');
 const fs=require('fs');assert.match(fs.readFileSync('src/components/LivingSpace.tsx','utf8'),/chair:\{label:'Rest by the beanbag',pose:'rest'/);
});
