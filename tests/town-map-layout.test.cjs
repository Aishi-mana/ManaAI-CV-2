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

const key=(a,b)=>[a,b].sort().join(':');
test('visible roads exactly match real doorway connections, with no illustrated shortcuts',()=>{
 const expected=new Set(load('src/core/manaversePassage.ts').manaverseDoorways.flatMap(([a,,b])=>{
  const from=layout.townMapLandmark(a),to=layout.townMapLandmark(b);return from===to?[]:[key(from,to)];
 }));
 assert.deepEqual(new Set(layout.townMapRoads.map(road=>road.key)),expected);
 for(const road of layout.townMapRoads){
  const start=layout.townMapLandmarks.find(pin=>pin.id===road.from),end=layout.townMapLandmarks.find(pin=>pin.id===road.to);
  assert.equal(String(road.points[0]),`${start.x},${start.y}`);assert.equal(String(road.points.at(-1)),`${end.x},${end.y}`);
 }
 assert.ok(!expected.has(key('square','park')));assert.ok(!expected.has(key('street','residential-lane')));
});
test('unconnected roads never cross to suggest a nonexistent junction',()=>{
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const intersects=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
 for(const a of layout.townMapRoads)for(const b of layout.townMapRoads){
  if(a.key>=b.key||[a.from,a.to].some(id=>id===b.from||id===b.to))continue;
  for(let i=1;i<a.points.length;i++)for(let j=1;j<b.points.length;j++)assert.ok(!intersects(a.points[i-1],a.points[i],b.points[j-1],b.points[j]),`${a.key} crosses ${b.key}`);
 }
});
test('phone map can pan in both axes at default zoom and remains keyboard accessible',()=>{
 const jsx=(type,props)=>({type,props});const refs=[];
 const react={createContext:()=>({}),useContext:()=>()=>{},useLayoutEffect(){},useRef:value=>{const ref={current:value};refs.push(ref);return ref;}};
 const viewport=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/SceneViewport.tsx').default;
 const tree=viewport({children:'map',className:'phone-map-viewport',label:'Town map'});
 const surface={scrollLeft:100,scrollTop:100,scrollWidth:1200,scrollHeight:750,clientWidth:400,clientHeight:460,hasPointerCapture:()=>false,setPointerCapture(){}};
 tree.props.onPointerDown({button:0,target:{closest:()=>false},currentTarget:surface,pointerId:1,clientX:100,clientY:100});
 tree.props.onPointerMove({currentTarget:surface,pointerId:1,clientX:40,clientY:60});
 assert.equal(surface.scrollLeft,160);assert.equal(surface.scrollTop,140);
 assert.equal(tree.props.tabIndex,0);assert.equal(tree.props.role,'region');
 tree.props.onKeyDown({key:'ArrowDown',target:surface,currentTarget:surface,preventDefault(){}});assert.equal(surface.scrollTop,200);
 const css=fs.readFileSync('src/styles.css','utf8');assert.match(css,/width: calc\(1200px \* var\(--phone-map-zoom, 1\)\)/);assert.match(css,/aspect-ratio: 8 \/ 5/);
});
