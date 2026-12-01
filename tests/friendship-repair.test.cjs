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

const load=loader(),repair=load('src/core/friendshipRepair.ts'),base=Date.parse('2026-11-30T02:00:00Z'),iso=ms=>new Date(ms).toISOString();
function plan(overrides={}){return {id:'optional-reading',host:'mana',guest:'orion',kind:'read',title:'A small reading circle',message:'Would you like to read together?',reply:'I would like a quiet break on my own today.',createdAt:iso(base),startsAt:iso(base+30*60000),endsAt:iso(base+60*60000),status:'cancelled',reason:'The invitation was declined. Everyone keeps their own routine.',...overrides};}
function metadata(plans=[plan()],worry=true){const source=repair.repairSources(plans)[0];return {since:iso(base-60000),checked:worry?[source.id]:[],worries:worry?[{sourceId:source.id,first:source.first,second:source.second,at:iso(base+15*60000),concern:'I wondered if I had suggested a bad time.',evidence:source.fact,status:'open',attempts:0}]:[]};}

test('only recorded declines, unprepared commitments and explicit different wishes provide a source',()=>{
 assert.equal(repair.repairSources([plan()])[0].kind,'declined');
 for(const reason of ['Outdoor weather needs shelter.','Another town event or schedule now takes priority.','Cancelled from the town plans.','The app closed before this gathering finished.'])assert.equal(repair.repairSources([plan({reason})]).length,0,reason);
 const promise={owner:'mana',kind:'prepare-read',text:'I will get some reading ready.',saidAt:iso(base),status:'released'};
 const completed=plan({status:'completed',startedAt:iso(base+31*60000),completedAt:iso(base+50*60000),promises:[promise]});
 assert.equal(repair.repairSources([completed])[0].kind,'unprepared');assert.equal(repair.repairSources([completed])[0].first,'orion');
 assert.equal(repair.repairSources([{...completed,promises:[{...promise,reviewedAt:iso(base+5*60000),reviewText:'I would rather not prepare anything.'}]}]).length,0,'withdrawing an optional promise is respected');
 assert.equal(repair.repairSources([{...completed,kind:'sketch'}]).length,0,'a changed activity is not an unkept reading promise');
 const preferences=[{owner:'mana',activity:'read',pace:'quiet',reason:'I need a gentle afternoon.',at:iso(base)},{owner:'orion',activity:'read',pace:'social',reason:'I feel like talking.',at:iso(base+1000)}];
 assert.equal(repair.repairSources([plan({status:'planned',preferences,change:{reason:'preferences'}})])[0].kind,'different-wishes');
 assert.equal(repair.repairSources([plan({status:'planned',preferences})]).length,0,'preferences without an actual negotiation do not create a conflict');
});

test('old events are not backfilled, checks are once per source and worries remain rare and temporary',()=>{
 const p=plan(),s=metadata([p],false),now=base+45*60000,source=repair.repairSources([p])[0];
 assert.equal(repair.worryAssessmentSource(s,[p],now).id,source.id);assert.equal(repair.worryAssessmentSource({...s,since:iso(base+1000)},[p],now),undefined);
 assert.equal(repair.worryAssessmentSource({...s,checked:[source.id]},[p],now),undefined);assert.equal(repair.worryAssessmentSource({...s,lastAssessmentAt:iso(now-60000)},[p],now),undefined);
 const w=metadata().worries[0];assert.equal(repair.worryCanTalk(w,now),true);assert.equal(repair.worryCanTalk({...w,at:iso(now)},now),false);assert.equal(repair.worryCanTalk({...w,attempts:2},now),false);assert.equal(repair.worryCanTalk(w,now+8*24*3600000),false);assert.equal(repair.worryCanTalk({...w,attemptedAt:iso(now-3600000)},now),false);
});

