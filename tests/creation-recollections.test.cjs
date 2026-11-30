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



const load=loader(),core=load('src/core/creationRecollections.ts'),base=Date.parse('2026-11-30T02:00:00Z'),iso=n=>new Date(n).toISOString();
function goal(){const g={id:'iris-notes',owner:'iris',choice:'reading-notes',createdAt:iso(base-5*86400000),reason:'PRIVATE GOAL REASON',evidence:['s1','s2','s3'],completedAt:iso(base-3*86400000)};g.sessions=g.evidence.map((eventId,i)=>({eventId,at:iso(base-4*86400000+i*3600000),action:'home-read'}));g.creation={version:1,projectId:g.id,sessionIds:g.evidence,createdAt:iso(base-2*86400000),kind:'notes',title:'A little reading page',lines:['Small discoveries are worth keeping.'],design:'book'};return g;}
function memory(){return {id:'real-cafe:iris:mana',owner:'iris',with:'mana',at:iso(base-86400000),activity:'Café catch-up',fact:'I spent time with Mana at the café.'};}

function shown(){return {projectId:'iris-notes',friend:'mana',attempts:1,attemptedAt:iso(base-26*3600000),sharedAt:iso(base-25*3600000),seen:{owner:'iris',creation:goal().creation}};}
function conversation({decide}={}){
 let clock=base+45*60000,cursor=0,run,tree,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],listeners=new Map(),calls=[],done=[];
 const anchors={mana:{},iris:{}},root={busy:false};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
 const plans=[];const props={root:{current:root},room:{current:{characterGatherings:plans,personalGoals:[goal()],sharedMemories:[memory()],creationShares:[shown()],creationRecalls:[]}},area:'library',timeZone:'Asia/Singapore',active:true,ready:true,lease:{current:undefined},presence:()=>people,free:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});if(decide)return decide(id,prompt,signal,calls.length);return JSON.stringify(prompt.startsWith('You previously SAW')?{action:'mention',text:'These books remind me of the little reading page you showed me.'}:{action:'reply',text:'I remember making that page. It is nice to talk about it again.'});},done:(...args)=>done.push(args)};
 const people={mana:{area:'library',point:{x:45,y:75},walking:false},iris:{area:'library',point:{x:48,y:75},walking:false}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const jsx=(type,props)=>({type,props});
 const Component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_a,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:Clock,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/CreationRecollectionScene.tsx').default;
 const render=()=>{cursor=0;tree=Component(props);effects.splice(0).forEach(fn=>fn());return tree;};render();
 return {props,people,root,doc,calls,done,anchors,render,get tree(){return tree;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},advance:ms=>{clock+=ms;render();},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t]of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}




