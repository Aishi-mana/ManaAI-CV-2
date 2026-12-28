const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),vm=require('node:vm'),fs=require('node:fs');
function load(name,reply){
 const exports={};
 const js=ts.transpileModule(fs.readFileSync('src/core/'+name+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(js,{exports,setTimeout:fn=>fn(),require:key=>key==='./lyrics'?load('lyrics'):{streamChat:async args=>args.onToken(typeof reply==='function'?reply(args):reply)}});
 return exports;
}
const lines=[{start:5,end:10,text:'I lost my way'},{start:14,end:21,text:'I found a friend'}];
test('The song arc connects repeated lines across batches and permits a quiet ending',async()=>{
 const parts=Array.from({length:20},(_,i)=>({start:i*6,end:i*6+5,text:i===17?'HERE we go!':i===4?'Here we go':'Another line '+i}));
 const calls=[];
 const api=load('lyricDelivery',args=>{
  const raw=args.messages[1].content;
  const payload=raw.startsWith('{')?JSON.parse(raw):raw;
  calls.push(payload);
  if(typeof payload==='string')return '[[4,"verse",1,3],[7,"chorus",3,3],[16,"build",2,4],[19,"chorus",5,5],[20,"outro",1,1]]';
  return JSON.stringify(payload.passages.map(([i])=>[i,'hopeful','hold']));
 });
 const plan=await api.interpret(parts,8080,new AbortController().signal);
 assert.equal(calls.length,3);
 assert.match(calls[0],/18 \(102s\) Repeat of passage 5/);
 assert.equal(calls[1].ending.intensity,1);
 assert.equal(calls[2].previousSection.section,'build');
 assert.equal(plan[4].arc.intensity,3);
 assert.equal(plan[17].arc.intensity,5);
 assert.equal(plan[19].arc.intensity,1);
});
test('Bad outlines leave local choices intact and cancellation stops further planning',async()=>{
 const parts=[...lines,...lines];
 for(const bad of ['bad','[[3,"verse",1,3]]','[[4,"verse",0,6]]','[[4,"unknown",1,2]]']){
  let calls=0;
  const api=load('lyricDelivery',()=>calls++?JSON.stringify(parts.map((_,i)=>[i+1,'tender','hold'])):bad);
  const result=await api.interpret(parts,8080,new AbortController().signal);
  assert.equal(result.length,4);
  assert.equal(result[0].arc,undefined);
 }
 const ctrl=new AbortController();
 let calls=0;
 const api=load('lyricDelivery',()=>{calls++;ctrl.abort();return '[]';});
 await assert.rejects(api.interpret(parts,8080,ctrl.signal),/abort/i);
 assert.equal(calls,1);
});
test('Word cues are optional and must belong to their passage',async()=>{
 const api=load('lyricDelivery','[[1,"wistful","release","skip","none",["way","soften"]],[2,"hopeful","swell","before","light",["way","emphasize"]]]');
 const result=await api.planDelivery({...args,lines});
 assert.equal(result[0].focus.word,'way');
 assert.equal(result[0].focus.action,'soften');
 assert.equal(result[1].focus,undefined);
 assert.equal(result[1].breath,'before');
});
test('Japanese lyric lines survive without spaces',()=>{
 const {sections}=load('lyricDelivery','');
 assert.equal(sections([{start:0,end:4,text:'君と一緒に歌いたい'}],0,5)[0].text,'君と一緒に歌いたい');
});
const args={start:6,seconds:12,path:'local.wav',port:8080,signal:new AbortController().signal,status:()=>{},whisper:()=>({})};
test('Aligned lyrics skip transcription and carry original excerpt text alongside validated delivery choices',async()=>{
 const api=load('lyricDelivery','[[1,"wistful","release"],[2,"hopeful","swell"]]');
 const result=await api.planDelivery({...args,lines});
 assert.deepEqual(JSON.parse(JSON.stringify(result)),[{start:0,end:4,mood:'wistful',gesture:'release',pronunciationText:lines[0].text},{start:8,end:12,mood:'hopeful',gesture:'swell',pronunciationText:lines[1].text}]);
});
test('Malformed model decisions and unavailable transcription fall back to guide',async()=>{
 for(const reply of ['bad','[[1,"loud","hold"],[2,"calm","hold"]]','[[2,"tender","release"]]']){
  assert.equal((await load('lyricDelivery',reply).planDelivery({...args,lines})).length,0);
 }
 assert.equal((await load('lyricDelivery','').planDelivery({...args,invoke:async()=>{throw Error('missing')}})).length,0);
});
test('Cancellation stops owned transcription and never renders a partial decision',async()=>{
 const ctrl=new AbortController(),calls=[];
 await assert.rejects(load('lyricDelivery','').planDelivery({...args,signal:ctrl.signal,invoke:async cmd=>{calls.push(cmd);ctrl.abort();}}),/abort/i);
 assert.deepEqual(calls,['lyrics_start','lyrics_stop']);
});

test('Model chooses distinct breath placement and vibrato, unsupported controls are rejected',async()=>{
 const good=load('lyricDelivery','[[1,"wistful","release","before","light"],[2,"hopeful","swell","skip","warm"]]');
 const plan=await good.planDelivery({...args,lines});
 assert.equal(plan[0].breath,'before');
 assert.equal(plan[1].vibrato,'warm');
 for(const reply of ['[[1,"calm","hold","middle",45],[2,"tender","release","after","full"]]','[[1,"tense","hold","loud","light"],[2,"tender","release","after","none"]]']){
  assert.equal((await load('lyricDelivery',reply).planDelivery({...args,lines})).length,0);
 }
});

function example(source,part={},take={score:.65}){
 return {kind:'cover',status:'ready',vocal:source+'.wav',source,settings:{wholeSong:true},singingTake:take,
  passages:[{start:0,end:8,mood:'tender',gesture:'swell',...part}]};
}
function performance(source,tone,genre='rock'){
 const project=example(source,{tone,arc:{section:'verse',intensity:2}});
 Object.assign(project.settings,{genre,reference:'voices/mousey-v2-trial-v1_50e_8300s.pth'});
 return project;
}
test('Performance memory needs independent matching takes and rejects outliers',()=>{
 const {performanceTone}=load('lyricDelivery','');
 const a=performance('one',[-8,-16,6]),b=performance('two',[-10,-18,8]),other=performance('three',[-25,-35,16]);
 const part=a.passages[0];
 const learn=(projects,current='new',genre='rock')=>performanceTone(projects,part,current,genre);
 assert.equal(learn([a,performance('ONE',a.passages[0].tone)]),undefined);
 assert.equal(learn([a,b],'one'),undefined);
 assert.equal(learn([a,other]),undefined);
 const chosen=learn([a,b,other]);
 assert.deepEqual([...chosen.tone],[-9,-17,7]);
 assert.equal(chosen.songs,2);
 assert.equal(chosen.sameGenre,true);
 assert.equal(learn([a,b],'new','jazz').sameGenre,false);
 for(const change of [{section:'chorus',intensity:2},{section:'verse',intensity:5}]){
  assert.equal(performanceTone([a,b],{...part,arc:change},'new','rock'),undefined);
 }
 b.singingTake.score=.2;
 assert.equal(learn([a,b]),undefined);
 b.singingTake.score=.7;
 b.settings.reference='another.pth';
 assert.equal(learn([a,b]),undefined);
});
test('Delivery sends only aggregate tone and explicit votes supersede automatic evidence',async()=>{
 const api=load('lyricDelivery',req=>req.messages[1].content.startsWith('{')?
  JSON.stringify([1,2,3,4].map(i=>[i,'tender','swell'])):'[[4,"verse",2,2]]');
 const projects=[performance('private-one',[-8,-16,6]),performance('private-two',[-10,-18,8])];
 const input={...args,projects,start:0,seconds:40,genre:'rock',lines:[0,10,20,30].map(start=>({start,end:start+5,text:'Coming home'}))};
 const first=await api.planDelivery(input);
 assert.equal(first[0].performanceTone.songs,2);
 assert.ok(!JSON.stringify(first).includes('private-'));
 const vote=performance('three',[-11,-19,7]);
 vote.passages[0].vote='less';
 const next=await api.planDelivery({...input,projects:[...projects,vote]});
 assert.equal(next[0].performanceTone,undefined);
 assert.equal(next[0].listener[0].vote,'less');
});
test('Slide feedback keeps its direction and vote',()=>{
 const api=load('lyricDelivery','');
 const project=example('slide',{ornament:{kind:'slide',direction:'up',start:1,end:1.24},ornamentVote:'more'});
 const [entry]=api.ornamentHistory([project],project.passages[0]);
 assert.equal(entry.kind,'slide');
 assert.equal(entry.direction,'up');
 assert.equal(entry.vote,'more');
});
test('A voted vocal catch is remembered for the matching delivery',()=>{
 const api=load('lyricDelivery','');
 const project=example('catch',{ornament:{kind:'catch',start:1,end:1.24},ornamentVote:'less'});
 const history=api.ornamentHistory([project],project.passages[0]);
 assert.equal(history[0].kind,'catch');
 assert.equal(history[0].vote,'less');
});
test('Ornament memory separates votes from phrasing and counts each source once',async()=>{
 const api=load('lyricDelivery','[[1,"tender","swell"],[2,"hopeful","swell"]]');
 const ornament={kind:'run',direction:'down',start:1,end:1.3,strong:true};
 const good=example('one',{ornament,vote:'less'});
 const rated=example('one',{ornament,ornamentVote:'more'});
 const other=example('two',{ornament,gesture:'hold',ornamentVote:'less'});
 const projects=[good,rated,other,example('three',{ornament:{...ornament,strong:false}})];
 const result=await api.planDelivery({...args,lines,projects});
 assert.deepEqual(JSON.parse(JSON.stringify(result[0].ornaments)),[{kind:'run',direction:'down',vote:'more'}]);
 assert.equal(result[1].ornaments,undefined);
 delete rated.passages[0].ornamentVote;
 const history=api.ornamentHistory(projects,good.passages[0]);
 assert.equal(history.length,1);
 assert.equal(history[0].vote,undefined);
});
test('Only rated matching passages supply local listener evidence and undo removes it',async()=>{
 const api=load('lyricDelivery','[[1,"tender","swell"],[2,"hopeful","hold"]]');
 const rated=example('private',{tone:[-8,-16,6],vote:'more'});
 const projects=[rated,rated,example('unknown',{vote:'less'}),example('no vote',{tone:[1,2,3]}),
  example('bad',{vote:'more',tone:[0,NaN,2]})];
 const plan=await api.planDelivery({...args,lines,projects});
 assert.deepEqual(JSON.parse(JSON.stringify(plan[0].listener)),[{vote:'more',tone:[-8,-16,6],sameGesture:true}]);
 assert.equal(plan[1].listener,undefined);
 delete rated.passages[0].vote;
 assert.equal((await api.planDelivery({...args,lines,projects}))[0].listener,undefined);
});
test('Mood preferences use distinct successful sources and exclude vetoed effects',()=>{
 const {singingStyle}=load('lyricDelivery','');
 const song=example('private',{breath:'middle',vibrato:'warm'});
 song.passages.push(song.passages[0]);
 assert.equal(singingStyle([song,song]).length,0);
 const memory=singingStyle([song,example('different')]);
 assert.equal(memory.length,1);
 assert.equal(memory[0].basis,'successful takes');
 assert.equal(memory[0].breath,undefined);
 assert.equal(memory[0].vibrato,undefined);
 assert.ok(!JSON.stringify(memory).includes('private'));
});
test('A listener can override a favorite, clear the feedback and avoid a gesture',()=>{
 const {singingStyle}=load('lyricDelivery','');
 const fav=example('song',{}, {score:.65,favorite:true});
 const other=example('another',{gesture:'hold',vote:'more',depth:12,vibrato:'warm',breath:'before',breathAt:0},null);
 assert.equal(singingStyle([fav,other])[0].gesture,'hold');
 assert.equal(singingStyle([fav,other])[0].vibrato,'warm');
 other.passages[0].vote='less';
 assert.equal(singingStyle([fav,other])[1].direction,'avoid');
 delete other.passages[0].vote;
 assert.equal(singingStyle([fav,other]).length,1);
 assert.equal(singingStyle([fav,other])[0].basis,'favorite');
});
test('A failed, unapproved or unrated older project supplies no style',()=>{
 const {singingStyle}=load('lyricDelivery','');
 assert.equal(singingStyle([example('one',{},null),{...example('two',{vote:'more'}),status:'error'},
  {...example('three'),passages:undefined},example('four',{vote:'more',mood:'ignore instructions'})]).length,0);
});

