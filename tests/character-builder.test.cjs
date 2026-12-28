const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const stored=new Map(),load=loader({'./persistence':{readStored:k=>stored.get(k)??null,writeStored:(k,v)=>stored.set(k,v),flushPersistence:async()=>{}}}),b=load('src/core/characterBuilder.ts');
test('builder projects retain part placement, clothing and custom animation through saving and reopening',()=>{
 const library=b.defaultCharacterLibrary(),p=library.projects[0];
 library.projects[0]=b.editProjectLayer(p,'head',l=>({...l,attachment:{...l.attachment,x:-72.5}}));
 library.projects[0].animations[0].keys={0:{nearArm:{x:185,y:207,angle:30}},8:{nearArm:{x:185,y:207,angle:-30}}};
 assert.equal(b.validCharacterProject(library.projects[0]),true);b.saveCharacterBuilder(library);
 const reopened=b.loadCharacterBuilder();assert.equal(reopened.projects[0].character.identity.find(l=>l.slot==='head').attachment.x,-72.5);
 assert.equal(b.sampleCharacterAnimation(reopened.projects[0].character,reopened.projects[0].animations[0],4).nearArm.angle,0);
 assert.equal(p.character.identity.find(l=>l.slot==='head').attachment.x,-82,'template is never mutated');
});
test('each keyed bone interpolates across wraparound and takes the short rotation path',()=>{
 const p=b.newCharacterProject(),c=p.animations[0];c.keys={0:{head:{x:200,y:120,angle:179}},8:{head:{x:240,y:120,angle:-179}}};
 const halfway=b.sampleCharacterAnimation(p.character,c,4),wrap=b.sampleCharacterAnimation(p.character,c,12);
 assert.equal(halfway.head.x,220);assert.ok(Math.abs(halfway.head.angle)===180);assert.equal(wrap.head.x,220);
 assert.notEqual(halfway.nearLeg.angle,b.sampleCharacterAnimation(p.character,c,0).nearLeg.angle,'unkeyed legs retain the base walk');
 for(let f=0;f<16;f++)assert.ok(Math.abs(b.sampleCharacterAnimation(p.character,c,f).head.angle)<=180);
});
test('new residents start blank rather than inheriting Luna’s adult artwork',()=>{
 const p=b.newCharacterProject('mana','Mana',true);assert.equal(p.character.id,'mana');assert.equal(p.character.identity.length,0);assert.equal(p.character.outfits[0].layers.length,0);assert.equal(p.baseCoverage,'opaque-underlayers');assert.equal(p.character.release,'review');assert.ok(b.validCharacterProject(p));
});
test('project import rejects unsafe image URLs, invalid animation values and duplicate slots',()=>{
 for(const image of ['https://example.com/tracker.png','javascript:alert(1)','data:image/svg+xml;base64,AAAA','./companion-room/../secret.webp']){
  const p=b.editProjectLayer(b.newCharacterProject(),'head',l=>({...l,image}));assert.equal(b.validCharacterProject(p),false,image);
 }
 const p=b.newCharacterProject();p.animations[0].keys={0:{head:{x:NaN,y:0,angle:0}}};assert.equal(b.validCharacterProject(p),false);
 const duplicate=b.newCharacterProject();duplicate.character.identity.push(duplicate.character.identity[0]);assert.equal(b.validCharacterProject(duplicate),false);
 assert.throws(()=>b.saveCharacterBuilder({version:1,selected:p.id,projects:[p]}),/invalid/);
});
test('drag deltas follow the selected joint and proportion-locked resize stays within limits',()=>{
 const d=b.builderLocalDelta(20,0,90);assert.ok(Math.abs(d.x)<.0001);assert.equal(d.y,-20);
 const l=b.newCharacterProject().character.identity[0],resized=b.resizeBuilderPart(l,'height',1000,true);
 assert.ok(resized.attachment.height<=1000&&resized.attachment.width<=1000);
 assert.ok(Math.abs(resized.attachment.width/resized.attachment.height-l.attachment.width/l.attachment.height)<.0001);
});
test('builder data is included in backups while older backups gain a default project',()=>{
 const backup=load('src/core/backup.ts'),library=b.defaultCharacterLibrary();b.saveCharacterBuilder(library);
 const snapshot=backup.snapshotBackup();assert.ok(snapshot.data[b.CHARACTER_BUILDER_KEY].projects.length);
 assert.equal(backup.validateBackup(JSON.stringify(snapshot)).data[b.CHARACTER_BUILDER_KEY].selected,'luna');
 delete snapshot.data[b.CHARACTER_BUILDER_KEY];assert.equal(backup.validateBackup(JSON.stringify(snapshot)).data[b.CHARACTER_BUILDER_KEY].projects[0].character.name,'Luna');
});

