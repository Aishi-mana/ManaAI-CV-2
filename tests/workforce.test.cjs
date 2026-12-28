const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function loader(mocks = {}, globals = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file);
    if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
    const module = { exports: {} };
    cache.set(file, module.exports);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const requireModule = (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.startsWith(".")) {
        const resolved = path.resolve(path.dirname(file), id);
        return load(path.extname(resolved) ? resolved : fs.existsSync(resolved+".ts")?resolved+".ts":resolved+".tsx");
      }
      return require(id);
    };
    vm.runInNewContext(code, { module, exports: module.exports, require: requireModule,
      console, TextDecoder, TextEncoder, AbortSignal, AbortController, DOMException, ...globals }, { filename: file });
    return module.exports;
  }
  return load;
}

const load=loader(),w=load('src/core/workforce.ts'),p=load('src/core/residentProfiles.ts'),nav=load('src/core/manaverseNavigation.ts'),doors=load('src/core/manaversePassage.ts');
const zone='Asia/Singapore';

test('cancelling an in-flight trip discards its old door transfer before moving again',()=>{
 const start={...w.initialStaff('atlas',new Date('2026-11-29T20:00:00+08:00'),zone),area:'living',point:{x:42,y:76}},out={area:'street',point:{x:50,y:80},pose:'idle',busy:false,status:'Going out.'};
 let actor=w.stepStaff(start,out,150).actor;assert.ok(actor.route?.length);assert.equal(actor.transfer,'street');
 const back={...out,area:'living',point:start.point,status:'Staying home.'};
 actor=w.stepStaff(actor,back,150).actor;assert.equal(actor.transfer,undefined);
 for(let i=0;i<100;i++)actor=w.stepStaff(actor,back,150).actor;
 assert.equal(actor.area,'living');assert.ok(Math.hypot(actor.point.x-start.point.x,actor.point.y-start.point.y)<.001);
});

test('a walker still makes progress when following a changing same-map target',()=>{
 let actor={...w.initialStaff('mira',new Date('2026-11-29T10:00:00+08:00'),zone),area:'park',point:{x:44,y:78}};
 for(let i=0;i<30;i++)actor=w.stepStaff(actor,{area:'park',point:{x:54+i*.01,y:78},pose:'idle',busy:false,status:'Following Luna.'},150).actor;
 assert.ok(actor.point.x>48,'replanning must not restart a zero-progress walk every tick');assert.ok(!actor.blocked);
});

test('a route that cannot move toward its target stays blocked without recursive retries',()=>{
 const api=loader({'./manaverseNavigation':{manaverseWalkRoute:(_area,from)=>[from]}})('src/core/workforce.ts'),actor={id:'atlas',area:'park',point:{x:44,y:78},walking:false,facing:1,pose:'idle',status:'Waiting.',elapsed:0,hold:0,session:0};
 const result=api.stepStaff(actor,{area:'park',point:{x:50,y:78},pose:'read',status:'Reading.',busy:false},150);
 assert.equal(result.actor.blocked,true);assert.equal(result.actor.walking,false);assert.equal(result.completed,undefined);
});

test('edited office furniture stops a stale route and removing it lets the same actor recover',()=>{
 const layout=load('src/core/manaverseStreet.ts').officeFurnitureDefaults,plan=w.workforcePlan('atlas',new Date('2026-11-30T09:00:00+08:00'),zone,false,layout);
 let actor={...w.initialStaff('atlas',new Date('2026-11-30T09:00:00+08:00'),zone),area:'office',point:{x:55,y:83}};
 actor=w.stepStaff(actor,plan,150,layout).actor;assert.ok(actor.route?.length);
 const changed={...layout,sofa:{x:plan.point.x,y:plan.point.y+.5}},before={...actor.point};
 actor=w.stepStaff(actor,plan,150,changed).actor;assert.equal(actor.blocked,true);assert.equal(actor.walking,false);assert.deepEqual({...actor.point},before);assert.equal(actor.transfer,undefined);
 for(let i=0;i<3000&&(actor.blocked||actor.walking||Math.hypot(actor.point.x-plan.point.x,actor.point.y-plan.point.y)>.1);i++)actor=w.stepStaff(actor,plan,150,layout).actor;
 assert.equal(actor.blocked,false);assert.equal(actor.walking,false);assert.ok(Math.hypot(actor.point.x-plan.point.x,actor.point.y-plan.point.y)<.1);
});

