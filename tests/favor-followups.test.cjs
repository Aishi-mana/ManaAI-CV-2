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


const load=loader(),core=load('src/core/favorFollowups.ts'),base=Date.parse('2026-11-30T02:00:00Z'),iso=n=>new Date(n).toISOString();
function goal(){return {id:'iris-notes',owner:'iris',choice:'reading-notes',createdAt:iso(base-86400000),reason:'PRIVATE REASON',evidence:['session-1']};}
function plan(){return {id:'reading-help',host:'iris',guest:'mana',kind:'read',title:'A small reading circle',message:'Could you read with me?',reply:'Yes.',createdAt:iso(base-3*3600000),startsAt:iso(base-2*3600000),endsAt:iso(base-90*60000),startedAt:iso(base-2*3600000),completedAt:iso(base-100*60000),status:'completed',favor:{projectId:'iris-notes',activity:'read',reason:'A second perspective would help.'}};}
function conversation({decide}={}){
 let clock=base+45*60000,cursor=0,run,tree,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],listeners=new Map(),calls=[],done=[];
 const anchors={mana:{},iris:{}},root={busy:false};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
 const plans=[plan()];const props={root:{current:root},room:{current:{characterGatherings:plans,personalGoals:[goal()],favorFollowups:[]}},area:'cafe',timeZone:'Asia/Singapore',active:true,ready:true,lease:{current:undefined},presence:()=>people,free:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});if(decide)return decide(id,prompt,signal,calls.length);return JSON.stringify(prompt.includes('Choose action ask')?{action:'ask',text:'How have those reading notes been going?'}:{action:'update',text:'I am still working on my notes.'});},done:(...args)=>done.push(args)};
 const people={mana:{area:'cafe',point:{x:45,y:75},walking:false},iris:{area:'cafe',point:{x:48,y:75},walking:false}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const jsx=(type,props)=>({type,props});
 const Component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_a,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:Clock,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/FavorFollowupScene.tsx').default;
 const render=()=>{cursor=0;tree=Component(props);effects.splice(0).forEach(fn=>fn());return tree;};render();
 return {props,people,root,doc,calls,done,anchors,render,get tree(){return tree;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},advance:ms=>{clock+=ms;render();},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t]of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}


