const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');const load=loader(),catalog=load('src/core/wardrobeCatalog.ts'),w=load('src/core/townWardrobe.ts'),{validateRoom}=load('src/core/companionRoom.ts');
for(const [owner,title,label,slot=2]of [['soren','Red Buoy Rashguard','Red Buoy'],['mallow','Garden-Leaf Suit','Garden Leaf'],['fenn','Sea-Route Suit','Sea Route'],['corin','Sea-Glass Panels','Sea Glass'],['rhea','Knotwork Suit','Knotwork'],['solene','Seamline Suit','Seamline'],['tavi','Seafoam Buoy Set','Seafoam Buoy'],['ellis','Quiet-Cove Rashguard','Quiet Cove'],['soren','Tiny-Sail Trunks','Tiny Sail',3],['mallow','Citrus-Blossom Swim Set','Citrus Blossom',3],['corin','Ceramic-Glaze Suit','Ceramic Glaze',3],['rhea','Handmade-Card Swim Set','Handmade Card',3],['solene','Fabric-Pattern Swim Set','Fabric Pattern',3],['tavi','Route-Card Swim Set','Route Card',3],['ellis','Scenic-Detour Swim Set','Scenic Detour',3],['fenn','Paper-Boat Swim Set','Paper Boat',3]]){
const item=catalog.wardrobeItem(owner+':swimsuit-'+slot),art=catalog.wearableArt(item);
test(label+': all 28 installed files retain measured hashes and separate land/swim registration',()=>{
 assert.equal(item.price,24+(slot-1)*4);assert.equal(item.name,title);assert.equal(art.canvas,512);assert.equal(art.swimCanvas,640);assert.deepEqual(art.swimAnchor,[440,220]);assert.equal(art.swim.length,8);
 const dir='../work/town-events/wardrobe-expansion-v1/'+owner+'-swimsuit-'+slot+'-runtime-v1/';const record=require(dir+'installation.json'),v=require(dir+'runtime-verification.json');assert.equal(record.installed.length,28);assert.ok(v.walkHeightSpread<=6);
 for(const f of record.installed){const bytes=fs.readFileSync(f.path),size=f.pose.startsWith('swim-')?640:512;assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),f.sha256);assert.equal(v.framesMeasured.find(m=>m.name===f.pose).sha256,f.sha256);}
});
test(label+': purchase/reload preserves chosen swimsuit and restores daily clothing after coast',()=>{
 const presence={active:true,area:'market',point:{x:42,y:76},walking:false},people={solene:{...presence,point:load('src/core/coastResidents.ts').coastResidents.solene.point}};
 let initial=validateRoom(null); initial=w.buyClothing(initial,owner+':outfit-1','clothing:red-buoy-daily','aishi',presence,'2026-12-18T03:00:00Z',people).room; initial.wardrobe=w.equipClothing(initial.wardrobe,owner,owner+':outfit-1'); const daily=owner+':outfit-1',before=initial.economy.balances.aishi;
 const bought=w.buyClothing(initial,item.id,'clothing:red-buoy-test','aishi',presence,'2026-12-18T04:00:00Z',people);assert.equal(bought.error,undefined);
 let room=validateRoom(JSON.parse(JSON.stringify({...bought.room,wardrobe:w.equipClothing(bought.room.wardrobe,owner,item.id)})));
 assert.equal(w.clothingFor(room.wardrobe,owner,'park').id,daily);
 for(const area of ['beach','swimming-cove']){room.wardrobe=w.updateClothingVisit(room.wardrobe,owner,area,.9);assert.equal(w.clothingFor(room.wardrobe,owner,area).id,item.id);}
 room=validateRoom(JSON.parse(JSON.stringify(room)));room.wardrobe=w.updateClothingVisit(room.wardrobe,owner,'market');assert.equal(w.clothingFor(room.wardrobe,owner,'market').id,daily);room.economy.receipts=[];
 assert.equal(w.buyClothing(room,item.id,'clothing:red-buoy-retry','aishi',presence,'2026-12-18T05:00:00Z',people).room,room);assert.equal(room.economy.balances.aishi,before-item.price);
});
test(label+': actual renderer selects every swimming phase and both facings',()=>{
 let frame=0,elapsed=0;const durations=load('src/core/aishiSwimming.ts').AISHI_SWIM_DURATIONS,jsx=(type,props)=>({type,props});
 const Sprite=loader({react:{useEffect(){},useState:value=>[typeof value==='number'?elapsed:value,()=>{}]},'react/jsx-runtime':{jsx,jsxs:jsx},'./useWalkFrame':{useWalkFrame:()=>frame}})('src/components/WardrobeSprite.tsx').default;
 for(frame=0;frame<8;frame++){for(const facing of [-1,1]){const node=Sprite({art,walking:true,swimming:true,facing,name:owner});assert.equal(node.props.src,art.swim[frame]);assert.equal(node.props['data-swim-frame'],frame);assert.equal(node.props['data-walking'],undefined);assert.equal(node.props.style.scale,`${facing} 1`);}elapsed+=durations[frame];}
});

}
