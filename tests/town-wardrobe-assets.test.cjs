const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),load=loader(),catalog=load('src/core/wardrobeCatalog.ts'),economy=load('src/core/townEconomy.ts');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const newerCoastResidents=['soren','mallow','fenn','rhea','corin','solene','ellis','tavi'];
test('all 208 numbered paid sets have standing, blink, ten land actions, eight real walk frames and swimming where needed',()=>{
 const paid=catalog.wardrobeCatalog.filter(i=>/:(outfit|swimsuit)-/.test(i.id));assert.equal(paid.length,208);
 for(const item of paid){const art=catalog.wearableArt(item);assert.ok(art,item.id);assert.ok(!art.landActionsPending,item.id);assert.equal(art.walk.length,8,item.id);assert.equal(new Set(art.walk.map(u=>hash('public/'+u.replace(/^\.\//,'')))).size,8,item.id+' repeated frames');
  const urls=[art.idle,art.blink,...art.walk,...['think','wave','read','sketch','work','window','sleep','drag','rest','play'].map(p=>art.poses[p]),...(item.kind==='swimsuit'?art.swim:[])];
  assert.equal(urls.length,item.kind==='swimsuit'?28:20,item.id);for(const url of urls){assert.ok(url,item.id);assert.ok(fs.statSync('public/'+url.replace(/^\.\//,'')).size>1000,url);}
 }
});
test('all 26 currently equipped default swimsuits have complete walking and swimming cycles',()=>{
 for(const id of economy.economyActors){const item=catalog.wardrobeItem(id+':beach-default'),art=catalog.wearableArt(item);assert.ok(art,id);assert.equal(art.swim.length,8,id);assert.ok(!art.landActionsPending,id);assert.equal(art.walk.length,8,id);}
 for(const id of ['mana','nova'])assert.ok(catalog.wearableArt(catalog.wardrobeItem(id+':beach-alternate')));
});
test('Nova uses the exact accepted land preview while preserving approved standing, swimming and scale',()=>{
 const record=require('../work/town-events/nova-gothic-land-installed-v1/installation.json'),art=catalog.wardrobeAssets['nova:beach-default'];
 assert.equal(record.installed.length,19);
 for(const item of record.installed){assert.equal(hash(item.runtime),item.sha256,item.pose);assert.equal(hash(item.preview),item.sha256,item.pose);}
 for(const [path,digest]of Object.entries(record.protectedHashes))assert.equal(hash(path),digest,path);
 for(const key of ['idle','swim','canvas','swimCanvas','swimAnchor'])assert.equal(JSON.stringify(art[key]),JSON.stringify(record.previousArt[key]),key);
 assert.equal(JSON.stringify(art.walk),JSON.stringify(record.currentArt.walk));
 for(const action of ['think','wave','read','sketch','work','window','sleep','drag','rest','play'])assert.ok(art.poses[action],action);
});
test('the 18 original approved starter swimming frames remain byte-identical to their reviewed sources',()=>{
 const starterOwners=economy.economyActors.filter(id=>!newerCoastResidents.includes(id));assert.equal(starterOwners.length,18);
 for(const id of starterOwners){const art=catalog.wardrobeAssets[id+':beach-default'];const source=id==='aishi'?'public/companion-room/aishi-swimming-v3':`work/town-events/resident-swimming-previews-v1/${id}${id==='mana'?'-frilly':id==='nova'?'-gothic':''}`;
  for(let i=0;i<8;i++)assert.equal(hash('public/'+art.swim[i].replace(/^\.\//,'')),hash(source+`/swim-${i+1}.png`),id+' frame '+(i+1));
 }
});
