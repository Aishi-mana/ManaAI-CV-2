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
      console, Array, TextDecoder, TextEncoder, AbortSignal, AbortController, DOMException, ...globals }, { filename: file });
    return module.exports;
  }
  return load;
}
const now=Date.parse('2026-11-29T06:00:00Z'),load=loader(),n=load('src/core/homeImprovementNoticing.ts'),h=load('src/core/homeVisits.ts'),improvements=load('src/core/homeImprovements.ts');
const empty=()=>({attempts:[],conversations:[]});
function fixture(host='luna',guest='orion'){
 const goal={id:'home-'+host,owner:host,item:'lamp',spot:'left',reason:'A warm corner for my evening notes.',createdAt:new Date(now-3600000).toISOString(),purchasedAt:new Date(now-1800000).toISOString(),installedAt:new Date(now-1200000).toISOString()};
 const visit={id:'visit-'+host+'-'+guest,host,guest,home:h.publicHome(host),activity:'quiet',createdAt:new Date(now-60000).toISOString(),deadline:new Date(now+19*60000).toISOString(),invitation:'May I visit?',reply:'Yes.',status:'sharing'};
 const actor=(id,role)=>({id,area:visit.home,point:h.homeVisitSpot(visit.home,role),walking:false,pose:'idle',facing:1,elapsed:0,hold:0,session:0,status:'Sharing quiet company.'});
 const journey={id:visit.id,phase:'sharing',actors:{[host]:actor(host,'host'),[guest]:actor(guest,'guest')},origins:{},elapsed:10000,aishiElapsed:0,shared:false};return {goal,visit,journey,paid:[improvements.homePurchaseKey(goal)]};
}

test('only a paid installed improvement in the actual shared room can be noticed during a live visit',()=>{
 const f=fixture(),pick=(g=f.goal,v=f.visit,j=f.journey,area=v.home,paid=f.paid)=>n.homeNoticeGoal([g],paid,v,j,area,empty(),now);assert.equal(pick().id,f.goal.id);
 for(const goal of [{...f.goal,purchasedAt:undefined},{...f.goal,installedAt:undefined},{...f.goal,owner:'lyra'},{...f.goal,installedAt:new Date(now+1000).toISOString()}])assert.equal(pick(goal),undefined);
 assert.equal(pick(f.goal,f.visit,f.journey,'park'),undefined);assert.equal(pick(f.goal,f.visit,f.journey,f.visit.home,[]),undefined);
 for(const phase of ['travelling','welcome','goodbye','returning'])assert.equal(pick(f.goal,f.visit,{...f.journey,phase}),undefined);
 assert.equal(pick(f.goal,{...f.visit,status:'cancelled'}),undefined);f.journey.actors.orion.walking=true;assert.equal(pick(),undefined);
 const mana=fixture('mana','luna');assert.equal(n.homeNoticeGoal([mana.goal],mana.paid,mana.visit,mana.journey,'living',empty(),now),undefined,'a bedroom lamp is not visible from the living room');
});

test('completed comments are once per guest and item, while attempts persist across visits and reloads',()=>{
 const f=fixture(),record={goalId:f.goal.id,host:f.visit.host,guest:f.visit.guest,visitId:f.visit.id,at:new Date(now).toISOString()},state=n.validateHomeImprovementNoticing({attempts:[record,record],conversations:[record,record]},now);
 assert.equal(state.attempts.length,1);assert.equal(state.conversations.length,1);assert.equal(n.homeNoticeDue(state,f.visit,now+12*3600000),false,'the same visit never retries');assert.equal(n.homeNoticeDue(state,{...f.visit,id:'another'},now+1000),false);assert.equal(n.homeNoticeDue(state,{...f.visit,id:'another'},now+6*3600000),true);
 assert.equal(n.homeNoticeGoal([f.goal],f.paid,f.visit,f.journey,f.visit.home,state,now),undefined);const other=fixture('luna','atlas');assert.ok(n.homeNoticeGoal([other.goal],other.paid,other.visit,other.journey,other.visit.home,state,now));
 assert.equal(n.validateHomeImprovementNoticing({conversations:[{...record,at:new Date(now+1).toISOString()},{...record,guest:'luna'}]},now).conversations.length,0);
 const room=load('src/core/companionRoom.ts').validateRoom({homeImprovementNoticing:JSON.parse(JSON.stringify(state))});assert.equal(room.homeImprovementNoticing.conversations.length,1);
});

