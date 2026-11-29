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


const load=loader(),g=load('src/core/communityGarden.ts'),nav=load('src/core/manaverseNavigation.ts'),park=load('src/core/manaversePark.ts');
const day='2026-07-01',at=day+'T12:00:00Z';
const plant=(actor='aishi')=>g.completeGardenTask(g.validateCommunityGarden(),{bed:'west',action:'plant',crop:'carrot'},actor,at,day).state;
test('garden normalizes malformed saves and retains only canonical beds and known owners',()=>{
 const s=g.validateCommunityGarden({beds:[{id:'west',crop:'unknown',plantedAt:at,plantedBy:'mana'}],lastWorked:{fake:day,mana:'2026-02-30'},harvests:Infinity});
 assert.equal(s.beds.length,3);assert.ok(s.beds.every(b=>!b.crop));assert.equal(Object.keys(s.lastWorked).length,0);assert.equal(s.harvests,0);
 assert.equal(g.validateCommunityGarden(plant()).beds[0].crop,'carrot');
});
test('plant care validates actions, actor, maturity and duplicate work',()=>{
 const s=plant('mana');assert.equal(g.availableGardenTasks(s,day,'mana').length,0);
 assert.equal(g.completeGardenTask(s,{bed:'west',action:'harvest'},'aishi',at,day),undefined);
 assert.equal(g.completeGardenTask(s,{bed:'east',action:'plant',crop:'carrot'},'fake',at,day),undefined);
 const task={bed:'west',action:'tend'},done=g.completeGardenTask(s,task,'aishi',at,day);assert.ok(done);
 assert.equal(g.completeGardenTask(done.state,task,'aishi',at,day),undefined);
 const ripe={...s,beds:s.beds.map(b=>b.id==='west'?{...b,growth:3}:b)};
 const harvest=g.completeGardenTask(ripe,{bed:'west',action:'harvest'},'aishi',at,day);assert.equal(harvest.state.harvests,1);assert.equal(harvest.state.beds[0].crop,undefined);
});
test('offline growth is bounded and idempotent and never invents work or harvesting',()=>{
 const s=plant(),grown=g.advanceCommunityGarden(s,'2026-07-20');assert.ok(grown.beds[0].growth>0);assert.ok(grown.beds[0].growth<=3);
 assert.equal(g.advanceCommunityGarden(grown,'2026-07-20'),grown);assert.equal(g.advanceCommunityGarden(grown,day),grown);
 assert.equal(grown.harvests,0);assert.equal(JSON.stringify(grown.lastWorked),JSON.stringify(s.lastWorked));
 const preview=g.advanceCommunityGarden(s,'2026-07-20',{mode:'snow',calendar:'north',sceneryPreview:'winter'});assert.equal(preview.beds[0].growth,grown.beds[0].growth);
});
test('every bed is reachable from the shared gate without walking through raised beds',()=>{
 for(const b of g.gardenBeds){assert.equal(g.isGardenFloor({x:b.x,y:48}),false);const target=g.gardenApproach(b.id);const route=nav.manaverseWalkRoute('community-garden',g.gardenEntry,target);assert.ok(route.length>1);assert.ok(route.every(g.isGardenFloor));}
});
test('park north gate joins existing walking paths and preserves the original south entrance',()=>{
 assert.equal(park.PARK_ENTRY,72);assert.equal(park.PARK_GARDEN_EXIT,73);
 const route=nav.manaverseWalkRoute('park',{x:50,y:93},g.parkGardenGate);assert.ok(route.length>1);
 const pass=load('src/core/manaversePassage.ts').manaversePassage('park','community-garden');assert.equal(JSON.stringify(pass.entry),JSON.stringify(g.gardenEntry));
});

test('cold season stops carrot growth while the southern summer continues',()=>{
 const start=g.completeGardenTask(g.validateCommunityGarden(),{bed:'west',action:'plant',crop:'carrot'},'aishi','2026-12-01T12:00:00Z','2026-12-01').state;
 assert.equal(g.advanceCommunityGarden(start,'2026-12-10',{calendar:'north'}).beds[0].growth,0);
 assert.ok(g.advanceCommunityGarden(start,'2026-12-10',{calendar:'south'}).beds[0].growth>0);
});
test('garden sketchbook entries use the recorded gardener rather than inferring Mana',()=>{
 const sketch=load('src/core/townSketchbook.ts');const events=[{kind:'activity',id:'room-2026-07-01-garden-2026-07-01-aishi-west-plant',recordedAt:at,title:'Community gardening',outcome:'Aishi planted carrots.'}];
 const result=sketch.townSketchbookDays(events,[],'UTC',Date.parse(at)+1000);assert.equal(result[0].moments[0].people[0],'aishi');assert.equal(result[0].moments[0].area,'community-garden');
});