test('saved worries require the same recorded evidence and cannot forge another character or a completed reconciliation',()=>{
 const p=plan(),raw=metadata(),valid=repair.validateFriendshipRepair(raw,[p]);assert.equal(valid.worries.length,1);
 assert.equal(repair.validateFriendshipRepair(raw,[{...p,reply:'I offered another actual reply.'}]).worries.length,0);
 assert.equal(repair.validateFriendshipRepair({...raw,worries:[{...raw.worries[0],first:'iris'}]},[p]).worries.length,0);
 assert.equal(repair.validateFriendshipRepair({...raw,worries:[{...raw.worries[0],status:'resolved',finishedAt:iso(base+40*60000)}]},[p]).worries.length,0);
 const saved=load('src/core/companionRoom.ts').validateRoom({characterGatherings:[p],friendshipRepair:raw});assert.equal(saved.friendshipRepair.worries.length,1);assert.equal(saved.sharedMemories,undefined,'a private worry is not a shared experience');
 assert.equal(repair.readRepairReply('{"action":"force-forgive","text":"We are fine now."}',['settled','still-open']),undefined);assert.equal(repair.readRepairReply('{"action":"talk","text":""}',['talk']),undefined);
});

function conversation({seed=true,decide}={}){
 let clock=base+45*60000,cursor=0,run,tree,timerId=0;const slots=[],effects=[],timers=new Map(),intervals=[],listeners=new Map(),calls=[],done=[];
 const anchors={mana:{},orion:{}},root={busy:false};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
 const doc={visibilityState:'visible',modal:false,querySelector:()=>doc.modal?{}:null,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
 const plans=[plan()];const props={root:{current:root},room:{current:{characterGatherings:plans,friendshipRepair:metadata(plans,seed)}},area:'cafe',timeZone:'Asia/Singapore',active:true,ready:true,lease:{current:undefined},presence:()=>people,free:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});if(decide)return decide(id,prompt,signal,calls.length);return JSON.stringify(prompt.includes('Privately decide')?{action:'disappointed',text:'I wondered if I chose a bad time.'}:prompt.includes('Choose talk')?{action:'talk',text:'I was a little unsure how my invitation sounded.'}:prompt.includes('Choose understand')?{action:'understand',text:'I just needed some quiet time. It was not about you.'}:{action:'settled',text:'Thanks for telling me. I feel better about it now.'});},done:(...args)=>done.push(args)};
 const people={mana:{area:'cafe',point:{x:45,y:75},walking:false},orion:{area:'cafe',point:{x:48,y:75},walking:false}};
 const react={useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||!deps.every((v,j)=>Object.is(v,old.deps[j]))){old?.cleanup?.();slots[i]={deps};effects.push(()=>slots[i].cleanup=fn());}}};const jsx=(type,props)=>({type,props});
 const Component=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,anchor)=>({...node,anchor})},'./TownNoticing':{noticingActor:(_root,id)=>anchors[id],noticingSpeechBusy:()=>root.busy},'./SceneVoice':{SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(_a,_r,_ms,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}},{Date:Clock,document:doc,window:{setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval(){},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:clock+delay});return timerId;},clearTimeout:id=>timers.delete(id)}})('src/components/FriendshipRepairScene.tsx').default;
 const render=()=>{cursor=0;tree=Component(props);effects.splice(0).forEach(fn=>fn());return tree;};render();
 return {props,people,root,doc,calls,done,anchors,render,get tree(){return tree;},run:async(signal=new AbortController().signal)=>{await run(signal);render();},advance:ms=>{clock+=ms;render();},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();doc.visibilityState='visible';render();},step:ms=>{for(let n=0;n<ms;n+=1000){clock+=1000;intervals.forEach(fn=>fn());render();for(const [id,t]of [...timers])if(t.at<=clock){timers.delete(id);t.fn();render();}}}};
}

test('all three own-model lines are actually shown before a worry resolves and one shared memory is offered',async()=>{
 const h=conversation();h.step(30000);await h.run();assert.equal(h.calls.map(c=>c.id).join(','),'mana,orion,mana');assert.equal(h.tree.anchor,h.anchors.mana);assert.equal(h.done.length,0);assert.equal(h.props.room.current.friendshipRepair.worries[0].status,'open');
 assert.match(h.tree.props.children,/invitation sounded/);h.step(6000);assert.match(h.tree.props.children,/quiet time/);assert.equal(h.tree.anchor,h.anchors.orion);assert.equal(h.done.length,0);h.step(6000);assert.match(h.tree.props.children,/feel better/);h.step(6000);
 assert.equal(h.tree,null);assert.equal(h.done.length,1);assert.equal(h.props.room.current.friendshipRepair.worries[0].status,'resolved');await h.run();assert.equal(h.calls.length,3,'finished moments never replay');
 assert.ok(!h.calls[1].prompt.includes('yourOwnEarlierWorry'),'private unspoken worry is not leaked to the other model');
});

