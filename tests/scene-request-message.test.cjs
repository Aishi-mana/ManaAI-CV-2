const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const {sceneRequestMessage}=loader()('src/core/sceneRequestMessage.ts');
test('structured invitation decisions are requested as JSON rather than a spoken bubble',()=>{
 assert.match(sceneRequestMessage('invitation',false),/only.*JSON decision/);
 assert.match(sceneRequestMessage('creation',false),/JSON only/);
 assert.match(sceneRequestMessage('scene',false),/speech bubble/);
 assert.match(sceneRequestMessage('scene',true),/named character/);
 assert.match(sceneRequestMessage('phone',false),/phone text/);
 assert.equal(sceneRequestMessage('invitation',false,'An explicit message'),'An explicit message');
 const app=require('node:fs').readFileSync('src/App.tsx','utf8');
 assert.match(app,/content:sceneRequestMessage\(channel,privateScene,message\)/,'the actual stream request uses this channel contract');
});
