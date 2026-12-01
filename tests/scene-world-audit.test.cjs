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



test('camera follows actual Mana across movement, managed replacement, resize and delayed scenes',()=>{
 let effect,queue=[],calls=[],scene,hidden=false,held=false,chat=false,actorX=400;
 const actor={getBoundingClientRect:()=>({left:actorX,top:300,width:150,height:150,bottom:450}),querySelector:()=>held?{}:null};
 const view={clientWidth:600,clientHeight:400};
 const makeScene=()=>({parentElement:view,getBoundingClientRect:()=>({left:100,top:100,width:900,height:700}),querySelectorAll:()=>[actor]});
 const root={current:{}};
 const Follow=loader({react:{useLayoutEffect:fn=>effect=fn},'../core/sceneCamera':{visibleScene:()=>scene,frameScenePoint:(...args)=>calls.push(args)}},{document:{querySelector:()=>chat?{}:null},getComputedStyle:()=>({visibility:hidden?'hidden':'visible',display:'block'}),requestAnimationFrame:fn=>{queue.push(fn);return 1;},cancelAnimationFrame:()=>queue=[]})('src/components/SceneFollowCamera.tsx').default;
 Follow({root,active:true});const cleanup=effect();const tick=()=>queue.shift()();
 tick();assert.equal(calls.length,0);scene=makeScene();tick();assert.equal(calls.length,1);
 assert.equal(calls[0][2].x,375/900*100);assert.equal(calls[0][2].y,50);
 tick();assert.equal(calls.length,1,'idle frames must not fight manual scroll');
 view.clientWidth=450;tick();assert.equal(calls.length,2,'resize reframes');
 scene=makeScene();tick();assert.equal(calls.length,3,'new room reframes even with same geometry');
 hidden=true;tick();assert.equal(calls.length,3);hidden=false;held=true;tick();assert.equal(calls.length,3);
 held=false;chat=true;tick();assert.equal(calls.length,3);chat=false;tick();assert.equal(calls.length,4);
 actorX=500;tick();assert.equal(calls.length,5,'walking reframes');assert.equal(calls[4][2].x,475/900*100);
 cleanup();assert.equal(queue.length,0);
 Follow({root,active:false});effect();assert.equal(queue.length,0,'disabled camera never schedules');
});
test('panel fit changes only with panel width, independently of controls and movement',()=>{
 let effect,resize,values={};const panel={clientWidth:720,clientHeight:800,style:{setProperty:(k,v)=>values[k]=v,removeProperty:k=>delete values[k]}};
 const Frame=loader({react:{useLayoutEffect:fn=>effect=fn}},{ResizeObserver:class{constructor(fn){resize=fn;}observe(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}})('src/components/SceneFrameSize.tsx').default;
 Frame({root:{current:panel}});const cleanup=effect();assert.equal(Number(values['--scene-fit-scale']),680/900);
 panel.clientHeight=650;resize();assert.equal(Number(values['--scene-fit-scale']),680/900);
 panel.clientWidth=1200;resize();assert.equal(Number(values['--scene-fit-scale']),1);cleanup();assert.equal(Object.keys(values).length,0);
});

test('street movement leaves framing to the shared camera instead of starting a second follower',()=>{
 let effects=0;const jsx=(type,props)=>({type,props});const View=()=>null;
 const Street=loader({react:{createContext:()=>({}),useContext:()=>()=>{},useState:v=>[typeof v==='function'?v():v,()=>{}],useRef:v=>({current:v}),useEffect:()=>effects++},'react/jsx-runtime':{jsx,jsxs:jsx},'./SceneViewport':{default:View,ScenePanContext:{} ,__esModule:true}})('src/components/ManaverseStreet.tsx').default;
 for(const area of ['street','square','district']){
  const tree=Street({residents:[],manaPosition:{x:60,y:70},manaTrip:{from:{x:60,y:70},to:{x:80,y:70},started:0,duration:1000},follow:true,onDrop(){},door(){},square:area==='square',district:area==='district'});
  const find=node=>{if(!node||typeof node!=='object')return; if(node.type===View)return node;for(const child of [node.props?.children].flat(Infinity)){const found=find(child);if(found)return found;}};
  assert.equal(find(tree).props.focus,undefined,area+' must not independently reframe Mana');
 }
 assert.equal(effects,0,'street camera must not run a separate movement clock');
});
