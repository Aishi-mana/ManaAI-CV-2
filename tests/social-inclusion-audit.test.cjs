const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),{runtime}=require('../scripts/manaverse-setback-audit.cjs'),{runAudit}=require('../scripts/manaverse-inclusion-audit.cjs');
const load=loader(),social=load('src/core/socialOpportunities.ts'),cast=Array.from(load('src/core/townCharacters.ts').townCharacterIds),now=Date.parse('2026-11-29T02:15:00Z');

test('month of uneven history, busy schedules and declines consults every eligible resident without fabricating friendship or bypassing choices',async()=>{
 const report=await runAudit();assert.ok(Object.values(report.comparison.consulted).some(n=>n===0));
 for(const id of cast)assert.ok(report.rotation.consulted[id]>0,id+' gets an own-model choice or reply');
 for(const s of [report.comparison,report.rotation]){assert.equal(s.saves,60);assert.equal(s.boundaryViolations,0);assert.equal(s.unavailableCalls,0);assert.equal(s.unsafeChildPlans,0);assert.equal(s.newCompletions,0);assert.equal(s.reloadRetries,0);assert.equal(s.memoriesUnchanged,true);assert.equal(s.walletUnchanged,true);assert.ok(s.traces.flatMap(t=>t.replies).filter(r=>r.decision==='decline').length>3);}
});

test('resident-first consideration avoids degree starvation, deduplicates pairs and never admits an unsupervised child pair',()=>{
 const pairs=cast.flatMap((first,i)=>cast.slice(i+1).map(second=>({first,second})));let history={};const visits=Object.fromEntries(cast.map(id=>[id,0]));
 for(let n=0;n<22;n++){const pair=social.chooseSocialOpportunity([],pairs.concat(pairs),history,.83,now+n*60000);assert.ok(pair);if([pair.first,pair.second].includes('mira'))assert.ok([pair.first,pair.second].includes('luna'));visits[pair.first]++;visits[pair.second]++;history=social.recordSocialOpportunity(history,pair,now+n*60000);}
 assert.ok(cast.every(id=>visits[id]>0));assert.equal(social.chooseSocialOpportunity([],[{first:'mira',second:'atlas'}],{},.2,now),undefined);assert.equal(social.chooseSocialOpportunity([],[],history,.2,now),undefined);
 const one=[{first:'mana',second:'orion'}];assert.equal(social.chooseSocialOpportunity([],one.concat({first:'orion',second:'mana'}),{},.9,now).first,'mana');
});

test('familiarity still influences partner choice within a fair opportunity, while consideration survives save/reopen separately from memories',()=>{
 const r=load('src/core/residentRelationships.ts');let memories=[];for(let n=0;n<10;n++)memories=r.rememberSharedActivity(memories,'earlier-'+n,'Sketching','An earlier recorded session.',['orion','atlas'],new Date(now-(n+3)*86400000));
 const history={mana:new Date(now).toISOString(),atlas:new Date(now).toISOString()},pairs=[{first:'orion',second:'mana'},{first:'orion',second:'atlas'}];let familiar=0;
 for(let n=0;n<1000;n++)if(social.chooseSocialOpportunity(memories,pairs,history,(n+.5)/1000,now).second==='atlas')familiar++;assert.ok(familiar>500&&familiar<700);
 const env=runtime(),api=env.load('src/core/companionRoom.ts'),room=api.validateRoom({sharedMemories:memories,socialOpportunities:social.recordSocialOpportunity({},pairs[0],env.now)});api.saveRoom(room);const reopened=api.loadRoom();assert.equal(reopened.socialOpportunities.orion,room.socialOpportunities.orion);assert.equal(JSON.stringify(reopened.sharedMemories),JSON.stringify(room.sharedMemories));
 assert.equal(Object.keys(social.validateSocialOpportunities({unknown:'2026-01-01',mana:'bad',orion:new Date(now+1).toISOString()},now)).length,0);
});

test('an infeasible child pair cannot consume the opportunity of a feasible adult pair',async()=>{
 const env=runtime();env.advance(-10*3600000);const api=env.load('src/core/companionRoom.ts'),room={current:api.validateRoom({})},calls=[],g=env.load('src/core/characterGatherings.ts'),slot=g.gatheringSlots('mana','orion','Asia/Singapore',[],new env.Clock())[0];
 const opts={room,enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',events:[],lease:{current:undefined},groupCafe:false,extraPairs:[{first:'mira',second:'orion'},{first:'mana',second:'orion'}],socialAllowed:()=>true,free:id=>['mana','orion','mira'].includes(id),decide:async(id,prompt)=>{calls.push(id);return JSON.stringify(prompt.includes('Return ONLY JSON {"decision"')?{decision:'decline',text:'Not today, thank you.'}:{id:slot.id,text:'Would you like a brief catch-up?'});},start:()=>false,running:()=>false,cancel(){}};
 env.load('src/components/useCharacterGatherings.ts').useCharacterGatherings(opts);env.mount();await env.tasks[0](new AbortController().signal);assert.equal(calls.length,2);assert.deepEqual(calls.slice().sort(),['mana','orion']);assert.equal(room.current.socialOpportunities.mira,undefined);assert.equal(room.current.characterGatherings[0].status,'cancelled');
});
