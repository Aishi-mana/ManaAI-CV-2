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
const base=Date.parse('2026-11-29T02:00:00Z'),zone='Asia/Singapore';
const goal=(owner='mana',item='lamp',spot='left')=>({id:'home-'+owner,owner,item,spot,reason:'A warmer corner for quiet evenings.',createdAt:new Date(base-1000).toISOString()});
const load=loader(),home=load('src/core/homeImprovements.ts'),economy=load('src/core/townEconomy.ts');
function wallet(owner='mana',coins=200){const w=economy.validateTownEconomy();w.balances[owner]=coins;return w;}

test('model choices are bounded to unowned items and empty display spots, with persisted attempt and weekly limits',()=>{
 const state={goals:[],checked:{}},g=home.readImprovementChoice('{"item":"lamp","spot":"left","reason":"A warm corner."}',state,'mana',new Date(base));assert.ok(g);assert.equal(home.readImprovementChoice('{"item":"television","spot":"left","reason":"A warm corner."}',state,'mana',new Date(base)),undefined);assert.equal(home.readImprovementChoice('{"item":null,"spot":"left","reason":"Keep it as it is."}',state,'mana',new Date(base)),undefined);
 const installed={...g,purchasedAt:g.createdAt,installedAt:g.createdAt};assert.equal(home.readImprovementChoice('{"item":"planter","spot":"left","reason":"A green corner."}',{goals:[installed],checked:{}},'mana',new Date(base+8*86400000)),undefined);assert.equal(home.improvementChoiceDue({goals:[g],checked:{}},'mana',base+8*86400000),false);assert.equal(home.improvementChoiceDue({goals:[],checked:{mana:new Date(base).toISOString()}},'mana',base+1000),false);
 const saved=home.validateHomeImprovements({goals:[installed,{...installed,id:'duplicate',item:'bookends'}],checked:{mana:new Date(base).toISOString()}},base);assert.equal(saved.goals.length,1);assert.ok(saved.checked.mana);assert.match(home.improvementChoicePrompt('iris',state,'Budget: 60 coins.'),/not a purchase/);
});

test('home savings protect real money after project supplies and cannot be spent on treats or donations',()=>{
 const g=goal(),room={economy:wallet('mana',90),homeImprovements:{goals:[g],checked:{}},personalGoals:[]};assert.equal(economy.homeImprovementSavings(room.economy,[],[g],'mana').saved,90);assert.equal(economy.spendableCoins(room.economy,[],'mana',[g]),0);assert.equal(economy.chargeActor(room,'mana','festival',10,'gift','A donation'),undefined);assert.equal(economy.purchaseHomeImprovement(room,g,new Date(base).toISOString()),undefined);
 room.economy=economy.postCoins(room.economy,{id:'observed-wage',from:'earnings',to:'mana',amount:12,note:'Observed work',at:new Date(base).toISOString()});assert.equal(economy.homeImprovementSavings(room.economy,[],[g],'mana').saved,96);assert.equal(economy.spendableCoins(room.economy,[],'mana',[g]),6);const bought=economy.purchaseHomeImprovement(room,g,new Date(base).toISOString());assert.equal(bought.economy.balances.mana,6);assert.equal(bought.economy.balances.furniture,96);assert.equal(bought.goal.installedAt,undefined);
 const twice=economy.purchaseHomeImprovement({...room,economy:bought.economy},bought.goal,new Date(base+1000).toISOString());assert.equal(twice.economy,bought.economy);assert.equal(twice.goal.purchasedAt,bought.goal.purchasedAt);assert.equal(bought.economy.receipts.filter(r=>r.id===home.homePurchaseKey(g)).length,1);
});

