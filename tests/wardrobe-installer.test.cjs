const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {installPackage}=require('../scripts/install-wardrobe-package.cjs');
const {frameNames}=require('../scripts/wardrobe-stage-validation.cjs');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function replacement(f){
 installPackage(f.root,'soren');
 const previous=JSON.parse(fs.readFileSync(path.join(f.root,f.base,'installation.json')));
 f.write('docs/manaverse/wardrobe-runtime-jobs.json',{soren:{slug:'soren-reviewed-v2',name:'Weatherwise Harbor Jacket',replacesInstallation:f.base+'installation.json'}});
 return previous;
}
function fixture(t){
 const temp=path.resolve(os.tmpdir()),root=fs.mkdtempSync(path.join(temp,'mana-wardrobe-install-'));
 t.after(()=>{if(path.dirname(root)!==temp||!path.basename(root).startsWith('mana-wardrobe-install-'))throw new Error('Unexpected fixture root');fs.rmSync(root,{recursive:true,force:true});});
 const write=(name,value)=>{const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='object'?JSON.stringify(value):value);};
 const base='work/town-events/wardrobe-expansion-v1/soren-outfit-2-runtime-v1/';
 const frames=frameNames.map(name=>{const bytes='fixture source '+name,pngPath=base+name+'.png';write(pngPath,bytes);return {name,pngPath,pngSha256:hash(bytes)};});
 write('docs/manaverse/wardrobe-runtime-jobs.json',{soren:{slug:'soren-reviewed',name:'Weatherwise Harbor Jacket'}});
 write('src/core/wardrobeAssets.json',{unrelated:{ready:true}});
 write(base+'packaging.json',{item:'soren:outfit-2',frames});
 write(base+'staged-verification.json',{item:'soren:outfit-2',frames:20,canvas:512,walkFloor:495,walkHeightSpread:4,allCornersTransparent:true,noClippedFigures:true,framesMeasured:frames.map(frame=>({name:frame.name,sha256:frame.pngSha256,bounds:[100,frame.name==='walk-8'?71:75,300,495],height:frame.name==='walk-8'?424:420}))});
 return {root,write,base,target:path.join(root,'public/companion-room/wardrobe-v1/soren-reviewed'),manifest:path.join(root,'src/core/wardrobeAssets.json')};
}
test('installer copies a complete verified package and preserves other manifest entries',t=>{
 const f=fixture(t);assert.deepEqual(installPackage(f.root,'soren'),{item:'soren:outfit-2',frames:20});
 assert.equal(fs.readdirSync(f.target).length,20);
 const assets=JSON.parse(fs.readFileSync(f.manifest));assert.deepEqual(assets.unrelated,{ready:true});assert.equal(assets['soren:outfit-2'].walk.length,8);
 assert.doesNotThrow(()=>installPackage(f.root,'soren'));
});

test('versioned replacement verifies prior evidence and preserves old files',t=>{
 const f=fixture(t),previous=replacement(f);
 assert.deepEqual(installPackage(f.root,'soren'),{item:'soren:outfit-2',frames:20});
 assert.equal(fs.readdirSync(f.target).length,20);
 assert.match(JSON.parse(fs.readFileSync(f.manifest))['soren:outfit-2'].idle,/soren-reviewed-v2/);
 for(const old of previous.installed)assert.equal(hash(fs.readFileSync(path.join(f.root,old.path))),old.sha256);
 assert.doesNotThrow(()=>installPackage(f.root,'soren'));
});

test('replacement rejects changed final prior sprite before copying or changing manifest',t=>{
 const f=fixture(t),previous=replacement(f),before=fs.readFileSync(f.manifest,'utf8');
 f.write(previous.installed.at(-1).path,'changed prior sprite');
 assert.throws(()=>installPackage(f.root,'soren'),/Prior installed source changed/);
 assert.equal(fs.existsSync(f.target+'-v2'),false);assert.equal(fs.readFileSync(f.manifest,'utf8'),before);
});

