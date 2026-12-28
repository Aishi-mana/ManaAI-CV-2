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
const base=Date.parse('2026-11-29T12:10:00Z'),zone='Asia/Singapore',load=loader(),f=load('src/core/homeFurnitureActivities.ts'),h=load('src/core/homeImprovements.ts'),e=load('src/core/townEconomy.ts');
const goal=(owner='orion',item='lamp')=>({id:'home-'+owner+'-'+item,owner,item,spot:'left',reason:'A calmer corner for evening notes.',createdAt:new Date(base-86400000).toISOString(),purchasedAt:new Date(base-80000000).toISOString(),installedAt:new Date(base-70000000).toISOString()});
const empty=()=>({attempts:{},uses:[]});
function options(g=goal(),state=empty(),now=base,mode='quiet'){return f.homeFurnitureOptions([g],[h.homePurchaseKey(g)],state,g.owner,zone,new Date(now),mode);}

test('activities require the owner’s paid installed item, fit the time of day, and respect rest or project intentions',()=>{
 assert.deepEqual(Array.from(options().map(c=>c.kind)),['lamp-reading','lamp-notes']);for(const bad of [{...goal(),purchasedAt:undefined},{...goal(),installedAt:undefined},{...goal(),installedAt:new Date(base+1000).toISOString()}])assert.equal(options(bad).length,0);
 assert.equal(f.homeFurnitureOptions([goal()],[],empty(),'orion',zone,new Date(base)).length,0);assert.equal(f.homeFurnitureOptions([goal()],[h.homePurchaseKey(goal())],empty(),'atlas',zone,new Date(base)).length,0);assert.equal(options(goal(),empty(),base,'rest').length,0);assert.equal(options(goal(),empty(),base,'project').length,0);
 assert.equal(options(goal('orion','planter')).length,0);assert.equal(options(goal('orion','planter'),empty(),Date.parse('2026-11-29T02:00:00Z'))[0].kind,'planter-care');assert.equal(options(goal('orion','bookends'))[0].kind,'bookend-tidy');assert.equal(options(goal(),empty(),Date.parse('2026-11-29T13:45:00Z')).length,0);
 assert.equal(f.readHomeFurnitureChoice('{"id":"invented"}',options()),undefined);assert.equal(f.readHomeFurnitureChoice('{"id":null}',options()),undefined);assert.ok(f.readHomeFurnitureChoice(JSON.stringify({id:options()[0].id}),options()));assert.match(f.homeFurnitureThought(options()[0]),/not finished yet/);assert.match(f.homeFurnitureChoicePrompt('orion',options(),'quiet'),/not a new schedule/);
});

test('home windows preserve work, outings, town events and evening wind-down instead of moving a scheduled destination',()=>{
 assert.equal(f.homeFurnitureWindow('orion',new Date('2026-11-30T06:00:00Z'),zone,[]),false);assert.equal(f.homeFurnitureWindow('mana',new Date('2026-11-30T06:00:00Z'),zone,[]),true);assert.equal(f.homeFurnitureWindow('mana',new Date('2026-11-29T10:00:00Z'),zone,[]),false);assert.equal(f.homeFurnitureWindow('luna',new Date('2026-11-30T02:30:00Z'),zone,[]),false);
 assert.equal(f.homeFurnitureWindow('orion',new Date(base),zone,[]),true);assert.equal(f.homeFurnitureWindow('orion',new Date('2026-11-29T13:39:00Z'),zone,[]),false);assert.equal(f.homeFurnitureWindow('orion',new Date(base),zone,[{id:'meeting',title:'Town meeting',date:'2026-11-29',start:'20:11',end:'20:40'}]),false);
});

test('attempts, completed uses, per-owner pauses and daily item limits survive reload without inventing work',()=>{
 const g=goal(),use={id:'ignored',goalId:g.id,owner:'orion',kind:'lamp-reading',at:new Date(base).toISOString(),day:'2026-11-29'},state=f.validateHomeFurnitureActivities({attempts:{orion:new Date(base).toISOString()},uses:[use,use,{...use,day:'2026-99-99'},{...use,at:new Date(base+1).toISOString()}]},base);assert.equal(state.uses.length,1);assert.equal(f.homeFurnitureDue(state,'orion',base+1000),false);assert.equal(f.homeFurnitureDue(state,'orion',base+3600000),true);assert.equal(options(g,state,base+5*3600000).length,0);assert.equal(options(goal('orion','bookends'),state).length,0);
 const room=load('src/core/companionRoom.ts').validateRoom({homeFurnitureActivities:JSON.parse(JSON.stringify(state))});assert.equal(room.homeFurnitureActivities.uses.length,1);assert.equal(room.homeFurnitureActivities.uses[0].id,'home-use:'+g.id+':2026-11-29');
});

