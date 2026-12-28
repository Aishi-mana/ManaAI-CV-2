const fs=require('node:fs'),path=require('node:path');
const {runtime}=require('./manaverse-setback-audit.cjs');
const zone='Asia/Singapore',minute=60000,day=86400000;
function runAudit(){
 const env=runtime(),api=env.load('src/core/companionRoom.ts'),book=env.load('src/core/residentCommitments.ts'),g=env.load('src/core/characterGatherings.ts'),h=env.load('src/core/homeVisits.ts'),f=env.load('src/core/freeTimeChoices.ts'),ids=Array.from(env.load('src/core/townCharacters.ts').townCharacterIds),clock=env.load('src/core/clock.ts').journalClock;
 const start=Date.parse('2026-11-29T01:45:00Z'),room={current:api.validateRoom({})},week=[];let saves=0,walletMatchesContinuity=true;
 function at(stamp){env.advance(stamp-env.now);}
 function reopen(){api.saveRoom(room.current);room.current=api.loadRoom();saves++;}
 for(let d=0;d<7;d++){
  const morning=start+d*day;at(morning);const date=clock(new env.Clock(),zone).date,events=[{id:'busy-evening-'+date,title:'Shared town evening',date,start:'18:00',end:'19:00'}];
  room.current.freeTimeChoices=Object.fromEntries(ids.map(id=>[id,f.readFreeTimeChoice('{"mode":"rest","reason":"A quiet break before the busy day.","sourceIndexes":[]}',{sources:[]},new env.Clock())]));reopen();
  const restoredBreaks=ids.every(id=>room.current.freeTimeChoices[id]?.mode==='rest'),accepted=[],refused={schedule:0,loadOrRecovery:0};
  for(let offset=15;offset<=555;offset+=30){const begins=morning+offset*minute;at(begins-15*minute);
   for(const [i,host] of ids.entries()){
    const guest=host==='mira'?'luna':host==='luna'?'mira':ids[(i+1)%ids.length]==='mira'?'atlas':ids[(i+1)%ids.length];if(host===guest)continue;
    const ends=begins+30*minute;
    if(!g.gatheringWindowAvailable(host,guest,new Date(begins).toISOString(),new Date(ends).toISOString(),zone,events)){refused.schedule++;continue;}
    if(!book.residentBookingAvailable(room.current,[host,guest],begins,ends,zone)){refused.loadOrRecovery++;continue;}
    const kind=g.gatheringKindsForPair(host,guest)[0],plan={id:`busy-${d}-${offset}-${host}`,host,guest,kind,title:'',message:'Would you like a short shared break?',reply:'Yes, that supplied time works.',createdAt:new env.Clock().toISOString(),startsAt:new Date(begins).toISOString(),endsAt:new Date(ends).toISOString(),status:'planned'};
    const valid=g.validateCharacterGatherings([plan])[0];if(!valid)throw Error('Invalid admission fixture');room.current.characterGatherings=[...(room.current.characterGatherings??[]),valid];accepted.push(valid);reopen();
   }
  }
  // Optimistic evening visit requests use the same daily allowance as earlier favors/gatherings.
  at(morning+625*minute);let visitsAccepted=0;
  for(const [i,host] of ids.entries()){
   const guest=host==='mana'?'orion':'mana',begins=env.now,ends=begins+20*minute;if(host===guest)continue;
   if(!h.homeVisitWindowAvailable(host,guest,new env.Clock(),zone,events)||!book.residentBookingAvailable(room.current,[host,guest],begins,ends,zone))continue;
   const visit={id:`busy-visit-${d}-${i}`,host,guest,home:h.publicHome(host),activity:'quiet',createdAt:new env.Clock().toISOString(),deadline:new Date(ends).toISOString(),invitation:'May I stop by?',reply:'Yes, briefly.',status:'agreed'};
   room.current.homeVisits=h.validateHomeVisits([...(room.current.homeVisits??[]),visit]);visitsAccepted++;reopen();
  }
  const loads=Object.fromEntries(ids.map(id=>[id,book.residentCommitments(room.current).filter(r=>r.people.includes(id)&&clock(new Date(r.start),zone).date===date).reduce((sum,r)=>sum+(r.end-r.start)/minute,0)]));
  const limitsRespected=ids.every(id=>loads[id]<=(['mana','mira'].includes(id)?45:90));
  const childPlans=accepted.filter(p=>[p.host,p.guest].includes('mira')),childSupervision=childPlans.every(p=>[p.host,p.guest].includes('luna')&&clock(new Date(p.endsAt),zone).time<'17:00');
  const recoveryGaps=ids.every(id=>{const own=book.residentCommitments(room.current).filter(r=>r.people.includes(id)&&clock(new Date(r.start),zone).date===date).sort((a,b)=>a.start-b.start);return own.every((r,i)=>!i||r.start-own[i-1].end>=15*minute);});
  const checkpoint=new env.Clock().toISOString();at(morning+day);const expectedEconomy=env.load('src/core/townContinuity.ts').advanceTownContinuity(room.current,zone,new env.Clock(),true).economy;room.current=env.load('src/core/manaverseReturn.ts').prepareManaverseReturn(room.current,{checkpoint:{at:checkpoint,timeZone:zone}},zone,new env.Clock()).room;reopen();walletMatchesContinuity&&=JSON.stringify(room.current.economy)===JSON.stringify(expectedEconomy);
  week.push({date,restoredBreaks,acceptedGatherings:accepted.length,visitsAccepted,refused,minutesByResident:loads,limitsRespected,childSupervision,recoveryGaps,completedGatherings:(room.current.characterGatherings??[]).filter(p=>p.status==='completed').length});
 }
 return {method:'Seven-day calendar admission stress simulation using actual schedule, booking, validation and in-memory save/reopen recovery functions. Optimistic supplied acceptances are fixtures; no physical attendance or live model dialogue is simulated.',policy:{adultBookingMinutes:90,childBookingMinutes:45,recoveryMinutes:15,freeTimeChoiceMinutes:30},week,saves,walletMatchesContinuity,noInventedCompletion:!(room.current.characterGatherings??[]).some(p=>p.status==='completed')&&!(room.current.homeVisits??[]).some(v=>v.status==='completed')};
}
module.exports={runAudit};
if(require.main===module){const report=runAudit(),dir=path.resolve(__dirname,'../work/town-events');fs.writeFileSync(path.join(dir,'commitment-week-report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dir,'commitment-week-report.txt'),['Manaverse busy-week commitment audit','',report.method,'',`Policy: ${JSON.stringify(report.policy)}. Limits apply to formal optional bookings, not ordinary play, hobbies, family routines, work or festival participation. Native work/event windows remain separate constraints.`,'',...report.week.map(row=>JSON.stringify(row)),'',`Save/reopen checkpoints: ${report.saves}. Wallet matches ordinary continuity: ${report.walletMatchesContinuity}. No invented completions: ${report.noInventedCompletion}.`,'','Hook regression tests additionally cover a visit too close to a gathering, late acceptance after another booking arrives, and a chosen rest break surviving reopening without another model request.',''].join('\n'));console.log(JSON.stringify(report,null,2));}