test('every doorway supports an actual approach and transfer in both directions',()=>{
 for(const [a,ap,b,bp] of doors.manaverseDoorways)for(const [area,exit,to,entry] of [[a,ap,b,bp],[b,bp,a,ap]]){
  const candidates=[{x:exit.x+2,y:exit.y},{x:exit.x-2,y:exit.y},{x:exit.x,y:exit.y+2},{x:exit.x,y:exit.y-2}];
  const from=candidates.find(point=>nav.manaverseWalkRoute(area,point,exit).length>1);assert.ok(from,`${area} -> ${to}: approach`);
  let actor={...w.initialStaff('atlas',new Date('2026-11-29T20:00:00+08:00'),zone),area,point:from,walking:false,route:undefined,from:undefined,transfer:undefined};
  const plan={area:to,point:entry,pose:'idle',status:'Arriving.',busy:false};let transfers=0;
  for(let i=0;i<1000&&(actor.area!==to||actor.walking);i++){const before=actor;actor=w.stepStaff(actor,plan,150).actor;assert.ok(!actor.blocked,`${area} -> ${to}: blocked`);if(before.area!==actor.area){transfers++;assert.ok(Math.hypot(before.point.x-exit.x,before.point.y-exit.y)<3);assert.deepEqual({...actor.point},{...entry});}}
  assert.equal(transfers,1,`${area} -> ${to}`);assert.equal(actor.area,to);
 }
});

test('invalid and suspended movement ticks cannot advance a walker or finish an activity',()=>{
  const plan={area:'park',point:{x:44,y:78},pose:'read',status:'Reading.',busy:false},start={...w.initialStaff('atlas',new Date('2026-11-29T20:00:00+08:00'),zone),area:'park',point:{x:44,y:78},hold:39900,planKey:JSON.stringify([plan.area,plan.point,plan.pose,plan.companion,plan.ambient])};
 for(const dt of [NaN,-100,Infinity,60000]){const result=w.stepStaff(start,plan,dt);assert.equal(result.completed,undefined);assert.equal(result.actor.hold,39900);assert.ok(Number.isFinite(result.actor.elapsed));}
});
test('all workforce plans and thresholds are reachable at every scheduled hour',()=>{
 for(const id of p.workforceIds)for(let hour=0;hour<24;hour++){
  const now=new Date(`2026-11-30T${String(hour).padStart(2,'0')}:00:00+08:00`),plan=w.workforcePlan(id,now,zone),a=w.initialStaff(id,now,zone);
  assert.ok(nav.manaverseWalkRoute(plan.area,a.point,plan.point).length,`${id} ${hour}: ${plan.area} ${JSON.stringify(plan.point)}`);
 }
 for(const [a,ap,b,bp] of doors.manaverseDoorways){if(a==='residential-lane'||b==='residential-lane'){
  assert.ok(nav.manaverseWalkRoute(a,ap,ap).length,`${a} threshold`);assert.ok(nav.manaverseWalkRoute(b,bp,bp).length,`${b} threshold`);
 }}
});
test('every workforce actor walks each doorway from home to office and back without bypassing exits',()=>{
 for(const id of p.workforceIds){const now=new Date('2026-11-30T23:00:00+08:00');let a=w.initialStaff(id,now,zone);let transfers=0;
  for(const plan of [w.workforcePlan(id,new Date(`2026-11-30T${id==='gem'||id==='banan'?'14':'09'}:00:00+08:00`),zone),w.workforcePlan(id,now,zone)]){
   let n=0;
   while((a.area!==plan.area||Math.hypot(a.point.x-plan.point.x,a.point.y-plan.point.y)>.1||a.walking)&&n++<10000){
    const before=a;a=w.stepStaff(a,plan,150).actor;assert.ok(!a.blocked,`${id} blocked in ${a.area} at ${JSON.stringify(a.point)}`);
    if(before.area!==a.area){const passage=doors.manaversePassage(before.area,a.area);assert.ok(passage);assert.ok(load('src/core/manaverseMovement.ts').sceneTravelMs(before.area,before.point,passage.exit)<=151,`${id} bypassed exit`);assert.deepEqual(JSON.stringify(a.point),JSON.stringify(passage.entry));transfers++;}
   }
   assert.ok(n<10000,`${id} never arrived`);
  }
  assert.ok(transfers>0);a=w.stepStaff(a,w.workforcePlan(id,now,zone),150).actor;assert.equal(a.pose,'sleep');
 }
});
test('activity work is recorded only after arrival and never by sleeping or travelling',()=>{
 const now=new Date('2026-11-29T20:00:00+08:00');let a=w.initialStaff('iris',now,zone),plan=w.workforcePlan('iris',now,zone);
 for(let n=0;n<2000;n++){const before=a,r=w.stepStaff(a,plan,150);a=r.actor;if(r.completed){assert.equal(before.walking,false);assert.equal(a.area,plan.area);assert.equal(r.completed,'read');return;}}
 assert.fail('no completed home activity');
});

