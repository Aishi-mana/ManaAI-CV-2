const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),catalog=load('src/core/wardrobeCatalog.ts'),wardrobe=load('src/core/townWardrobe.ts');
const {validateRoom}=load('src/core/companionRoom.ts');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

for(const [owner,title,slot=2]of [['tavi','Route-Card Day'],['fenn','Mapmaker’s Green Layers'],['corin','Clay-Workshop Apron'],['ellis','Shaded-Route Layers'],['soren','Weatherwise Harbor Jacket'],['mallow','Herb-Garden Wrap'],['rhea','Ribbon Workshop'],['solene','Pocket-First Set'],['rhea','Cardmaker’s Day',3],['solene','Pattern-Sampler',3],['tavi','Quiet-Coast Weekend',3],['fenn','Binding-Bench Apron',3],['soren','Model-Boat Afternoon',3],['mallow','Orchard Flowers',3],['corin','Sea-Glass Walk',3],['ellis','Landmark Sketch Day',3],['tavi','Study-and-Repair Layers',4],['fenn','Story Exchange',4],['rhea','Color Study',4],['solene','Shop-Floor Ease',4],['mallow','Seasonal Crate',4],['soren','Tide-Chart Notes',4],['corin','Careful Repair',4],['ellis','Scenic Detour',4],['tavi','Keyless Afternoon',5],['fenn','Lantern-Tale Dress',5],['ellis','Rest-Stop Weekend',5],['rhea','Thoughtful Errands',5],['solene','After-Hours Linen',5],['soren','Quiet Breakwater',5],['mallow','Harvest Picnic',5],['corin','Pottery Gallery',5]]){
 const item=catalog.wardrobeItem(owner+':outfit-'+slot),art=catalog.wearableArt(item);
 const job=require('../docs/manaverse/wardrobe-runtime-jobs.json')[slot===2?owner:owner+slot];
 const runtimeDirectory=job.runtimeDirectory??owner+'-outfit-'+slot+'-runtime-v1';
 const record=require('../work/town-events/wardrobe-expansion-v1/'+runtimeDirectory+'/installation.json');
test(title+': twenty reviewed raster frames use the existing land-canvas contract',()=>{
 assert.equal(item.name,title);assert.equal(item.price,28+(slot-1)*4);assert.equal(art.canvas,512);
 assert.equal(record.installed.length,20);
 const measured=require('../work/town-events/wardrobe-expansion-v1/'+runtimeDirectory+'/runtime-verification.json');
 for(const frame of record.installed){
  assert.equal(hash(frame.path),frame.sha256,frame.pose);
  const bytes=fs.readFileSync(frame.path);assert.equal(bytes.readUInt32BE(16),512);assert.equal(bytes.readUInt32BE(20),512);
  assert.equal(measured.framesMeasured.find(m=>m.name===frame.pose).sha256,frame.sha256);
 }
 assert.equal(measured.walkFloor,495);assert.ok(measured.walkHeightSpread<=6);assert.equal(measured.allCornersTransparent,true);
});

test(title+': purchase/equip/reload and coast restoration conserve ownership and coins',()=>{
 const presence={active:true,area:'market',point:{x:42,y:76},walking:false};
 const people={solene:{...presence,point:load('src/core/coastResidents.ts').coastResidents.solene.point}};
 const initial=validateRoom(null),before=initial.economy.balances.aishi;
 const result=wardrobe.buyClothing(initial,item.id,'clothing:route-card-test','aishi',presence,'2026-12-18T04:00:00Z',people);
 assert.equal(result.error,undefined);assert.equal(result.room.economy.balances.aishi,before-item.price);
 let room={...result.room,wardrobe:wardrobe.equipClothing(result.room.wardrobe,owner,item.id)};
 room=validateRoom(JSON.parse(JSON.stringify(room)));
 assert.equal(wardrobe.clothingFor(room.wardrobe,owner,'park').id,item.id);
 room.wardrobe=wardrobe.updateClothingVisit(room.wardrobe,owner,'beach',.5);
 const chosen=wardrobe.clothingFor(room.wardrobe,owner,'beach');assert.equal(chosen.kind,'swimsuit');
 room.wardrobe=wardrobe.updateClothingVisit(room.wardrobe,owner,'swimming-cove',.9);
 assert.equal(wardrobe.clothingFor(room.wardrobe,owner,'swimming-cove').id,chosen.id);
 room=validateRoom(JSON.parse(JSON.stringify(room)));
 room.wardrobe=wardrobe.updateClothingVisit(room.wardrobe,owner,'market');
 assert.equal(wardrobe.clothingFor(room.wardrobe,owner,'market').id,item.id);
 room.economy.receipts=[];
 assert.equal(wardrobe.buyClothing(room,item.id,'clothing:route-card-retry','aishi',presence,'2026-12-18T05:00:00Z',people).room,room);
 assert.equal(room.economy.balances.aishi,before-item.price);
});

test(title+': actual renderer selects all installed actions and eight walk frames',()=>{
 let frame=0;
 const jsx=(type,props)=>({type,props});
 const Sprite=loader({react:{useEffect(){},useState:value=>[value,()=>{}]},'react/jsx-runtime':{jsx,jsxs:jsx},'./useWalkFrame':{useWalkFrame:()=>frame}})('src/components/WardrobeSprite.tsx').default;
 for(frame=0;frame<8;frame++){
  const node=Sprite({art,walking:true,facing:-1,name:owner});assert.equal(node.type,'img');assert.equal(node.props.src,art.walk[frame]);assert.equal(node.props['data-walk-frame'],frame);assert.equal(node.props.style.scale,'-1 1');
 }
 for(const [pose,src]of [['idle',art.idle],['blink',art.blink],...Object.entries(art.poses)]){
  assert.equal(Sprite({art,walking:false,facing:1,name:owner,pose}).props.src,src,pose);
 }
});
}
