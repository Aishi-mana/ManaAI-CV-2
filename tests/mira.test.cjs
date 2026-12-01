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


const load=loader(),p=load('src/core/residentProfiles.ts'),w=load('src/core/workforce.ts'),f=load('src/core/townFamilies.ts'),nav=load('src/core/manaverseNavigation.ts'),door=load('src/core/manaversePassage.ts'),zone='Asia/Singapore';
const when=t=>new Date(`2026-11-30T${t}:00+08:00`);

test('evening town outings collect Mira at home and bring the family back before bedtime',()=>{
 const home={area:'luna-home',point:{x:50,y:67},walking:false},bedroom={area:'mira-home',point:{x:50,y:77},walking:false};
 let state=f.advanceFamilyEventEscort(undefined,'lantern',home,bedroom,when('18:00'),zone,true,false);assert.equal(state.phase,'collect');
 const a={...w.initialStaff('mira',when('18:00'),zone),session:0},native=w.workforcePlan('mira',when('18:00'),zone);
 const collecting=f.childEscortPlan(a,native,home,{active:false},when('18:00'),zone,false,true);assert.equal(collecting.plan.area,'luna-home','evening event explicitly allows downstairs collection');
 state=f.advanceFamilyEventEscort(state,'lantern',home,{...home,point:{x:56,y:70}},when('18:01'),zone,true,false);assert.equal(state.phase,'outing');
 const square={area:'square',point:{x:37,y:71},walking:false};state=f.advanceFamilyEventEscort(state,'lantern',square,{...square,point:{x:43,y:79}},when('18:45'),zone,true,false);assert.equal(state.phase,'home');
 state=f.advanceFamilyEventEscort(state,'lantern',home,bedroom,when('18:47'),zone,true,false);assert.equal(state.phase,'done');assert.equal(f.advanceFamilyEventEscort(state,'lantern',home,bedroom,when('18:48'),zone,true,false),state);
 assert.equal(f.advanceFamilyEventEscort(state,undefined,home,bedroom,when('20:00'),zone,true,false),undefined);
 for(const [key,available,shelter,time]of [[undefined,true,false,'18:00'],['late',true,false,'18:50'],['busy',false,false,'18:00'],['rain',true,true,'18:00']])assert.equal(f.advanceFamilyEventEscort(undefined,key,home,bedroom,when(time),zone,available,shelter),undefined);
});

