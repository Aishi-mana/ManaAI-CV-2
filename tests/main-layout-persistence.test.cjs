const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
test('every main layout survives a settings save/load without changing other preferences',()=>{
 const values=new Map();const settings=loader({'./persistence':{readStored:key=>values.get(key)??null,writeStored:(key,value)=>values.set(key,value)}})('src/core/settings.ts');
 for(const mainLayout of [1,2,3]){
  settings.saveSettings({...settings.DEFAULT_SETTINGS,mainLayout,userName:'Layout check',autoStart:false});
  const reopened=settings.loadSettings();assert.equal(reopened.mainLayout,mainLayout);assert.equal(reopened.userName,'Layout check');assert.equal(reopened.autoStart,false);
 }
});
test('legacy and malformed main layouts retain the default instead of hiding panels',()=>{
 const settings=loader()('src/core/settings.ts');
 for(const value of [undefined,null,0,4,'2',{},NaN])assert.equal(settings.validateSettings({mainLayout:value}).mainLayout,1);
 assert.equal(settings.validateSettings({}).mainLayout,1);
});
