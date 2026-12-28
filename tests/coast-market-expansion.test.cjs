const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const{loader}=require('../scripts/manaverse-balance-audit.cjs');const load=loader();
const{residentProfiles:profiles,destinationResidentIds:ids}=load('src/core/residentProfiles.ts'),{manaverseWalkRoute:route}=load('src/core/manaverseNavigation.ts'),{manaversePassage:passage}=load('src/core/manaversePassage.ts');
test('beach, market, homes and cove have distinct connected thresholds and usable travel routes',()=>{
 const doors=load('src/core/manaversePassage.ts').manaverseDoorways,areas=['beach','market','neri-home','pax-home','swimming-cove'];
 for(const area of areas){const exits=doors.flatMap(([a,ap,b,bp])=>a===area?[ap]:b===area?[bp]:[]);assert.ok(exits.length,area);for(const exit of exits)assert.ok(route(area,exits[0],exit).length,area);}
 assert.ok(passage('park','beach'));assert.ok(passage('beach','market'));assert.ok(passage('district','market'));assert.ok(passage('beach','swimming-cove'));
 for(const id of ids)assert.ok(passage(id==='neri'?'beach':'market',profiles[id].home));
});
test('swimming has reachable shore entry and exit, water movement and blocked rocks',()=>{
 const water=load('src/core/beachSwimming.ts'),move=load('src/core/manaverseMovement.ts');
 assert.equal(water.isSwimmingAt('swimming-cove',water.COVE_SHORE),false);assert.equal(water.isSwimmingAt('swimming-cove',water.COVE_SWIM),true);assert.equal(water.isSwimmingAt('beach',water.COVE_SWIM),false);
 const into=route('swimming-cove',water.COVE_SHORE,water.COVE_SWIM),out=route('swimming-cove',water.COVE_SWIM,water.COVE_SHORE);assert.ok(into.length&&out.length);for(const p of [...into,...out])assert.ok(water.isCoveFloor(p));
 for(const p of [{x:5,y:30},{x:12,y:40},{x:99,y:60},{x:50,y:2},{x:NaN,y:55}])assert.equal(water.isCoveFloor(p),false);
 assert.ok(move.sceneTravelMs('swimming-cove',{x:50,y:60},{x:60,y:60})>move.sceneTravelMs('swimming-cove',{x:50,y:92},{x:60,y:92}));
 const src=fs.readFileSync('src/components/useManaversePlayer.tsx','utf8');assert.match(src,/data-swimming=\{swimming/);assert.match(src,/swimming\?'swim'/);assert.match(fs.readFileSync('src/styles.css','utf8'),/swim-ripples/);
});
test('new residents have complete public profiles, phone and diary references, shared chibi art and private homes',()=>{
 const sprites=load('src/core/spriteTemplate.ts'),details=load('src/core/townCharacterProfiles.ts'),art=load('src/core/diaryArtwork.ts'),sizing=load('src/core/characterProportions.ts');
 for(const id of ids){const p=profiles[id],profile=details.townCharacterProfile(id);assert.ok(profile.portrait);assert.equal(profile.name,p.name);assert.equal(sizing.avatarProportions(id).standingHeight,420);assert.equal(sizing.avatarProportions(id).stage,'adult');
  for(const pose of ['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play']){const path=sprites.chibiActionArt(id,pose);assert.ok(path&&fs.existsSync('public/'+path.slice(2)),id+' '+pose);}
  assert.equal(new Set(sprites.chibiWalkArt(id)).size,8);assert.ok(fs.existsSync('public/'+profile.portrait.slice(2)));
  assert.ok(art.diaryArtworkRequest({content:'I sketched with '+p.name+' at the beach.',mood:'happy'}).referenceCast.includes(p.name));
  assert.ok(p.description.length>150);assert.ok(p.voice.includes('invent'));assert.ok(fs.existsSync('public/companion-room/coast-market-v1/'+id+'-home.webp'));
 }
 assert.notEqual(profiles.neri.home,profiles.pax.home);assert.equal(profiles.neri.gender,'female');assert.equal(profiles.pax.gender,'male');
});
test('new schedules have shifts, breaks, days off, shelter and reachable home sleep',()=>{
 const{workforcePlan:plan}=load('src/core/workforce.ts'),at=(id,date)=>plan(id,new Date(date+'+08:00'),'Asia/Singapore');
 assert.equal(at('neri','2026-12-07T10:00:00').area,'beach');assert.equal(at('pax','2026-12-07T10:00:00').area,'market');
 assert.equal(at('neri','2026-12-08T10:00:00').area,'swimming-cove');assert.notEqual(at('pax','2026-12-09T10:00:00').area,'market');assert.equal(at('pax','2026-12-07T13:00:00').area,'cafe');
 assert.equal(plan('neri',new Date('2026-12-07T10:00:00+08:00'),'Asia/Singapore',true).area,'neri-home');
 for(const id of ids){const p=at(id,'2026-12-07T23:00:00');assert.equal(p.area,profiles[id].home);assert.equal(p.pose,'sleep');}
 for(let day=7;day<=13;day++)for(let hour=0;hour<24;hour++)for(const id of ids){const p=at(id,`2026-12-${String(day).padStart(2,'0')}T${String(hour).padStart(2,'0')}:00:00`);assert.ok(Number.isFinite(p.point.x)&&Number.isFinite(p.point.y));if(p.pose!=='sleep'){const door=load('src/core/manaversePassage.ts').manaverseDoorways.find(([a,,b])=>a===p.area||b===p.area),entry=door[0]===p.area?door[1]:door[3];assert.ok(route(p.area,entry,p.point).length,id+' '+p.area);}}
});
test('new resident memories and phone conversations survive validation without replacing existing people',()=>{
 const room=load('src/core/companionRoom.ts'),phone=load('src/core/workforcePhone.ts');const raw={neriCoreMemories:['A small shared shell sketch.'],paxCoreMemories:['A friendly market visit.']};const restored=room.validateRoom(raw);assert.equal(restored.neriCoreMemories[0],raw.neriCoreMemories[0]);assert.equal(restored.paxCoreMemories[0],raw.paxCoreMemories[0]);
 for(const id of ids){const messages=phone.validateWorkforcePhone([{id:'hi-'+id,contact:id,from:id,at:'2026-12-06T10:00:00Z',text:'Hello from my new place.'}]);assert.equal(messages.length,1);assert.equal(phone.workforcePendingReplies(messages,{read:{},attempts:{}},Date.parse('2026-12-06T10:00:03Z')).length,1);}
});


test('new connections keep visible reciprocal arrows, separate park exits, shelter and reload targets',()=>{
 const arrows=load('src/core/manaverseArrows.ts'),weather=load('src/core/townWeather.ts');
 for(const [a,b] of [['park','beach'],['beach','market'],['district','market'],['beach','swimming-cove']]){assert.ok(arrows.manaverseTransferArrow(a,b));assert.ok(arrows.manaverseTransferArrow(b,a));}
 const door=passage('park','beach').exit,street=passage('park','street').exit;assert.ok(Math.hypot(door.x-street.x,door.y-street.y)>=9);
 assert.equal(weather.isOutdoorMap('beach'),true);assert.equal(weather.isOutdoorMap('swimming-cove'),true);assert.equal(weather.isOutdoorMap('market'),false);
 assert.equal(weather.weatherShelterDestination('swimming-cove','beach',true),'market');
 const restore=load('src/core/manaverseReturn.ts').validateManaverseReturn({report:{from:'2026-12-06T01:00:00Z',to:'2026-12-06T03:00:00Z',timeZone:'Asia/Singapore',energyAdded:0,missedGatherings:0,expiredVisits:0,sleeping:false,zoneChanged:false,targets:{mana:'living',luna:'luna-home',lyra:'library',neri:'swimming-cove',pax:'market'}}});
 assert.equal(restore.report.targets.neri,'swimming-cove');assert.equal(restore.report.targets.pax,'market');
});