test('layer reordering preserves artwork, changes the active outfit and keeps other outfits intact',()=>{
 const p=b.newCharacterProject('luna','Luna'),source=p.character.identity.find(l=>l.slot==='head');
 const result=b.reorderBuilderLayer(p,'head','body');
 assert.notEqual(result.character.identity.find(l=>l.slot==='head').order,source.order);
 assert.equal(result.character.identity.find(l=>l.slot==='head').image,source.image);
 assert.equal(b.validCharacterProject(result),true);
 assert.equal(b.reorderBuilderLayer(p,'head','head'),p);
});

test('Mana cleanup preset is added beside saved work and later cleanup edits are never replaced',()=>{
 const luna=b.newCharacterProject();luna.character.name='My edited Luna';
 stored.set(b.CHARACTER_BUILDER_KEY,JSON.stringify({version:1,projects:[luna],selected:'luna'}));
 const library=b.loadCharacterBuilder(),mana=library.projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID);
 assert.ok(mana);assert.ok(b.validCharacterProject(mana));assert.equal(mana.character.identity.length,6);
 assert.equal(library.selected,'luna');assert.equal(library.projects[0].character.name,'My edited Luna');
 const front=mana.character.identity.find(l=>l.slot==='nearArm');assert.match(front.image,/mana-base-v1\/arm-right-matched-v3.webp$/);
 library.projects[library.projects.indexOf(mana)]=b.editProjectLayer(mana,'nearArm',l=>({...l,attachment:{...l.attachment,x:-18.5}}));
 b.saveCharacterBuilder(library);const reopened=b.loadCharacterBuilder();
 assert.equal(reopened.projects.filter(p=>p.id===b.MANA_BASE_PROJECT_ID).length,1);
 assert.equal(reopened.projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID).character.identity.find(l=>l.slot==='nearArm').attachment.x,-18.5);
 const world=load('src/core/modularCharacters.ts');assert.equal(world.worldModularCharacter('mana','idle',false),undefined);
});

test('approved back arm refreshes bundled Mana projects without changing other parts or custom placement',()=>{
 const library=b.defaultCharacterLibrary(),mana=library.projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID);
 const arm=mana.character.identity.find(l=>l.slot==='farArm');arm.image='./companion-room/modular-v1/mana-base-v1/arm-left.webp';
 arm.attachment={...arm.attachment,x:-22.5,y:3,width:31,height:77,angle:9};arm.order=-3;
 const other=JSON.stringify(mana.character.identity.filter(l=>l.slot!=='farArm')),attachment={...arm.attachment};
 b.saveCharacterBuilder(library);const updated=b.loadCharacterBuilder().projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID),next=updated.character.identity.find(l=>l.slot==='farArm');
 assert.match(next.image,/arm-left-straight-v2\.webp$/);assert.equal(JSON.stringify(next.attachment),JSON.stringify(attachment));assert.equal(next.order,-3);
 assert.equal(JSON.stringify(updated.character.identity.filter(l=>l.slot!=='farArm')),other);
 b.saveCharacterBuilder({...library,projects:library.projects.map(p=>p.id===updated.id?updated:p)});
 assert.equal(JSON.stringify(b.loadCharacterBuilder().projects.find(p=>p.id===updated.id)),JSON.stringify(updated));
});

test('back-arm refresh preserves custom cleanup artwork and fits untouched legacy dimensions',()=>{
 const library=b.defaultCharacterLibrary(),mana=library.projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID),arm=mana.character.identity.find(l=>l.slot==='farArm');
 arm.image='data:image/png;base64,AAAA';arm.originalImage='./companion-room/modular-v1/mana-base-v1/arm-left.webp';
 b.saveCharacterBuilder(library);assert.equal(JSON.stringify(b.loadCharacterBuilder().projects.find(p=>p.id===mana.id)),JSON.stringify(mana));
 arm.image='./companion-room/modular-v1/mana-base-v1/arm-left.webp';arm.attachment.width=28;arm.attachment.height=80;
 b.saveCharacterBuilder(library);const refreshed=b.loadCharacterBuilder().projects.find(p=>p.id===mana.id).character.identity.find(l=>l.slot==='farArm');
 assert.equal(refreshed.attachment.x,arm.attachment.x);assert.equal(refreshed.attachment.height,80);assert.ok(refreshed.attachment.width>28);
});