test('workforce core memories and phone history survive room validation without mixing identities',()=>{
 const room=load('src/core/companionRoom.ts'),phone=load('src/core/workforcePhone.ts');
 const input={};for(const id of p.workforceIds)input[p.residentProfiles[id].memory.coreKey]=[`${id} remembers the blue bookmark.`];
 input.workforcePhone=[{id:'one',contact:'iris',from:'mana',at:'2026-11-29T12:00:00Z',text:'Hello, Iris.'},{id:'two',contact:'iris',from:'iris',at:'2026-11-29T12:00:01Z',text:'Hello, Mana.'},{id:'bad',contact:'iris',from:'nova',at:'2026-11-29T12:00:01Z',text:'wrong sender'}];
 const saved=room.validateRoom(input);for(const id of p.workforceIds)assert.equal(saved[p.residentProfiles[id].memory.coreKey][0],`${id} remembers the blue bookmark.`);
 assert.equal(saved.workforcePhone.length,2);assert.equal(saved.phoneMessages,undefined);
 assert.equal(phone.readWorkforceText('Here is the message: hi'),'');assert.equal(phone.readWorkforceText('{"text":"Hello!"}'),'Hello!');
 assert.match(phone.workforcePhonePrompt('iris','iris',saved.workforcePhone,'At home.'),/not a physical visit/);
});
test('all new home and animation assets are bundled as WebP',()=>{
 for(const id of p.workforceIds){for(const pose of ['idle','blink','walk-1','walk-2','read','think','drag','sleep','home'])assert.ok(fs.statSync(`public/companion-room/workforce/${id==='office-coffee'&&pose==='home'?'git-coffee':id}-${pose}.webp`).size>1000);
 assert.ok(fs.statSync(load('src/core/townPortraits.ts').townPortraits[id].path.replace('./','public/')).size>1000);}
});

test('Atlas sleeps with his head toward the pillow regardless of his last walking direction',()=>{
 assert.equal(p.residentProfiles.atlas.sleep.facing,-1);for(const id of ['orion','iris','nova'])assert.equal(p.residentProfiles[id].sleep.facing,1);
 const actor=w.initialStaff('atlas',new Date('2026-11-30T23:00:00+08:00'),zone);assert.equal(actor.pose,'sleep');
 const source=fs.readFileSync('src/components/WorkforceActors.tsx','utf8');assert.ok(source.includes('asleep?p.sleep.facing??1:a.facing'));
});
test('away summaries preserve all workforce routine targets while retaining old report compatibility',()=>{
 const r=load('src/core/manaverseReturn.ts');const now=new Date('2026-11-30T23:00:00+08:00');
 const targets=r.currentReturnTargets({},zone,now);for(const id of p.workforceIds)assert.equal(targets[id],p.residentProfiles[id].upstairs??p.residentProfiles[id].home);
 const report={from:'2026-11-30T10:00:00Z',to:now.toISOString(),timeZone:zone,targets,sleeping:true,zoneChanged:false,energyAdded:0,missedGatherings:0,expiredVisits:0};
 const saved=r.validateManaverseReturn({report}).report;for(const id of p.workforceIds)assert.equal(saved.targets[id],targets[id]);
 const old={...report,targets:{mana:'bedroom',luna:'luna-home',lyra:'lyra-room'}};assert.ok(r.validateManaverseReturn({report:old}).report);assert.equal(r.validateManaverseReturn({report:old}).report.targets.atlas,undefined);
});
test('workforce gatherings respect work hours and require both physical arrivals',()=>{
 const g=load('src/core/characterGatherings.ts');assert.equal(g.gatheringWindowAvailable('atlas','iris','2026-11-30T02:00:00Z','2026-11-30T02:30:00Z',zone,[]),false);
 assert.equal(g.gatheringWindowAvailable('atlas','iris','2026-11-30T10:00:00Z','2026-11-30T10:30:00Z',zone,[]),true);
 const plan={host:'atlas',guest:'iris',kind:'read'};const actors=Object.fromEntries(p.workforceIds.map(id=>[id,w.initialStaff(id,new Date('2026-11-30T18:00:00+08:00'),zone)]));
 assert.equal(w.workforceGatheringArrived(plan,actors),false);
 for(const id of ['atlas','iris']){const target=w.workforceGatheringPlan(plan,id);let actor=actors[id];let n=0;while((actor.area!==target.area||actor.walking||Math.hypot(actor.point.x-target.point.x,actor.point.y-target.point.y)>.1)&&n++<10000)actor=w.stepStaff(actor,target,150).actor;assert.ok(n<10000);actors[id]=actor;}
 assert.equal(w.workforceGatheringArrived(plan,actors),true);actors.atlas={...actors.atlas,walking:true};assert.equal(w.workforceGatheringArrived(plan,actors),false);
});

