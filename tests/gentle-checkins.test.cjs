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



const load=loader(),core=load('src/core/gentleCheckins.ts'),base=Date.parse('2026-11-30T02:00:00Z'),iso=n=>new Date(n).toISOString();
function messages(){return [{id:'shared-tired-day',contact:'iris',from:'iris',at:iso(base-9*3600000),text:"I'm a bit tired today."},{id:'mana-ack',contact:'iris',from:'mana',at:iso(base-8*3600000),text:'Thanks for telling me. A quiet break sounds nice.'}];}
function conversation({decide}={}){
 let clock=base+45*60000,cursor=0,run,tree,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],listeners=new Map(),calls=[],done=[];
 const anchors={mana:{},iris:{}},root={busy:false};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
 const plans=[];const props={root:{current:root},room:{current:{characterGatherings:plans,workforcePhone:messages(),gentleCheckins:[]}},area:'cafe',timeZone:'Asia/Singapore',active:true,ready:true,lease:{current:undefined},presence:()=>people,free:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});if(decide)return decide(id,prompt,signal,calls.length);return JSON.stringify(prompt.includes('You are Mana, now actually near')?{action:'ask',text:'How are you doing today?'}:{action:'share',text:'I am taking things gently today. Thanks for asking.'});},done:(...args)=>done.push(args)};
 const people={mana:{area:'cafe',point:{x:45,y:75},walking:false},iris:{area:'cafe',point:{x:48,y:75},walking:false}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const jsx=(type,props)=>({type,props});
 const Component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_a,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:Clock,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/GentleCheckinScene.tsx').default;
 const render=()=>{cursor=0;tree=Component(props);effects.splice(0).forEach(fn=>fn());return tree;};render();
 return {props,people,root,doc,calls,done,anchors,render,get tree(){return tree;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},advance:ms=>{clock+=ms;render();},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t]of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}



