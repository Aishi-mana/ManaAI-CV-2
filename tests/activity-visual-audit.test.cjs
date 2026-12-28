const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const {audit}=require('../scripts/manaverse-activity-visual-audit.cjs');
const load=loader();
test('all residents routine targets and all connected maps retain reachable activity and transfer spots',()=>{
 const report=audit();assert.equal(report.residents,load('src/core/townCharacters.ts').townCharacterIds.length);assert.equal(report.areas.length,Object.keys(load('src/components/ManaverseMap.tsx').manaversePlaces).length);assert.ok(report.uniqueRoutinePlans>=62);
 assert.deepEqual(report.unreachable,[]);assert.deepEqual(report.missingArt,[]);assert.deepEqual(report.blockedMapConnections,[]);
});
test('shared activity art distinguishes drawing, reading, neutral thought and walking without nonexistent assets',()=>{
 const {residentActivityArt:art}=load('src/core/residentActivityArt.ts');
 assert.match(art('luna','sketch'),/luna-sketch/);assert.match(art('luna','read'),/luna-read/);assert.match(art('luna','think'),/luna-think/);
 assert.match(art('lyra','sketch'),/lyra-sketch/);assert.match(art('lyra','read'),/lyra-read/);
 assert.match(art('mira','sketch'),/mira-sketch/);assert.match(art('mira','play'),/mira-play/);
 for(const id of load('src/core/residentProfiles.ts').allResidentIds)for(const pose of ['read','sketch','sleep','water'])assert.doesNotMatch(art(id,pose,true,1),/-(read|sketch|sleep|water)\./);
});
test('shared home plans retain their actual activity and turn both friends toward each other on arrival',()=>{
 const h=load('src/core/homeVisits.ts'),{stepStaff}=load('src/core/workforce.ts');
 for(const activity of ['sketch','read','quiet'])for(const id of ['luna','mana']){
  const visit={host:'luna',guest:'mana',home:'luna-home',activity},point=h.homeVisitSpot(visit.home,id===visit.host?'host':'guest');
  const actor={id,area:visit.home,point,facing:0,walking:false,pose:'idle',status:'',elapsed:0,hold:0,session:0};
  const journey={phase:'sharing',actors:{[id]:actor},origins:{[id]:{area:visit.home,point}}};
  const plan=h.visitActorPlan(visit,journey,id),result=stepStaff(actor,plan,150).actor;
  assert.equal(result.pose,activity==='quiet'?'idle':activity);assert.equal(result.facing,plan.facing);
  const partner=h.homeVisitSpot(visit.home,id===visit.host?'guest':'host');assert.equal(result.facing,partner.x<point.x?-1:1);
 }
});
test('a blocked destination clears an old activity prop instead of reading or sleeping on the path',()=>{
 const {stepStaff}=load('src/core/workforce.ts');
 for(const pose of ['read','sleep','sketch']){
  const actor={id:'atlas',area:'park',point:{x:50,y:78},facing:1,walking:false,pose,status:'Old activity',elapsed:0,hold:0,session:0};
  const {actor:next,completed}=stepStaff(actor,{area:'park',point:{x:-100,y:-100},pose:'read',status:'Reading',busy:false},150);
  assert.equal(next.blocked,true);assert.equal(next.pose,'idle');assert.equal(next.walking,false);assert.equal(completed,undefined);assert.match(next.status,/Waiting/);
 }
});
test('watering approaches stand beside every bed and every garden action has a clear entry route',()=>{
 const g=load('src/core/communityGarden.ts'),nav=load('src/core/manaverseNavigation.ts');
 for(const bed of g.gardenBeds)for(const action of ['plant','water','tend','harvest']){
  const target=g.gardenApproach(bed.id,action);assert.ok(g.isGardenFloor(target));assert.ok(nav.manaverseWalkRoute('community-garden',g.gardenEntry,target).length>1);
  const working=g.gardenJobPlan({actor:'atlas',task:{bed:bed.id,action,crop:'strawberry'},phase:'working'},'atlas');assert.equal(working.point.x,target.x);assert.equal(working.point.y,target.y);
  if(action==='water'){assert.ok(target.x<bed.x-12.3);assert.ok(target.y<59.5);assert.equal(working.facing,1);}
  const going=g.gardenJobPlan({actor:'atlas',task:{bed:bed.id,action,crop:'strawberry'},phase:'going'},'atlas');assert.match(going.status,/Walking/);assert.equal(going.pose,'idle');
 }
});
test('shared sprite rendering uses activity art and facing for original and newer residents',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const Sprite=loader({}, {performance})('src/components/TownActivitySprite.tsx').default;
 for(const [id,pose,file] of [['luna','sketch','luna-sketch'],['lyra','read','lyra-read'],['mira','sketch','mira-sketch'],['iris','read','iris-read']]){
  const html=renderToStaticMarkup(React.createElement(Sprite,{id,pose,walking:false,facing:-1}));assert.ok(html.includes(file));assert.match(html,/scale:-1 1/);
 }
});

test('park reading and sketching display the shared action drawing instead of writing or neutral thought',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),local=loader({}, {performance});
 const Park=local('src/components/ManaversePark.tsx').default,walker={point:{x:60,y:45},frame:0,facing:1,walking:false};
 const common={follow:false,onPan(){},exit(){}};
 const reading=renderToStaticMarkup(React.createElement(Park,{...common,residents:[{contact:'luna',walker}],aishiReading:'luna'}));
 assert.match(reading,/luna-template-v1\/luna-read.webp/);assert.doesNotMatch(reading,/luna-work.webp/);
 const sketching=renderToStaticMarkup(React.createElement(Park,{...common,residents:[],walker,friendActivity:{owner:'mana',kind:'sketch',point:{x:65,y:45}}}));
 assert.match(sketching,/mana-template-v2\/mana-sketch.webp/);assert.doesNotMatch(sketching,/mana-think.webp/);
 assert.equal(local('src/components/useParkChat.ts').parkActivities.sketch.manaPose,'sketch');
});

test('Mana keeps sleep and play actions while walking always removes their props',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Sprite=loader({}, {performance})('src/components/TownActivitySprite.tsx').default;
 for(const pose of ['sleep','play']){
  const render=walking=>renderToStaticMarkup(React.createElement(Sprite,{id:'mana',pose,walking,facing:1,visible:false}));
  assert.match(render(false),new RegExp(`mana-template-v2/mana-${pose}.webp`));
  const firstWalk=loader()('src/core/manaOutfits.ts').manaOriginalTownAsset(loader()('src/core/spriteTemplate.ts').chibiWalkArt('mana')[0]).src;
  assert.ok(render(true).includes(`src="${firstWalk}"`),'walking selects the shared walk rather than retaining a stationary prop');
 }
});
