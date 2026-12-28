const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {frameNamesFor,validateStage}=require('../scripts/wardrobe-stage-validation.cjs');
const {installPackage}=require('../scripts/install-wardrobe-package.cjs');
const {packagePlan}=require('../scripts/package-wardrobe-svg.cjs');
const {auditBundle}=require('../scripts/wardrobe-bundle-audit.cjs');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'mana-swimsuit-'));
 t.after(()=>{if(path.dirname(root)!==path.resolve(os.tmpdir())||!path.basename(root).startsWith('mana-swimsuit-'))throw new Error('Unexpected fixture root');fs.rmSync(root,{recursive:true,force:true});});
 const write=(name,value)=>{const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='object'?JSON.stringify(value):value);};
 const item='soren:swimsuit-2',base='work/town-events/wardrobe-expansion-v1/soren-swimsuit-2-runtime-v1/';
 const frames=frameNamesFor(item).map(name=>{const bytes='unique reviewed '+name,pngPath=base+name+'.png';write(pngPath,bytes);return {name,pngPath,pngSha256:crypto.createHash('sha256').update(bytes).digest('hex')};});
 const record={item,frames,swimCanvas:640,swimAnchor:[440,220]};
 const verified={item,frames:28,canvas:512,walkFloor:495,walkHeightSpread:0,swimCanvas:640,swimAnchor:[440,220],allCornersTransparent:true,noClippedFigures:true,framesMeasured:frames.map(f=>({name:f.name,sha256:f.pngSha256,bounds:f.name.startsWith('swim-')?[200,80,560,320]:[100,75,300,495],height:f.name.startsWith('swim-')?240:420,...(f.name.startsWith('swim-')?{canvas:640}:{})}))};
 write('docs/manaverse/wardrobe-runtime-jobs.json',{sorenSwim2:{owner:'soren',kind:'swimsuit',outfit:2,slug:'soren-red-buoy-rashguard',name:'Red Buoy Rashguard',runtimeDirectory:'soren-swimsuit-2-runtime-v1'}});
 write('src/core/wardrobeAssets.json',{unrelated:{ready:true}});write(base+'packaging.json',record);write(base+'staged-verification.json',verified);
 return {root,write,item,base,record,verified};
}
test('a swimsuit requires all twenty land frames plus eight distinct measured swimming frames',t=>{
 const f=fixture(t);assert.doesNotThrow(()=>validateStage(f.record,f.verified));
 assert.throws(()=>validateStage({...f.record,frames:f.record.frames.slice(0,20)},{...f.verified,frames:20}),/required|Incomplete/);
 const last=f.verified.framesMeasured.at(-1),duplicate=f.verified.framesMeasured.at(-2).sha256;
 const frames=f.record.frames.map(x=>x.name===last.name?{...x,pngSha256:duplicate}:x),framesMeasured=f.verified.framesMeasured.map(x=>x.name===last.name?{...x,sha256:duplicate}:x);
 assert.throws(()=>validateStage({...f.record,frames},{...f.verified,framesMeasured}),/Repeated swimming/);
});
test('swimming registration and measured canvas are checked without relaxing land floor checks',t=>{
 const f=fixture(t);
 for(const patch of [{swimCanvas:512},{swimAnchor:[320,320]}])assert.throws(()=>validateStage(f.record,{...f.verified,...patch}),/swimming registration/);
 for(const patch of [{canvas:512},{bounds:[200,80,640,320]}])assert.throws(()=>validateStage(f.record,{...f.verified,framesMeasured:f.verified.framesMeasured.map(x=>x.name==='swim-8'?{...x,...patch}:x)}),/geometry/);
 assert.throws(()=>validateStage(f.record,{...f.verified,framesMeasured:f.verified.framesMeasured.map(x=>x.name==='walk-8'?{...x,bounds:[100,75,300,494],height:419}:x)}),/geometry/);
});
test('installer publishes all 28 swimsuit URLs and their swimming anchor atomically',t=>{
 const f=fixture(t);assert.deepEqual(installPackage(f.root,'sorenSwim2'),{item:f.item,frames:28});
 const assets=JSON.parse(fs.readFileSync(path.join(f.root,'src/core/wardrobeAssets.json'))),art=assets[f.item];
 assert.equal(art.walk.length,8);assert.equal(art.swim.length,8);assert.equal(art.swimCanvas,640);assert.deepEqual(art.swimAnchor,[440,220]);assert.equal(assets.unrelated.ready,true);
 assert.doesNotThrow(()=>installPackage(f.root,'sorenSwim2'));
});
test('a changed final swimming source leaves the manifest and destination untouched',t=>{
 const f=fixture(t),before=fs.readFileSync(path.join(f.root,'src/core/wardrobeAssets.json'),'utf8');f.write(f.base+'swim-8.png','stale');
 assert.throws(()=>installPackage(f.root,'sorenSwim2'),/Source changed swim-8/);assert.equal(fs.existsSync(path.join(f.root,'public')),false);assert.equal(fs.readFileSync(path.join(f.root,'src/core/wardrobeAssets.json'),'utf8'),before);
});
test('packager preserves 640px swimming geometry and rejects a clipped final swimming frame before writes',t=>{
 const f=fixture(t),output=path.join(f.root,'export'),plan={item:f.item,canvas:512,floor:495,swimCanvas:640,swimAnchor:[440,220],frames:f.record.frames.map(x=>({name:x.name,source:'public/companion-room/wardrobe-v1/tavi-route-card-day/idle.png',sourceSize:[512,512],figureBounds:x.name.startsWith('swim-')?[200,80,560,320]:[90,20,400,495],scale:1,x:0,y:0,clip:[0,0,512,512]}))};
 const result=packagePlan(plan,output);assert.equal(result.frames.length,28);assert.equal(result.frames.at(-1).canvas,640);assert.match(fs.readFileSync(path.join(output,'swim-8.svg'),'utf8'),/width="640" height="640"/);
 const before=fs.readFileSync(path.join(output,'idle.svg'),'utf8');plan.frames.at(-1).figureBounds=[200,80,641,320];assert.throws(()=>packagePlan(plan,output),/Clipped runtime frame swim-8/);assert.equal(fs.readFileSync(path.join(output,'idle.svg'),'utf8'),before);
});
test('bundle audit verifies swimming URLs and rejects a stale final swimming PNG',t=>{
 const f=fixture(t);installPackage(f.root,'sorenSwim2');const record=JSON.parse(fs.readFileSync(path.join(f.root,f.base,'installation.json')));
 f.write('docs/manaverse/wardrobe-review-candidates.json',{installedPackages:[{item:f.item,installation:f.base+'installation.json'}]});
 for(const frame of record.installed)f.write(frame.path.replace(/^public\//,'dist/'),fs.readFileSync(path.join(f.root,frame.path)).toString());
 assert.equal(auditBundle(f.root,path.join(f.root,'dist')).frames,28);
 f.write(record.installed.at(-1).path.replace(/^public\//,'dist/'),'stale');assert.throws(()=>auditBundle(f.root,path.join(f.root,'dist')),/stale runtime bundle.*swim-8/);
});
