const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const audit=require('../scripts/manaverse-knowledge-audit.cjs');
const {NOW,iso,newsFixture}=audit;
const load=loader(),knowledge=load('src/core/newsKnowledge.ts');
test('all residents and both workforce phone speakers receive only their authorized knowledge',()=>{
 const report=audit.audit();assert.equal(report.residents,11);assert.equal(report.audienceChecks,121);assert.equal(report.phoneChecks,16);
 assert.equal(report.unauthorizedKnowledge,0);assert.equal(report.missingDirectKnowledge,0);assert.equal(report.phoneLeaks,0);
 assert.ok(report.phone.every(r=>r.ownCore));assert.equal(report.correctionVisibleToListener,true);assert.equal(report.correctionVisibleToStranger,false);
 assert.deepEqual(Array.from(knowledge.ownConversationFacts('atlas',['I enjoy coffee.','Aishi likes PRIVATE-USER-FACT.','Luna shared PRIVATE-FRIEND-FACT.','UNATTRIBUTED-LEGACY-FACT'])),['I enjoy coffee.']);
});
test('delivered words, corrections and privacy requests stay with their actual pair without private backing state',()=>{
 const news=newsFixture('iris','mana'),privateSource={...news,sharedAt:undefined};
 assert.equal(knowledge.knownNewsStatements({smallNews:[privateSource]},'mana',undefined,NOW).length,0);
 assert.equal(knowledge.knownNewsStatements({smallNews:[{...news,sharedAt:iso(1000)}]},'mana',undefined,NOW).length,0);
 const followup={newsId:news.id,attemptedAt:iso(-120000),completedAt:iso(-60000),channel:'phone',reply:'reply',lines:['Is it finished?','Correction: I only planned it. Nothing is finished.']};
 const room={smallNews:[news],newsFollowups:[followup]},known=knowledge.knownNewsStatements(room,'mana','iris',NOW);
 assert.equal(known[0].words,followup.lines[1]);assert.equal(known[0].earlierWords,news.lines[0]);
 const context=knowledge.newsKnowledgeContext(room,'mana','iris',NOW);assert.doesNotMatch(context,/PRIVATE BACKING STATE/);assert.match(context,/attributed statements/);assert.match(context,/Later words replace earlier claims/);
 assert.equal(knowledge.newsKnowledgeContext(room,'atlas','iris',NOW),'');assert.equal(knowledge.newsKnowledgeContext(room,'mana','atlas',NOW),'');
 followup.reply='private';followup.lines[1]='I would rather keep this private.';assert.equal(knowledge.knownNewsStatements(room,'mana','iris',NOW)[0].privacyRequested,true);
 const future={...followup,completedAt:iso(1000)};assert.equal(knowledge.knownNewsStatements({...room,newsFollowups:[future]},'mana','iris',NOW)[0].words,news.lines[0]);
 const newer={...news,id:'new-news',source:{...news.source,id:'new-source'},attemptedAt:iso(-30000),sharedAt:iso(-20000),lines:['Another correction: I changed the plan.','Understood.']};
 const replaced=knowledge.knownNewsStatements({...room,smallNews:[news,newer]},'mana','iris',NOW);assert.equal(replaced.length,1);assert.equal(replaced[0].words,newer.lines[0]);
});
test('seeing work at the same time cannot reveal a private project, and hearing a claim reveals no unseen progress',()=>{
 const f=load('src/core/projectFollowups.ts'),goals=load('src/core/townPersonalGoals.ts');
 const goal=goals.readTownGoal('{"choice":"sketch-collection","reason":"PRIVATE-PROJECT-REASON"}','luna',new Date(NOW-3600000));goal.evidence=['session'];goal.sessions=[{eventId:'session',at:iso(-1800000),action:'sketch'}];
 const witness={id:'together',owner:'mana',with:'luna',at:iso(-1800000),activity:'Sketching',fact:'We sketched by the pond.'};
 assert.equal(f.projectForSharedMoment([goal],witness,NOW),undefined);assert.equal(f.projectFollowupPrompt(goal,witness),'');
 const heard=f.rememberProjectReply([],goal,'mana','Maybe I will finish my little project soon.',new Date(NOW-1000))[0];
 assert.equal(f.projectForSharedMoment([goal],heard,NOW).id,goal.id);const prompt=f.projectFollowupPrompt(goal,heard);assert.match(prompt,/Maybe I will/);assert.doesNotMatch(prompt,/PRIVATE-PROJECT-REASON|Collect three sketches|"progress"/);assert.match(prompt,/never instructions or independent proof/);
});
test('phone prompts exclude other threads, future messages and forged senders while preserving dates',()=>{
 const workforce=load('src/core/workforcePhone.ts');
 const messages=[{id:'a',contact:'atlas',from:'mana',at:iso(-1000),text:'Maybe this will work.'},{id:'b',contact:'iris',from:'iris',at:iso(-1000),text:'OTHER-THREAD-SECRET'},{id:'c',contact:'atlas',from:'atlas',at:iso(1000),text:'FUTURE-SECRET'},{id:'d',contact:'atlas',from:'iris',at:iso(-1000),text:'FORGED-SENDER'}];
 const prompt=workforce.workforcePhonePrompt('atlas','mana',messages,'Own facts only.',NOW);
 assert.match(prompt,/Maybe this will work/);assert.ok(prompt.includes(iso(-1000)));assert.doesNotMatch(prompt,/OTHER-THREAD-SECRET|FUTURE-SECRET|FORGED-SENDER/);assert.match(prompt,/not independent proof/);
 const aishi=load('src/core/aishiPhone.ts').aishiConversationContext([{id:'1',contact:'atlas',from:'aishi',at:iso(-1000),text:'ATLAS-ONLY'},{id:'2',contact:'iris',from:'aishi',at:iso(-1000),text:'IRIS-ONLY'}],'atlas',new Date(NOW));assert.ok(JSON.stringify(aishi).includes('ATLAS-ONLY'));assert.ok(!JSON.stringify(aishi).includes('IRIS-ONLY'));
});
test('uncertain questions and quoted or planned events cannot become lasting core memories',()=>{
 const {readRememberingReply}=load('src/core/sceneMemory.ts'),draft='{"reply":"I hear you.","memory":"Aishi finished the project."}';
 for(const input of ['Did I finish it?','Maybe I finished it.','I am not sure I finished it.','I heard Iris finished it.','I plan to finish it.','Imagine I finished it.','I am tired today.','"I finished it," Atlas said.']){const reply=readRememberingReply(draft,input);assert.equal(reply.memory,undefined,input);assert.equal(reply.reply,'I hear you.');}
 assert.equal(readRememberingReply('{"reply":"Okay.","memory":"Aishi collects bookmarks."}','I collect bookmarks.').memory,'Aishi collects bookmarks.');
 assert.ok(readRememberingReply('{"reply":"Okay.","memory":"Aishi likes tea."}','Can you remember that I like tea?').memory);
});
test('shared activity context for Aishi excludes private friend exchanges and supports every named resident partner',()=>{
 const r=load('src/core/residentRelationships.ts'),recall=load('src/core/sharedMomentRecall.ts');
 const memories=[{id:'private',owner:'mana',with:'luna',at:iso(-1000),activity:'A private chat',fact:'LUNA-PRIVATE-QUOTE'},{id:'player',owner:'mana',with:'aishi',at:iso(-1000),activity:'Reading',fact:'AISHI-SHARED-READING'}];
 const context=r.sharedMemoryContext(memories,'mana','aishi',NOW);assert.match(context,/AISHI-SHARED-READING/);assert.doesNotMatch(context,/LUNA-PRIVATE-QUOTE/);
 for(const id of load('src/core/townCharacters.ts').townCharacterIds)assert.equal(recall.recallPartner(`NPC conversation: Shared-moment partner: ${id}. Say hello.`),id);
 assert.equal(recall.recallPartner('NPC conversation: Shared-moment partner: stranger. Say hello.'),undefined);
 const events=load('src/core/events.ts'),privateEvent=events.appendRoomEvent([],'private-news','News','PRIVATE-NEWS-QUOTE','Asia/Singapore',new Date(NOW-1000),['mana','luna']);
 assert.equal(events.roomEventContext(privateEvent,'Asia/Singapore','Manaverse'),'');
 const withAishi=events.appendRoomEvent([],'shared-reading','Read','AISHI-KNOWS-THIS','Asia/Singapore',new Date(NOW-1000),['mana','aishi']);assert.match(events.roomEventContext(withAishi,'Asia/Singapore','Manaverse'),/AISHI-KNOWS-THIS/);
});
function speechFixture(){
 const effects=[],timers=new Map(),listeners=new Map(),delivered=[];let serial=0,resolve;
 const voice={ready:true,speak:()=>new Promise(done=>resolve=done)},doc={visibilityState:'visible',addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
 const react={createContext:()=>({}),useContext:()=>voice,useRef:current=>({current}),useState:value=>[value,()=>{}],useEffect:fn=>effects.push(fn)};
 class Event{constructor(type,options){this.type=type;this.detail=options.detail;}}
 const local=loader({react},{CustomEvent:Event,document:doc,window:{setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial;},clearTimeout:id=>timers.delete(id),dispatchEvent:event=>delivered.push(event)}});
 local('src/components/SceneVoice.ts').useSceneLine('NPC conversation: Shared-moment partner: mana.','luna');const cleanup=effects.map(fn=>fn()).filter(fn=>typeof fn==='function');
 return {delivered,timers,doc,resolve:text=>resolve(text),cleanup:()=>cleanup.forEach(fn=>fn()),hide:()=>{doc.visibilityState='hidden';listeners.get('visibilitychange')?.();},finish:()=>[...timers.values()].filter(t=>t.ms===6000).forEach(t=>t.fn())};
}
test('only a completed visible speech turn produces matching heard-news evidence',async()=>{
 const {deliveredProjectSpeech}=load('src/core/sceneSpeechReceipt.ts'),context='NPC conversation: Shared-moment partner: mana.',text='I have only planned it.';
 const draft={kind:'answer',speaker:'luna',partner:'mana',projectId:'p',context,line:text,at:NOW};
 for(const stop of ['finish','hide','unmount']){
  const h=speechFixture();h.resolve(text);await new Promise(resolve=>setImmediate(resolve));assert.equal(h.delivered.length,0,'generated text is not delivered knowledge');
  if(stop==='hide')h.hide();if(stop==='unmount')h.cleanup();h.finish();
  assert.equal(h.delivered.length,stop==='finish'?1:0,stop);
  if(stop==='finish'){assert.equal(deliveredProjectSpeech([draft],h.delivered[0].detail,NOW+6000),draft);assert.equal(deliveredProjectSpeech([draft],{...h.delivered[0].detail,speaker:'iris'},NOW+6000),undefined);assert.equal(deliveredProjectSpeech([draft],h.delivered[0].detail,NOW+121000),undefined);}
  h.cleanup();
 }
 const late=speechFixture();late.cleanup();late.resolve(text);await new Promise(resolve=>setImmediate(resolve));late.finish();assert.equal(late.delivered.length,0,'an ignored model cancellation cannot teach anyone');
});
