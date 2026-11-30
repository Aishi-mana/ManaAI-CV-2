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


const load=loader(),walk=load('src/core/officeWalk.ts'),movement=load('src/core/workforce.ts'),routine=load('src/core/manaverseRoutine.ts'),zone='Asia/Singapore';
test('six office characters reserve distinct reachable workstations, including moved furniture layouts',()=>{
 for(const layout of [undefined,{backRow:{x:13,y:72},frontRow:{x:29,y:83},sofa:{x:84,y:58}}]){
  const points=walk.officeDeskOwners.map(id=>walk.officeWorkstation(id,layout));assert.ok(points.every(Boolean));assert.equal(new Set(points.map(p=>JSON.stringify(p))).size,6);
  points.forEach((p,i)=>{assert.ok(walk.officeRoute({x:55,y:83},p,layout).length,walk.officeDeskOwners[i]);for(const q of points.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=7);});
  assert.equal(walk.officeWorkApproach({x:55,y:83},layout),walk.officeWorkstation('mana',layout));
  const mana=walk.officeWorkstation('mana',layout),nova=walk.officeWorkstation('nova',layout);assert.ok(Math.hypot(mana.x-nova.x,mana.y-nova.y)>15);
 }
});
test('Mana helps for one hour on weekdays while Lyra has regular office sessions and a lunch break',()=>{
 for(const date of ['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04']){
  let minutes=0;for(let h=0;h<24;h++)for(let m=0;m<60;m++)if(routine.manaRoutine({date,time:`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`}).place==='office')minutes++;assert.equal(minutes,60);
  assert.equal(routine.manaRoutine({date,time:'10:00'}).place,'office');assert.equal(routine.manaRoutine({date,time:'11:00'}).place,'living');assert.equal(routine.residentOfficeHours('lyra',{date,time:'09:00'}),true);assert.equal(routine.residentOfficeHours('lyra',{date,time:'12:15'}),false);assert.equal(routine.residentOfficeHours('lyra',{date,time:'14:00'}),true);
 }
 assert.equal(routine.residentOfficeHours('lyra',{date:'2026-12-05',time:'10:00'}),false);assert.equal(routine.residentOutingSlot('lyra',{date:'2026-11-30',time:'09:00'}).place,'office');
});
test('Lyra walks every passage to her own desk, pauses while hidden and returns to her exact library feet',()=>{
 let tick,clock=0,latest,visible=true;const base=Date.parse('2026-11-30T01:00:00Z');let time=base;
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}}
 const document={get visibilityState(){return visible?'visible':'hidden';}};
 const react={useRef:current=>({current}),useState:()=>[undefined,v=>{latest=v;}],useEffect:fn=>fn()};
 const local=loader({react},{Date:ClockDate,performance:{now:()=>clock},document,window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){}}});
 const origin={area:'library',point:{x:40,y:74},walking:false};local('src/components/useResidentOffice.ts').useResidentOffice(zone,()=>({enabled:true,available:true,interrupted:false,presence:()=>origin}));
 let transitions=[],old=origin.area;
 for(let i=0;i<4000;i++){clock+=150;tick();if(latest&&latest.actor.area!==old){transitions.push([old,latest.actor.area]);assert.ok(local('src/core/manaversePassage.ts').manaversePassage(old,latest.actor.area));old=latest.actor.area;}if(latest?.actor.area==='office'&&!latest.actor.walking&&latest.actor.pose==='read')break;}
 assert.ok(latest);assert.equal(latest.actor.area,'office');assert.equal(latest.actor.walking,false);assert.deepEqual({...latest.actor.point},{...walk.officeWorkstation('lyra')});assert.ok(transitions.some(([,b])=>b==='street'));assert.ok(transitions.some(([,b])=>b==='district'));
 visible=false;const paused=JSON.stringify(latest);for(let i=0;i<30;i++){clock+=150;tick();}assert.equal(JSON.stringify(latest),paused);visible=true;
 time=Date.parse('2026-11-30T03:30:00Z');for(let i=0;i<4000&&latest;i++){clock+=150;tick();}assert.equal(latest,undefined,'release only after walking back to the paused feet');
});
test('the painted house door and lower-left bedroom exit use the shared two-way passage and all changed sleep approaches remain walkable',()=>{
 const passage=load('src/core/manaversePassage.ts').manaversePassage('luna-home','mira-home');assert.deepEqual({...passage.exit},{x:87,y:65});assert.deepEqual({...passage.entry},{x:42,y:94});assert.equal(load('src/core/manaverseArrows.ts').manaverseTransferArrow('mira-home','luna-home').direction,'down-left');const nav=load('src/core/manaverseNavigation.ts'),profiles=load('src/core/residentProfiles.ts');assert.ok(nav.manaverseWalkRoute('luna-home',{x:46,y:54},passage.exit).length);assert.ok(nav.manaverseWalkRoute('mira-home',passage.entry,profiles.residentProfiles.mira.sleep.activity.position).length);assert.ok(nav.manaverseWalkRoute('luna-home',passage.exit,profiles.residentProfiles.luna.sleep.activity.position).length);
 const room=fs.readFileSync('src/components/ResidentRoom.tsx','utf8'),bedroom=fs.readFileSync('src/components/WorkforceHomes.tsx','utf8');assert.match(room,/Open the moon door to Mira/);assert.doesNotMatch(room,/<MapTransferArrow from="luna-home" to="mira-home"/);assert.doesNotMatch(bedroom,/mira-luna-door|Open the moon door to Luna/);
});

test('world sprite sizing matches adult visible heights and keeps children smaller',()=>{
 const sizing=load('src/core/worldCharacterSizing.ts');assert.ok(sizing.worldCharacterWidth('mana')>=150);assert.ok(sizing.worldCharacterWidth('mira')>=140);
 const alphaHeights={luna:510/550,lyra:509/550,orion:426/443,atlas:419/444,iris:414/444,nova:425/444};const heights=Object.entries(alphaHeights).map(([id,ratio])=>sizing.worldCharacterWidth(id)*ratio);assert.ok(Math.max(...heights)-Math.min(...heights)<5,'adult visible heights match despite different transparent canvas padding');assert.ok(Math.min(...heights)>138);assert.ok(sizing.worldCharacterWidth('mana')*516/550<Math.min(...heights));
 assert.ok(sizing.worldCharacterWidth('mira')*339/362<Math.min(...heights));
 const aishiHeight=sizing.worldCharacterWidth('aishi')*613/627;assert.ok(aishiHeight>sizing.worldCharacterWidth('mana')*516/550*1.2,'Aishi must remain clearly adult-sized beside Mana');assert.ok(aishiHeight>sizing.worldCharacterWidth('mira')*339/362*1.2,'Aishi must remain clearly adult-sized beside Mira');
 const css=fs.readFileSync('src/styles.css','utf8');assert.doesNotMatch(css,/data-character="mana"[^\n]*width:19%/);assert.match(css,/town-world-character:not\(\[data-asleep="true"\]\)/);assert.match(css,/var\(--town-character-size,152\) \* var\(--scene-design-unit\)/);
 const gesture=fs.readFileSync('src/components/CharacterGesture.tsx','utf8');assert.match(gesture,/worldCharacterWidth\(character\)/);assert.match(gesture,/data-character=\{character\}/);assert.match(gesture,/--town-character-size/);
});