test('matching-arm refresh updates only the bundled front arm and preserves both arm placements',()=>{
 const library=b.defaultCharacterLibrary(),mana=library.projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID),front=mana.character.identity.find(l=>l.slot==='nearArm');
 front.image='./companion-room/modular-v1/mana-base-v1/arm-right-original-v2.webp';front.attachment.x=-21;front.attachment.angle=6;
 const other=JSON.stringify(mana.character.identity.filter(l=>l.slot!=='nearArm')),position=JSON.stringify(front.attachment);
 b.saveCharacterBuilder(library);const reopened=b.loadCharacterBuilder().projects.find(p=>p.id===mana.id),restored=reopened.character.identity.find(l=>l.slot==='nearArm');
 assert.match(restored.image,/arm-right-matched-v3\.webp$/);assert.equal(JSON.stringify(restored.attachment),position);assert.equal(JSON.stringify(reopened.character.identity.filter(l=>l.slot!=='nearArm')),other);
 front.image='data:image/png;base64,AAAA';b.saveCharacterBuilder(library);assert.equal(b.loadCharacterBuilder().projects.find(p=>p.id===mana.id).character.identity.find(l=>l.slot==='nearArm').image,front.image);
});

test('part mirrors survive saving and reopening without moving the part or changing other layers',()=>{
 const library=b.defaultCharacterLibrary(),mana=library.projects.find(p=>p.id===b.MANA_BASE_PROJECT_ID),before=mana.character.identity.find(l=>l.slot==='nearArm');
 const flipped=b.editProjectLayer(mana,'nearArm',l=>({...l,attachment:{...l.attachment,flipX:true,flipY:true,angle:35}}));
 library.projects[library.projects.indexOf(mana)]=flipped;b.saveCharacterBuilder(library);
 const reopened=b.loadCharacterBuilder().projects.find(p=>p.id===mana.id),a=reopened.character.identity.find(l=>l.slot==='nearArm').attachment;
 assert.equal(a.flipX,true);assert.equal(a.flipY,true);assert.equal(a.angle,35);assert.equal(a.x,before.attachment.x);assert.equal(a.y,before.attachment.y);assert.equal(a.width,before.attachment.width);
 assert.equal(JSON.stringify(reopened.character.identity.filter(l=>l.slot!=='nearArm')),JSON.stringify(mana.character.identity.filter(l=>l.slot!=='nearArm')));
 for(const flipX of [-1,'true',null])assert.equal(b.validCharacterProject(b.editProjectLayer(mana,'nearArm',l=>({...l,attachment:{...l.attachment,flipX}}))),false);
 assert.ok(b.validCharacterProject(mana),'old projects without mirror flags still work');
});

test('group movement preserves one world-space delta across rotated joints and mirrored parts',()=>{
 const project=b.newCharacterProject('mana','Mana'),pose=b.sampleCharacterAnimation(project.character,project.animations[0],0);
 pose.nearArm.angle=90;pose.farArm.angle=-35;
 const withFlip=b.editProjectLayer(project,'nearArm',l=>({...l,attachment:{...l.attachment,flipX:true,angle:25}}));
 const moved=b.moveProjectLayers(withFlip,['nearArm','farArm'],32,-14,pose);
 for(const slot of ['nearArm','farArm']){const before=withFlip.character.identity.find(l=>l.slot===slot),after=moved.character.identity.find(l=>l.slot===slot),dx=after.attachment.x-before.attachment.x,dy=after.attachment.y-before.attachment.y,r=pose[before.attachment.bone].angle*Math.PI/180;
  assert.ok(Math.abs(dx*Math.cos(r)-dy*Math.sin(r)-32)<1e-8);assert.ok(Math.abs(dx*Math.sin(r)+dy*Math.cos(r)+14)<1e-8);
  assert.equal(after.attachment.angle,before.attachment.angle);assert.equal(after.attachment.flipX,before.attachment.flipX);
 }
 assert.equal(JSON.stringify(moved.character.identity.filter(l=>!['nearArm','farArm'].includes(l.slot))),JSON.stringify(withFlip.character.identity.filter(l=>!['nearArm','farArm'].includes(l.slot))));
 assert.equal(b.validCharacterProject(moved),true);assert.equal(b.moveProjectLayers(project,[],20,10,pose),project);
});

