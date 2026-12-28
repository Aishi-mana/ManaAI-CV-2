const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{residentSleepScale,residentBedPose}=load('src/core/residentBedPose.ts'),{avatarProportions}=load('src/core/characterProportions.ts'),{residentProfiles}=load('src/core/residentProfiles.ts'),metrics=require('../src/core/residentSleepMetrics.json');
test('adult sleeping length uses actual opaque art rather than treating a square canvas as a body',()=>{
 for(const [id,m] of Object.entries(metrics)){
  const p=avatarProportions(id),rendered=m.sleepLength/m.canvas*p.width*residentSleepScale(id);
  assert.ok(Math.abs(rendered-p.visibleHeight*.85)<.001,id+' reviewed sleeping fit beside Aishi');
  assert.equal(load('src/core/spriteTemplate.ts').chibiActionArt(id,'sleep'),m.source,id+' measured current art');
  assert.ok(residentSleepScale(id)<=1,id+' does not enlarge an oversized sleeping drawing');
 }
 assert.ok(residentSleepScale('iris')<.9,'Iris retains her approved shorter stature while asleep');
 for(const id of ['mira','git-coffee','office-coffee'])assert.equal(residentSleepScale(id),1,id+' child size unchanged');
});
test('Mira display correction leaves her navigation arrival untouched',()=>{
 const original=JSON.stringify(residentProfiles.mira.sleep),pose=residentBedPose('mira','mira-home');
 assert.deepEqual({...pose.point},{x:72.5,y:44.5});assert.equal(pose.facing,-1);
 assert.equal(residentBedPose('mira','luna-home'),undefined);
 assert.equal(JSON.stringify(residentProfiles.mira.sleep),original);
});
