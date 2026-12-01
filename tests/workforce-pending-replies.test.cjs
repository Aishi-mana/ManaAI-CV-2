const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const base=Date.parse('2026-12-02T06:00:00Z'),load=loader(),phone=load('src/core/workforcePhone.ts'),ids=load('src/core/residentProfiles.ts').mobileResidentIds;
function incoming(id,at=base-60000,key='incoming'){return {id:key,contact:id,from:id,at:new Date(at).toISOString(),text:'I tried looking at a few drawing ideas today. How are you?'};}
function harness(initial,writer,at=base){let now=at,run,serial=0;const room={current:initial??{workforcePhone:[]}},calls=[],conditions={enabled:true,awake:true,free:true};class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const react={useRef:current=>({current}),useState:value=>[typeof value==='function'?value():value,()=>{}],useEffect(){}};
 const api=loader({react,'./useSceneTask':{useSceneTask:(_e,_r,_n,_l,fn)=>run=fn},'../core/companionRoom':{saveRoom(){}}},{Date:Clock,document:{visibilityState:'visible'},crypto:{randomUUID:()=>`reply-${at}-${++serial}`}})('src/components/useWorkforcePhone.ts').useWorkforcePhone(room,async(speaker,prompt,signal)=>{calls.push({speaker,prompt});return writer?writer(speaker,prompt,signal):'{"text":"That sounds interesting. I have a quiet moment now."}';},()=>"Only the speaker's own facts.",()=>conditions.awake,{enabled:true,ready:true,lease:{current:undefined},canStart:()=>conditions.enabled,free:()=>conditions.free});
 now+=120000;return {room,calls,conditions,api,run:()=>run(new AbortController().signal),advance:ms=>now+=ms,get now(){return now;}};
}
test('Mana automatically answers each newer resident once even if unread and the contact is now working',async()=>{
 for(const id of ids){const h=harness({workforcePhone:[incoming(id)]});h.conditions.free=false;await h.run();assert.equal(h.calls.length,1,id);assert.equal(h.calls[0].speaker,'mana');assert.match(h.calls[0].prompt,/drawing ideas today/);assert.equal(h.room.current.workforcePhone.at(-1).from,'mana');assert.equal(phone.workforceUnreadContacts(h.room.current.workforcePhone,h.room.current.workforcePhoneState)[0],id,'player unread markers stay independent');await h.run();assert.equal(h.calls.length,1);}
});
test('an interrupted two-turn check-in is resumed with only Mana’s missing reply',async()=>{
 let fail=true;const h=harness(undefined,speaker=>{if(speaker==='mana'&&fail)throw Error('model unavailable');return JSON.stringify({text:speaker==='mana'?'I can reply now.':'Hello, Mana.'});});await assert.rejects(h.run());assert.equal(h.room.current.workforcePhone.length,1);const first=h.room.current.workforcePhone[0];fail=false;h.advance(120000);await h.run();assert.equal(h.room.current.workforcePhone.length,2);assert.equal(h.room.current.workforcePhone[0].id,first.id);assert.equal(h.room.current.workforcePhone[1].from,'mana');
});
test('failed replies have saved bounded retries and recover after reopening without replaying a sent reply',async()=>{
 const h=harness({workforcePhone:[incoming('mira')]},()=>'{"text":null}');await h.run();await h.run();assert.equal(h.calls.length,1);h.advance(300000);await h.run();assert.equal(h.calls.length,2);
 const roomApi=load('src/core/companionRoom.ts'),restored=roomApi.validateRoom(JSON.parse(JSON.stringify(h.room.current))),again=harness(restored,undefined,h.now);again.advance(300000);await again.run();assert.equal(again.calls.length,1);assert.equal(again.room.current.workforcePhone.at(-1).from,'mana');await again.run();assert.equal(again.calls.length,1);
 const failures=harness({workforcePhone:[incoming('edda')]},()=>{throw Error('busy');});for(let n=0;n<5;n++){await failures.run();failures.advance(300000);}assert.equal(failures.calls.length,3);assert.equal(failures.room.current.workforcePhone.length,1);
});
test('late replies are discarded after interruption or a newer message in the same thread',async()=>{
 for(const kind of ['interrupt','new-message']){let finish;const h=harness({workforcePhone:[incoming('tessa')]},()=>new Promise(resolve=>finish=resolve));const running=h.run();assert.ok(finish);if(kind==='interrupt')h.conditions.enabled=false;else h.room.current.workforcePhone.push(incoming('tessa',h.now,'newer'));finish('{"text":"A late reply."}');await running;assert.ok(h.room.current.workforcePhone.every(m=>m.from!=='mana'));}
});
test('future messages wait, older unanswered threads retain timestamps, and support-space boundaries are respected',async()=>{
 const history=[incoming('bram',base+86400000),incoming('mira',base-8*86400000)];assert.equal(phone.workforcePendingReplies(history,{read:{},attempts:{}},base).length,1);assert.equal(phone.workforcePendingReplies(history,{read:{},attempts:{}},base)[0].contact,'mira');
 for(const field of ['enabled','awake']){const h=harness({workforcePhone:[incoming('bram')]});h.conditions[field]=false;await h.run();assert.equal(h.calls.length,0);}
 const state=phone.validateWorkforcePhoneState({replyAttempts:{mira:{messageId:'missing',at:new Date(base).toISOString(),count:1}}},[]);assert.equal(state.replyAttempts,undefined);
 const support={sourceId:'space-request',owner:'mira',friend:'mana',attemptedAt:new Date(base-12000).toISOString(),completedAt:new Date(base).toISOString(),reply:'space',openingText:'Would quiet company help?',offeredSupport:'quiet-company',replyText:'I would like some space now.',acceptedSupport:'space',supportState:'completed',supportFinishedAt:new Date(base).toISOString()};
 const h=harness({workforcePhone:[incoming('mira')],gentleCheckins:[support]});await h.run();assert.equal(h.calls.length,0);
});