function runtime(owner='orion',item='lamp',start=base,kind){
 let now=start,perf=0,session,run;const effects=[],timers=[],listeners=new Map(),done=[],calls=[],g=goal(owner,item),wallet=e.validateTownEconomy();wallet.processed.push(h.homePurchaseKey(g));
 const room={current:{homeImprovements:{goals:[g],checked:{}},economy:wallet}},origin={area:h.improvementHome(owner),point:{x:40,y:73},walking:false};
 const target=owner==='mana'?{x:54,y:48}:owner==='lyra'?{x:20,y:66}:load('src/core/residentProfiles.ts').residentProfiles[owner].activities[0].position;
 const opts={enabled:true,ready:true,busy:false,events:[],objects:[],presence:()=>({[owner]:origin}),free:id=>id===owner,mode:()=> 'quiet',approach:()=>target,decide:async(id,prompt)=>{calls.push({id,prompt});const choices=f.homeFurnitureOptions(room.current.homeImprovements.goals,wallet.processed,empty(),owner,zone,new Date(now),'quiet');return JSON.stringify({id:choices.find(c=>!kind||c.kind===kind)?.id??null});},done:(use,choice)=>done.push({use,choice})};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 let cursor=0;const react={useRef:v=>({current:v}),useState:v=>{const i=cursor++;return [typeof v==='function'?v():v,value=>{if(i===0)session=value;}];},useEffect:fn=>effects.push(fn)},doc={visibilityState:'visible',addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_ms,_lease,fn)=>run=fn},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,document:doc,performance:{now:()=>perf},window:{setInterval:fn=>{timers.push(fn);return timers.length;},clearInterval(){}}});
 local('src/components/useHomeFurnitureActivities.ts').useHomeFurnitureActivities(room,zone,{current:undefined},()=>opts);effects.forEach(fn=>fn());
 return {room,origin,target,opts,done,calls,doc,get session(){return session;},get now(){return now;},run:(signal=new AbortController().signal)=>run(signal),tick:(dt=150)=>{now+=dt;perf+=dt;timers[0]();},hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();},show:()=>doc.visibilityState='visible'};
}
const finish=c=>{for(let i=0;i<1500&&c.session;i++)c.tick();};

test('moved furniture blocks the old return feet but interrupted use releases on reachable nearby floor',async()=>{
 const c=runtime('mana'),wallet=JSON.stringify(c.room.current.economy);await c.run();assert.ok(c.session);
 for(let i=0;i<300&&c.session?.phase!=='using';i++)c.tick();assert.equal(c.session?.phase,'using');
 const x=c.origin.point.x*7.99,y=c.origin.point.y*6.98;c.opts.objects=[{id:'desk',image:'desk.webp',x:x-30,y:y-40,width:60,footprint:{left:x-24,right:x+24,top:y-24,bottom:y+24}}];c.opts.busy=true;
 finish(c);assert.equal(c.session,undefined);assert.equal(c.done.length,0);assert.equal(c.room.current.homeFurnitureActivities.uses.length,0);assert.equal(JSON.stringify(c.room.current.economy),wallet);
});

test('adult residents walk to the desk, use an owned lamp, and walk back to the paused feet before resuming',async()=>{
 for(const owner of load('src/core/townCharacters.ts').townCharacterIds.filter(id=>id!=='mira')){const c=runtime(owner,'lamp',['git-coffee','office-coffee'].includes(owner)?base-3600000:base),before=JSON.stringify(c.room.current.economy);await c.run();assert.ok(c.session,owner+' chose a use');assert.equal(c.session.phase,'walking');let using=false,returning=false;
  for(let i=0;i<1500&&c.session;i++){c.tick();if(!c.session)break;assert.equal(c.session.actor.area,c.origin.area,'home use never transfers maps');if(c.session.phase==='using'){using=true;assert.ok(Math.hypot(c.session.actor.point.x-c.target.x,c.session.actor.point.y-c.target.y)<.1);assert.equal(c.session.actor.walking,false);assert.equal(c.session.actor.facing,-1,'look toward the left-side desk item rather than the previous walking direction');}if(c.session.phase==='returning')returning=true;}
  assert.equal(c.session,undefined,owner+' hands back without teleporting');assert.ok(using);assert.ok(returning);assert.equal(c.done.length,1);assert.equal(c.done[0].use.owner,owner);assert.equal(c.room.current.homeFurnitureActivities.uses.length,1);assert.equal(JSON.stringify(c.room.current.economy),before,'quiet use awards and charges no coins');c.tick();assert.equal(c.done.length,1);
 }
});

