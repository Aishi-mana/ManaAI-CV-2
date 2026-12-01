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

const load=loader(),fair=load('src/core/townDecisionFairness.ts'),cast=load('src/core/townCharacters.ts').townCharacterIds,at=Date.parse('2026-12-01T10:00:00Z');
test('decision fairness persists across room reloads, respects cooldowns and excludes unavailable residents',()=>{
 let state={},clock=at;const chosen=[];
 const api=loader({}, {Date:class extends Date{static now(){return clock;}}})('src/core/companionRoom.ts');
 for(let i=0;i<cast.length;i++){
  const now=at+i*35*60000,id=fair.nextTownDecisionOwner(state,'freeTime',cast,now);chosen.push(id);state=fair.recordTownDecisionAttempt(state,'freeTime',id,now);
  clock=now;state=api.validateRoom(JSON.parse(JSON.stringify({townDecisionAttempts:state}))).townDecisionAttempts;
 }
 assert.equal(new Set(chosen).size,cast.length);
 const last=chosen.at(-1);assert.equal(fair.nextTownDecisionOwner(state,'freeTime',[last],at+(cast.length-1)*35*60000+60000),undefined);
 assert.equal(fair.nextTownDecisionOwner(state,'freeTime',[],at+DAY),undefined);
 assert.equal(fair.nextTownDecisionOwner(state,'goals',['mira'],at+DAY),'mira','decision kinds have independent turns');
});
const DAY=86400000;
test('malformed and future decision marks cannot suppress a resident indefinitely',()=>{
 const state=fair.validateTownDecisionAttempts({freeTime:{mana:'bad',mira:new Date(at+DAY).toISOString(),unknown:new Date(at).toISOString()},goals:{luna:new Date(at-60000).toISOString()}},at);
 assert.equal(state.freeTime,undefined);assert.ok(state.goals.luna);assert.equal(fair.nextTownDecisionOwner(state,'freeTime',['mira'],at),'mira');
});

test('a simulated month covers every resident under scarce AI opportunities and bounds progression',async()=>{
 const audit=require('../scripts/manaverse-balance-audit.cjs'),report=await audit.runBalanceAudit();
 const before=report.queues.beforeScarce,after=report.queues.afterScarce;
 assert.equal(before.freeTime.mana,120);assert.equal(Object.values(before.freeTime).filter(n=>n>0).length,1);
 assert.equal(Object.values(before.goalOffers).filter(n=>n>0).length,1);
 for(const id of cast){assert.ok(after.freeTime[id]>0,id+' free-time coverage');assert.ok(after.goalOffers[id]>0,id+' goal coverage');assert.ok(report.queues.afterNormal.freeTime[id]>0,id+' normal coverage');}
 assert.equal(report.progression.totalCoins.conserved,true);assert.equal(report.progression.retainedReceipts,200);assert.ok(report.progression.retainedPaymentProofs>200);
 for(const [id,r]of Object.entries(report.progression.residents)){assert.ok(r.endingCoins>=0,id+' wallet');assert.ok(r.wages<=30*48,id+' wage cap');assert.ok(r.projectSessions<=24,id+' daily project cap and rest days');assert.equal(r.restDays,6);assert.ok(r.projects>0,id+' project progression');if(id!=='mira')assert.ok(r.homePurchasedDay!==null,id+' funded improvement');}
 assert.ok(report.progression.residents.luna.projects>=6,'an unemployed resident must not stall after buying the improvement');assert.ok(report.progression.residents.luna.endingCoins>=6,'next sketch supplies remain affordable');
 assert.equal(report.progression.residents.mira.wages,0);assert.equal(report.progression.residents.luna.wages,0);assert.equal(report.progression.residents.mira.homePurchasedDay,null);
 for(const result of report.social){assert.ok(result.distinctPairs>=10);assert.ok(result.largestPairShare<.4);assert.ok(result.longestConsecutivePair<=3);assert.ok(Object.values(result.activities).every(n=>n>0));}
 assert.equal(report.festival.completed,true);assert.equal(report.festival.attendees,cast.length);assert.equal(report.festival.supplyCost,30);assert.ok(report.festival.followupOptions>0);assert.equal(report.festival.optionsAfterOneReservedPlan,0);assert.equal(report.festival.repeatedPairRecallAllowed,false);assert.equal(report.festival.optionsAfterRecallWindow,0);
});
