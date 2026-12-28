const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const exportedAt='2026-12-19T07:56:57.000Z',later=Date.parse('2026-12-20T07:56:57.000Z');
class Clock extends Date{constructor(...args){super(...(args.length?args:[later]));}static now(){return later;}}
const load=loader({}, {Date:Clock,Array,JSON,localStorage:{getItem:()=>null}});
const room=load('src/core/companionRoom.ts'),backup=load('src/core/backup.ts');
const choice={mode:'quiet',reason:'A quiet pause.',basedOn:[],createdAt:'2026-12-19T07:50:00.000Z',expiresAt:'2026-12-19T08:20:00.000Z'};
function snapshot(){
 const value=backup.snapshotBackup();value.createdAt=exportedAt;
 value.data['mana.companion_room.v1']=room.validateRoom({layout:2,position:{u:.5,v:.5},freeTimeChoices:{lyra:choice}},undefined,exportedAt,Date.parse(exportedAt));
 return value;
}
test('a backup remains valid after its saved free-time intention expires',()=>{
 const value=snapshot(),result=backup.validateBackup(JSON.stringify(value));
 assert.deepEqual(result.data['mana.companion_room.v1'].freeTimeChoices.lyra,choice);
 assert.equal(room.validateRoom(result.data['mana.companion_room.v1']).freeTimeChoices.lyra,undefined,'ordinary live load still expires the intention');
});
test('snapshot-time validation still rejects malformed or not-yet-created intentions',()=>{
 for(const change of [{expiresAt:'2026-12-19T08:21:00.000Z'},{createdAt:'2026-12-19T08:00:00.000Z',expiresAt:'2026-12-19T08:30:00.000Z'},{createdAt:'2026-12-19T07:00:00.000Z',expiresAt:'2026-12-19T07:30:00.000Z'},{reason:''}]){
  const value=snapshot();Object.assign(value.data['mana.companion_room.v1'].freeTimeChoices.lyra,change);
  assert.throws(()=>backup.validateBackup(JSON.stringify(value)),/Invalid data in mana.companion_room/);
 }
});