test('all twelve workforce-to-original friendships have independent supported pairs',()=>{
 const pairs=w.workforceFriendshipPairs();assert.equal(pairs.length,p.mobileResidentIds.length*3+p.mobileResidentIds.length*(p.mobileResidentIds.length-1)/2);
 const keys=pairs.map(pair=>[pair.first,pair.second].sort().join(':'));assert.equal(new Set(keys).size,pairs.length);
 for(const id of p.workforceIds)for(const original of ['mana','luna','lyra'])assert.ok(keys.includes([id,original].sort().join(':')));
});
test('mixed pairs walk to reachable park and café spots and wait for the original resident',()=>{
 for(const id of p.workforceIds)for(const original of ['mana','luna','lyra'])for(const kind of ['read','sketch','cafe']){
  const plan={host:original,guest:id,kind},target=w.workforceGatheringPlan(plan,id);assert.ok(target);
  let actor=w.initialStaff(id,new Date('2026-11-29T20:00:00+08:00'),zone),n=0;
  while((actor.area!==target.area||actor.walking||Math.hypot(actor.point.x-target.point.x,actor.point.y-target.point.y)>.1)&&n++<10000){actor=w.stepStaff(actor,target,150).actor;assert.ok(!actor.blocked,`${id}/${original}/${kind}: route blocked`);}
  assert.ok(n<10000,`${id}/${original}/${kind}: did not arrive`);
  const actors={[id]:actor};assert.equal(w.workforceGatheringArrived(plan,actors),false,'staff arrival alone never proves shared attendance');
  const waiting={[original]:{area:target.area,point:target.point,walking:true,ready:false}};
  assert.equal(w.workforceGatheringArrived(plan,actors,waiting),false);
  waiting[original]={...waiting[original],walking:false,ready:true};assert.equal(w.workforceGatheringArrived(plan,actors,waiting),true);
  waiting[original]={...waiting[original],area:'street'};assert.equal(w.workforceGatheringArrived(plan,actors,waiting),false);
 }
});
test('mixed gathering offers use Luna sketching, Lyra reading and real café slots',()=>{
 const g=load('src/core/characterGatherings.ts'),now=new Date('2026-11-29T02:00:00Z');
 for(const id of p.workforceIds){
  const luna=g.gatheringSlots(id,'luna',zone,[],now),lyra=g.gatheringSlots(id,'lyra',zone,[],now);
  assert.ok(luna.some(slot=>slot.kind==='sketch'));assert.ok(luna.some(slot=>slot.kind==='cafe'));assert.ok(!luna.some(slot=>slot.kind==='read'));
  assert.ok(lyra.some(slot=>slot.kind==='read'));assert.ok(lyra.some(slot=>slot.kind==='cafe'));assert.ok(!lyra.some(slot=>slot.kind==='sketch'));
  const slot=luna.find(slot=>slot.kind==='cafe');
  const plan={id:`cafe-${id}`,host:id,guest:'luna',kind:'cafe',message:'A little coffee break?',reply:'I would like that.',createdAt:now.toISOString(),startsAt:slot.startsAt,endsAt:slot.endsAt,status:'planned'};
  assert.equal(g.validateCharacterGatherings([plan]).length,1);
 }
});

