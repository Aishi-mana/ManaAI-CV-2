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



const load=loader(),g=load('src/core/communityGarden.ts'),h=load('src/core/gardenHarvest.ts');
const at='2026-07-10T12:00:00Z',later='2026-07-10T12:01:00Z';
function harvest(crop='carrot',owner='aishi'){
 const s=g.validateCommunityGarden();s.beds[0]={id:'west',crop,plantedAt:'2026-07-01T12:00:00Z',plantedBy:'luna',growth:4};return g.completeGardenTask(s,{bed:'west',action:'harvest'},owner,at,'2026-07-10').state;
}
const together=(owner='aishi',to='bram',area='cafe')=>({[owner]:{area,point:{x:50,y:80},walking:false},[to]:{area,point:{x:53,y:80},walking:false}});
test('only a real mature harvest creates a basket, with separate grower and collector',()=>{
 const s=harvest();assert.equal(s.stock.length,1);assert.equal(s.stock[0].grower,'luna');assert.equal(s.stock[0].owner,'aishi');assert.equal(s.stock[0].crop,'carrot');assert.equal(s.harvests,1);
 const old=g.validateCommunityGarden({harvests:20});assert.equal(old.stock.length,0,'old counters cannot create imagined crops');
 const next=g.advanceCommunityGarden(s,'2026-08-01');assert.equal(next.stock.length,1);assert.equal(next.stock[0].id,s.stock[0].id);
});
test('food delivery consumes exactly once only at Bram’s café with actual stationary participants',()=>{
 const s=harvest(),id=s.stock[0].id,people=together();const done=h.deliverHarvest(s,id,'bram',people,later);assert.ok(done);assert.equal(done.state.stock.length,0);assert.equal(done.state.deliveries.length,1);assert.equal(done.delivery.grower,'luna');assert.equal(h.deliverHarvest(done.state,id,'bram',people,later),undefined);
 for(const change of [p=>p.bram.area='park',p=>p.aishi.walking=true,p=>p.bram.walking=true,p=>p.bram.point={x:90,y:35},p=>p.bram.blocked=true,p=>delete p.bram]){const p=together();change(p);assert.equal(h.deliverHarvest(s,id,'bram',p,later),undefined);assert.equal(s.stock.length,1);}
 assert.equal(h.deliverHarvest(s,id,'luna',together('aishi','luna'),later),undefined);
});
test('lavender is given at the recipient’s actual home, never to self or from future stock',()=>{
 const s=harvest('lavender'),id=s.stock[0].id;assert.ok(h.deliverHarvest(s,id,'luna',together('aishi','luna','luna-home'),later));
 assert.equal(h.deliverHarvest(s,id,'luna',together('aishi','luna','park'),later),undefined);
 assert.equal(h.deliverHarvest(s,id,'luna',together('aishi','luna','luna-home'),'2026-01-01T12:00:00Z'),undefined);
});
test('save validation preserves real receipts and rejects corrupt or duplicate stock',()=>{
 const s=harvest(),b=s.stock[0],done=h.deliverHarvest(s,b.id,'bram',together(),later).state;
 const restored=g.validateCommunityGarden(JSON.parse(JSON.stringify({...done,stock:[b]})));assert.equal(restored.stock.length,0);assert.equal(restored.deliveries.length,1);
 const bad=g.validateCommunityGarden({stock:[{...b,crop:'gold'},{...b,owner:'fake'}],deliveries:[{...done.deliveries[0],area:'park'}]});assert.equal(bad.stock.length,0);assert.equal(bad.deliveries.length,0);
 const room=load('src/core/companionRoom.ts').validateRoom({garden:done});assert.equal(room.garden.deliveries[0].id,b.id);
});
test('a full basket shelf never loses a mature crop',()=>{
 const s=harvest();s.beds[0]={id:'west',crop:'carrot',plantedAt:at,plantedBy:'mana',growth:4};s.stock=Array.from({length:64},(_,i)=>({...s.stock[0],id:'lot-'+i}));assert.equal(g.completeGardenTask(s,{bed:'west',action:'harvest'},'aishi',later,'2026-07-10'),undefined);assert.equal(s.beds[0].crop,'carrot');
});

