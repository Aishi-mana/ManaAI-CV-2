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
const load=loader(),events=load('src/core/sharedTownEvents.ts'),music=load('src/core/summerMusic.ts'),day='2027-07-20',now=new Date('2027-07-13T00:00:00Z');
const ready=()=>{const e=events.createSharedTownEvent('summer-music',day,now);return {...e,status:'ready',tasks:e.tasks.map(t=>({...t,acceptedAt:now.toISOString(),completedAt:'2027-07-19T09:00:00Z'}))};};
const gather=(rain=false)=>events.advanceSharedTownEvent(ready(),{date:day,time:'18:00'},rain);
const people=(e,ids=['edda','nova','luna'])=>Object.fromEntries(ids.map(id=>[id,{area:e.venue,point:events.festivalPoint(id,e.venue),walking:false}]));
test('summer story has separately agreed funded preparations and a real rehearsal dependency',()=>{
 const e=events.createSharedTownEvent('summer-music',day,now),d=events.summerMusicEvening;assert.equal(d.tasks.reduce((n,t)=>n+(t.cost??0),0),16);assert.equal(events.availableEventTasks(e).length,1);assert.equal(events.availableEventTasks(e)[0].owner,'edda');
 const rehearsing=d.tasks.find(t=>t.id==='music-rehearsal');assert.equal(rehearsing.owner,'nova');assert.equal(rehearsing.area,'workshop');assert.ok(rehearsing.after.includes('music-chimes'));assert.equal(events.completeEventTask(e,rehearsing.id,'nova',{area:'workshop',point:rehearsing.point,walking:false}),e);
 assert.equal(events.validateSharedTownEvents([ready()]).length,1);assert.match(events.festivalTaskPrompt(e,rehearsing),/Summer Music Evening/);assert.equal(events.defaultSharedEventDate('summer-music',new Date('2026-11-30T00:00:00Z'),'Asia/Singapore'),day);
});
test('music needs Nova, Edda, an audience and completed rehearsal in the actual venue',()=>{
 const e=gather();assert.ok(music.summerPerformanceReady(e,people(e)));assert.equal(music.summerPerformanceReady(e,people(e,['edda','luna','mana'])),false);assert.equal(music.summerPerformanceReady(e,people(e,['nova','luna','mana'])),false);assert.equal(music.summerPerformanceReady(e,people(e,['nova','edda'])),false);
 const walking=people(e);walking.nova.walking=true;assert.equal(music.summerPerformanceReady(e,walking),false);assert.equal(music.summerPerformanceReady({...e,tasks:e.tasks.filter(t=>t.id!=='music-rehearsal')},people(e)),false);
 const indoor=events.advanceSharedTownEvent(e,{date:day,time:'18:10'},true);assert.equal(indoor.venue,'cafe');assert.equal(music.summerPerformanceReady(indoor,people(e)),false);assert.ok(music.summerPerformanceReady(indoor,people(indoor)));
});
test('the set needs two observed minutes and resets if its performer leaves; only actual attendees persist',()=>{
 const e=gather(true),clock={date:day,time:'18:10'};let progress;
 for(let i=0;i<239;i++){const r=events.advanceFestivalSession(progress,e,people(e),500,clock,true);progress=r.state;assert.equal(r.completed,false);}
 const reset=events.advanceFestivalSession(progress,e,people(e,['edda','luna','mana']),500,clock,true);assert.equal(reset.completed,false);assert.equal(reset.state.elapsed,0);progress=reset.state;
 let result;for(let i=0;i<240;i++){result=events.advanceFestivalSession(progress,e,people(e),500,clock,true);progress=result.state;if(i<239)assert.equal(result.completed,false);}assert.equal(result.completed,true);
 const completed={...e,status:'completed',completedAt:day+'T10:20:00Z',attendees:result.attendees};assert.equal(events.validateSharedTownEvents([completed]).length,1);assert.equal(events.validateSharedTownEvents([{...completed,attendees:['edda','luna','mana']}]).length,0);assert.match(events.summerMusicEvening.completionFact,/Nova performed/);assert.doesNotMatch(events.summerMusicEvening.completionFact,/lanterns|refreshments/);
});
test('local chime engine makes bounded audio and supports silent start, pause, resume and disposal',async()=>{
 let samples,source,closed=0,suspended=0,resumed=0;const values=[];
 const context={sampleRate:8000,currentTime:0,destination:{},createGain:()=>({gain:{value:0,cancelScheduledValues(){},setTargetAtTime:v=>values.push(v),setValueAtTime:v=>values.push(v)},connect(){},disconnect(){}}),createBuffer:(_c,length)=>{samples=new Float32Array(length);return {getChannelData:()=>samples};},createBufferSource:()=>source={connect(){},start(){this.started=true;},stop(){this.stopped=true;},disconnect(){}},resume:async()=>resumed++,suspend:async()=>suspended++,close:async()=>closed++};
 const engine=music.createSummerMusic(context);assert.equal(source.loop,true);assert.equal(values.length,0);assert.ok(samples.some(v=>v!==0));assert.ok(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1));await engine.play(.25);assert.equal(values.at(-1),.25);await engine.stop();assert.equal(values.at(-1),0);assert.equal(suspended,1);await engine.play(9);assert.equal(values.at(-1),1);assert.equal(resumed,2);await engine.dispose();assert.equal(source.stopped,true);assert.equal(closed,1);
});
function player(){
 let cursor=0,tree;const slots=[],pending=[],listeners={},calls={play:0,stop:0,dispose:0,create:0},weather={settings:{audio:true,volume:.25}},props={ready:true,active:true};let defer;
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||JSON.stringify(old.deps)!==JSON.stringify(deps)){old?.cleanup?.();slots[i]={deps};pending.push(()=>slots[i].cleanup=fn());}}};
 const doc={visibilityState:'visible',addEventListener:(id,fn)=>listeners[id]=fn,removeEventListener:id=>delete listeners[id]},jsx=(type,props)=>({type,props});
 const engine={volume:v=>calls.volume=v,play:async()=>{calls.play++;if(defer)await defer;},stop:async()=>{calls.stop++;},dispose:async()=>{calls.dispose++;}};
 const component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'./TownWeather':{useTownWeather:()=>weather},'../core/summerMusic':{createSummerMusic:()=>{calls.create++;return engine;}}},{document:doc,AudioContext:function(){}})('src/components/SummerMusic.tsx').default;
 const render=()=>{cursor=0;tree=component(props);pending.splice(0).forEach(fn=>fn());return tree;};render();
 return {calls,props,weather,doc,render,click:()=>tree.props.children[0].props.onClick(),hide:()=>{doc.visibilityState='hidden';listeners.visibilitychange();},defer:p=>defer=p,unmount:()=>slots.forEach(s=>s?.cleanup?.())};
}
test('music playback respects mute, missing performers, hidden views and cleanup, including a late start',async()=>{
 const p=player();p.weather.settings.audio=false;p.render();p.click();await new Promise(setImmediate);assert.equal(p.calls.create,0);p.weather.settings.audio=true;p.render();p.click();await new Promise(setImmediate);assert.equal(p.calls.play,1);p.render();p.weather.settings.volume=.1;p.render();assert.equal(p.calls.volume,.1);p.props.ready=false;p.render();await new Promise(setImmediate);assert.ok(p.calls.stop>=1);p.props.ready=true;p.render();p.click();await new Promise(setImmediate);p.hide();await new Promise(setImmediate);assert.ok(p.calls.stop>=2);p.unmount();assert.equal(p.calls.dispose,1);
 const late=player();let release;late.defer(new Promise(r=>release=r));late.click();late.props.active=false;late.render();release();await new Promise(setImmediate);assert.ok(late.calls.stop>=2);late.unmount();assert.equal(late.calls.dispose,1);
});