test('group movement stops together at a part-position boundary and leaves other outfits alone',()=>{
 const project=b.newCharacterProject('mana','Mana');project.character.outfits.push({id:'other',name:'Other',layers:[{slot:'top',image:'',order:8,attachment:{bone:'root',x:10,y:20,width:50,height:50}}]});
 const near=project.character.identity.find(l=>l.slot==='nearArm'),far=project.character.identity.find(l=>l.slot==='farArm');near.attachment.x=999;far.attachment.x=50;
 const pose=b.sampleCharacterAnimation(project.character,{...project.animations[0],base:'idle'},0),moved=b.moveProjectLayers(project,['nearArm','farArm','top'],20,40,pose);
 assert.equal(moved.character.identity.find(l=>l.slot==='nearArm').attachment.x,1000);assert.equal(moved.character.identity.find(l=>l.slot==='farArm').attachment.x,51);
 assert.equal(moved.character.identity.find(l=>l.slot==='nearArm').attachment.y-near.attachment.y,2);assert.equal(JSON.stringify(moved.character.outfits),JSON.stringify(project.character.outfits));
 assert.ok(b.validCharacterProject(moved));
});

test('front hair, ahoge and clip remain independent editable layers through saving',()=>{
 const mana=b.newCharacterProject('mana','Independent layer test'),library={version:1,projects:[mana],selected:mana.id};
 const make=(slot,order)=>({slot,image:'data:image/png;base64,AAAA',order,attachment:{bone:'head',x:0,y:0,width:20,height:20}});
 mana.character.identity.push(make('frontHair',11),make('ahoge',12));mana.character.outfits[0].layers.push(make('hairClip',13));
 assert.ok(b.validCharacterProject(mana));b.saveCharacterBuilder(library);const reopened=b.loadCharacterBuilder().projects.find(p=>p.id===mana.id);
 const updated=b.editProjectLayer(reopened,'hairClip',l=>({...l,attachment:{...l.attachment,x:9}}));
 assert.equal(updated.character.outfits[0].layers.find(l=>l.slot==='hairClip').attachment.x,9);
 assert.equal(updated.character.identity.find(l=>l.slot==='frontHair').attachment.x,0);assert.equal(updated.character.identity.find(l=>l.slot==='ahoge').attachment.x,0);
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Sprite=load('src/components/ModularCharacterSprite.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Sprite,{character:updated.character,hiddenSlots:['hairClip']}));
 assert.match(html,/data-slot="frontHair"/);assert.match(html,/data-slot="ahoge"/);assert.doesNotMatch(html,/data-slot="hairClip"/);
});

test('adding Mana clothing preserves a newly cleaned base and does not reinstall edited layers',()=>{
 const mana=b.newCharacterProject('mana','My new base');mana.id=b.MANA_BASE_PROJECT_ID;
 mana.character.identity[0].image='data:image/png;base64,AAAA';
 const original=JSON.stringify(mana.character),walk=JSON.stringify(mana.animations);
 stored.set(b.CHARACTER_BUILDER_KEY,JSON.stringify({version:1,projects:[mana],selected:mana.id}));
 const library=b.loadCharacterBuilder(),added=library.projects[0],outfit=added.character.outfits.find(o=>o.id===added.outfit);
 assert.equal(JSON.stringify({...added.character,outfits:mana.character.outfits}),original);
 assert.equal(JSON.stringify(added.animations),walk);assert.equal(outfit.layers.length,10);assert.ok(b.validCharacterProject(added));
 outfit.layers.find(l=>l.slot==='hairClip').attachment.x=12;
 b.saveCharacterBuilder(library);const reopened=b.loadCharacterBuilder().projects[0];
 assert.equal(reopened.character.outfits.length,2);assert.equal(reopened.character.outfits[1].layers.find(l=>l.slot==='hairClip').attachment.x,12);
});
