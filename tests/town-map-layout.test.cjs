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
test('expanded town overview has thirty-one distinct labels including Coast Lane and the swimming cove',()=>{
 assert.equal(layout.townMapLandmarks.length,31);const ids=layout.townMapLandmarks.map(pin=>pin.id);assert.equal(new Set(ids).size,ids.length);
 assert.equal(layout.townMapLandmark('swimming-cove'),'swimming-cove');
 for(const area of Object.keys(map.manaversePlaces))assert.ok(ids.includes(layout.townMapLandmark(area)),`${area} has no visible landmark`);
 for(const pin of layout.townMapLandmarks){assert.ok(pin.x>0&&pin.x<100&&pin.y>0&&pin.y<100);assert.ok(map.manaversePlaces[pin.id]);}
});
test('every resident home gets its own portrait marker while upstairs and office rooms keep their building',()=>{
 const p=load('src/core/residentProfiles.ts'),coast=load('src/core/coastResidents.ts').coastResidentIds;for(const id of p.mobileResidentIds){const home=p.residentProfiles[id].home;assert.equal(layout.townMapLandmark(home),coast.includes(id)?'coast-lane':id==='mira'?'luna-home':home);}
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
test('scene menus never target the full Companion Room when a map viewport is missing',()=>{
 const source=fs.readFileSync('src/components/SceneInteraction.tsx','utf8');
 assert.match(source,/const next=\(localVisible\?scene:undefined\)\?\?active;/);
 assert.doesNotMatch(source,/\?\?activeBody/);
 assert.match(source,/withhold the overlay until the real map viewport is/);
});
test('all major map menus share the measured scene overlay and leave surrounding layout in place',()=>{
 const scene=fs.readFileSync('src/components/SceneInteraction.tsx','utf8'),css=fs.readFileSync('src/styles.css','utf8');
 assert.match(scene,/const sceneOverlayStyle=sceneBounds\?\{position:'fixed'/);
 assert.match(scene,/sceneReady&&pane&&sceneOverlayStyle&&overlayRoot&&createPortal/);
 assert.match(scene,/if\(event\.key==='Escape'\)/);assert.match(scene,/keepDialogFocus\(event\)/);
 assert.match(css,/\.scene-interaction-overlay\{position:absolute;inset:auto/);
 for(const file of ['ManaverseActivityControls.tsx','AishiPhone.tsx','RoomPhone.tsx','BeachActivities.tsx','MarketShops.tsx','ApartmentHouseBoard.tsx','TownNoticeBoard.tsx','CommunityGarden.tsx','CafeSpecials.tsx']){
  const source=fs.readFileSync(path.join('src/components',file),'utf8');
  assert.match(source,/SceneInteractionDialog|scene-interaction-overlay/,`${file} uses the active scene boundary`);
 }
});
test('illustrated map connection hints match actual doorways without hidden shortcuts',()=>{
 const expected=new Set(load('src/core/manaversePassage.ts').manaverseDoorways.flatMap(([a,,b])=>{
  const from=layout.townMapLandmark(a),to=layout.townMapLandmark(b);return from===to?[]:[key(from,to)];
 }));
 assert.deepEqual(new Set(layout.townMapConnections.map(road=>road.key)),expected);
 assert.ok(!expected.has(key('square','park')));assert.ok(!expected.has(key('street','residential-lane')));
 const pins=Object.fromEntries(layout.townMapLandmarks.map(pin=>[pin.id,pin]));
 assert.ok(pins.park.x<pins.street.x&&pins.street.x<pins.square.x&&pins.square.x<pins.district.x);
 assert.ok(pins.living.x<pins.library.x&&pins.library.x<pins['luna-home'].x);
 assert.ok(pins.office.x<pins.cafe.x&&pins.cafe.x<pins.workshop.x);
});
test('overview remains a single landscape illustration rather than thumbnail cards or a schematic',()=>{
 const source=fs.readFileSync('src/components/ManaverseMap.tsx','utf8');
 assert.match(source,/<img className="manaverse-town-illustration"/);assert.doesNotMatch(source,/manaverse-map-building|manaverse-map-roads|backgroundSize/);
 const bytes=fs.readFileSync('public/companion-room/manaverse-town-map.webp');assert.equal(bytes.toString('ascii',8,12),'WEBP');
});
test('phone map can pan in both axes at default zoom and remains keyboard accessible',()=>{
 const jsx=(type,props)=>({type,props});const refs=[];
 const react={createContext:()=>({}),useContext:()=>()=>{},useLayoutEffect(){},useRef:value=>{const ref={current:value};refs.push(ref);return ref;}};
 const viewport=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/SceneViewport.tsx').default;
 const tree=viewport({children:'map',className:'phone-map-viewport',label:'Town map'});
 const surface={scrollLeft:100,scrollTop:100,scrollWidth:1200,scrollHeight:750,clientWidth:400,clientHeight:460,hasPointerCapture:()=>false,setPointerCapture(){}};
 tree.props.onPointerDown({button:0,target:{closest:()=>false},currentTarget:surface,pointerId:1,clientX:100,clientY:100,preventDefault(){}});
 tree.props.onPointerMove({currentTarget:surface,pointerId:1,clientX:40,clientY:60,preventDefault(){}});
 assert.equal(surface.scrollLeft,160);assert.equal(surface.scrollTop,140);
 assert.equal(tree.props.tabIndex,0);assert.equal(tree.props.role,'region');
 tree.props.onKeyDown({key:'ArrowDown',target:surface,currentTarget:surface,preventDefault(){},stopPropagation(){}});assert.equal(surface.scrollTop,200);
 const css=fs.readFileSync('src/styles.css','utf8');assert.match(css,/width: calc\(1200px \* var\(--phone-map-zoom, 1\)\)/);assert.match(css,/aspect-ratio: 3 \/ 2/);
});

test('Second Street doors and map pins allow dragging without accidentally entering, while taps still work',()=>{
 const jsx=(type,props)=>({type,props});let pans=0;
 const react={createContext:()=>({}),useContext:()=>()=>{pans++;},useLayoutEffect(){},useRef:current=>({current})};
 const viewport=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/SceneViewport.tsx').default;
 for(const selector of ['.scene-interaction-hotspot','.map-door-highlight','.manaverse-street-door','.manaverse-map-pin','.map-transfer-arrow']){
  const tree=viewport({children:'scene'}),surface={scrollLeft:100,scrollTop:100,scrollWidth:1440,scrollHeight:960,clientWidth:600,clientHeight:460,setPointerCapture(){},hasPointerCapture:()=>true};
  const control={matches:allowed=>allowed.includes(selector)},down={button:0,target:{closest:query=>query.includes('scene-interaction-overlay')?null:control},currentTarget:surface,pointerId:1,clientX:100,clientY:100,preventDefault(){}};
  let suppressed=0;
  tree.props.onPointerDown(down);tree.props.onPointerUp();tree.props.onClickCapture({detail:1,preventDefault(){suppressed++;},stopPropagation(){}});assert.equal(suppressed,0,'a normal tap must enter');
  tree.props.onPointerDown(down);tree.props.onPointerMove({...down,clientX:40,clientY:60});tree.props.onPointerUp();
  tree.props.onClickCapture({detail:1,preventDefault(){suppressed++;},stopPropagation(){}});
  assert.equal(surface.scrollLeft,160);assert.equal(surface.scrollTop,140);assert.equal(suppressed,1,'a drag must not enter');
 }
 assert.equal(pans,5,'manual pan turns off follow exactly once per gesture');
 const tree=viewport({children:'scene'});let captures=0;
 const actor={matches:()=>false};tree.props.onPointerDown({button:0,target:{closest:()=>actor},currentTarget:{setPointerCapture(){captures++;}}});assert.equal(captures,0,'character drags keep their own gesture');
});

test('manual panning stays put while Aishi walks and the next chosen move resumes camera following',()=>{
 const viewport={scrollLeft:0,scrollTop:0,clientWidth:600,clientHeight:400,matches:()=>true,getBoundingClientRect:()=>({left:0,top:0})};
 const stage={parentElement:viewport,getBoundingClientRect:()=>({left:0,top:0,width:1440,height:864})};
 const states=[{area:'district',point:{x:20,y:80},facing:1},stage],refs=[];let state=0,ref=0,effects=[];
 const react={useEffect(){},useLayoutEffect:fn=>effects.push(fn),useState:initial=>{
  const index=state++;if(!(index in states))states[index]=initial;
  return [states[index],value=>{states[index]=typeof value==='function'?value(states[index]):value;}];
 },useRef:initial=>{const index=ref++;return refs[index]??(refs[index]={current:initial});}};
 const jsx=(type,props)=>({type,props});
 const mod=loader({react,'./PlayerWardrobeAppearance':{default:()=>null},'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:node=>node},'./SceneVoice':{useSceneLine:()=>undefined}},
 {window:{matchMedia:()=>({matches:false})},performance:{now:()=>100},requestAnimationFrame:()=>1,cancelAnimationFrame(){},clearTimeout(){}})('src/components/useManaversePlayer.tsx');
 const render=()=>{state=0;ref=0;effects=[];return mod.useManaversePlayer('district',()=>{},{},undefined,()=>{},()=>{});};
 let player=render();refs[0].current={querySelectorAll:()=>[{querySelector:()=>stage}]};effects[2]();assert.notEqual(viewport.scrollTop,0);
 player.onPan();viewport.scrollLeft=400;viewport.scrollTop=300;states[0]={...states[0],point:{x:21,y:80}};
 player=render();effects[2]();assert.equal(viewport.scrollLeft,400);assert.equal(viewport.scrollTop,300,'animation must not pull the view back');
 player.onKeyDown({key:'ArrowRight',target:{closest:()=>false},preventDefault(){}});
 effects[2]();assert.notEqual(viewport.scrollLeft,400,'the next deliberate move restores follow');
});

test('every actual doorway has a shared arrow at the same entry and exit used by walkers',()=>{
 const arrows=load('src/core/manaverseArrows.ts'),passages=load('src/core/manaversePassage.ts');
 for(const [a,at,b,bt] of passages.manaverseDoorways){
  const outward=arrows.manaverseTransferArrow(a,b),back=arrows.manaverseTransferArrow(b,a);
  assert.ok(outward,`${a} -> ${b} has no arrow`);assert.ok(back,`${b} -> ${a} has no arrow`);
  assert.equal(JSON.stringify(outward.point),JSON.stringify(at));assert.equal(JSON.stringify(back.point),JSON.stringify(bt));
 }
 assert.equal(arrows.manaverseTransferArrow('park','square'),undefined,'nonexistent shortcuts cannot produce arrows');
});
test('each outdoor arrow follows its own scene opening, including cameras with non-opposite returns',()=>{
 const arrows=load('src/core/manaverseArrows.ts'),weather=load('src/core/townWeather.ts');
 const expected=[['park','beach','down-left','down'],['beach','swimming-cove','right','down'],['residential-lane','coffee-lane','down','left'],['park','community-garden','up','down'],['park','street','down','down-left'],['street','square','up-right','left'],['square','district','right','left'],['square','garden-lane','up-left','left'],['park','garden-lane','left','right'],['park','residential-lane','right','left'],['district','residential-lane','right','right']];
 for(const [from,to,direction,back] of expected){assert.equal(arrows.manaverseTransferArrow(from,to).direction,direction);assert.equal(arrows.manaverseTransferArrow(to,from).direction,back);}
 // A covered market is indoors for weather but still has its own street exits.
 assert.equal(arrows.manaverseTransferArrow('district','market').direction,'down');assert.equal(arrows.manaverseTransferArrow('market','district').direction,'right');
 assert.equal(arrows.manaverseTransferArrow('beach','market').direction,'right');assert.equal(arrows.manaverseTransferArrow('market','beach').direction,'left');
 const actual=load('src/core/manaversePassage.ts').manaverseDoorways.filter(([a,,b])=>weather.isOutdoorMap(a)&&weather.isOutdoorMap(b));
 assert.equal(actual.length,expected.length,'new outdoor links need an explicit map direction');
 const css=fs.readFileSync('src/styles.css','utf8');for(const direction of ['up','up-right','left','down','up-left','down-left','down-right'])assert.ok(css.includes(`[data-direction="${direction}"]`),`${direction} must rotate visibly`);
});
test('indoor exit arrows follow room perspective, including seven homes and both library stair landings',()=>{
 const arrows=load('src/core/manaverseArrows.ts'),profiles=load('src/core/residentProfiles.ts'),neighborhoods=load('src/core/townNeighborhoods.ts');
 for(const id of profiles.mobileResidentIds.filter(id=>id!=='mira'))assert.equal(arrows.manaverseTransferArrow(profiles.residentProfiles[id].home,neighborhoods.homeNeighborhood(id)).direction,'down-right',`${id} exits via the foreground right opening`);
 for(const [from,to] of [['living','street'],['bedroom','living'],['library','street'],['luna-home','street'],['lyra-room','library'],['town-hall','square'],['cafe','district'],['workshop','district'],['office','district'],['meeting-room','office'],['pantry','office-hallway'],['rest-area','office-hallway'],['aishi-office','office-hallway']])assert.equal(arrows.manaverseTransferArrow(from,to).direction,'down-right',from);
 assert.equal(arrows.manaverseTransferArrow('office-hallway','office').direction,'down-left');assert.equal(arrows.manaverseTransferArrow('library','lyra-room').direction,'up-left');
});
test('rendered transfer button takes its direction and point from its route and preserves activation',()=>{
 const jsx=(type,props)=>({type,props});const arrow=loader({'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/MapTransferArrow.tsx').default;
 let chosen=0;const tree=arrow({from:'residential-lane',to:'district',label:'Go to Second Street',onClick:()=>chosen++});
 assert.equal(tree.props['data-direction'],'right');assert.equal(tree.props['data-from'],'residential-lane');assert.equal(tree.props['data-to'],'district');
 assert.equal(tree.props.style.left,'92%');assert.equal(tree.props.style.top,'85%');tree.props.onClick();assert.equal(chosen,1);
 assert.equal(arrow({from:'park',to:'square',label:'Not a real road'}),null);
});
