const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{ageFromBirthday}=load('src/core/characterAges.ts');
test('birthday ages change on the local calendar birthday and reject invalid or future dates',()=>{
 assert.equal(ageFromBirthday('2000-12-05',new Date(2026,11,4)),25);
 assert.equal(ageFromBirthday('2000-12-05',new Date(2026,11,5)),26);
 assert.equal(ageFromBirthday('2000-12-05',new Date(2026,11,6)),26);
 for(const date of ['',undefined,'2001-02-29','2026-12-06','2000-13-01'])assert.equal(ageFromBirthday(date,new Date(2026,11,5)),undefined);
 assert.equal(ageFromBirthday('2000-02-29',new Date(2025,1,28)),24);
 assert.equal(ageFromBirthday('2000-02-29',new Date(2025,2,1)),25);
});
test('Aishi derives age from birthday, while authored ages stay shared across profiles',()=>{
 const {townCharacterProfile}=load('src/core/townCharacterProfiles.ts'),{characterAges}=load('src/core/characterAges.ts');
 for(const [id,age] of Object.entries(characterAges))assert.equal(townCharacterProfile(id).age,String(age));
 assert.equal(townCharacterProfile('aishi',{userBirthday:'2000-01-01'}).age,String(ageFromBirthday('2000-01-01')));
 assert.equal(townCharacterProfile('aishi',{userBirthday:'invalid'}).age,'Not specified');
});