test('replacement rejects a stale prior manifest before any destination write',t=>{
 const f=fixture(t);replacement(f);
 const assets=JSON.parse(fs.readFileSync(f.manifest));assets['soren:outfit-2'].idle='changed manifest';f.write('src/core/wardrobeAssets.json',assets);
 assert.throws(()=>installPackage(f.root,'soren'),/Replacement manifest no longer matches/);
 assert.equal(fs.existsSync(f.target+'-v2'),false);assert.deepEqual(JSON.parse(fs.readFileSync(f.manifest)),assets);
});
test('a changed final source is rejected before creating any runtime files',t=>{
 const f=fixture(t),before=fs.readFileSync(f.manifest,'utf8');f.write(f.base+'walk-8.png','changed after measurements');
 assert.throws(()=>installPackage(f.root,'soren'),/Source changed walk-8/);
 assert.equal(fs.existsSync(f.target),false);assert.equal(fs.readFileSync(f.manifest,'utf8'),before);
});
test('a conflict in the final destination leaves earlier files untouched',t=>{
 const f=fixture(t);f.write('public/companion-room/wardrobe-v1/soren-reviewed/walk-8.png','existing approved sprite');
 assert.throws(()=>installPackage(f.root,'soren'),/different installed asset/);
 assert.deepEqual(fs.readdirSync(f.target),['walk-8.png']);assert.equal(fs.readFileSync(path.join(f.target,'walk-8.png'),'utf8'),'existing approved sprite');
});
test('a conflicting manifest entry is rejected before copying files',t=>{
 const f=fixture(t),existing={unrelated:{ready:true},'soren:outfit-2':{idle:'approved-other-version'}};f.write('src/core/wardrobeAssets.json',existing);
 assert.throws(()=>installPackage(f.root,'soren'),/another manifest entry/);
 assert.equal(fs.existsSync(f.target),false);assert.deepEqual(JSON.parse(fs.readFileSync(f.manifest)),existing);
});
test('an Outfit 3 job routes to its own directory and retains installed Outfit 2',t=>{
 const f=fixture(t);installPackage(f.root,'soren');
 const before=JSON.parse(fs.readFileSync(f.manifest))['soren:outfit-2'];
 const base3='work/town-events/wardrobe-expansion-v1/soren-outfit-3-runtime-v1/';
 const oldRecord=JSON.parse(fs.readFileSync(path.join(f.root,f.base,'packaging.json'))),oldVerification=JSON.parse(fs.readFileSync(path.join(f.root,f.base,'staged-verification.json')));
 f.write(base3+'packaging.json',{...oldRecord,item:'soren:outfit-3'});f.write(base3+'staged-verification.json',{...oldVerification,item:'soren:outfit-3'});
 f.write('docs/manaverse/wardrobe-runtime-jobs.json',{soren3:{owner:'soren',outfit:3,runtimeDirectory:'soren-outfit-3-runtime-v1',slug:'soren-third',name:'Third outfit'}});
 assert.deepEqual(installPackage(f.root,'soren3'),{item:'soren:outfit-3',frames:20});
 const assets=JSON.parse(fs.readFileSync(f.manifest));assert.deepEqual(assets['soren:outfit-2'],before);assert.match(assets['soren:outfit-3'].idle,/soren-third/);
 assert.equal(fs.readdirSync(path.join(f.root,'public/companion-room/wardrobe-v1/soren-third')).length,20);
});
test('an Outfit 3 job rejects an Outfit 2 record before writing files',t=>{
 const f=fixture(t),before=fs.readFileSync(f.manifest,'utf8');
 f.write('docs/manaverse/wardrobe-runtime-jobs.json',{soren3:{owner:'soren',outfit:3,runtimeDirectory:'soren-outfit-2-runtime-v1',slug:'soren-third',name:'Third outfit'}});
 assert.throws(()=>installPackage(f.root,'soren3'),/Mismatched package owner/);assert.equal(fs.existsSync(f.target),false);assert.equal(fs.existsSync(path.join(f.root,'public')),false);assert.equal(fs.readFileSync(f.manifest,'utf8'),before);
});
