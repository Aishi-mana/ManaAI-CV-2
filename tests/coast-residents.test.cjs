const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),load=loader();
const {coastResidents:cast,coastResidentIds:ids,marketShopOwners}=load('src/core/coastResidents.ts');
const {residentProfiles:profiles}=load('src/core/residentProfiles.ts'),{workforcePlan:plan}=load('src/core/workforce.ts');
const {manaverseWalkRoute:route}=load('src/core/manaverseNavigation.ts'),{manaverseDoorways:doors,manaversePassage:passage}=load('src/core/manaversePassage.ts');
test('eight distinct resident identities have independent homes and the intended shop roles',()=>{
 assert.equal(ids.length,8);assert.equal(new Set(ids.map(id=>cast[id].home)).size,8);
 assert.equal(profiles.fenn.gender,'female');assert.equal(profiles.corin.gender,'female');assert.equal(profiles.soren.gender,'male');
 for(const id of ids){assert.ok(profiles[id].description.includes(cast[id].quirk));const reached=new Set(['coast-lane']);for(let i=0;i<doors.length;i++)for(const [a,,b] of doors){if(reached.has(a))reached.add(b);if(reached.has(b))reached.add(a);}assert.ok(reached.has(cast[id].home),id+' reachable home');assert.match(profiles[id].memory.coreKey,new RegExp('^'+id));}
 assert.deepEqual(Object.values(marketShopOwners).sort(),['corin','fenn','mallow','rhea','solene']);
});
test('a simulated week honors shifts, lunches, days off, sleep and reachable destinations',()=>{
 for(let day=7;day<=13;day++)for(let hour=0;hour<24;hour++)for(const id of ids)for(const shelter of [false,true]){
  const now=new Date(`2026-12-${String(day).padStart(2,'0')}T${String(hour).padStart(2,'0')}:00:00+08:00`),p=plan(id,now,'Asia/Singapore',shelter),c=cast[id];
  assert.ok(p.point&&Number.isFinite(p.point.x)&&Number.isFinite(p.point.y),id);
  if(hour>=22||hour<6){assert.equal(p.area,c.home);assert.equal(p.pose,'sleep');continue;}
  const door=doors.find(([a,,b])=>a===p.area||b===p.area);assert.ok(door,p.area);const entry=door[0]===p.area?door[1]:door[3];assert.ok(route(p.area,entry,p.point).length,`${id} ${day} ${hour} ${p.area}`);
  const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(`2026-12-${String(day).padStart(2,'0')}T12:00:00Z`).getUTCDay()];
  if(weekday!==c.off&&hour>=c.start&&hour<c.end&&hour===c.break)assert.equal(p.area,'cafe',id+' lunch');
  if(weekday===c.off)assert.ok(!p.busy,id+' day off');
 }
});
test('new residents preserve their own memories, messages and Coast Lane recovery on reload',()=>{
 const room=load('src/core/companionRoom.ts'),phone=load('src/core/workforcePhone.ts'),restore=load('src/core/manaverseReturn.ts').validateManaverseReturn;
 const raw=Object.fromEntries(ids.map(id=>[id+'CoreMemories',[id+' remembers a real shared sketch.']])),saved=room.validateRoom(JSON.parse(JSON.stringify(raw)));
 for(const id of ids){assert.equal(JSON.stringify(saved[id+'CoreMemories']),JSON.stringify(raw[id+'CoreMemories']));assert.equal(phone.validateWorkforcePhone([{id:'coast-'+id,contact:id,from:id,text:'Hello.',at:'2026-12-08T01:00:00Z'}]).length,1);}
 const targets={mana:'coast-lane',luna:'luna-home',lyra:'library',...Object.fromEntries(ids.map(id=>[id,'coast-lane']))};
 const recovered=restore({report:{from:'2026-12-08T01:00:00Z',to:'2026-12-08T02:00:00Z',timeZone:'Asia/Singapore',energyAdded:0,missedGatherings:0,expiredVisits:0,sleeping:false,zoneChanged:false,targets}});
 assert.equal(recovered.report.targets.mana,'coast-lane');for(const id of ids)assert.equal(recovered.report.targets[id],'coast-lane');
});
test('accepted identities have complete runtime art and private homes',()=>{
 const sprite=load('src/core/spriteTemplate.ts'),portraits=load('src/core/townCharacterProfiles.ts');
 for(const id of ids){for(const pose of ['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play'])assert.ok(fs.existsSync('public/'+sprite.chibiActionArt(id,pose).slice(2)),id+' '+pose);assert.equal(sprite.chibiWalkArt(id).length,8);assert.ok(fs.existsSync('public/'+(portraits.townCharacterProfile(id).portrait??load('src/core/townCharacters.ts').townActors[id].portrait).slice(2)),id+' portrait');assert.ok(fs.existsSync('public/companion-room/coast-residents-v1/'+id+'-home.webp'),id+' home');}
 assert.ok(fs.existsSync('public/companion-room/coast-residents-v1/coast-lane.webp'));
});