function harness(owner='aishi',reply=async()=>'{"accept":true,"reply":"Thank you for bringing these!"}'){
 const state=harvest('carrot',owner),people=together(owner),calls=[],done=[],options={room:{current:{garden:state}},enabled:true,ready:true,busy:false,lease:{current:undefined},presence:()=>people,free:()=>true,awake:()=>true,decide:async(id,prompt,signal)=>{calls.push({id,prompt});return reply(id,prompt,signal);},onDone:(...args)=>done.push(args)};
 let auto;const hook=loader({react:{useState:v=>[typeof v==='function'?v():v,()=>{}],useRef:v=>({current:v}),useEffect(){}},'../core/companionRoom':{saveRoom(){}},'./useSceneTask':{useSceneTask:(enabled,ready,ms,lease,run)=>auto=run}},{document:{visibilityState:'visible'},window:{setTimeout,clearTimeout},clearTimeout})('src/components/useHarvestSharing.ts');
 return {api:hook.useHarvestSharing(options),options,people,calls,done,auto:signal=>auto(signal),id:state.stock[0].id};
}
test('Aishi shares only after recipient AI acceptance and records actual participants without crediting absent grower',async()=>{
 const t=harness();assert.equal(await t.api.share(t.id,'bram'),true);assert.equal(t.options.room.current.garden.stock.length,0);assert.equal(t.calls.length,1);assert.equal(t.calls[0].id,'bram');assert.ok(t.calls[0].prompt.includes('Planted by Luna'));assert.equal(JSON.stringify(t.done[0][2]),'["aishi","bram"]');
 assert.equal(await t.api.share(t.id,'bram'),false);assert.equal(t.done.length,1);assert.equal(t.options.lease.current,undefined);
});
test('produce handoffs pay the real grower once and insufficient café funds preserve the basket',async()=>{
 const e=load('src/core/townEconomy.ts'),t=harness();t.options.room.current.economy=e.validateTownEconomy(undefined);
 assert.equal(await t.api.share(t.id,'bram'),true);assert.equal(t.options.room.current.economy.balances.luna,66);assert.equal(t.options.room.current.economy.balances.aishi,100);assert.equal(t.options.room.current.economy.balances['cafe-till'],74);
 assert.equal(await t.api.share(t.id,'bram'),false);assert.equal(t.options.room.current.economy.receipts.length,1);
 const poor=harness();poor.options.room.current.economy=e.validateTownEconomy(undefined);poor.options.room.current.economy.balances['cafe-till']=5;assert.equal(await poor.api.share(poor.id,'bram'),false);assert.equal(poor.options.room.current.garden.stock.length,1);assert.equal(poor.options.room.current.economy.receipts.length,0);
});
test('declined, failed, sleeping and moved-away offers never consume the basket or create memories',async()=>{
 const declined=harness('aishi',async()=>'{"accept":false,"reply":"Not right now."}');assert.equal(await declined.api.share(declined.id,'bram'),false);assert.equal(declined.done.length,0);assert.equal(declined.options.room.current.garden.stock.length,1);
 const failed=harness('aishi',async()=>{throw Error('model offline');});assert.equal(await failed.api.share(failed.id,'bram'),false);assert.equal(failed.options.room.current.garden.stock.length,1);assert.equal(failed.options.lease.current,undefined);
 const moved=harness('aishi',async()=>{moved.people.bram.area='park';return '{"accept":true,"reply":"Thanks!"}';});assert.equal(await moved.api.share(moved.id,'bram'),false);assert.equal(moved.done.length,0);
 const sleeping=harness();sleeping.options.awake=()=>false;assert.equal(await sleeping.api.share(sleeping.id,'bram'),false);assert.equal(sleeping.calls.length,0);
});
test('NPC sharing asks both characters independently, never fabricates sender consent',async()=>{
 const t=harness('orion',async(id)=>id==='orion'?'{"offer":true,"reply":"I brought a basket for the café."}':'{"accept":true,"reply":"Thanks, Orion."}');
 await t.auto(new AbortController().signal);assert.equal(JSON.stringify(t.calls.map(c=>c.id)),'["orion","bram"]');assert.equal(t.done.length,1);assert.equal(JSON.stringify(t.done[0][2]),'["orion","bram"]');
 const decline=harness('orion',async()=>'{"offer":false,"reply":"I will keep it for now."}');await decline.auto(new AbortController().signal);assert.equal(decline.calls.length,1);assert.equal(decline.done.length,0);assert.equal(decline.options.room.current.garden.stock.length,1);
});
test('late consent after pausing and concurrent duplicate attempts cannot finish a handoff',async()=>{
 let resolve;const t=harness('aishi',()=>new Promise(r=>resolve=r));const pending=t.api.share(t.id,'bram');assert.equal(await t.api.share(t.id,'bram'),false);t.options.enabled=false;resolve('{"accept":true,"reply":"Thanks!"}');assert.equal(await pending,false);assert.equal(t.done.length,0);assert.equal(t.options.room.current.garden.stock.length,1);
});

test('basket controls offer only owned stock to physically present matching recipients',()=>{
 const jsx=(type,props)=>({type,props}),view=loader({react:{useLayoutEffect(){},useState:()=>[undefined,()=>{}],useRef:v=>({current:v})},'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n}})('src/components/HarvestBasket.tsx').default;
 const props={root:{current:null},area:'cafe',stock:[...harvest().stock,...harvest('lavender','mana').stock],deliveries:[],people:together(),diving:true,busy:false,pending:false,message:'',onGive(){}};
 const text=node=>node==null?'':Array.isArray(node)?node.map(text).join(' '):typeof node==='object'?text(node.props?.children):String(node);
 const tree=view(props);assert.match(text(tree),/Offer to Bram/);assert.doesNotMatch(text(tree),/Lavender/);
 props.people.bram.area='park';assert.doesNotMatch(text(view(props)),/Offer to Bram/);
});
test('sharing memories show the real delivery map in the sketchbook',()=>{
 const sketch=load('src/core/townSketchbook.ts'),id='shared-2026-07-10-garden-share-cafe-harvest-test';
 const days=sketch.townSketchbookDays([],[{id:id+':bram:aishi',owner:'bram',with:'aishi',at:later,activity:'Sharing the garden harvest',fact:'Aishi handed carrots to Bram at the Coffee Shop.'}],'UTC',Date.parse(later)+1000);
 assert.equal(days[0].moments[0].area,'cafe');assert.equal(JSON.stringify([...days[0].moments[0].people].sort()),'["aishi","bram"]');
});

test('external harvest signals respect slot ownership and cancelled handoffs leave stock and coins unchanged',async()=>{
 const t=harness(),other=new AbortController(),external=new AbortController();t.options.lease.current=other;assert.equal(await t.api.share(t.id,'bram',external.signal),false);assert.equal(t.options.lease.current,other);
 let release;const late=harness('aishi',()=>new Promise(r=>release=r)),c=new AbortController(),pending=late.api.share(late.id,'bram',c.signal);assert.ok(late.options.lease.current);c.abort();assert.equal(await pending,false);assert.equal(late.options.lease.current,undefined);release('{"accept":true,"reply":"Thank you!"}');await new Promise(r=>setImmediate(r));assert.equal(late.options.room.current.garden.stock.length,1);assert.equal(late.done.length,0);
});