test('Mira’s actual workforce event assignment is honored beside her guardian',()=>{
 let tick,clock=0,actors;const effects=[],react={useRef:current=>({current}),useState:v=>{const initial=typeof v==='function'?v():v;actors=initial;return [initial,next=>actors=next];},useEffect:fn=>effects.push(fn)};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[when('18:00').getTime()]));}}
 let guardian={area:'luna-home',point:{x:50,y:67},walking:false};
 const local=loader({react},{Date:Clock,document:{visibilityState:'visible'},performance:{now:()=>clock},window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const festival=local('src/core/sharedTownEvents.ts'),event={status:'gathering',definition:'winter-lantern',venue:'square'},assignments=festival.eventAssignments(event);
 local('src/components/useWorkforce.ts').useWorkforce(zone,false,undefined,undefined,true,()=>{},undefined,undefined,undefined,undefined,undefined,undefined,assignments,[],{guardian:()=>guardian,eventOuting:true,together(){}});effects.forEach(fn=>fn());
 for(let i=0;i<700&&!f.familyTogether(actors.mira,guardian);i++){clock+=150;tick();}
 assert.ok(f.familyTogether(actors.mira,guardian),'collect before leaving');
 guardian={area:'square',point:festival.festivalPoint('luna','square'),walking:false};
 for(let i=0;i<1500&&(actors.mira.area!=='square'||actors.mira.walking||Math.hypot(actors.mira.point.x-assignments.mira.point.x,actors.mira.point.y-assignments.mira.point.y)>.1);i++){clock+=150;tick();}
 assert.equal(actors.mira.area,'square');assert.equal(actors.mira.walking,false);assert.ok(Math.hypot(actors.mira.point.x-assignments.mira.point.x,actors.mira.point.y-assignments.mira.point.y)<.1);assert.ok(festival.eventAttendees(event,{mira:actors.mira}).includes('mira'));
});
test('Mira is a distinct child family member with a shared-house bedroom and her own memory keys',()=>{
 assert.ok(p.mobileResidentIds.includes('mira'));assert.ok(!p.workforceIds.includes('mira'));assert.ok(!p.townServiceIds.includes('mira'));assert.match(p.residentProfiles.mira.description,/seven to eight/);assert.match(p.residentProfiles.luna.description,/little sister/);assert.equal(p.residentProfiles.mira.home,'mira-home');assert.notEqual(p.residentProfiles.mira.memory.coreKey,p.residentProfiles.luna.memory.coreKey);
 const room=load('src/core/companionRoom.ts').validateRoom({miraCoreMemories:['I like spotting tiny flowers.'],lunaCoreMemories:['My old fact.']});assert.equal(room.miraCoreMemories[0],'I like spotting tiny flowers.');assert.equal(room.lunaCoreMemories[0],'My old fact.');
 const portraits=load('src/core/townPortraits.ts').townPortraits;assert.match(portraits.mira.look,/child proportions/);assert.equal(load('src/core/townMapLayout.ts').townMapLandmark('mira-home'),'luna-home');
});
test('her only doorway is inside Luna’s home, with reachable approach points in both directions',()=>{
 const links=door.manaverseDoorways.filter(([a,,b])=>a==='mira-home'||b==='mira-home');assert.equal(links.length,1);assert.equal(load('src/core/townNeighborhoods.ts').residentHomeParent('mira'),'luna-home');const pass=door.manaversePassage('luna-home','mira-home');assert.ok(pass);assert.ok(nav.manaverseWalkRoute('luna-home',{x:46,y:54},pass.exit).length);assert.ok(nav.manaverseWalkRoute('mira-home',pass.entry,{x:50,y:77}).length);
 for(let hour=0;hour<24;hour++){const plan=w.workforcePlan('mira',when(String(hour).padStart(2,'0')+':00'),zone),initial=w.initialStaff('mira',when(String(hour).padStart(2,'0')+':00'),zone);assert.ok(nav.manaverseWalkRoute(plan.area,initial.point,plan.point).length,`hour ${hour} has a reachable activity`);assert.notEqual(plan.area,'office');assert.notEqual(plan.area,'workshop');}
});
test('early bedtime walks to her own room rather than teleporting, with a reachable bedside position',()=>{
 const bedtime=w.workforcePlan('mira',when('19:00'),zone);assert.equal(bedtime.pose,'sleep');assert.equal(w.workforcePlan('mira',when('06:59'),zone).pose,'sleep');assert.notEqual(w.workforcePlan('mira',when('07:00'),zone).pose,'sleep');
 let a={...w.initialStaff('mira',when('10:00'),zone),area:'luna-home',point:{x:60,y:73}},transfers=0;
 for(let i=0;i<3000&&a.pose!=='sleep';i++){const old=a;a=w.stepStaff(a,bedtime,150).actor;if(old.area!==a.area){transfers++;const pass=door.manaversePassage(old.area,a.area);assert.ok(pass);assert.ok(Math.hypot(old.point.x-pass.exit.x,old.point.y-pass.exit.y)<3);}}
 assert.equal(a.area,'mira-home');assert.equal(a.pose,'sleep');assert.equal(transfers,1);assert.equal(p.residentProfiles.mira.sleep.facing,1);
});
test('no guardian presence or an already absent guardian never starts a solo outing',()=>{
 const home=w.workforcePlan('mira',when('10:00'),zone),a=w.initialStaff('mira',when('10:00'),zone);
 for(const guardian of [undefined,{area:'park',point:{x:40,y:70},walking:false}]){const next=f.childEscortPlan(a,home,guardian,{active:false},when('10:00'),zone,false);assert.equal(next.plan.area,'mira-home');assert.equal(next.state.active,false);}
 const missing=f.childEscortPlan({...a,area:'park',point:{x:40,y:70}},home,undefined,{active:true},when('10:00'),zone,false);assert.equal(missing.plan.area,'park');assert.deepEqual({...missing.plan.point},{x:40,y:70});
});
test('supervised outings use actual Luna coordinates and the normal independent walking route',()=>{
 const home=w.workforcePlan('mira',when('10:00'),zone);let a={...w.initialStaff('mira',when('10:00'),zone),area:'luna-home',point:{x:60,y:70},session:2};
 const first=f.childEscortPlan(a,home,{area:'luna-home',point:{x:56,y:68},walking:false},{active:false},when('10:00'),zone,false);assert.equal(first.state.active,true);
 const follow=f.childEscortPlan(a,home,{area:'park',point:{x:40,y:70},walking:false},first.state,when('10:00'),zone,false);assert.equal(follow.plan.area,'park');const step=w.stepStaff(a,follow.plan,150).actor;assert.equal(step.area,'luna-home');assert.equal(step.walking,true);assert.ok(step.route.length);assert.ok(Math.hypot(step.point.x-40,step.point.y-70)>1);
 assert.equal(f.familyTogether({area:'park',point:{x:45,y:73},walking:false},{area:'park',point:{x:40,y:70},walking:false}),true);assert.equal(f.familyTogether({area:'street',point:{x:45,y:73},walking:false},{area:'park',point:{x:40,y:70},walking:false}),false);
 assert.equal(f.familyTogether({area:'park',point:{x:45,y:73},walking:true},{area:'park',point:{x:40,y:70},walking:false}),false);
});
test('adult errands and solo plans do not route Mira out of her household',()=>{
 const g=load('src/core/characterGatherings.ts'),im=load('src/core/homeImprovements.ts'),visits=load('src/core/homeVisits.ts');
 assert.equal(g.gatheringSlots('mira','mana',zone,[],when('10:00')).length,0);assert.ok(g.gatheringSlots('mira','luna',zone,[],when('10:00')).length);assert.equal(g.gatheringWindowAvailable('mira','luna',when('17:00').toISOString(),when('17:30').toISOString(),zone,[]),false);
 assert.equal(im.improvementChoiceDue({goals:[],checked:{}},'mira'),false);assert.equal(im.improvementWindow('mira',when('10:00'),zone,[]),false);assert.equal(visits.homeVisitWindowAvailable('mira','mana',when('10:00'),zone,[]),false);
});
test('art, home activity poses and every live cast position include Mira without displacing existing characters',()=>{
 for(const pose of ['idle','blink','walk-1','walk-2','sketch','read','think','drag','sleep','wave','leaf','rest','home'])assert.ok(fs.statSync(`public/companion-room/children/mira-${pose}.webp`).size>1000);
 assert.ok(fs.statSync('public/companion-room/portraits/mira-fullbody-v1.webp').size>1000);assert.ok(p.residentProfiles.mira.activities.some(a=>a.pose==='sketch'));assert.ok(p.residentProfiles.mira.activities.some(a=>a.pose==='read'));
 const ids=load('src/core/townCharacters.ts').townCharacterIds;assert.equal(new Set(ids).size,ids.length);const festival=load('src/core/sharedTownEvents.ts');const points=[...ids,'aishi'].map(id=>festival.festivalPoint(id,'park'));assert.ok(points.every(Boolean));assert.equal(new Set(points.map(v=>JSON.stringify(v))).size,points.length);
});

