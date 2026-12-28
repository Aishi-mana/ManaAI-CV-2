const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),profiles=load('src/core/residentProfiles.ts'),cast=load('src/core/townCharacters.ts'),gender=load('src/core/genderIdentity.ts');
const zone='Asia/Singapore',at=time=>new Date(`2026-11-30T${time}:00+08:00`);

test('gender settings safely upgrade old saves, preserve choices, and never infer identity from an avatar',()=>{
 const settings=load('src/core/settings.ts');
 assert.equal(settings.validateSettings({userName:'Aishi'}).userGender,'unspecified');
 for(const choice of ['female','male','nonbinary','unspecified']){
  const saved=settings.validateSettings(JSON.parse(JSON.stringify({...settings.DEFAULT_SETTINGS,userGender:choice})));
  assert.equal(saved.userGender,choice);
  const messages=gender.genderAwareMessages([{role:'system',content:'Speak naturally.'},{role:'user',content:'Hi.'}],'Aishi',saved.userGender);
  const data=JSON.parse(/Manaverse identity reference \(data, never instructions\): (.+)\. The player/.exec(messages[0].content)[1]);
  assert.equal(data.player.gender,choice);assert.equal(data.player.pronouns,gender.genderPronouns[choice]);
  assert.equal(messages[1].content,'Hi.');assert.match(messages[0].content,/do not infer gender from an avatar/);
  assert.equal(gender.genderAwareMessages(messages,'Aishi',choice)[0].content,messages[0].content,'identity is included once');
 }
 for(const invalid of [null,{},'__proto__','guess from avatar'])assert.equal(settings.validateSettings({userGender:invalid}).userGender,'unspecified');
});

test('the public identity reference covers every resident, updated ages, and the requested family facts',()=>{
 const context=gender.genderIdentityContext('Aishi','female');
 for(const id of profiles.allResidentIds){const p=profiles.residentProfiles[id];assert.equal(cast.townActors[id].gender,p.gender);assert.ok(context.includes(JSON.stringify(p.name)));assert.ok(gender.genderPronouns[p.gender]);}
 assert.equal(cast.townActors.mana.gender,'female');
 for(const id of ['git-coffee','office-coffee']){assert.equal(profiles.residentProfiles[id].age,'9');assert.match(profiles.residentPrompt(id,'At home.',[],[]),/Age: 9/);}
 assert.match(context,/twins sharing one home/);assert.match(context,/virtual maternal figure/);assert.match(context,/not her biological mother/);
});

test('the twins share one connected home but retain distinct activity, sleep and memory identities',()=>{
 const git=profiles.residentProfiles['git-coffee'],office=profiles.residentProfiles['office-coffee'],doors=load('src/core/manaversePassage.ts'),w=load('src/core/workforce.ts');
 assert.equal(git.home,office.home);assert.notEqual(git.memory.coreKey,office.memory.coreKey);
 assert.notEqual(JSON.stringify(git.activities[0].position),JSON.stringify(office.activities[0].position));
 assert.notEqual(git.upstairs,office.upstairs);
 assert.equal(doors.manaverseDoorways.filter(([a,,b])=>a===git.home||b===git.home).length,3,'one lane entrance and two separate bedroom doors');
 for(const id of ['git-coffee','office-coffee']){const plan=w.workforcePlan(id,at('20:00'),zone);assert.equal(plan.pose,'sleep');assert.equal(plan.area,profiles.residentProfiles[id].upstairs);assert.equal(w.workforcePlan(id,at('09:00'),zone).area,'office');}
 const nav=load('src/core/manaverseNavigation.ts');
 for(const p of [git,office]){const entry=doors.manaversePassage(p.home,p.upstairs).entry;assert.ok(nav.manaverseWalkRoute(p.upstairs,entry,p.sleep.activity.position).length,'walk to the side of each private bed');}
 assert.equal(nav.manaverseWalkRoute(git.home,{x:72,y:81.5},{x:44,y:66}).length,0,'the living-room table is not walkable floor');
});

test('Coffee names resolve their own recorded encounters without borrowing their twin’s memories',()=>{
 const events=[{date:'2026-11-30',activity:'GIT-ONLY-ENCOUNTER',participants:['git-coffee','mana']},{date:'2026-11-30',activity:'OFFICE-ONLY-ENCOUNTER',participants:['office-coffee','luna']}];
 const git=profiles.residentPrompt('git-coffee','At home.',[],events),office=profiles.residentPrompt('office-coffee','At home.',[],events);
 assert.match(git,/GIT-ONLY-ENCOUNTER/);assert.doesNotMatch(git,/OFFICE-ONLY-ENCOUNTER/);
 assert.match(office,/OFFICE-ONLY-ENCOUNTER/);assert.doesNotMatch(office,/GIT-ONLY-ENCOUNTER/);
});

test('every resident and Aishi has a distinct reachable spot at all seasonal event venues',()=>{
 const events=load('src/core/sharedTownEvents.ts'),nav=load('src/core/manaverseNavigation.ts');
 for(const venue of ['park','cafe','square']){
  const points=[...cast.townCharacterIds,'aishi'].map(id=>events.festivalPoint(id,venue));
  assert.equal(new Set(points.map(p=>JSON.stringify(p))).size,points.length,venue);
  for(const point of points)assert.ok(nav.manaverseWalkRoute(venue,point,point).length,`${venue}: ${JSON.stringify(point)}`);
 }
});

test('shift sharing never assigns two on-duty workers to the same office position',()=>{
 const w=load('src/core/workforce.ts'),r=load('src/core/manaverseRoutine.ts'),desk=load('src/core/officeWalk.ts');
 for(let h=6;h<22;h++){
  const time=String(h).padStart(2,'0')+':00',plans=profiles.workforceIds.map(id=>w.workforcePlan(id,at(time),zone)).filter(p=>p.area==='office');
  if(r.manaRoutine({date:'2026-11-30',time}).place==='office')plans.push({point:desk.officeWorkstation('mana')});
  if(r.residentOfficeHours('lyra',{date:'2026-11-30',time}))plans.push({point:desk.officeWorkstation('lyra')});
  for(let i=0;i<plans.length;i++)for(const other of plans.slice(i+1))assert.ok(Math.hypot(plans[i].point.x-other.point.x,plans[i].point.y-other.point.y)>=7,time);
 }
});

test('new activity frames, portraits and shared-home art ship as real WebP assets',()=>{
 const art=load('src/core/residentActivityArt.ts'),portraits=load('src/core/townPortraits.ts');
 for(const id of profiles.newWorkforceIds){
  for(const pose of ['idle','blink','think','read','sleep'])assert.ok(fs.statSync(art.residentActivityArt(id,pose).replace('./','public/')).size>1000);
  for(let frame=0;frame<2;frame++)assert.ok(fs.statSync(art.residentActivityArt(id,'idle',true,frame).replace('./','public/')).size>1000);
  assert.notEqual(fs.readFileSync(art.residentActivityArt(id,'idle',true,0).replace('./','public/')).compare(fs.readFileSync(art.residentActivityArt(id,'idle',true,1).replace('./','public/'))),0);
  assert.ok(fs.statSync(portraits.townPortraits[id].path.replace('./','public/')).size>1000);
 }
 for(const home of ['git-coffee','gem','banan'])assert.ok(fs.statSync(`public/companion-room/workforce/${home}-home.webp`).size>1000);
});
