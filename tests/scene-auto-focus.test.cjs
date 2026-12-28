const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');

function harness(){
 let nextId=0,overlay=false,entry,ref;const timers=new Map(),listeners=new Map();
 const react={useRef:v=>ref??(ref={current:v}),useEffect:(fn,deps)=>{
  if(entry&&deps.every((v,i)=>Object.is(v,entry.deps[i])))return;
  entry?.cleanup?.();entry={deps,cleanup:fn()};
 }};
 const window={setTimeout:(fn,delay)=>{assert.equal(delay,30_000);timers.set(++nextId,fn);return nextId;},clearTimeout:id=>timers.delete(id),addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{assert.equal(listeners.get(name),fn);listeners.delete(name);}};
 const use=loader({react},{window,document:{querySelector:()=>overlay?{}:null}})('src/components/useSceneAutoFocus.ts').useSceneAutoFocus;
 return {render:(enabled=true,area='market',callback=()=>{})=>use(enabled,area,callback),timers,listeners,setOverlay:v=>overlay=v,fire(){assert.equal(timers.size,1);const [id,fn]=timers.entries().next().value;timers.delete(id);fn();},close:()=>entry?.cleanup?.()};
}

test('idle observation waits through open scene dialogs and resumes after they close',()=>{
 const h=harness();let focused=0;h.render(true,'market',()=>focused++);
 h.setOverlay(true);h.fire();h.fire();assert.equal(focused,0);assert.equal(h.timers.size,1);
 h.setOverlay(false);h.fire();assert.equal(focused,1);assert.equal(h.timers.size,0);h.close();
});

test('input resets the idle window and disabling, changing areas or unmounting releases its timer and handlers',()=>{
 const h=harness();h.render();const original=[...h.timers.keys()][0];assert.equal(h.listeners.size,4);
 h.listeners.get('wheel')();assert.ok(!h.timers.has(original));assert.equal(h.timers.size,1);
 h.render(true,'square');assert.equal(h.timers.size,1);assert.equal(h.listeners.size,4);
 h.render(false,'square');assert.equal(h.timers.size,0);assert.equal(h.listeners.size,0);
 h.render(true,'square');h.close();assert.equal(h.timers.size,0);assert.equal(h.listeners.size,0);
});

test('a fresh callback is used without postponing idle focus on every room render',()=>{
 const h=harness();let first=0,latest=0;h.render(true,'market',()=>first++);const timer=[...h.timers.keys()][0];
 h.render(true,'market',()=>latest++);assert.ok(h.timers.has(timer));h.fire();assert.equal(first,0);assert.equal(latest,1);h.close();
});