test('mixed gathering controller records one completion only after both residents actually share time',()=>{
 let now=0,tick,completed=0,ready=false,lastActors;const effects=[];
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:['2026-11-29T18:00:00+08:00']));}}
 const react={useRef:v=>({current:v}),useState:v=>[typeof v==='function'?v():v,value=>lastActors=value],useEffect:fn=>effects.push(fn)};
 const controller=loader({react},{Date:ClockDate,clearInterval(){},performance:{now:()=>now},document:{visibilityState:'visible'},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}})('src/components/useWorkforce.ts');
 const plan={id:'mixed-live',host:'luna',guest:'orion',kind:'sketch'};
 controller.useWorkforce(zone,false,undefined,undefined,false,()=>{},undefined,plan,()=>completed++,()=>({luna:{area:'park',point:{x:72,y:25},walking:!ready,ready}}));
 const cleanup=effects[0]();for(let i=0;i<2000;i++){now+=150;tick();}assert.equal(completed,0,'waiting alone never completes');
 ready=true;for(let i=0;i<400;i++){now+=150;tick();}assert.equal(completed,1);assert.equal(lastActors.orion.facing,-1,'faces Luna after arriving');
 for(let i=0;i<400;i++){now+=150;tick();}assert.equal(completed,1,'the same gathering cannot be recorded twice');cleanup();
});
test('completed mixed activities enter each participant’s own shared memory history',()=>{
 const memories=load('src/core/residentRelationships.ts');
 for(const id of p.workforceIds)for(const original of ['mana','luna','lyra']){
  const result=memories.rememberSharedActivity([],`actual-${id}-${original}`,'Shared reading',`${original} and ${id} read together.`,[original,id]);
  assert.equal(result.length,2);assert.ok(result.some(m=>m.owner===original&&m.with===id));assert.ok(result.some(m=>m.owner===id&&m.with===original));
 }
});
test('friendship lunches allow dining time indoors during rain and pause for conversations',()=>{
 let now=0,tick,completed=0,actors;const effects=[];
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:['2026-11-29T12:00:00+08:00']));}}
 const react={useRef:v=>({current:v}),useState:v=>[typeof v==='function'?v():v,value=>actors=value],useEffect:fn=>effects.push(fn)};
 const controller=loader({react},{Date:ClockDate,clearInterval(){},performance:{now:()=>now},document:{visibilityState:'visible'},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}})('src/components/useWorkforce.ts');
 const plan={id:'lunch-live',host:'orion',guest:'atlas',kind:'cafe',friendship:{mode:'lunch'}};
 const api=controller.useWorkforce(zone,true,undefined,undefined,false,()=>{},undefined,plan,()=>completed++);const cleanup=effects[0]();
 let n=0;do{now+=150;tick();assert.ok(++n<3000,'both friends walk to the café');}while(!w.workforceGatheringArrived(plan,actors));
 for(let i=0;i<300;i++){now+=150;tick();}assert.equal(completed,0,'a lunch does not end after the ordinary forty-second catch-up');
 api.pause('orion',true);for(let i=0;i<1500;i++){now+=150;tick();}assert.equal(completed,0,'paused company is not completed dining');api.pause('orion',false);
 for(let i=0;i<1201;i++){now+=150;tick();}assert.equal(completed,1);for(let i=0;i<1500;i++){now+=150;tick();}assert.equal(completed,1);cleanup();
});

