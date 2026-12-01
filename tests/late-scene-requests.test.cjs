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








const load=loader(),abortable=load('src/core/abortableRequest.ts').abortableRequest;
const drain=()=>new Promise(resolve=>setImmediate(resolve));
test('abort settles a hanging model wait and consumes its later rejection',async()=>{
 const c=new AbortController();let reject;const result=abortable(c.signal,()=>new Promise((_r,no)=>reject=no));c.abort();await assert.rejects(result,{name:'AbortError'});reject(new Error('late backend failure'));await drain();
 const stopped=new AbortController();stopped.abort();await assert.rejects(abortable(stopped.signal,()=>assert.fail('aborted work must not start')),{name:'AbortError'});
 await assert.rejects(abortable(new AbortController().signal,()=>{throw Error('sync');}),/sync/);
});
function scheduler(run){let tick,cleanup;const timeouts=new Map(),listeners=new Map();let serial=0;const lease={current:undefined},doc={visibilityState:'visible',addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
 const api=loader({react:{useRef:current=>({current}),useEffect:fn=>cleanup=fn()}},{document:doc,window:{setInterval:fn=>{tick=fn;return 1;},clearInterval(){},setTimeout:fn=>{timeouts.set(++serial,fn);return serial;},clearTimeout:id=>timeouts.delete(id)}})('src/components/useSceneTask.ts');api.useSceneTask(true,true,1000,lease,run);
 return {lease,tick:()=>tick(),cleanup:()=>cleanup(),expire:()=>[...timeouts.values()].forEach(fn=>fn()),hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')();},show:()=>doc.visibilityState='visible'};
}
test('a timeout releases the shared slot even if the backend never resolves',async()=>{
 let signal;const s=scheduler(next=>{signal=next;return new Promise(()=>{});});s.tick();assert.ok(s.lease.current);s.expire();await drain();assert.equal(signal.aborted,true);assert.equal(s.lease.current,undefined);s.tick();assert.ok(s.lease.current);s.cleanup();await drain();
});
test('synchronous errors and hidden scenes release requests without stealing a newer request',async()=>{
 const bad=scheduler(()=>{throw Error('backend threw before returning a promise');});bad.tick();await drain();assert.equal(bad.lease.current,undefined);bad.cleanup();
 let finish;const s=scheduler(()=>new Promise(resolve=>finish=resolve));s.tick();const old=s.lease.current;s.hide();await drain();assert.equal(old.signal.aborted,true);assert.equal(s.lease.current,undefined);s.show();s.tick();const newer=s.lease.current;finish();await drain();assert.equal(s.lease.current,undefined);assert.notEqual(old,newer);s.cleanup();
});
test('a late old reply cannot clear a newer slot after cancellation',async()=>{
 const resolvers=[],s=scheduler(()=>new Promise(resolve=>resolvers.push(resolve)));s.tick();s.hide();await drain();s.show();s.tick();const newer=s.lease.current;resolvers[0]();await drain();assert.equal(s.lease.current,newer);s.cleanup();await drain();
});
test('map, conversation and visibility changes cancel the current scene request scope',()=>{
 let effect;const events=new Map(),lease={current:new AbortController()},doc={visibilityState:'visible',addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k)};
 const scope=loader({react:{useEffect:fn=>effect=fn}},{document:doc})('src/components/useSceneRequestScope.ts').useSceneRequestScope;
 scope(lease,'library:library:',true);const leave=effect();const old=lease.current;leave();assert.equal(old.signal.aborted,true);
 lease.current=new AbortController();scope(lease,'park:park:',true);const stop=effect();doc.visibilityState='hidden';events.get('visibilitychange')();assert.equal(lease.current.signal.aborted,true);stop();
 lease.current=new AbortController();scope(lease,'park:park:',false);const disabled=effect();assert.equal(lease.current.signal.aborted,true);disabled();
});

test('nearby hangout invitations also time out when a model ignores cancellation',async()=>{
 let expire,release;const actor={dataset:{},style:{left:'70%',top:'30%'},getBoundingClientRect:()=>({left:120,width:60,height:100,bottom:200}),querySelector:()=>({getAttribute:()=>null})},root={querySelector:s=>s.includes('manaverse-player')?{getBoundingClientRect:()=>({left:100,width:60,height:100,bottom:200})}:s.includes('Interact with Luna')?actor:null};
 const options={enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',root:{current:root},lease:{current:undefined},hangout:undefined,setHangout:value=>options.hangout=value,area:'luna-home',point:{x:50,y:80},walking:false,joining:false,context:()=> 'Luna is free.',ask:()=>new Promise(r=>release=r),stop(){},go(){},join(){},onComplete(){},ownerReady:()=>true};
 const react={useRef:current=>({current}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect(){}};
 const api=loader({react,'../core/companionRoom':{roomSleepNight:()=>false},'../core/eveningWindDown':{eveningWindDown:()=>undefined}},{document:{visibilityState:'visible'},window:{setTimeout:fn=>{expire=fn;return 1;},clearTimeout(){}}})('src/components/useAishiHangouts.ts').useAishiHangouts(options);
 const waiting=api.invite('luna','read');assert.ok(options.lease.current);assert.ok(expire,'local requests need a deadline too');expire();await waiting;assert.equal(options.lease.current,undefined);release({accepted:true,text:'Yes, let us go.'});await drain();assert.equal(options.hangout,undefined);
});