test('a café alternative is distinct from declining and a recorded boundary blocks repair questions',async()=>{
 const p=plan({group:true,guests:['orion','iris'],invitations:[{guest:'orion',accepted:false,decision:'alternative',reply:'Could we use another time?'},{guest:'iris',accepted:true,decision:'accept',reply:'Yes.'}],reason:'No mutually agreed alternative was found in time.'});
 assert.equal(repair.repairSources([p]).filter(s=>s.kind==='declined').length,0);
 const h=conversation();h.props.room.current=load('src/core/residentBoundaries.ts').withResidentBoundary(h.props.room.current,'mana','orion','earlier-space',base);h.step(30000);await h.run();assert.equal(h.calls.length,0);assert.equal(h.tree,null);
});

test('an ordinary decline may be entirely okay, or produce only the character’s own private temporary worry',async()=>{
 const okay=conversation({seed:false,decide:async()=>'{"action":"okay"}'});okay.step(30000);await okay.run();assert.equal(okay.props.room.current.friendshipRepair.worries.length,0);assert.equal(okay.tree,null);assert.equal(okay.done.length,0);await okay.run();assert.equal(okay.calls.length,1);
 const concerned=conversation({seed:false});concerned.step(30000);await concerned.run();assert.equal(concerned.props.room.current.friendshipRepair.worries.length,1);assert.equal(concerned.tree,null);await concerned.run();assert.equal(concerned.calls.length,1,'a later conversation must really be later');
});

test('letting a worry go, asking for space or still needing time never implies mutual forgiveness',async()=>{
 const letGo=conversation({decide:async()=>'{"action":"let-go"}'});letGo.step(30000);await letGo.run();assert.equal(letGo.props.room.current.friendshipRepair.worries[0].status,'let-go');assert.equal(letGo.done.length,0);
 const space=conversation({decide:async(_id,_prompt,_signal,n)=>JSON.stringify(n===1?{action:'talk',text:'Could I check something with you?'}:n===2?{action:'need-space',text:'I would rather have a little quiet time.'}:{action:'still-open',text:'Of course. We can leave it there.'})});space.step(30000);await space.run();space.step(18000);assert.equal(space.props.room.current.friendshipRepair.worries[0].status,'let-go');assert.equal(space.props.room.current.residentBoundaries.length,1);const reopened=load('src/core/companionRoom.ts').validateRoom(space.props.room.current);assert.equal(reopened.friendshipRepair.worries[0].status,'let-go');assert.equal(reopened.friendshipRepair.worries[0].lines.length,2);assert.equal(reopened.residentBoundaries.length,1);assert.equal(space.done.length,0);await space.run();assert.equal(space.calls.length,2,'asking for space ends the exchange without a follow-up question');
});

test('movement, other dialogue, phone use and brief hidden intervals cancel without resolution or memory',async()=>{
 for(const interrupt of [h=>h.people.orion.walking=true,h=>h.root.busy=true,h=>h.doc.modal=true,h=>h.hide()]){const h=conversation();h.step(30000);await h.run();interrupt(h);h.step(18000);assert.equal(h.done.length,0);assert.equal(h.props.room.current.friendshipRepair.worries[0].status,'open');assert.equal(h.tree,null);}
});

test('changed source facts, malformed model output and late replies never create a finished conversation',async()=>{
 let release;const late=conversation({decide:()=>new Promise(r=>release=r)});late.step(30000);const running=late.run();late.props.room.current.characterGatherings[0].reply='A different recorded answer.';release('{"action":"talk","text":"Could we talk?"}');await running;assert.equal(late.calls.length,1);assert.equal(late.tree,null);assert.equal(late.done.length,0);
 const invalid=conversation({decide:async()=>'{"action":"make-up-for-them","text":"Everything is fine."}'});invalid.step(30000);await invalid.run();assert.equal(invalid.done.length,0);assert.equal(invalid.props.room.current.friendshipRepair.worries[0].status,'open');
});

test('a closed native invitation popover does not block town conversations',()=>{
 const noticing=load('src/components/TownNoticing.tsx');const node={closest:s=>s.includes('popover')?{}:null,classList:{contains:()=>false}};assert.equal(noticing.noticingSpeechBusy({querySelectorAll:()=>[node]}),false);node.closest=()=>null;assert.equal(noticing.noticingSpeechBusy({querySelectorAll:()=>[node]}),true);
});
