const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{townCharacterProfile:profile}=load('src/core/townCharacterProfiles.ts'),{townActorIds}=load('src/core/townCharacters.ts'),{residentProfiles,allResidentIds}=load('src/core/residentProfiles.ts');
test('virtual family roles agree across profiles and conversation context',()=>{
 assert.match(profile('mana').family,/Aishi’s virtual daughter/);
 assert.match(profile('lyra').family,/Aishi’s virtual wife/);
 assert.match(profile('aishi').family,/Mana is your virtual daughter/);
 assert.match(profile('aishi').family,/Lyra is your virtual wife/);
 const context=load('src/core/genderIdentity.ts').genderIdentityContext('Rin','nonbinary');
 assert.match(context,/Mana is Aishi’s virtual daughter/);
 assert.match(context,/Lyra is Aishi’s virtual wife/);
 assert.match(context,/Aishi and the player are the same person/);
});
test('all 27 public profiles use recorded identity and approved portraits, with recorded ages',()=>{
 assert.equal(townActorIds.length,27);
 for(const id of townActorIds){const p=profile(id);assert.ok(p.name&&p.personality&&p.role,id);if(id==='mana'||id==='solene')assert.equal(p.portrait,undefined);else assert.ok(fs.existsSync('public/'+p.portrait.slice(2)),id);assert.ok(fs.existsSync('public/'+load('src/core/townCharacters.ts').townActors[id].portrait.slice(2)),id+' map portrait');}
 for(const id of allResidentIds)assert.equal(profile(id).age,residentProfiles[id].age==='adult'?'Adult':residentProfiles[id].age,id);
 assert.equal(profile('mira').age,'7');assert.equal(profile('git-coffee').age,'9');assert.equal(profile('office-coffee').age,'9');
 assert.equal(profile('aishi').age,'Not specified');assert.equal(profile('pet-bot').age,'Not applicable');
 assert.match(profile('iris').portrait,/iris-fullbody-v2/);
});
test('Aishi respects current user identity; Mana uses her edited public identity and never a replacement portrait',()=>{
 const a=profile('aishi',{userName:'Rin',userGender:'nonbinary'});assert.equal(a.userName,'Rin');assert.equal(a.gender,'Nonbinary');assert.equal(a.pronouns,'they/them');
 assert.equal(profile('aishi').gender,'Not specified');
 const mana=profile('mana',{manaIdentity:{personality:'Curious and thoughtful.',interests:['Music'],biography:'A creative companion.',values:['Kindness']}});
 assert.equal(mana.personality,'Curious and thoughtful.');assert.equal(mana.interests.join(','),'Music');assert.equal(mana.portrait,undefined);
});
