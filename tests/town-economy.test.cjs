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
const e=loader()('src/core/townEconomy.ts'),at='2026-11-30T02:00:00Z';
const receipt=(id,from='mana',to='cafe-till',amount=4)=>({id,from,to,amount,note:'Test transaction',at});
const goal={id:'goal-1',owner:'mana',choice:'wind-up-collection',reason:'Make something',createdAt:at,evidence:[]};
test('migration keeps Mana coins and creates separate balances',()=>{
 const state=e.validateTownEconomy(undefined,257);assert.equal(state.balances.mana,257);assert.equal(state.balances.aishi,100);assert.equal(state.balances.iris,60);assert.equal(state.balances.festival,120);
 const saved=e.validateTownEconomy(JSON.parse(JSON.stringify(state)),999);assert.equal(saved.balances.mana,257);
});
test('transfers conserve money and cannot overdraw or accept invalid amounts',()=>{
 const state=e.validateTownEconomy(undefined,4),paid=e.postCoins(state,receipt('meal'));assert.equal(paid.balances.mana,0);assert.equal(paid.balances['cafe-till'],84);assert.equal(state.balances.mana,4);
 for(const amount of [0,-1,1.5,NaN,Infinity,5])assert.equal(e.postCoins(state,receipt('bad','mana','supplies',amount)),undefined);
 assert.equal(e.postCoins(state,receipt('self','mana','mana',1)),undefined);
});
test('idempotency survives reload and receipt history pruning',()=>{
 let state=e.postCoins(e.validateTownEconomy(undefined),receipt('original'));
 for(let n=0;n<210;n++)state=e.postCoins(state,receipt('earn-'+n,'earnings','iris',1));
 assert.equal(state.receipts.length,200);state=e.validateTownEconomy(JSON.parse(JSON.stringify(state)));assert.equal(e.postCoins(state,receipt('original')),state);assert.equal(state.balances.mana,96);
});
test('project savings protect supplies from treats, gifts and furniture',()=>{
 const economy=e.validateTownEconomy(undefined,14),room={economy,personalGoals:[goal]};assert.equal(e.projectSavings(economy,[goal],'mana').saved,12);assert.equal(e.spendableCoins(economy,[goal],'mana'),2);
 assert.equal(e.chargeActor(room,'mana','cafe-till',4,'meal','Meal',at),undefined);
 assert.equal(e.chargeActor(room,'mana','furniture',40,'furniture','Chair',at),undefined);
 const gift=e.chargeActor(room,'mana','supplies',2,'gift','Wrapping',at);assert.equal(gift.balances.mana,12);
 const paid=e.postCoins(gift,receipt(e.projectSupplyKey(goal),'mana','supplies',12));assert.equal(paid.balances.mana,0);assert.equal(e.projectSavings(paid,[goal],'mana'),undefined);
 assert.equal(e.projectSavings(economy,[{...goal,evidence:['legacy']}],'mana'),undefined);
});
test('insufficient project funds stay reserved until earnings fill the goal',()=>{
 let state=e.validateTownEconomy(undefined,3);assert.equal(e.projectSavings(state,[goal],'mana').saved,3);state=e.postCoins(state,receipt('wage','earnings','mana',12));assert.equal(e.projectSavings(state,[goal],'mana').saved,12);assert.equal(e.spendableCoins(state,[goal],'mana'),3);
 assert.equal(e.projectSavings(state,[{...goal,completedAt:at}],'mana'),undefined);
});