test('only completed attended favors with their exact owned project allow later follow-ups',()=>{
 const p=plan(),g=goal();assert.equal(core.favorFollowupSources([p],[g],base).length,1);
 for(const wrong of [{...p,status:'planned'},{...p,completedAt:undefined},{...p,group:true},{...p,kind:'sketch'},{...p,completedAt:iso(base+60000)}])assert.equal(core.favorFollowupSources([wrong],[g],base).length,0);
 assert.equal(core.favorFollowupSources([p],[],base).length,0);assert.equal(core.favorFollowupSources([p],[{...g,owner:'atlas'}],base).length,0);
 const source=core.favorFollowupSources([p],[g],base)[0];assert.equal(source.helper,'mana');assert.equal(source.owner,'iris');assert.equal(core.canFollowFavor(source,[],Date.parse(p.completedAt)+30000),false);assert.equal(core.canFollowFavor(source,[],base),true);
 const records=[{planId:p.id,attempts:1,attemptedAt:iso(base)}];assert.equal(core.canFollowFavor(source,records,base+60000),false);assert.equal(core.canFollowFavor(source,records,base+86400000),true);assert.equal(core.canFollowFavor(source,[{...records[0],attempts:2}],base+2*86400000),false);
 assert.equal(core.canFollowFavor(source,[{...records[0],doneAt:iso(base+1000)}],base+86400000),false);
 const prompt=core.followFavorPrompt(source,false);assert.ok(!prompt.includes('PRIVATE REASON'));assert.ok(!prompt.includes('recordedProgress'));assert.match(core.followFavorPrompt(source,true),/recordedProgress/);assert.equal(core.readFollowFavor('{"action":"show","text":"Here it is."}',true,false),undefined);
});
test('both own-model lines appear above the right actors before a once-only shared memory',async()=>{
 const h=conversation();h.step(30000);await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'mana,iris');assert.equal(h.tree.anchor,h.anchors.mana);assert.equal(h.done.length,0);h.step(6000);assert.equal(h.tree.anchor,h.anchors.iris);assert.equal(h.done.length,0);h.step(6000);assert.equal(h.tree,null);assert.equal(h.done.length,1);assert.ok(h.props.room.current.favorFollowups[0].doneAt);await h.run();assert.equal(h.calls.length,2);assert.match(h.done[0][1],/1\/3/);
 const saved=load('src/core/companionRoom.ts').validateRoom(h.props.room.current);assert.ok(saved.favorFollowups[0].doneAt);
});
test('skipped questions, brief answers and failures never invent project updates',async()=>{
 const skip=conversation({decide:async()=>'{"action":"skip"}'});skip.step(30000);await skip.run();assert.equal(skip.calls.length,1);assert.equal(skip.done.length,0);assert.equal(skip.tree,null);
 const brief=conversation({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'How are your notes going?'}:{action:'brief',text:'I would rather leave that for another time.'})});brief.step(30000);await brief.run();brief.step(12000);assert.equal(brief.done.length,1);assert.match(brief.done[0][1],/kept the update brief/);assert.ok(!brief.done[0][1].includes('1/3'));
 const fail=conversation({decide:async()=>{throw new Error('offline');}});fail.step(30000);await fail.run();assert.equal(fail.done.length,0);assert.equal(fail.tree,null);
});
test('movement, competing speech, phone use and hidden intervals cancel without memory',async()=>{
 for(const interrupt of [h=>h.people.iris.walking=true,h=>h.root.busy=true,h=>h.doc.modal=true,h=>h.hide()]){const h=conversation();h.step(30000);await h.run();interrupt(h);h.step(12000);assert.equal(h.done.length,0);assert.equal(h.tree,null);assert.ok(!h.props.room.current.favorFollowups[0].doneAt);}
});
test('project changes, deleted favors and late model output cannot fabricate a completed exchange',async()=>{
 let release;const h=conversation({decide:()=>new Promise(r=>release=r)});h.step(30000);const running=h.run();h.props.room.current.personalGoals[0].evidence.push('new-session');release('{"action":"ask","text":"How are the notes?"}');await running;assert.equal(h.calls.length,1);assert.equal(h.tree,null);assert.equal(h.done.length,0);
 const gone=conversation();gone.step(30000);await gone.run();gone.props.room.current.characterGatherings=[];gone.step(12000);assert.equal(gone.done.length,0);
});

test('showing a finished creation displays only the actual saved page and keeps it private until the owner chooses',async()=>{
 const h=conversation({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'How did your notes turn out?'}:{action:'show',text:'Here is the little page I made.'})});
 const g=h.props.room.current.personalGoals[0];g.evidence=['s1','s2','s3'];g.completedAt=iso(base-3600000);g.sessions=g.evidence.map((eventId,i)=>({eventId,at:iso(base-4*3600000+i*3600000),action:'home-read'}));g.creation={version:1,projectId:g.id,sessionIds:g.evidence,createdAt:iso(base-1800000),kind:'notes',title:'My quiet reading page',lines:['A little thought about learning.'],design:'book'};
 h.step(30000);await h.run();assert.equal(h.calls.length,2);assert.ok(!h.calls[0].prompt.includes('My quiet reading page'));assert.ok(h.calls[1].prompt.includes('My quiet reading page'));assert.ok(!JSON.stringify(h.tree).includes('data:image/svg'));h.step(6000);assert.ok(JSON.stringify(h.tree).includes('data:image/svg'));assert.ok(JSON.stringify(h.tree).includes('Shared digital creation: My quiet reading page'));h.step(6000);assert.equal(h.done.length,1);assert.match(h.done[0][1],/showed the saved digital creation/);
 const forged=conversation({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'How are your notes?'}:{action:'show',text:'I made something new.'})});forged.step(30000);await forged.run();assert.equal(forged.tree,null);assert.equal(forged.done.length,0);
});
