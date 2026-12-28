const{test}=require('node:test'),assert=require('node:assert/strict');
const{loader}=require('../scripts/manaverse-balance-audit.cjs');const load=loader(),api=load('src/core/beachActivities.ts'),roomApi=load('src/core/companionRoom.ts');
const now=new Date('2026-12-06T04:00:00Z'),zone='Asia/Singapore',empty=()=>api.validateBeachJournal(null);
const presence=kind=>({active:true,area:'beach',point:api.beachActivities[kind].point,walking:false,visible:true,sheltering:false});
function completed(kind){const p=presence(kind);let s=api.startBeachActivity(empty(),kind,p,zone,now);for(let t=0;t<api.beachActivities[kind].duration;t+=200)s=api.advanceBeachActivity(s,p,200,zone,now);return {session:s,p,journal:api.finishBeachActivity(empty(),s,p,zone,now)};}
test('each beach result requires its whole stationary activity, is saved once, and survives reload',()=>{
 for(const kind of Object.keys(api.beachActivities)){const {session,p,journal}=completed(kind);assert.equal(journal.records.length,1);assert.equal(journal.records[0].kind,kind);assert.equal(journal.records[0].elapsed,api.beachActivities[kind].duration);
  const room=roomApi.validateRoom({beachJournal:journal});assert.equal(roomApi.validateRoom(JSON.parse(JSON.stringify(room))).beachJournal.records.length,1);
  assert.equal(api.startBeachActivity(journal,kind,p,zone,now),undefined);assert.equal(api.finishBeachActivity(journal,session,p,zone,now),journal);
  assert.ok(api.startBeachActivity(journal,kind,p,zone,new Date(+now+86400000)));assert.equal(room.economy.balances.aishi,100);assert.equal(room.sharedMemories?.length??0,0);
 }
});
test('movement, leaving, hiding, weather and long suspended ticks interrupt without a result',()=>{
 const p=presence('sketch'),s=api.startBeachActivity(empty(),'sketch',p,zone,now);
 for(const patch of [{active:false},{area:'market'},{point:{x:10,y:80}},{walking:true},{visible:false},{sheltering:true}]){assert.equal(api.advanceBeachActivity(s,{...p,...patch},200,zone,now),undefined);assert.equal(api.startBeachActivity(empty(),'sketch',{...p,...patch},zone,now),undefined);}
 for(const dt of [-1,0,1001,20000,Infinity,NaN])assert.equal(api.advanceBeachActivity(s,p,dt,zone,now),undefined);
 assert.equal(api.finishBeachActivity(empty(),s,p,zone,now),undefined);assert.equal(api.advanceBeachActivity(s,p,200,zone,new Date(+now+86400000)),undefined);assert.equal(api.advanceBeachActivity(s,p,200,'UTC',now),undefined);
 const restored=roomApi.validateRoom({beachJournal:{version:1,records:[],active:s}});assert.equal(restored.beachJournal.records.length,0);assert.equal(restored.beachJournal.active,undefined);
});
test('malformed, duplicated or unfinished journal entries cannot become completed discoveries',()=>{
 const record=completed('care').journal.records[0];assert.equal(api.validateBeachJournal({version:1,records:[record,record]}).records.length,1);
 for(const patch of [{elapsed:1},{kind:'invented'},{day:'2027-01-01'},{id:'wrong'},{at:'bad'},{timeZone:'not/a-zone'}])assert.equal(api.validateBeachJournal({version:1,records:[{...record,...patch}]}).records.length,0);
});
test('all activity positions are reachable on dry beach floor from every entrance',()=>{
 const nav=load('src/core/manaverseNavigation.ts'),doors=load('src/core/manaversePassage.ts').manaverseDoorways,entries=doors.flatMap(([a,ap,b,bp])=>a==='beach'?[ap]:b==='beach'?[bp]:[]);
 for(const activity of Object.values(api.beachActivities))for(const from of entries)assert.ok(nav.manaverseWalkRoute('beach',from,activity.point).length);
});
