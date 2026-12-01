const test=require('node:test'),assert=require('node:assert/strict');
const {runAudit}=require('../scripts/manaverse-offscreen-audit.cjs');
test('sampled week has identical real outcomes under frequent map changes and fourteen hours watching one home',async()=>{
 const report=await runAudit();assert.equal(report.observerIndependent,true);assert.equal(report.scenarios.length,3);
 for(const s of report.scenarios){assert.equal(s.rows.length,7);assert.equal(s.saves,21);assert.equal(s.walletUnchanged,true);assert.equal(s.projectCredits,4);assert.equal(s.lessons,3);assert.equal(s.pavilionUses,7);assert.equal(s.quietMoments,7);
  for(const row of s.rows){for(const kind of ['teaching','quiet','pavilion'])assert.equal(row[kind].released,true);assert.equal(row.quiet.observedMinutes,120);assert.ok(row.quiet.nativeCompletions>0);assert.equal(row.quiet.completed,1);assert.equal(row.pavilion.completed,1);}
 }
 assert.ok(report.scenarios[1].switches>10000);assert.equal(report.scenarios[2].switches,0);
});