test('downstairs company gives way to her own activities and never repeatedly reattaches while returning',()=>{
 const home=w.workforcePlan('mira',when('10:00'),zone),guardian={area:'luna-home',point:{x:50,y:67},walking:false};let a={...w.initialStaff('mira',when('10:00'),zone),area:'luna-home',point:{x:55,y:70},session:2};
 const first=f.childEscortPlan(a,home,guardian,{active:true},when('10:00'),zone,false);assert.ok(first.state.homeSince);
 const later=f.childEscortPlan(a,home,guardian,first.state,when('10:03'),zone,false);assert.equal(later.plan.area,'mira-home');assert.equal(later.state.returning,true);
 const walking=f.childEscortPlan(a,home,guardian,later.state,when('10:03'),zone,false);assert.equal(walking.plan.area,'mira-home');
 a={...a,area:'mira-home',walking:false};const arrived=f.childEscortPlan(a,home,guardian,walking.state,when('10:04'),zone,false);assert.equal(arrived.plan.area,'mira-home');assert.equal(arrived.state.skipSession,2);
});

test('Mira remains a phone contact but solo hangout controls cannot create a broken journey',()=>{
 const hangouts=load('src/core/aishiHangouts.ts'),phone=load('src/core/aishiPhone.ts'),g=load('src/core/characterGatherings.ts');assert.ok(phone.aishiContacts.includes('mira'));assert.equal(hangouts.characterHangoutChoices('mira','At home.').length,0);assert.equal(hangouts.characterHangoutKind('mira','nearby-hangout-mira-cafe'),undefined);assert.equal(g.gatheringWindowAvailable('mira','luna','bad','bad',zone,[]),false);
});