test('treats and home purchases cannot spend the next project kit after a paid session or completed project',()=>{
 const lunar={id:'luna-sketch',owner:'luna',choice:'sketch-collection',reason:'Sketching.',createdAt:at,evidence:['one'],sessions:[{eventId:'one',at,action:'home-sketch'}]};
 let wallet=e.validateTownEconomy(undefined);wallet={...wallet,balances:{...wallet.balances,luna:10}};
 assert.equal(e.projectSavings(wallet,[lunar],'luna'),undefined);assert.equal(e.projectSupplyReserve(wallet,[lunar],'luna'),6);assert.equal(e.spendableCoins(wallet,[lunar],'luna'),4);
 const room={economy:wallet,personalGoals:[lunar]},paid=e.chargeActor(room,'luna','cafe-till',4,'last-treat','Treat',at);assert.equal(paid.balances.luna,6);
 assert.equal(e.chargeActor({...room,economy:paid},'luna','cafe-till',4,'too-much','Treat',at),undefined);
 const lamp={id:'luna-lamp',owner:'luna',item:'lamp',spot:'left',createdAt:at,reason:'A warm lamp.'};
 const tight={...wallet,balances:{...wallet.balances,luna:100}};assert.equal(e.purchaseHomeImprovement({...room,economy:tight},lamp,at),undefined);
 const enough={...wallet,balances:{...wallet.balances,luna:102}},purchase=e.purchaseHomeImprovement({...room,economy:enough},lamp,at);assert.equal(purchase.economy.balances.luna,6);
 const supplies=e.postCoins(purchase.economy,{id:'next-project-kit',from:'luna',to:'supplies',amount:6,note:'Actual next project supplies',at});assert.equal(supplies.balances.luna,0,'the reserve is spendable on supplies, not an unspendable floor');
 assert.equal(e.projectSupplyReserve(wallet,[{...lunar,completedAt:at}],'luna'),6);assert.equal(e.projectSupplyReserve(wallet,[],'luna'),0,'no invented project before a character chooses one');
});
test('festival supply charges are separate and repeat-safe',()=>{
 const state=e.validateTownEconomy(undefined),r=receipt('festival:one:frames','festival','supplies',12),paid=e.postCoins(state,r);assert.equal(paid.balances.festival,108);assert.equal(paid.balances.mana,100);assert.equal(e.postCoins(paid,r),paid);
 assert.equal(e.postCoins({...state,balances:{...state.balances,festival:2}},r),undefined);
});
test('payroll pays only observed continuous work and is capped across reloads',()=>{
 let wallet=e.validateTownEconomy(undefined),progress={day:'2026-11-30',elapsed:{}};
 function tick(dt=1000,working=['atlas']){const r=e.observeTownWork(wallet,progress,'2026-11-30',dt,working,at);wallet=r.wallet;progress=r.progress;}
 for(let n=0;n<299;n++)tick();assert.equal(wallet.balances.atlas,60);tick();assert.equal(wallet.balances.atlas,72);
 for(let n=0;n<299;n++)tick();tick(1000,[]);tick();assert.equal(wallet.balances.atlas,72);
 tick(3600000);assert.equal(progress.elapsed.atlas,0);assert.equal(wallet.balances.atlas,72);
 for(let n=0;n<1500;n++)tick();assert.equal(wallet.balances.atlas,108);
 wallet=e.validateTownEconomy(JSON.parse(JSON.stringify(wallet)));progress={day:'',elapsed:{}};for(let n=0;n<300;n++)tick();assert.equal(wallet.balances.atlas,108);
 const next=e.observeTownWork(wallet,{day:'2026-11-30',elapsed:{atlas:299000}},'2026-12-01',1000,['atlas'],at);assert.equal(next.wallet.balances.atlas,108);assert.equal(next.progress.elapsed.atlas,1000);
});
test('syncing legacy shop coins preserves purchased furniture',()=>{
 const shop={coins:90,pieces:[{id:'chair',owned:true}]},room={shop},wallet=e.postCoins(e.roomEconomy(room),receipt('meal'));
 const patch=e.economyPatch(room,wallet);assert.equal(patch.shop.coins,86);assert.equal(patch.shop.pieces,shop.pieces);
});
test('project progress buys one supply kit, waits for funds, and awards only new completions',()=>{
 const react={useRef:current=>({current}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}]};
 const local=loader({react,'./useSceneTask':{useSceneTask(){}},'../core/companionRoom':{saveRoom(){},roomSleepNight:()=>false}}),g=local('src/core/townPersonalGoals.ts'),hook=local('src/components/useTownPersonalGoals.ts');
 const chosen=g.readTownGoal('{"choice":"shared-workbench","reason":"Make a little star."}','mana',new Date(Date.now()-60000)),room={current:{personalGoals:[chosen],economy:e.validateTownEconomy(undefined,11)}};
 const api=hook.useTownPersonalGoals(room,true,true,{current:undefined},async()=>undefined);
 assert.equal(api.record('first','aishi-tinker','Finished.',['mana','aishi']).length,0);assert.equal(room.current.personalGoals[0].evidence.length,0);assert.equal(room.current.economy.balances.mana,11);
 room.current.economy.balances.mana=12;assert.equal(api.record('second','aishi-tinker','Finished.',['mana','aishi']).length,1);assert.equal(room.current.economy.balances.mana,20);assert.equal(room.current.economy.balances.supplies,12);assert.equal(room.current.economy.receipts.length,2);
 api.record('second','aishi-tinker','Finished.',['mana','aishi']);api.record('third','aishi-tinker','Finished.',['mana','aishi']);assert.equal(room.current.economy.receipts.length,2);
});