test('saving prioritizes an existing project and paying for supplies does not spend the home reserve',()=>{
 const projects=load('src/core/townPersonalGoals.ts'),choice=projects.townGoalChoices.mana[0];
 const p=projects.startTownProject([], 'mana',choice.id,new Date(base));assert.ok(p);const g=goal(),w=wallet('mana',100),supplies=economy.projectSupplyPrice(p),saving=economy.homeImprovementSavings(w,[p],[g],'mana');assert.equal(saving.saved,Math.min(96,100-supplies));
 assert.equal(economy.purchaseHomeImprovement({economy:w,personalGoals:[p]},g,new Date(base).toISOString())===undefined,100-supplies<96);
});

function runtime(owner='mana',coins=200,owned=false){
 let now=owner==='neri'?base+2*86400000:owner==='pax'?base+3*86400000:owner==='bram'?base+6*3600000:owner==='gem'?base+3600000:base,perf=0,journey;const completed=[],timers=[],tasks=[],effects=[],room={current:{homeImprovements:{goals:[goal(owner)],checked:{}},economy:wallet(owner,coins)}};
 for(let attempt=0;attempt<7*48&&!home.improvementWindow(owner,new Date(now),zone,[]);attempt++)now+=30*60000;
 if(owned){room.current.homeImprovements.goals[0].purchasedAt=new Date(base-500).toISOString();room.current.economy.processed.push(home.homePurchaseKey(goal(owner)));}
 const origin={area:home.improvementHome(owner),point:{x:40,y:73},walking:false},opts={enabled:true,ready:true,busy:false,sheltering:false,events:[],objects:[],done:g=>completed.push(g),presence:()=>({[owner]:origin}),free:id=>id===owner,decide:async()=>'{"item":"lamp","spot":"left","reason":"A warm corner."}'};
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 let index=0;const react={useRef:v=>({current:v}),useState:v=>{const i=index++;return [typeof v==='function'?v():v,value=>{if(i===0)journey=value;}];},useEffect:fn=>effects.push(fn)};
 const local=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_i,_l,fn)=>tasks.push(fn)},'../core/companionRoom':{saveRoom(){}}},{Date:ClockDate,document:{visibilityState:'visible'},performance:{now:()=>perf},window:{setInterval:fn=>{timers.push(fn);return timers.length;},clearInterval(){}}});
 local('src/components/useHomeImprovements.ts').useHomeImprovements(room,zone,{current:undefined},()=>opts);effects.forEach(fn=>fn());
 return {room,opts,origin,local,completed,get journey(){return journey;},tick:(dt=150)=>{now+=dt;perf+=dt;timers[0]();},run:()=>tasks[0](new AbortController().signal),get now(){return now;}};
}

test('adult residents walk through real exits to buy and return before an improvement appears at home',()=>{
 const ids=load('src/core/townCharacters.ts').townCharacterIds,passages=load('src/core/manaversePassage.ts');
 for(const owner of ids.filter(id=>id!=='mira')){const h=runtime(owner),transfers=[];h.tick();assert.ok(h.journey,owner+' can start in free time');let previous=h.journey.actor.area,paid=false;
  for(let i=0;i<6000&&h.journey;i++){h.tick();const j=h.journey;if(!j)break;if(j.actor.area!==previous){const door=passages.manaversePassage(previous,j.actor.area);assert.ok(door,owner+' uses a real door');assert.ok(Math.hypot(j.actor.point.x-door.entry.x,j.actor.point.y-door.entry.y)<.01);transfers.push([previous,j.actor.area]);previous=j.actor.area;}
   const g=h.room.current.homeImprovements.goals[0];if(g.purchasedAt){paid=true;assert.ok(h.room.current.economy.processed.includes(home.homePurchaseKey(g)));}if(g.installedAt)assert.equal(j.actor.area,home.improvementHome(owner));
  }
  const g=h.room.current.homeImprovements.goals[0];assert.ok(paid,owner+' paid at the workshop');assert.ok(g.installedAt,owner+' placed the item');assert.equal(h.journey,undefined,owner+' hands back to the paused home actor');assert.equal(h.completed.length,1);h.tick();assert.equal(h.completed.length,1);assert.equal(h.room.current.economy.balances[owner],104);assert.ok(transfers.some(([,to])=>to==='workshop'));assert.ok(transfers.some(([,to])=>to===h.origin.area));
 }
});

