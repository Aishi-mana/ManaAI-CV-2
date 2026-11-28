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

const load=loader(),layout=load('src/core/townMapLayout.ts'),map=load('src/components/ManaverseMap.tsx');
test('expanded town overview has twenty distinct labels and a marker for every navigable area',()=>{
 assert.equal(layout.townMapLandmarks.length,20);const ids=layout.townMapLandmarks.map(pin=>pin.id);assert.equal(new Set(ids).size,ids.length);
 for(const area of Object.keys(map.manaversePlaces))assert.ok(ids.includes(layout.townMapLandmark(area)),`${area} has no visible landmark`);
 for(const pin of layout.townMapLandmarks){assert.ok(pin.x>0&&pin.x<100&&pin.y>0&&pin.y<100);assert.ok(map.manaversePlaces[pin.id]);}
});
test('every resident home gets its own portrait marker while upstairs and office rooms keep their building',()=>{
 const p=load('src/core/residentProfiles.ts');for(const id of p.mobileResidentIds){const home=p.residentProfiles[id].home;assert.equal(layout.townMapLandmark(home),home);}
 assert.equal(layout.townMapLandmark('bedroom'),'living');assert.equal(layout.townMapLandmark('lyra-room'),'library');assert.equal(layout.townMapLandmark('pantry'),'office');
});
test('map labels follow the new left and right neighborhoods and retain fourteen separate buildings',()=>{
 const pins=Object.fromEntries(layout.townMapLandmarks.map(pin=>[pin.id,pin]));
 for(const id of ['edda-home','bram-home','tessa-home'])assert.ok(pins[id].x<pins.park.x);
 for(const id of ['orion-home','atlas-home','iris-home','nova-home'])assert.ok(pins[id].x>pins.park.x);
 for(const id of ['office','cafe','workshop'])assert.ok(pins[id].y<pins.square.y);
 const buildings=['office','cafe','workshop','town-hall','living','library','luna-home','edda-home','bram-home','tessa-home','orion-home','atlas-home','iris-home','nova-home'];assert.equal(new Set(buildings.map(id=>`${pins[id].x},${pins[id].y}`)).size,14);
 assert.ok(fs.statSync('public/companion-room/manaverse-town-map.webp').size>100000);
});
