const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {auditBundle}=require('../scripts/wardrobe-bundle-audit.cjs'),{frameNames}=require('../scripts/wardrobe-stage-validation.cjs');
function fixture(t){
 const temp=path.resolve(os.tmpdir()),root=fs.mkdtempSync(path.join(temp,'mana-wardrobe-bundle-'));
 t.after(()=>{if(path.dirname(root)!==temp||!path.basename(root).startsWith('mana-wardrobe-bundle-'))throw new Error('Unexpected fixture root');fs.rmSync(root,{recursive:true,force:true});});
 const write=(name,value)=>{const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='object'?JSON.stringify(value):value);};
 const url=name=>'./companion-room/reviewed/'+name+'.png';
 const art={idle:url('idle'),blink:url('blink'),walk:Array.from({length:8},(_,i)=>url('walk-'+(i+1))),poses:Object.fromEntries(frameNames.slice(2,12).map(name=>[name,url(name)])),ready:true,canvas:512};
 const installed=frameNames.map(pose=>{const bytes='reviewed frame '+pose,relative='companion-room/reviewed/'+pose+'.png';write('public/'+relative,bytes);write('dist/'+relative,bytes);return {pose,path:'public/'+relative,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};});
 write('installation.json',{item:'rhea:outfit-2',art,installed});
 write('docs/manaverse/wardrobe-review-candidates.json',{installedPackages:[{item:'rhea:outfit-2',installation:'installation.json'}]});
 write('src/core/wardrobeAssets.json',{'rhea:outfit-2':art});
 return {root,write,art,bundle:path.join(root,'dist')};
}
test('bundle audit verifies every selected installed frame against the actual production files',t=>{
 const f=fixture(t),report=auditBundle(f.root,f.bundle);assert.equal(report.packages,1);assert.equal(report.frames,20);assert.equal(report.publicAndBundleHashesMatch,true);
});
test('bundle audit rejects a stale final walk PNG',t=>{
 const f=fixture(t);f.write('dist/companion-room/reviewed/walk-8.png','stale export');assert.throws(()=>auditBundle(f.root,f.bundle),/stale runtime bundle.*walk-8/);
});
test('bundle audit rejects a missing exported PNG',t=>{
 const f=fixture(t);assert.throws(()=>auditBundle(f.root,path.join(f.root,'unbuilt')),/ENOENT/);
});
test('bundle audit rejects a manifest that no longer selects the installed package',t=>{
 const f=fixture(t);f.write('src/core/wardrobeAssets.json',{'rhea:outfit-2':{...f.art,walk:[...f.art.walk.slice(0,7),f.art.walk[0]]}});assert.throws(()=>auditBundle(f.root,f.bundle),/manifest differs/);
});