test('a recollection needs an actually shown snapshot, the same viewer and a fitting real setting',()=>{
 const g=goal(),r=shown();assert.equal(core.creationRecallSources([r],[g],'library',base).length,1);assert.equal(core.creationRecallSources([r],[g],'office',base).length,0);assert.equal(core.creationRecallSources([{...r,seen:undefined}],[g],'library',base).length,0);assert.equal(core.creationRecallSources([{...r,sharedAt:undefined}],[g],'library',base).length,0);assert.equal(core.creationRecallSources([{...r,sharedAt:iso(base-60000)}],[g],'library',base).length,0);
 assert.equal(core.creationRecallSources([r],[],'library',base).length,0);assert.equal(core.creationRecallSources([{...r,seen:{...r.seen,owner:'atlas'}}],[g],'library',base).length,0);
 assert.equal(core.creationSetting('sketch','flowers','community-garden'),'the flowers around the community garden');assert.equal(core.creationSetting('sketch','pond','park'),'the small park pond');assert.equal(core.creationSetting('sketch','flowers','office'),undefined);
 const source=core.creationRecallSources([r],[g],'library',base)[0];assert.equal(source.friend,'mana');assert.equal(source.owner,'iris');assert.ok(!core.creationRecallPrompt(source).includes('PRIVATE GOAL REASON'));assert.match(core.creationRecallPrompt(source),/Small discoveries/);
});
test('unseen edits never enter the saved memory, and incomplete old sharing records are not backfilled',()=>{
 const g=goal(),r=shown();g.creation={...g.creation,title:'UNSEEN TITLE',lines:['UNSEEN CONTENT']};const source=core.creationRecallSources([r],[g],'library',base)[0];assert.equal(source.creation.title,'A little reading page');assert.ok(!core.creationRecallPrompt(source).includes('UNSEEN'));
 const saved=load('src/core/companionRoom.ts').validateRoom({personalGoals:[g],creationShares:[r]});assert.equal(saved.creationShares[0].seen.creation.title,'A little reading page');
 assert.equal(core.creationRecallSources([{...r,seen:undefined}],[g],'library',base).length,0);
});
test('the actual viewer starts, the creator replies, and only a finished exchange becomes a shared memory',async()=>{
 const h=conversation();h.step(30000);await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'mana,iris');assert.equal(h.tree.anchor,h.anchors.mana);assert.equal(h.done.length,0);assert.match(h.tree.props.children,/books remind/);h.step(6000);assert.equal(h.tree.anchor,h.anchors.iris);assert.equal(h.done.length,0);h.step(6000);assert.equal(h.done.length,1);assert.equal(h.tree,null);assert.match(h.done[0][1],/recalled the previously shown/);assert.ok(h.props.room.current.creationRecalls[0].sharedAt);await h.run();assert.equal(h.calls.length,2);
 const saved=load('src/core/companionRoom.ts').validateRoom(h.props.room.current);assert.ok(saved.creationRecalls[0].sharedAt);
});
test('skips, brief replies, model failures and persisted daily limits prevent nagging or invented conversations',async()=>{
 const skip=conversation({decide:async()=>'{"action":"skip"}'});skip.step(30000);await skip.run();assert.equal(skip.tree,null);assert.equal(skip.done.length,0);await skip.run();assert.equal(skip.calls.length,1);
 const brief=conversation({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'mention',text:'These books remind me of your page.'}:{action:'brief',text:'Let us leave that for another time.'})});brief.step(30000);await brief.run();brief.step(12000);assert.equal(brief.done.length,1);assert.match(brief.done[0][1],/kept the reply brief/);
 const failed=conversation({decide:async()=>{throw new Error('offline');}});failed.step(30000);await failed.run();assert.equal(failed.done.length,0);
 const source=core.creationRecallSources([shown()],[goal()],'library',base)[0],records=[{projectId:source.projectId,friend:source.friend,attempts:2,attemptedAt:iso(base-2*86400000)}];assert.equal(core.canRecallCreation(source,records,base),false);
});
test('movement, wrong settings, overlays, hiding or forgotten shared pages cancel without recording',async()=>{
 for(const interrupt of [h=>h.people.iris.walking=true,h=>h.root.busy=true,h=>h.doc.modal=true,h=>h.hide(),h=>h.props.area='office',h=>h.props.room.current.creationShares=[]]){const h=conversation();h.step(30000);await h.run();interrupt(h);h.render();h.step(12000);assert.equal(h.tree,null);assert.equal(h.done.length,0);}
});
test('changed seen pages and late AI replies are discarded, while unseen current edits do not rewrite recollections',async()=>{
 let release;const late=conversation({decide:()=>new Promise(r=>release=r)});late.step(30000);const pending=late.run();late.props.room.current.creationShares[0].seen.creation.lines=['Changed seen record'];release('{"action":"mention","text":"These books remind me of your notes."}');await pending;assert.equal(late.calls.length,1);assert.equal(late.tree,null);assert.equal(late.done.length,0);
 const h=conversation();h.props.room.current.personalGoals[0].creation.title='New private edit';h.step(30000);await h.run();assert.ok(!h.calls[0].prompt.includes('New private edit'));h.step(12000);assert.equal(h.done.length,1);
});
