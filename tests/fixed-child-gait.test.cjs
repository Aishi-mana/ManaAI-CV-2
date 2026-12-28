const {test}=require('node:test'),assert=require('node:assert/strict');
const {sampleFixedChildGait:sample}=require('../scripts/fixed-child-gait.cjs');
test('the same anatomical legs alternate contacts and passing lifts without exchanging identities',()=>{
 for(let i=0;i<8;i++){const g=sample(i);assert.equal(g.right.id,'right');assert.equal(g.left.id,'left');assert.equal(g.right.angle,-g.left.angle);assert.ok(!(g.right.lift>0.01&&g.left.lift>0.01));}
 assert.equal(sample(0).right.angle,-sample(4).right.angle);
 assert.equal(sample(2).left.bent,true);assert.equal(sample(2).right.bent,false);
 assert.equal(sample(6).right.bent,true);assert.equal(sample(6).left.bent,false);
 assert.deepEqual(sample(8),sample(0));
});