test('planter checks, note writing and book tidying are distinct bounded moments rather than completed projects',async()=>{
 for(const [item,kind,time] of [['planter','planter-care',Date.parse('2026-11-29T02:00:00Z')],['bookends','bookend-tidy',base],['lamp','lamp-notes',base]]){const c=runtime('orion',item,time,kind);await c.run();assert.ok(c.session);finish(c);assert.equal(c.done.length,1);assert.equal(c.done[0].use.kind,kind);assert.ok(!f.homeFurnitureFact(c.done[0].choice).includes('finished'));assert.equal(c.room.current.personalGoals,undefined);const count=c.calls.length;await c.run();assert.equal(c.calls.length,count,'completed activity keeps its cooldown');}
});

test('interruptions, lost ownership and hidden or suspended time return home without recording partial use',async()=>{
 for(const stop of [c=>c.opts.busy=true,c=>c.opts.mode=()=> 'rest',c=>c.opts.approach=()=>({...c.target,x:c.target.x+10}),c=>c.opts.approach=()=>undefined,c=>c.room.current.economy.processed=[],c=>c.opts.events.push({id:'meeting',title:'Meeting',date:'2026-11-29',start:'20:10',end:'20:40'}),c=>{c.hide();c.show();},c=>c.tick(3600000)]){
  const c=runtime();await c.run();for(let i=0;i<100&&c.session?.phase!=='using';i++)c.tick();assert.equal(c.session.phase,'using');c.tick();stop(c);finish(c);assert.equal(c.session,undefined);assert.equal(c.done.length,0);assert.equal(c.room.current.homeFurnitureActivities.uses.length,0);
 }
});

test('late choices, declines, offline replies and missing desk routes never start a fabricated activity',async()=>{
 for(const stop of [c=>c.opts.busy=true,c=>c.opts.mode=()=> 'rest',c=>c.room.current.homeImprovements.goals=[],c=>c.origin.area='park',c=>{c.hide();c.show();}]){const c=runtime();c.opts.decide=async()=>{const id=options()[0].id;stop(c);return JSON.stringify({id});};await c.run();assert.equal(c.session,undefined);assert.equal(c.done.length,0);assert.ok(c.room.current.homeFurnitureActivities.attempts.orion);}
 const declined=runtime();declined.opts.decide=async()=>'{"id":null}';await declined.run();assert.equal(declined.session,undefined);assert.ok(declined.room.current.homeFurnitureActivities.attempts.orion);
 const offline=runtime();offline.opts.decide=async()=>{throw Error('offline');};await assert.rejects(offline.run(),/offline/);assert.equal(offline.session,undefined);assert.ok(offline.room.current.homeFurnitureActivities.attempts.orion);
 const blocked=runtime();blocked.opts.approach=()=>({x:-100,y:-100});await blocked.run();assert.equal(blocked.session,undefined);assert.equal(blocked.calls.length,0);
});

test('item feedback is active only during a real stationary use, with no glow while walking back',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),local=loader(),Display=local('src/components/HomeImprovementDisplay.tsx').default,Context=local('src/components/HomeFurnitureUse.ts').HomeFurnitureUse,g=goal(),choice=options(g)[0],session=f.startHomeFurnitureSession(choice,{area:'orion-home',point:{x:40,y:73},walking:false},{x:46,y:59},base);
 session.phase='using';session.actor.point=session.target;const render=()=>renderToStaticMarkup(React.createElement(Context.Provider,{value:session},React.createElement(Display,{goal:g,style:{},timeZone:zone})));assert.match(render(),/data-active-use="lamp-reading"/);assert.match(render(),/In use now/);session.phase='returning';assert.ok(!render().includes('data-active-use'));
});

test('shared item anchors retain placement while moved and mirrored desks give the correct look direction',()=>{
 for(const mirrored of [false,true])for(const spot of ['left','right']){
  const desk={x:300,y:200,width:200,mirrored},anchor=h.homeImprovementAnchor('mana',spot,desk),center=(desk.x+desk.width*.5)/799*100,g={...goal('mana'),spot},choice=options(g)[0],target={x:center,y:60,facing:anchor.x>center?1:-1},s=f.startHomeFurnitureSession(choice,{area:'bedroom',point:{x:40,y:73},walking:false},target,base);
  assert.equal(s.facing,(spot==='right'?1:-1)*(mirrored?-1:1));const moved=h.homeImprovementAnchor('mana',spot,{...desk,x:desk.x+80,y:desk.y+40});assert.ok(Math.abs(moved.x-anchor.x-80/799*100)<.0001);assert.ok(Math.abs(moved.y-anchor.y-40/698*100)<.0001);assert.equal(moved.width,anchor.width);
 }
 assert.equal(h.homeImprovementAnchor('mana','left'),undefined,'a missing desk provides neither a display nor a use target');
});
