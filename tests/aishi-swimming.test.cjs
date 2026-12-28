const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const {loader}=require('../scripts/manaverse-balance-audit.cjs'),load=loader();
test('approved swimming cycle preserves variable frame durations and loops',()=>{
 const s=load('src/core/aishiSwimming.ts');let time=0;
 for(let i=0;i<8;i++){assert.equal(s.aishiSwimFrame(time),i);assert.equal(s.aishiSwimFrame(time+s.AISHI_SWIM_DURATIONS[i]-1),i);time+=s.AISHI_SWIM_DURATIONS[i];}
 assert.equal(s.aishiSwimFrame(time),0);assert.equal(s.aishiSwimFrame(NaN),0);
 for(const art of [...s.AISHI_SWIM_FRAMES,s.AISHI_SWIMWEAR])assert.ok(fs.existsSync('public/'+art.slice(2)));
});