test('a guest never receives a private choice reason or price, and the owner can share their own reason or decline',()=>{
 const f=fixture(),opening=n.homeNoticePrompt(f.goal,f.visit),reply=n.homeNoticePrompt(f.goal,f.visit,'Is that a new lamp?');assert.ok(!opening.includes(f.goal.reason));assert.ok(!opening.includes('96'));assert.ok(reply.includes(f.goal.reason));assert.match(opening,/do not know their private reason/);assert.match(reply,/You can decline/);
 assert.equal(n.readHomeNotice('{"share":false,"text":"Not now."}'),undefined);assert.equal(n.readHomeNotice('not json'),undefined);assert.equal(n.readHomeNotice('{"share":true,"text":""}'),undefined);assert.equal(n.readHomeNotice('{"share":true,"text":"Is that a new lamp?"}'),'Is that a new lamp?');
 assert.ok(!n.homeNoticeFact(f.goal,f.visit).includes('completed'));assert.ok(!n.homeNoticeFact(f.goal,f.visit).includes(f.goal.reason),'memory does not claim disclosure of an unspoken reason');
});

function conversation(decide=async owner=>JSON.stringify({share:true,text:owner==='orion'?'Is that a new lamp?':'Yes, I wanted a warmer corner for my notes.'})){
 let clock=now,cursor=0,run,result,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],listeners=new Map(),calls=[],done=[],anchors={luna:{},orion:{}},root={busy:false},f=fixture();
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const props={root:{current:root},room:{current:{homeVisits:[f.visit],homeImprovements:{goals:[f.goal],checked:{}},economy:{version:1,balances:{},processed:f.paid,receipts:[]},sharedMemories:[]}},visit:f.visit,journey:f.journey,area:f.visit.home,timeZone:'Asia/Singapore',visible:true,ready:true,lease:{current:undefined},decide:async(owner,prompt,signal)=>{calls.push({owner,prompt});return decide(owner,prompt,signal);},done:(goal,visit)=>{done.push({goal,visit});props.room.current.sharedMemories=load('src/core/residentRelationships.ts').rememberSharedActivity(props.room.current.sharedMemories,'home-notice-'+goal.id+'-'+visit.guest,'Noticing a home improvement',n.homeNoticeFact(goal,visit),[visit.host,visit.guest],new Date(clock));}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};
 const doc={visibilityState:'visible',addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
 const hook=loader({react,'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_e,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:ClockDate,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/useHomeImprovementNoticing.ts').useHomeImprovementNoticing;
 const render=()=>{cursor=0;result=hook(props);effects.splice(0).forEach(fn=>fn());return result;};render();
 return {props,anchors,root,doc,calls,done,render,get result(){return result;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},visibility:value=>{doc.visibilityState=value;listeners.get('visibilitychange')?.();render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t] of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}

test('two own-model speech bubbles finish before shared memory is created, and later visits do not repeat the item',async()=>{
 const c=conversation();await c.run();assert.deepEqual(c.calls.map(v=>v.owner),['orion','luna']);assert.equal(c.result.speaker,'orion');assert.match(c.result.line,/new lamp/);assert.equal(c.props.room.current.homeImprovementNoticing.conversations.length,0);assert.equal(c.done.length,0);c.step(6000);assert.equal(c.result.speaker,'luna');assert.match(c.result.line,/warmer corner/);assert.equal(c.done.length,0);c.step(6000);assert.equal(c.result.line,undefined);assert.equal(c.done.length,1);assert.equal(c.props.room.current.sharedMemories.length,2);assert.ok(c.props.room.current.sharedMemories.every(m=>m.owner!=='aishi'&&m.with!=='aishi'));assert.equal(c.props.visit.status,'sharing','the conversation does not complete the whole visit');
 c.props.visit={...c.props.visit,id:'later-visit'};c.props.room.current.homeVisits=[c.props.visit];c.props.journey={...c.props.journey,id:c.props.visit.id};c.step(6*3600000);await c.run();assert.equal(c.calls.length,2);assert.equal(c.done.length,1);
});

test('declines, malformed output, and failed model requests keep only the attempt and never a conversation',async()=>{
 for(const decide of [async()=>'{"share":false,"text":"Keep the quiet moment."}',async()=>'{broken',async()=>{throw Error('offline');},async owner=>owner==='luna'?'{"share":false,"text":"Maybe another time."}':'{"share":true,"text":"A new lamp?"}']){
  const c=conversation(decide);await c.run();c.step(12000);assert.equal(c.done.length,0);assert.equal(c.result.line,undefined);assert.equal(c.props.room.current.homeImprovementNoticing.attempts.length,1);assert.equal(c.props.room.current.homeImprovementNoticing.conversations.length,0);const calls=c.calls.length;await c.run();assert.equal(c.calls.length,calls);
 }
});

test('leaving, movement, hidden scenes, removed purchases, and competing dialogue cancel without granting memories',async()=>{
 for(const stop of [c=>c.props.journey.phase='goodbye',c=>c.props.journey.actors.orion.walking=true,c=>c.visibility('hidden'),c=>c.props.room.current.economy.processed=[],c=>c.root.busy=true,c=>c.props.area='park',c=>c.anchors.luna={},c=>c.props.room.current.homeVisits[0].status='cancelled']){
  const c=conversation();await c.run();c.step(6000);stop(c);c.step(6000);assert.equal(c.done.length,0);assert.equal(c.props.room.current.homeImprovementNoticing.conversations.length,0);assert.equal(c.result.line,undefined);
 }
});

test('late AI replies after source changes or even a brief hidden interval are discarded',async()=>{
 for(const stop of [c=>c.props.room.current.homeImprovements.goals=[],c=>c.props.journey.actors.luna.walking=true,c=>{c.visibility('hidden');c.visibility('visible');}]){
  let release;const c=conversation(()=>new Promise(resolve=>release=resolve)),pending=c.run();stop(c);release('{"share":true,"text":"A new lamp?"}');await pending;assert.equal(c.calls.length,1);assert.equal(c.result.line,undefined);assert.equal(c.done.length,0);
 }
 const busy=conversation();busy.root.busy=true;await busy.run();assert.equal(busy.calls.length,0);assert.equal(busy.props.room.current.homeImprovementNoticing,undefined);
});

test('the visit view replaces ordinary sharing speech with one correctly anchored notice bubble',()=>{
 const f=fixture(),contexts=[],jsx=(type,props)=>({type,props}),stage={};
 const View=loader({'./TownResidentSprite':'resident','./CharacterGesture':'character','./ManaSprite':'mana','./ResidentSprite':'resident',react:{useState:()=>[stage,()=>{}],useLayoutEffect(){}},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./useHomeImprovementNoticing':{useHomeImprovementNoticing:()=>({suppressSharing:true,line:'I wanted a warmer corner for my notes.',speaker:'luna'})},'./SceneVoice':{useSceneLine:(context,speaker)=>{contexts.push({context,speaker});return 'An ordinary sharing line.';}}})('src/components/HomeVisitActors.tsx').default;
 const tree=View({root:{current:{}},area:f.visit.home,visit:f.visit,journey:f.journey,visible:true,joined:false,room:{current:{}},lease:{current:undefined},ready:true,decide:async()=>'',onNoticed(){},timeZone:'Asia/Singapore'});
 assert.equal(contexts.length,1);assert.equal(contexts[0].context,undefined,'the normal scene model is not asked to speak over the exchange');assert.equal(contexts[0].speaker,'luna');
 const bubble=tree.props.children.find(node=>node?.props?.className?.includes('scene-home-improvement-line'));assert.ok(bubble);assert.equal(bubble.props.children.props.children,'I wanted a warmer corner for my notes.');assert.equal(tree.anchor,stage);
});
