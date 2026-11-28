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
  for(const plan of [w.workforcePlan(id,new Date('2026-11-30T09:00:00+08:00'),zone),w.workforcePlan(id,now,zone)]){
   let n=0;
   while((a.area!==plan.area||Math.hypot(a.point.x-plan.point.x,a.point.y-plan.point.y)>.1||a.walking)&&n++<10000){
    const before=a;a=w.stepStaff(a,plan,150).actor;assert.ok(!a.blocked,`${id} blocked in ${a.area} at ${JSON.stringify(a.point)}`);
    if(before.area!==a.area){const passage=doors.manaversePassage(before.area,a.area);assert.ok(passage);assert.ok(Math.hypot(before.point.x-passage.exit.x,before.point.y-passage.exit.y)<2,`${id} bypassed exit`);assert.deepEqual(JSON.stringify(a.point),JSON.stringify(passage.entry));transfers++;}
   }
   assert.ok(n<10000,`${id} never arrived`);
  }
  assert.ok(transfers>=10);a=w.stepStaff(a,w.workforcePlan(id,now,zone),150).actor;assert.equal(a.pose,'sleep');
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
 for(const id of p.workforceIds){for(const pose of ['idle','blink','walk-1','walk-2','read','think','drag','sleep','home'])assert.ok(fs.statSync(`public/companion-room/workforce/${id}-${pose}.webp`).size>1000);
 assert.ok(fs.statSync(`public/companion-room/portraits/${id}-fullbody-v1.webp`).size>1000);}
});

test('Atlas sleeps with his head toward the pillow regardless of his last walking direction',()=>{
 assert.equal(p.residentProfiles.atlas.sleep.facing,-1);for(const id of ['orion','iris','nova'])assert.equal(p.residentProfiles[id].sleep.facing,1);
 const actor=w.initialStaff('atlas',new Date('2026-11-30T23:00:00+08:00'),zone);assert.equal(actor.pose,'sleep');
 const source=fs.readFileSync('src/components/WorkforceActors.tsx','utf8');assert.ok(source.includes('asleep?p.sleep.facing:a.facing'));
});
test('away summaries preserve all workforce routine targets while retaining old report compatibility',()=>{
 const r=load('src/core/manaverseReturn.ts');const now=new Date('2026-11-30T23:00:00+08:00');
 const targets=r.currentReturnTargets({},zone,now);for(const id of p.workforceIds)assert.equal(targets[id],`${id}-home`);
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