test('new service residents have clear routes to every scheduled activity and home',()=>{
 for(const id of p.townServiceIds)for(const date of ['2026-11-29','2026-11-30','2026-12-01'])for(let hour=0;hour<24;hour++){
  const at=new Date(`${date}T${String(hour).padStart(2,'0')}:00:00+08:00`),plan=w.workforcePlan(id,at,zone),a=w.initialStaff(id,at,zone);
  assert.ok(nav.manaverseWalkRoute(plan.area,a.point,plan.point).length,`${id} ${date}/${hour} ${plan.area} ${JSON.stringify(plan.point)}`);
 }
 for(const id of p.townServiceIds){let a=w.initialStaff(id,new Date('2026-12-01T23:00:00+08:00'),zone);
  for(const at of ['2026-12-01T10:00:00+08:00','2026-12-01T23:00:00+08:00']){const plan=w.workforcePlan(id,new Date(at),zone);let n=0;
   while((a.area!==plan.area||a.walking||Math.hypot(a.point.x-plan.point.x,a.point.y-plan.point.y)>.1)&&n++<10000){a=w.stepStaff(a,plan,150).actor;assert.ok(!a.blocked,`${id} blocked in ${a.area}`);}assert.ok(n<10000,`${id} failed to reach ${plan.area}`);
  }
 }
});
test('neighborhood exits are separate, reachable, and use both park sides, plaza stairs and Second Street end',()=>{
  const n=load('src/core/townNeighborhoods.ts');assert.equal(n.neighborhoodConnections.length,12);
 assert.equal(doors.manaversePassage('street','residential-lane'),undefined);
 assert.ok(doors.manaversePassage('park','garden-lane'));assert.ok(doors.manaversePassage('park','residential-lane'));assert.ok(doors.manaversePassage('square','garden-lane'));assert.ok(doors.manaversePassage('district','residential-lane'));
 for(const area of ['park','square','district','garden-lane','residential-lane']){
  const points=doors.manaverseDoorways.flatMap(([a,ap,b,bp])=>area===a?[ap]:area===b?[bp]:[]);
  for(const from of points)for(const to of points)assert.ok(nav.manaverseWalkRoute(area,from,to).length,`${area} unreachable exit ${JSON.stringify(from)} -> ${JSON.stringify(to)}`);
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)assert.ok(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>=9,`${area}: overlapping transfers`);
 }
});
test('service roles are distinct from workforce office routines and join the same memory and friendship systems',()=>{
 const cast=load('src/core/townCharacters.ts'),room=load('src/core/companionRoom.ts');
 assert.equal(cast.townCharacterIds.length,p.allResidentIds.length+1);
 for(const id of p.townServiceIds){const profile=p.residentProfiles[id];assert.ok(profile.voice);assert.equal(w.isMobileResident(id),true);assert.ok(!p.workforceIds.includes(id));
  assert.equal(room.validateRoom({[profile.memory.coreKey]:['A real fact.']})[profile.memory.coreKey][0],'A real fact.');
  for(const pose of ['idle','blink','walk-1','walk-2','read','think','drag','sleep','home'])assert.ok(fs.statSync(`public/companion-room/town-residents/${id}-${pose}.webp`).size>1000);
  assert.ok(fs.statSync(`public/companion-room/portraits/${id}-fullbody-v1.webp`).size>1000);
 }
 for(const [id,area] of [['edda','town-hall'],['bram','cafe'],['tessa','workshop']]){const plan=w.workforcePlan(id,new Date('2026-12-02T10:00:00+08:00'),zone);assert.equal(plan.area,area);assert.equal(plan.busy,true);}
 const keys=new Set(p.mobileResidentIds.map(id=>JSON.stringify(w.residentEventPoint(id))));assert.equal(keys.size,p.mobileResidentIds.length);
});


test('every newer resident can text, with persistent cooldowns and per-contact unread state',()=>{
 const phone=load('src/core/workforcePhone.ts'),room=load('src/core/companionRoom.ts'),now=Date.parse('2026-11-30T02:00:00Z');
 const empty={read:{},attempts:{}};assert.equal(phone.workforceCheckInCandidates([],empty,now).length,p.mobileResidentIds.length);
 for(const id of p.mobileResidentIds){
  const message={id:'incoming-'+id,contact:id,from:id,at:new Date(now).toISOString(),text:'Hello, Mana.'};
  const data={workforcePhone:[message],workforcePhoneState:{read:{[id]:message.id},attempts:{[id]:new Date(now).toISOString()},attemptAt:new Date(now).toISOString()}};
  const saved=room.validateRoom(JSON.parse(JSON.stringify(data)));assert.equal(saved.workforcePhoneState.read[id],message.id);assert.equal(phone.workforceUnreadContacts(saved.workforcePhone,saved.workforcePhoneState).length,0);
  assert.equal(phone.workforceCheckInCandidates(saved.workforcePhone,saved.workforcePhoneState,now+30*60_000).length,0);
  assert.ok(!phone.workforceCheckInCandidates(saved.workforcePhone,saved.workforcePhoneState,now+61*60_000).includes(id));
  assert.equal(phone.workforceUnreadContacts([message],empty)[0],id);assert.equal(phone.workforceCheckInCandidates([message],empty,now+5*60*60_000).length,0,'unread messages stop additional check-ins');
 }
 assert.equal(phone.readWorkforceText('{"text":null}'),'');assert.match(phone.workforceCheckInPrompt('mira','mira',[],'Mira is drawing at home.',true),/No meetings, schedule changes/);
});

