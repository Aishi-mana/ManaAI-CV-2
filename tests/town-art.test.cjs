const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
test('the reviewed refresh covers every planned art family and records the shipped files',()=>{
 const manifest=require('../docs/manaverse/town-art-refresh-manifest.json'),crypto=require('node:crypto');
 assert.equal(manifest.primaryJobs.length,76);
 const counts=manifest.primaryJobs.reduce((all,job)=>(all[job.kind]=(all[job.kind]??0)+1,all),{});
 assert.deepEqual(counts,{scene:35,object:16,resident:10,portrait:11,player:1,mana:3});
 for(const asset of manifest.assets)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(asset.path.replace('./','public/'))).digest('hex'),asset.sha256,asset.path);
 for(const source of ['luna-sketch.webp','luna-window.webp','lyra-bottle.webp','children/mira-sketch.webp','children/mira-wave.webp','children/mira-leaf.webp','children/mira-rest.webp'])assert.ok(manifest.poseRefreshes.some(job=>job.source===source));
});
test('bundled style redirects resolve once and preserve personal images',()=>{
 const manifest=require('../src/core/townArtManifest.json'),{townArt,townArtCss}=loader()('src/core/townArt.ts');
 for(const [source,target] of Object.entries(manifest)){
  assert.ok(fs.existsSync(target.replace('./','public/')),target);
  const resolved=townArt(target);assert.equal(townArt(source),resolved);assert.equal(townArt(resolved),resolved);
  assert.ok(fs.existsSync(resolved.replace('./','public/')));
  assert.equal(townArtCss(`url("${source}")`),`url("${resolved}")`);
 }
 for(const source of ['data:image/png;base64,personal','blob:personal','https://example.com/avatar.png','./my-saved-photo.webp'])assert.equal(townArt(source),source);
 assert.equal(townArt(undefined),undefined);
});
test('walking starts locally, advances in order, and cleans up for interruptions',()=>{
 let effect,current,interval,timer,removed=false;
 const media={matches:false,addEventListener(){},removeEventListener(){removed=true;}},document={visibilityState:'visible'};
 const load=loader({react:{useState:initial=>[initial,value=>{current=typeof value==='function'?value(current):value;}],useEffect:run=>{effect=run;}}},{window:{matchMedia:()=>media,setInterval:run=>{interval=run;return 1;}},document,clearInterval:id=>{timer=id;}});
 const {useWalkFrame}=load('src/components/useWalkFrame.ts');
 useWalkFrame(true,true,8,90);const cleanup=effect();assert.equal(current,0);
 for(let i=1;i<=8;i++){interval();assert.equal(current,i%8);}
 document.visibilityState='hidden';interval();assert.equal(current,0);document.visibilityState='visible';interval();assert.equal(current,1);
 cleanup();assert.equal(timer,1);assert.ok(removed);
 useWalkFrame(false);effect();assert.equal(current,0);
 media.matches=true;interval=undefined;useWalkFrame(true);effect();assert.equal(interval,undefined);
});
