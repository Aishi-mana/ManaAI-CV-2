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






const load=loader(),ownership=load('src/core/townActivityOwnership.ts'),windows=load('src/core/teachingAvailability.ts');
const keys=Array.from(ownership.townActivityKinds),empty=()=>Object.fromEntries(keys.map(k=>[k,undefined]));
test('every resident activity blocks all other activities and never blocks its own continuation',()=>{
 for(const owner of keys){const sessions={...empty(),[owner]:{id:owner}};assert.equal(ownership.townActivityBusy(sessions),true);for(const requester of keys)assert.equal(ownership.townActivityBusy(sessions,requester),requester!==owner,`${owner} vs ${requester}`);}
 assert.equal(ownership.townActivityBusy(empty()),false);
});
test('the real root hooks use the shared blocker including lessons versus pavilion care',()=>{
 const source=ts.createSourceFile('CompanionRoom.tsx',fs.readFileSync('src/components/CompanionRoom.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),hooks=new Map();
 function visit(n){if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.initializer&&ts.isCallExpression(n.initializer))hooks.set(n.name.text,n.initializer);ts.forEachChild(n,visit);}visit(source);
 const names={afternoons:'afternoon',teaching:'teaching',townProject:'project',quietCompany:'quiet',homeVisits:'visits',improvements:'improvements',furnitureUse:'furniture'};
 for(const [name,kind]of Object.entries(names)){
  const callback=hooks.get(name).arguments[3];assert.ok(ts.isArrowFunction(callback));const body=callback.body.expression??callback.body;const prop=body.properties.find(p=>p.name?.getText(source)==='busy');let first=prop.initializer;while(ts.isBinaryExpression(first)&&first.operatorToken.kind===ts.SyntaxKind.BarBarToken)first=first.left;
  const code=first.getText(source);for(const owner of keys){const sessions={...empty(),[owner]:{}};assert.equal(vm.runInNewContext(code,{residentActivitiesBusy:except=>ownership.townActivityBusy(sessions,except)}),owner!==kind,`${name} must honor ${owner}`);}
 }
});
test('actor ownership has one consistent winner and releases filtered home-visit actors',()=>{
 const teaching={id:'mana',area:'library',point:{x:60,y:70}},old={id:'mana',area:'park'},guest={id:'iris',area:'luna-home'},office={id:'lyra',area:'office'};
 const groups=[{actors:{mana:teaching}},{actors:{mana:old}},{actors:{lyra:office}},{actors:{iris:guest},owns:()=>false}];const result=ownership.collectManagedTownActors(groups);
 assert.equal(result.mana,teaching);assert.equal(result.lyra,office);assert.equal(result.iris,undefined);assert.equal(Object.keys(result).length,2);assert.equal(ownership.collectManagedTownActors(groups.slice(1)).mana,old);
});
test('workshop teaching honors real job boundaries even when paused artwork still looks on duty',()=>{
 const zone='Asia/Singapore',at=time=>Date.parse(`2026-11-30T${time}Z`),adult={teacher:'tessa',learner:'luna',area:'workshop'},colleague={...adult,learner:'orion'};
 assert.equal(windows.teachingWindowAvailable(adult,zone,[],at('09:50:00'),true,false),true);
 assert.equal(windows.teachingWindowAvailable(adult,zone,[],at('09:58:30'),true,false),false,'two-minute window crosses closing');
 assert.equal(windows.teachingWindowAvailable(adult,zone,[],at('10:05:00'),true,false),false,'frozen workshop pose after closing');
 assert.equal(windows.teachingWindowAvailable(colleague,zone,[],at('08:50:00'),true,true),true);
 assert.equal(windows.teachingWindowAvailable(colleague,zone,[],at('08:59:00'),true,true),false,'Orion leaves work at 17:00');
 assert.equal(windows.teachingWindowAvailable({...colleague,learner:'iris'},zone,[],at('06:30:00'),true,true),false,'only an actual workshop colleague can use the duty exception');
 assert.equal(windows.teachingWindowAvailable(adult,zone,[{id:'reserved',title:'Town meeting',date:'2026-11-30',start:'17:00',end:'18:00'}],at('09:30:00'),true,false),false);
});

test('the real scene renderers and town map use the same winning actor during overlapping updates',()=>{
 const source=ts.createSourceFile('CompanionRoom.tsx',fs.readFileSync('src/components/CompanionRoom.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const callbacks=[];let mapLoop;
 function visit(n){if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='map'&&n.arguments[0]&&ts.isArrowFunction(n.arguments[0])&&n.arguments[0].getText(source).includes('<HomeImprovementActor'))callbacks.push(n.arguments[0]);if(ts.isForOfStatement(n)&&n.expression.getText(source)==='Object.values(managedActors)'&&n.statement.getText(source).includes('mapCharacters'))mapLoop=n;ts.forEachChild(n,visit);}visit(source);
 assert.equal(callbacks.length,4);const winner={id:'mana',area:'library',status:'Learning to read.'},loser={id:'mana',area:'park',status:'An old pavilion state.'};
 for(const callback of callbacks){const code=ts.transpileModule('module.exports='+callback.getText(source),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;const module={exports:{}};vm.runInNewContext(code,{module,exports:module.exports,managedActor:()=>winner,require:()=>({jsx:()=>{throw Error('losing actor must not render');}})});assert.equal(module.exports(loser),false);}
 assert.ok(mapLoop);const mapCharacters={},code=ts.transpileModule(mapLoop.getText(source),{compilerOptions:{target:ts.ScriptTarget.ES2021}}).outputText;
 vm.runInNewContext(code,{managedActors:{mana:winner},mapCharacters,homeVisits:{journey:{actors:{mana:loser},origins:{mana:{area:'living'}},phase:'returning'},managed:()=>true,visits:[]},improvements:{},furnitureUse:{}});
 assert.equal(mapCharacters.mana.location,'library');assert.equal(mapCharacters.mana.activity,winner.status);assert.equal(mapCharacters.mana.next,undefined);
});
