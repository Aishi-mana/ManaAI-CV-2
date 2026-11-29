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





const load=loader(),n=load('src/core/townNoticing.ts'),g=load('src/core/communityGarden.ts');
const at='2026-07-10T12:00:00Z',day='2026-07-10';
function garden(){return g.validateCommunityGarden({beds:[{id:'west',crop:'carrot',plantedAt:at,plantedBy:'luna',growth:0}]});}
function options(){return {garden:garden(),state:n.validateTownNoticing(),speaker:'mana',person:{area:'community-garden',point:g.gardenApproach('west'),walking:false},area:'community-garden',day,lavenderVisible:false};}
test('observations need actual nearby stationary presence and do not reveal garden authorship',()=>{
 const p=options(),facts=n.nearbyTownObservations(p);assert.equal(facts.length,1);assert.match(facts[0].fact,/carrots/);assert.doesNotMatch(facts[0].fact,/Luna/);
 for(const change of [p=>p.person.walking=true,p=>p.person.area='park',p=>p.person.blocked=true,p=>p.person.point={x:95,y:95}]){const p=options();change(p);assert.equal(n.nearbyTownObservations(p).length,0);}
});
test('unchanged plots stay quiet across reloads, visible growth can be noticed, and empty beds require prior observation',()=>{
 const p=options(),first=n.nearbyTownObservations(p)[0];p.state=n.rememberObservation(p.state,'mana',first,at);p.state=n.validateTownNoticing(JSON.parse(JSON.stringify(p.state)));assert.equal(n.nearbyTownObservations(p).length,0);
 p.garden.beds[0].growth=3;assert.match(n.nearbyTownObservations(p)[0].fact,/ready to gather/);
 p.garden.beds[0]={id:'west',growth:0};assert.match(n.nearbyTownObservations(p)[0].fact,/previously observed/);
 p.state=n.validateTownNoticing();assert.equal(n.nearbyTownObservations(p).length,0,'empty on first visit does not establish a change');
});
test('lavender is only observed when the display exists; only actual handoff participants know provenance',()=>{
 const p=options();p.area=p.person.area='luna-home';p.person.point={x:54,y:49};p.lavenderPoint={x:54,y:49};p.garden.deliveries=[{id:'lavender-1',crop:'lavender',owner:'aishi',grower:'lyra',at,to:'luna',deliveredAt:at,area:'luna-home'}];
 assert.equal(n.nearbyTownObservations(p).length,0);p.lavenderVisible=true;
 const stranger=n.nearbyTownObservations(p)[0];assert.doesNotMatch(stranger.fact,/Aishi|Lyra|Luna/);assert.match(stranger.fact,/do not know/);
 p.speaker='luna';const recipient=n.nearbyTownObservations(p)[0];assert.match(recipient.fact,/Aishi/);assert.match(recipient.fact,/recipient/);assert.doesNotMatch(recipient.fact,/Lyra/);
});
test('only today’s real available café special is observable, never an imagined tasting',()=>{
 const p=options();p.area=p.person.area='cafe';p.person.point={x:45,y:55};p.garden.kitchen={used:[],meals:[],batches:[{id:'dish-1',recipe:'carrot',day,remaining:3}]};
 const fact=n.nearbyTownObservations(p)[0];assert.match(fact.fact,/prepared garden carrot soup/);assert.match(fact.fact,/not ordered or tasted/);
 p.garden.kitchen.batches[0].remaining=0;assert.equal(n.nearbyTownObservations(p).length,0);p.garden.kitchen.batches[0].remaining=3;p.day='2026-07-11';assert.equal(n.nearbyTownObservations(p).length,0);
});
test('global and individual cooldowns persist separately from core memories and malformed future data is dropped',()=>{
 const now=Date.parse(at),state=n.claimObservation(n.validateTownNoticing(),'mana',at);assert.equal(n.observationCooldown(state,'lyra',now+179999),false);assert.equal(n.observationCooldown(state,'lyra',now+180000),true);assert.equal(n.observationCooldown(state,'mana',now+599999),false);assert.equal(n.observationCooldown(state,'mana',now+600000),true);
 const room=load('src/core/companionRoom.ts').validateRoom({townNoticing:state});assert.equal(room.townNoticing.actors.mana,at);
 const bad=n.validateTownNoticing({lastAt:'2099-01-01T12:00:00Z',actors:{fake:at,mana:'broken'},seen:[{speaker:'fake',topic:'bed:west',signature:'x',at}]},now);assert.equal(bad.lastAt,undefined);assert.equal(bad.seen.length,0);assert.equal(Object.keys(bad.actors).length,0);
});
function harness(speak=async()=> 'These little plants look cheerful.'){
 let now=Date.parse(at),ri=0,si=0,check,run;const refs=[],states=[],effects=[],calls=[],saved=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const hit={getAttribute:()=>null},view={getBoundingClientRect:()=>({left:0,right:500,top:0,bottom:500})};let hidden=false,offscreen=false;
 const actor={dataset:{},querySelector:selector=>selector.startsWith('button')?hit:null,closest:selector=>selector==='[hidden]'?(hidden?{}:null):view,getBoundingClientRect:()=>({left:offscreen?800:100,right:offscreen?880:180,top:100,bottom:220,width:80,height:120})};
 let speech=[];const root={querySelectorAll:selector=>selector==='.character-gesture'?[actor]:selector==='.garden-lavender-display'?[]:speech};
 const people={mana:options().person};const props={root:{current:root},room:{current:{garden:garden(),petBotMemory:['unchanged']}},area:'community-garden',day,timeZone:'UTC',active:true,presence:()=>people,lease:{current:undefined}};
 const voice={ready:true,speak:async(context,signal,speaker)=>{calls.push({context,signal,speaker});return speak(context,signal,speaker);}};
 const react={useContext:()=>voice,useRef:v=>refs[ri++]??(refs[ri-1]={current:v}),useState:v=>{const i=si++;if(!(i in states))states[i]=typeof v==='function'?v():v;return [states[i],v=>states[i]=typeof v==='function'?v(states[i]):v];},useEffect:fn=>effects.push(fn)};
 const jsx=(type,props)=>({type,props});const UI=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n},'./SceneVoice':{SceneVoice:{},SCENE_BUBBLE_MS:6000},'./useSceneTask':{useSceneTask:(enabled,ready,ms,lease,fn)=>run=fn},'../core/companionRoom':{saveRoom:s=>saved.push(s),roomSleepNight:()=>false}},{Date:Clock,document:{visibilityState:'visible'},window:{setInterval:fn=>{check=fn;return 1;},clearInterval(){},setTimeout,clearTimeout},clearTimeout})('src/components/TownNoticing.tsx').default;
 const render=()=>{ri=0;si=0;effects.length=0;return UI(props);};render();effects.forEach(fn=>fn());
 return {props,people,calls,saved,render,run:()=>run(new AbortController().signal),step:ms=>{now+=ms;check();},hide:()=>hidden=true,offscreen:()=>offscreen=true,speech:()=>speech=[{closest:()=>null,classList:{contains:()=>false}}]};
}
test('a quiet observation uses the right AI speaker and writes only bounded perception metadata',async()=>{
 const t=harness();t.step(1000);await t.run();assert.equal(t.calls.length,0,'initial warmup');t.step(45000);await t.run();assert.equal(t.calls.length,1);assert.equal(t.calls[0].speaker,'mana');assert.match(t.calls[0].context,/visible stage is newly planted/);assert.equal(t.props.room.current.townNoticing.seen.length,1);assert.equal(JSON.stringify(t.props.room.current.petBotMemory),'["unchanged"]');assert.equal(t.render().props.children,'These little plants look cheerful.');
 t.step(11*60_000);await t.run();assert.equal(t.calls.length,1,'same visible state cannot repeat after cooldown');
});
test('hidden, offscreen, moving and competing-dialogue characters do not generate observations',async()=>{
 for(const change of [t=>t.hide(),t=>t.offscreen(),t=>t.people.mana.walking=true,t=>t.speech()]){const t=harness();t.step(1000);t.step(45000);change(t);await t.run();assert.equal(t.calls.length,0);}
});
test('failed and stale replies do not become seen observations or memories, but keep their attempt cooldown',async()=>{
 const failed=harness(async()=>{throw Error('offline');});failed.step(1000);failed.step(45000);await failed.run();assert.equal(failed.props.room.current.townNoticing.seen.length,0);assert.ok(failed.props.room.current.townNoticing.lastAt);
 let release;const late=harness(()=>new Promise(r=>release=r));late.step(1000);late.step(45000);const pending=late.run();late.props.room.current.garden.beds[0].crop='lavender';release('The carrots look ready.');await pending;assert.equal(late.props.room.current.townNoticing.seen.length,0);assert.equal(late.render(),null);
});