test('only explicit first-person disclosures count; schedules, quotations, negations and hypotheticals do not',()=>{
 for(const text of ["I'm tired today.",'I feel frustrated after that attempt.',"I've had a rough day.",'I am feeling a little disappointed.'])assert.ok(core.difficultDayStatement(text),text);
 for(const text of ["Someone wrote:\nI'm tired today.","The narrator says:\nI feel frustrated.",'Atlas looks tired.','I have a busy schedule.',"I'm not tired.",'Am I tired?',"If I were tired, I would rest.",'The story says “I feel frustrated.”',"I'm tired of that joke.","I feel frustrated when the example fails.","I was tired. I am better now.","I'm tired, but please don't ask about it."])assert.equal(core.difficultDayStatement(text),undefined,text);
});
test('a friend must have received and answered the real message, with time for a later check-in',()=>{
 const [message,ack]=messages();assert.equal(core.difficultDaySources({workforcePhone:[message]},base).length,0);assert.equal(core.difficultDaySources({workforcePhone:[message,{...message,id:'another-message',at:iso(base-8.5*3600000),text:'A separate message.'},ack]},base).length,0);const source=core.difficultDaySources({workforcePhone:[message,ack]},base)[0];assert.equal(source.owner,'iris');assert.equal(source.friend,'mana');assert.equal(core.gentleCheckinDue(source,[],base),true);assert.equal(core.gentleCheckinDue(source,[],Date.parse(ack.at)+60000),false);
 assert.equal(core.difficultDaySources({workforcePhone:[{...message,from:'mana'}, {...ack,from:'iris'}]},base)[0].friend,'iris');
 for(const text of ["I'm feeling better now.","I'd rather not talk about it.","I'm fine, thanks."]){assert.equal(core.difficultDaySources({workforcePhone:[message,ack,{...message,id:'later',at:iso(base-3600000),text}]},base).length,0);}
 assert.equal(core.difficultDaySources({workforcePhone:[message,{...ack,text:'How are you doing now?'}]},base).length,0);
 assert.equal(core.difficultDaySources({workforcePhone:[{...message,at:iso(base-9*86400000)},ack]},base).length,0);
});
test('original phone threads and saved spoken lines retain exactly who heard the disclosure',()=>{
 const raw={phoneMessages:[{contact:'luna',from:'contact',kind:'reply-to-mana',at:iso(base-9*3600000),text:'I had a tiring day.'},{contact:'luna',from:'mana',kind:'check-in',at:iso(base-8*3600000),text:'Thank you for sharing that with me.'}]};assert.equal(core.difficultDaySources(raw,base)[0].owner,'luna');
 const spoken={friendshipRepair:{since:iso(base-86400000),checked:[],worries:[{sourceId:'actual-conversation',first:'luna',second:'lyra',at:iso(base-12*3600000),attempts:1,attemptedAt:iso(base-9*3600000),finishedAt:iso(base-8*3600000),status:'open',concern:'A PRIVATE UNSPOKEN FEELING',evidence:'source',lines:[{speaker:'luna',text:'I feel frustrated today.'},{speaker:'lyra',text:'Thank you for telling me.'},{speaker:'luna',text:'Thanks for listening.'}]}]}};const source=core.difficultDaySources(spoken,base)[0];assert.equal(source.friend,'lyra');assert.ok(!core.gentleCheckinPrompt(source).includes('PRIVATE UNSPOKEN'));
 spoken.friendshipRepair.worries[0].lines=undefined;assert.equal(core.difficultDaySources(spoken,base).length,0);
});
test('only the actual listener asks, both own models choose, and memories wait for both visible lines',async()=>{
 const h=conversation();h.step(30000);await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'mana,iris');assert.equal(h.tree.anchor,h.anchors.mana);assert.equal(h.done.length,0);h.step(6000);assert.equal(h.tree.anchor,h.anchors.iris);assert.equal(h.done.length,0);h.step(6000);assert.equal(h.tree,null);assert.equal(h.done.length,1);assert.match(h.done[0][1],/shared how they were doing/);assert.ok(h.props.room.current.gentleCheckins[0].completedAt);assert.equal(h.props.room.current.coreMemories,undefined);await h.run();assert.equal(h.calls.length,2);
 const saved=load('src/core/companionRoom.ts').validateRoom(h.props.room.current);assert.ok(saved.gentleCheckins[0].completedAt);
});
test('skips and requests for space never force reassurance, resolution or repeated questions',async()=>{
 const skip=conversation({decide:async()=>'{"action":"skip"}'});skip.step(30000);await skip.run();assert.equal(skip.calls.length,1);assert.equal(skip.done.length,0);assert.equal(skip.tree,null);await skip.run();assert.equal(skip.calls.length,1);
 for(const action of ['brief','space']){const h=conversation({decide:async(_id,_p,_s,n)=>JSON.stringify(n===1?{action:'ask',text:'How are you doing today?'}:{action,text:'I would rather leave it there for now.'})});h.step(30000);await h.run();h.step(12000);assert.equal(h.done.length,1);assert.match(h.done[0][1],action==='space'?/asked not to discuss it/:/kept the answer brief/);assert.ok(!h.done[0][1].includes('better'));await h.run();assert.equal(h.calls.length,2);}
});
test('movement, other speech, phone overlays and brief hidden intervals cancel without shared memories',async()=>{
 for(const interrupt of [h=>h.people.iris.walking=true,h=>h.root.busy=true,h=>h.doc.modal=true,h=>h.hide()]){const h=conversation();h.step(30000);await h.run();interrupt(h);h.step(12000);assert.equal(h.tree,null);assert.equal(h.done.length,0);assert.ok(!h.props.room.current.gentleCheckins[0].completedAt);}
});
test('late model replies, edited or forgotten messages and later boundary updates cannot fabricate a check-in',async()=>{
 let release;const late=conversation({decide:()=>new Promise(r=>release=r)});late.step(30000);const running=late.run();late.props.room.current.workforcePhone[0].text='I had a lovely afternoon.';release('{"action":"ask","text":"How are you today?"}');await running;assert.equal(late.calls.length,1);assert.equal(late.tree,null);assert.equal(late.done.length,0);
 for(const change of [h=>h.props.room.current.workforcePhone=[],h=>h.props.room.current.workforcePhone.push({...messages()[0],id:'boundary',at:iso(base+45000),text:"Please don't ask about it."})]){const h=conversation();h.step(30000);await h.run();change(h);h.step(12000);assert.equal(h.done.length,0);assert.equal(h.tree,null);}
 const failed=conversation({decide:async()=>{throw new Error('offline');}});failed.step(30000);await failed.run();assert.equal(failed.done.length,0);
});
