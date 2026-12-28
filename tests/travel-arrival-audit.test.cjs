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

function playerHarness(){
 const refs=[],states=[],frames=new Map();let ref=0,state=0,clock=0,serial=0;
 const react={useRef:value=>refs[ref++]??(refs[ref-1]={current:value}),useState:value=>{const i=state++;if(!(i in states))states[i]=typeof value==='function'?value():value;return [states[i],next=>states[i]=typeof next==='function'?next(states[i]):next];},useEffect(){},useLayoutEffect(){}};
 const doc={visibilityState:'visible'},furniture={},layout=undefined;
 const local=loader({react,'./PlayerWardrobeAppearance':{default:()=>null},'./SceneVoice':{useSceneLine:()=>undefined}},{document:doc,performance:{now:()=>clock},window:{matchMedia:()=>({matches:false})},requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id)});
 const hook=local('src/components/useManaversePlayer.tsx').useManaversePlayer;
 const render=()=>{ref=0;state=0;return hook('living',()=>{},furniture,layout,()=>{},()=>assert.fail('walking alone must not complete an activity'));};
 let api=render();api.diveIn();api=render();
 return {render,furniture,doc,api,frame:(dt=150)=>{clock+=dt;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(clock));}};
}

test('player cancellation stops a pending door crossing at the current feet',()=>{
 const h=playerHarness(),before=h.api.playerPoint;assert.equal(h.api.go('street'),true);h.api.stopWalking();h.frame();
 const api=h.render();assert.equal(api.walking,false);assert.equal(api.playerArea,'living');assert.deepEqual({...api.playerPoint},{...before});
 assert.equal(api.go('mira-home'),false,'non-adjacent doors report failure');
});

test('a paused, hidden or newly obstructed player walk cannot finish an old crossing',()=>{
 for(const kind of ['pause','hidden','furniture']){
  const h=playerHarness();assert.equal(h.api.go('street'),true);
  if(kind==='hidden')h.doc.visibilityState='hidden';
  if(kind==='furniture'){h.furniture.living=[];h.render();}
  h.frame(kind==='pause'?60000:150);
  const api=h.render();assert.equal(api.walking,false,kind);assert.equal(api.playerArea,'living',kind);assert.match(api.notice,/interrupted/);
 }
});

function townWalkHarness(){
 let current,previous,effect,cleanup,tick,escape;const player={active:true,playerArea:'living',playerPoint:{x:40,y:76},walking:false,go:()=>true,walkToPoint:()=>true,stopWalking(){this.walking=false;stops++;}};let stops=0;
 const refs=[];let cursor=0;
 const react={useRef:value=>refs[cursor++]??(refs[cursor-1]={current:value}),useState:()=>[current,v=>current=v],useEffect:fn=>effect=fn};
 const local=loader({react},{window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){},addEventListener:(_name,fn)=>escape=fn,removeEventListener(){}}});
 const hook=local('src/components/useTownActivityWalk.ts').useTownActivityWalk;
 function render(){cursor=0;const api=hook(player,true);if(previous!==current){cleanup?.();previous=current;cleanup=effect();}return api;}
 const api=render();return {player,api,render,tick:()=>tick(),escape:()=>escape({key:'Escape'}),get target(){return current;},get stops(){return stops;}};
}

test('town walk cancellation remains available through its final leg and waits for physical arrival',()=>{
 const h=townWalkHarness(),target={area:'living',point:{x:50,y:80},activity:'Joining friends.'};
 h.api.request(target);h.render();h.tick();assert.ok(h.target,'a requested walk is not an arrival');
 h.player.walking=true;h.escape();assert.equal(h.target,undefined);assert.equal(h.player.walking,false);
 h.api.request(target);h.render();h.player.playerPoint=target.point;h.tick();assert.equal(h.target,undefined);assert.equal(h.stops,3);
});

test('an unreachable door cancels a requested town walk instead of retrying forever',()=>{
 const h=townWalkHarness();let attempts=0;h.player.go=()=>{attempts++;return false;};h.api.request({area:'street',point:{x:50,y:80},activity:'Walking out.'});h.render();h.tick();assert.equal(attempts,1);assert.equal(h.target,undefined);assert.equal(h.stops,2);
});