test('insufficient funds, sleep, shelter, and hidden time cannot manufacture a purchase or installation',()=>{
 const poor=runtime('orion',60);for(let i=0;i<30;i++)poor.tick();assert.equal(poor.journey,undefined);assert.equal(poor.room.current.economy.receipts.length,0);
 const rain=runtime('orion');rain.opts.sheltering=true;rain.tick();assert.equal(rain.journey,undefined);
 const hidden=runtime('orion');hidden.opts.enabled=false;hidden.tick(3600000);assert.equal(hidden.journey,undefined);assert.equal(hidden.room.current.homeImprovements.goals[0].installedAt,undefined);
 assert.equal(home.improvementWindow('orion',new Date('2026-11-29T19:00:00Z'),zone,[]),false);
});

test('a purchased item survives reopening as inventory and is placed only after visible time at home, without another charge',()=>{
 const h=runtime('iris',104,true);h.tick();assert.equal(h.journey.phase,'returning');assert.equal(h.room.current.homeImprovements.goals[0].installedAt,undefined);for(let i=0;i<120;i++)h.tick();assert.ok(h.room.current.homeImprovements.goals[0].installedAt);assert.equal(h.room.current.economy.balances.iris,104);assert.equal(h.room.current.economy.receipts.length,0);
 const room=loader()('src/core/companionRoom.ts').validateRoom(JSON.parse(JSON.stringify(h.room.current)));assert.ok(room.homeImprovements.goals[0].installedAt);assert.ok(room.economy.processed.includes(home.homePurchaseKey(goal('iris'))));
});

test('a commitment interrupts before payment and walks back instead of leaving an installed free object',()=>{
 const h=runtime('nova');h.tick();for(let i=0;i<25;i++)h.tick();h.opts.busy=true;for(let i=0;i<5000&&h.journey;i++)h.tick();assert.equal(h.journey,undefined);assert.equal(h.room.current.economy.receipts.length,0);assert.equal(h.room.current.homeImprovements.goals[0].installedAt,undefined);
});

test('late AI choices after leaving home or starting another activity are discarded and attempts persist',async()=>{
 const h=runtime('edda');h.room.current.homeImprovements.goals=[];h.opts.decide=async()=>{h.opts.busy=true;return '{"item":"lamp","spot":"left","reason":"A warm desk."}';};await h.run();assert.equal(h.room.current.homeImprovements.goals.length,0);assert.ok(h.room.current.homeImprovements.checked.edda);
});

test('a suspended tick cannot finish a nearly completed purchase or placement; paid inventory remains reusable',()=>{
 const pending=runtime('iris');pending.tick();for(let i=0;i<5000&&pending.journey?.phase!=='buying';i++)pending.tick();assert.equal(pending.journey.phase,'buying');pending.journey.elapsed=4900;pending.tick(60000);assert.equal(pending.room.current.economy.receipts.length,0);assert.equal(pending.room.current.homeImprovements.goals[0].purchasedAt,undefined);assert.equal(pending.completed.length,0);
 const paid=runtime('iris',104,true);paid.tick();paid.tick();assert.equal(paid.journey.phase,'placing');paid.journey.elapsed=14900;paid.tick(60000);assert.equal(paid.room.current.homeImprovements.goals[0].installedAt,undefined);assert.equal(paid.completed.length,0);assert.equal(paid.room.current.economy.balances.iris,104);assert.ok(paid.room.current.homeImprovements.goals[0].purchasedAt);
 for(let i=0;i<125;i++)paid.tick();assert.ok(paid.room.current.homeImprovements.goals[0].installedAt);assert.equal(paid.completed.length,1);assert.equal(paid.room.current.economy.balances.iris,104);assert.equal(paid.room.current.economy.receipts.length,0);
});