function phoneHarness(write,contact='iris'){
 let now=Date.parse('2026-11-30T02:00:00Z'),run,count=0;const calls=[],room={current:{workforcePhone:[]}},conditions={awake:true,free:true,enabled:true};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const background={enabled:true,ready:true,lease:{current:undefined},canStart:()=>conditions.enabled,free:id=>id===contact&&conditions.free};
 const react={useRef:v=>({current:v}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect(){}};
 const mod=loader({react,'./useSceneTask':{useSceneTask:(_enabled,_ready,_interval,_lease,fn)=>run=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,document:{visibilityState:'visible'},crypto:{randomUUID:()=>`text-${++count}`}})('src/components/useWorkforcePhone.ts');
 const api=mod.useWorkforcePhone(room,async(speaker,prompt,signal)=>{calls.push({speaker,prompt});return write?write(speaker,prompt,signal):JSON.stringify({text:speaker==='mana'?'That sounds lovely.':'I’m having a quiet drawing break.'});},()=> 'Both are free at home.',()=>conditions.awake,background);
 now+=120_000;
 return {room,calls,conditions,api,run:()=>run(new AbortController().signal)};
}
test('new residents initiate with their own model and Mana replies once; reading survives a reopen',async()=>{
 const h=phoneHarness();await h.run();assert.equal(h.calls.map(c=>c.speaker).join(','),'iris,mana');assert.equal(h.room.current.workforcePhone.length,2);
 const phone=load('src/core/workforcePhone.ts');assert.equal(phone.workforceUnreadContacts(h.room.current.workforcePhone,h.room.current.workforcePhoneState)[0],'iris');h.api.markRead('iris');
 const restored=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify(h.room.current)));assert.equal(phone.workforceUnreadContacts(restored.workforcePhone,restored.workforcePhoneState).length,0);
 await h.run();assert.equal(h.calls.length,2,'one completed check-in does not immediately create another');
});

test('each Coffee twin, Gem, Banan, Neri and Pax initiates through their own model and receives Mana’s automatic reply',async()=>{
 for(const contact of [...p.newWorkforceIds,...p.destinationResidentIds]){
  const h=phoneHarness(undefined,contact);await h.run();
  assert.equal(h.calls.map(c=>c.speaker).join(','),`${contact},mana`);
  assert.match(h.calls[1].prompt,/quiet drawing break/);
  const saved=load('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify(h.room.current)));
  assert.equal(saved.workforcePhone.length,2);assert.ok(saved.workforcePhone.every(message=>message.contact===contact));
  await h.run();assert.equal(h.calls.length,2,'the completed exchange must keep its cooldown');
 }
});
test('sleep, work and model failures never create fabricated phone conversations',async()=>{
 for(const condition of ['awake','free','enabled']){const h=phoneHarness();h.conditions[condition]=false;await h.run();assert.equal(h.calls.length,0,condition);assert.equal(h.room.current.workforcePhone.length,0);}
 const h=phoneHarness(()=>Promise.reject(new Error('model busy')));await assert.rejects(h.run());assert.ok(h.room.current.workforcePhoneState.attemptAt);assert.equal(h.room.current.workforcePhone.length,0);await h.run();assert.equal(h.calls.length,1,'failed attempts are saved before the model request');
});
test('a late phone reply is discarded after either character becomes unavailable',async()=>{
 let finish;const h=phoneHarness(()=>new Promise(resolve=>finish=resolve));const running=h.run();assert.ok(finish);h.conditions.free=false;finish('{"text":"Hello!"}');await running;assert.equal(h.room.current.workforcePhone.length,0);
});


test('Mana also initiates later check-ins and each model receives the real preceding message',async()=>{
 const h=phoneHarness();h.room.current.workforcePhone=[{id:'old-contact',contact:'iris',from:'iris',at:'2026-11-29T12:00:00Z',text:'A quiet evening.'},{id:'old-mana',contact:'iris',from:'mana',at:'2026-11-29T12:00:01Z',text:'Enjoy your evening.'}];h.room.current.workforcePhoneState={read:{iris:'old-contact'},attempts:{}};
 await h.run();assert.equal(h.calls.map(c=>c.speaker).join(','),'mana,iris');assert.match(h.calls[1].prompt,/That sounds lovely/);assert.equal(h.room.current.workforcePhone.length,4);
});
