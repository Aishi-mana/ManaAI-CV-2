const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),profiles=load('src/core/residentProfiles.ts'),home=load('src/core/coffeeHome.ts');
const flatten=node=>!node||typeof node!=='object'?[]:[node,...(Array.isArray(node)?node:node.props?.children?[node.props.children]:[]).flatMap(flatten)];

test('cel walk cycles remain distinct and retain distinct contact and passing poses',()=>{
 const art=load('src/core/residentActivityArt.ts');
 for(const id of profiles.newWorkforceIds){const count=load('src/core/spriteTemplate.ts').chibiWalkArt(id).length,frames=Array.from({length:count},(_,i)=>art.residentActivityArt(id,'idle',true,i));assert.equal(new Set(frames).size,count);assert.equal(art.residentActivityArt(id,'idle',true,count),frames[0]);
  const hashes=frames.map(path=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.replace('./','public/'))).digest('hex'));assert.equal(new Set(hashes).size,count);
 }
 assert.equal(art.residentActivityArt('atlas','idle',true,8),art.residentActivityArt('atlas','idle',true,0));
});

test('living-room doors highlight actual openings and dispatch to different bedrooms; each bedroom returns downstairs',()=>{
 const Room=load('src/components/WorkforceHomes.tsx').default,calls=[];
 const nodes=flatten(Room({area:home.coffeeLiving,onGo:area=>calls.push(area)}));
 const image=nodes.find(node=>node.type==='img');assert.match(image.props.src,/coffee-living-v3/);
 for(const room of Object.values(home.coffeeBedrooms)){
  const door=nodes.find(node=>typeof node.type==='function'&&node.props.label===`Enter ${room.name}`);assert.ok(door);assert.equal(door.props.className,'workforce-door');const button=door.type(door.props);assert.equal(button.type,'button');assert.equal(button.props['aria-label'],`Enter ${room.name}`);button.props.onClick();
  const bedroom=flatten(Room({area:room.area,onGo:area=>calls.push(area)}));assert.ok(bedroom.some(node=>node.type==='img'&&node.props.src.includes(room.area+'-v3')));
  const exit=bedroom.find(node=>node.props?.from===room.area&&node.props?.to===home.coffeeLiving);assert.ok(exit);exit.props.onClick();
 }
 assert.equal(calls.join(','),'git-coffee-room,git-coffee-home,office-coffee-room,git-coffee-home');
});

test('sleep, desk routines, saved returns and improvements use each twin’s private bedroom',()=>{
 const w=load('src/core/workforce.ts'),returns=load('src/core/manaverseReturn.ts'),improvements=load('src/core/homeImprovements.ts'),map=load('src/core/townMapLayout.ts');
 const zone='Asia/Singapore',night=new Date('2026-11-30T23:00:00+08:00'),day=new Date('2026-11-29T10:00:00+08:00');
 const targets=returns.currentReturnTargets({},zone,night);
 const report={from:'2026-11-30T08:00:00Z',to:night.toISOString(),timeZone:zone,energyAdded:0,missedGatherings:0,expiredVisits:0,targets,sleeping:true,zoneChanged:false};
 const restored=returns.validateManaverseReturn({report});
 for(const id of ['git-coffee','office-coffee']){const room=home.coffeeBedrooms[id].area;
  assert.equal(w.workforcePlan(id,night,zone).area,room);assert.equal(w.workforcePlan(id,day,zone,false,undefined,profiles.residentProfiles[id].activities.findIndex(a=>a.area===room)).area,room);
  assert.equal(restored.report.targets[id],room);assert.equal(improvements.improvementHome(id),room);assert.equal(map.townMapLandmark(room),home.coffeeLiving);
 }
});

test('private desks never leak their coordinates into public-room interest plans or duplicate preference choices',()=>{
 const interests=load('src/core/residentInterests.ts'),afternoons=load('src/core/residentAfternoons.ts'),nav=load('src/core/manaverseNavigation.ts'),preferences=load('src/core/activityPreferences.ts');
 const state={plans:[],attempts:{}},now=new Date('2026-11-29T10:00:00+08:00');
 for(const id of ['git-coffee','office-coffee']){
  const ids=preferences.preferenceOptions(id).map(option=>option.id);assert.equal(new Set(ids).size,ids.length);
  for(const option of [...interests.interestExplorations(id,state,now),...afternoons.afternoonOptions(id,state,false,undefined,undefined,now)]){
   if(option.area!==home.coffeeLiving)continue;
   assert.ok(nav.manaverseWalkRoute(option.area,{x:72,y:81.5},option.point).length,id+': '+option.id);
  }
 }
});