test('NPC care requires actual stationary arrival and visible work time, and credits only actual gardeners',()=>{
 let now=0,timer,done=0,presence={mana:{area:'park',point:{x:50,y:93},walking:false}},job={id:'test',actor:'mana',day,phase:'going',task:{bed:'west',action:'plant',crop:'carrot'}};
 const effects=[],options={job,onJob:j=>{job=j;options.job=j;},room:{current:{}},enabled:true,ready:true,busy:false,sheltering:false,day,time:'12:00',settings:{calendar:'north'},rain:false,lease:{current:undefined},presence:()=>presence,free:()=>true,allowed:()=>true,decide:async()=>'',onDone:(id,fact,people)=>{done++;assert.equal(JSON.stringify(people),'["mana"]');}};
 const refs=[];let ri=0;const hook=loader({'react':{useState:v=>[typeof v==='function'?v():v,()=>{}],useRef:v=>refs[ri++]??(refs[ri-1]={current:v}),useEffect:fn=>effects.push(fn)},'../core/companionRoom':{saveRoom(){}},'./useSceneTask':{useSceneTask(){}}},{document:{visibilityState:'visible'},performance:{now:()=>now},window:{setInterval:fn=>{timer=fn;return 1;},clearInterval(){}}})('src/components/useCommunityGarden.ts');
 const render=()=>{ri=0;effects.length=0;hook.useCommunityGarden(options);};render();effects.forEach(fn=>fn());
 const tick=n=>{for(let i=0;i<n;i++){now+=500;timer();render();}};
 tick(30);assert.equal(done,0,'park attendance cannot count as gardening');
 presence={mana:{area:'community-garden',point:g.gardenApproach('west'),walking:true},luna:{area:'community-garden',point:g.gardenApproach('east'),walking:false}};
 tick(30);assert.equal(done,0,'walking cannot count as care');presence.mana.walking=false;
 tick(10);assert.equal(done,0);options.sheltering=true;tick(1);assert.equal(job.phase,'returning');assert.equal(done,0,'weather interruption awards nothing');
 options.sheltering=false;job={...job,phase:'going'};options.job=job;render();tick(24);assert.equal(done,1);assert.equal(job.phase,'returning');tick(24);assert.equal(done,1,'return cannot duplicate work');
});

test('all three plant grids follow the painted soil perspective with roots and shadows clear of wood at every zoom',()=>{
 const layout=load('src/core/gardenPlantLayout.ts');
 const inside=(polygon,x,y)=>{let sign=0;for(let i=0;i<4;i++){const a=polygon[i],b=polygon[(i+1)%4],cross=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(cross)<.0001)continue;if(sign&&Math.sign(cross)!==sign)return false;sign=Math.sign(cross);}return true;};
 for(const id of ['west','middle','east']){
  const shape=layout.gardenPlotGeometry[id],spots=layout.gardenPlantSpots(id);assert.equal(spots.length,9);
  for(const p of spots)for(const zoom of [.5,1,1.5,2]){
   const x=(shape.left+p.x)*zoom,y=(shape.top+p.y)*zoom,soil=shape.soil.map(([x,y])=>[x*zoom,y*zoom]);
   for(const [dx,dy] of [[-16,0],[16,0],[0,-6],[0,6]])assert.ok(inside(soil,x+dx*zoom,y+dy*zoom),id+' roots or shadows touch the wooden rim');
   assert.ok(p.y-37*1.3*p.perspective>0,'mature plants cannot clip against their SVG top');
  }
 }
 const west=layout.gardenPlantSpots('west'),east=layout.gardenPlantSpots('east');assert.ok(west[6].x<west[0].x);assert.ok(east[6].x>east[0].x,'each slanted bed needs its own projection');
});
