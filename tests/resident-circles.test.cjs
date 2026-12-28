const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),circles=load('src/core/residentCircles.ts'),gatherings=load('src/core/characterGatherings.ts'),plans=load('src/core/residentGroupPlans.ts'),clock=load('src/core/clock.ts');
const zone='Asia/Singapore';
function meeting(date,people,activity='creative',circleId){
 const start=new Date(`${date}T06:00:00.000Z`),end=new Date(+start+30*60_000),ids=[...people];
 const guests=ids.slice(1);
 return {id:`meet:${date}:${people.join('-')}`,host:ids[0],guest:ids[1],group:true,groupActivity:activity,groupReason:'We wanted to spend time together.',kind:activity==='lunch'?'cafe':activity==='creative'?'sketch':'read',title:'A small resident gathering',message:'Would you like to join?',reply:'Yes, I would.',createdAt:new Date(+start-60*60_000).toISOString(),startsAt:start.toISOString(),endsAt:end.toISOString(),startedAt:start.toISOString(),completedAt:new Date(+start+10*60_000).toISOString(),status:'completed',guests,invitations:guests.map(guest=>({guest,accepted:true,decision:'accept',reply:'Yes, I would.'})),attendees:ids,...(circleId?{circleId}:{})};
}
const history=[
 meeting('2026-11-24',['luna','mira','neri']),
 meeting('2026-12-01',['luna','mira','fenn']),
 meeting('2026-12-08',['luna','neri','fenn']),
];
const now=new Date('2026-12-15T01:00:00.000Z');

test('a community circle needs three distinct real group sessions and records actual changing attendance',()=>{
 const [circle]=circles.residentCircles(history,zone,now.getTime());
 assert.ok(circle);
 assert.equal(circle.founder,'luna');
 assert.equal(circle.sessions.length,3);
 assert.deepEqual(Array.from(circle.participants),['fenn','luna','mira','neri']);
 assert.deepEqual(Array.from(circle.regulars),['fenn','luna','mira','neri']);
 assert.equal(circles.residentCircles(history.slice(0,2),zone,now.getTime()).length,0);
 assert.equal(circles.residentCircles(history.map((plan,index)=>index===2?{...plan,attendees:['orion','nova']}:plan),zone,now.getTime()).length,0,'an invited but absent resident cannot count as an attendee');
 assert.equal(circles.residentCircles(history.map(plan=>({...plan,status:'cancelled'})),zone,now.getTime()).length,0);
});

test('an active circle offers a schedule-matched one-time outing that can invite new residents',()=>{
 const circle=circles.residentCircles(history,zone,now.getTime())[0];
 const slots=circles.residentCircleSlots('luna',['mira','neri','fenn','tavi'],history,zone,[],now,false);
 assert.ok(slots.length);
 assert.ok(slots.every(slot=>slot.circle.id===circle.id&&slot.circle.sessions===3));
 assert.ok(slots.some(slot=>slot.available.includes('tavi')),'a changing cast can bring in a new friend');
 assert.ok(slots.every(slot=>{const at=clock.journalClock(new Date(slot.startsAt),zone);return at.time==='14:00'&&new Date(`${at.date}T12:00:00Z`).getUTCDay()===2;}));
 const slot=slots[0];
 assert.equal(circles.residentCircleGrounded(circle.id,'luna','creative',slot.startsAt,history,zone,now.getTime()),true);
 assert.equal(circles.residentCircleGrounded(circle.id,'tavi','creative',slot.startsAt,history,zone,now.getTime()),false,'a new guest does not become a host until they have actually attended');
 const prompt=plans.residentGroupProposalPrompt('luna',[slot]);
 assert.match(prompt,/one-time/);assert.match(prompt,/fresh replies/);assert.match(prompt,/someone new to the circle/);
});

test('circle identity survives a save only on an actual supported group plan',()=>{
 const circle=circles.residentCircles(history,zone,now.getTime())[0],slot=circles.residentCircleSlots('luna',['mira','neri','fenn','tavi'],history,zone,[],now,false)[0];
 const start=slot.startsAt,plan={id:'circle-save',host:'luna',guest:slot.available[0],group:true,groupActivity:'creative',groupReason:'Keep drawing together.',circleId:circle.id,kind:'sketch',title:'Creative afternoon',message:'Would you like to draw together?',reply:'Yes, I would.',createdAt:new Date(Date.parse(start)-60*60_000).toISOString(),startsAt:start,endsAt:new Date(Date.parse(start)+30*60_000).toISOString(),status:'planned',guests:slot.available.slice(0,2),invitations:slot.available.slice(0,2).map(guest=>({guest,accepted:true,reply:'Yes, I would.'}))};
 assert.equal(gatherings.validateCharacterGatherings([plan]).length,1);
 assert.equal(gatherings.validateCharacterGatherings([{...plan,group:false}]).length,0);
 assert.equal(gatherings.validateCharacterGatherings([{...plan,circleId:'invented'}]).length,0);
});

