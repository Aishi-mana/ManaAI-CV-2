import {memoryStrength,type Memory} from './character';
import type {Episode} from './episodes';
import type {SharedActivities} from './sharedActivities';

// Only descriptions from this vocabulary can leave the selector. Never forward
// a memory, activity turn, name, tag, event identifier or exact date to a writer.
const scenes=[
 [/\b(song|singing|sang|sung|music|melod(?:y|ies)|chorus|humming|hummed|cover|vocals?)\b/i,'sharing music','a melody that comes back with a new ending'],
 [/\b(debug\w*|bugs?|coding|code|programming|software|crash\w*|builds?)\b/i,'working through a technical problem','a blinking cursor and a quiet pause before another try'],
 [/\b(draw\w*|drew|paint\w*|artwork|sketch\w*|illustrat\w*)\b/i,'making art together','a single line slowly turning into a picture'],
 [/\b(stor(?:y|ies)|wrote|writing|chapter|characters?|tale|roleplay)\b/i,'telling a story together','two voices taking turns on an unfinished page'],
 [/\b(games?|playtest\w*|gaming|quest|puzzle|level|played)\b/i,'sharing a game','a second chance at the same little level'],
 [/\b(word chain|rhyme|riddle|wordplay)\b/i,'playing with words','one word finding its answer in another'],
 [/\b(challenge|brainstorm\w*|invent\w*|creative project|design\w*)\b/i,'trying a creative challenge','two different ideas meeting in a rough sketch'],
 [/\b(learn\w*|practice\w*|practis\w*|lesson|taught)\b/i,'learning together','a rough first attempt becoming a little steadier'],
 [/\b(laugh\w*|jokes?|funny|smiled)\b/i,'sharing a laugh','a pause just before laughter breaks through'],
 [/\b(goodnight|bedtime|sunset|evening|night)\b/i,'a quiet end to the day','the last pool of light in a quiet room'],
 [/\b(welcome back|reunion|reunited|returned|reconnected)\b/i,'reconnecting','a familiar rhythm starting up again'],
] as const;

const excluded=/\b(private|secret|confidential|password|address|medical|diagnos\w*|trauma|grief|debt|bank|do not share|don.t share|don.t remember|forget this|off the record)\b/i;
const shared=/\b(we|our|us|together|shared|both of us)\b/i;
const ignored=/\b(the|and|with|our|that|this|from|through|into|little|together|sharing|before|again|another|turning|quiet)\b/g;
const tokens=(text:string)=>new Set(text.toLowerCase().replace(ignored,'').match(/[a-z]{4,}/g)??[]);

export function songMoments(memories:readonly Memory[],episodes:readonly Episode[],activities:SharedActivities,
 recent:readonly string[],interests:readonly string[],now=new Date()):string[]{
 const used=tokens(recent.slice(0,5).join(' ')),likes=tokens(interests.join(' '));
 const choices=new Map<string,{score:number;description:string}>();
 function add(text:string,score:number,why:string,at:string,fallback=''){
  if(excluded.test(text)||!Number.isFinite(score)||!Number.isFinite(Date.parse(at))||Date.parse(at)>now.getTime())return;
  const scene=scenes.find(([pattern])=>pattern.test(text))??scenes.find(([pattern])=>pattern.test(fallback));
  if(!scene)return;
  const [,subject,image]=scene;
  const change=/\b(tried again|kept trying|retry|struggled|stuck|failed|mistakes?)\b/i.test(text)
    ?'frustration giving way to patience':/\b(first|finally|finished|solved|fixed|won|success|proud)\b/i.test(text)
    ?'anticipation turning into pride':/\b(laugh\w*|funny|joke|playful)\b/i.test(text)
    ?'surprise turning into laughter':'the comfort of doing something together';
  const words=[...tokens(subject+' '+image)];
  const repeats=words.filter(w=>used.has(w)).length;
  score+=Math.min(2,words.filter(w=>likes.has(w)).length)-Math.min(10,repeats*3);
  score+=Math.exp(-Math.max(0,now.getTime()-Date.parse(at))/(45*86400000));
  if(score>0&&score>(choices.get(subject)?.score??0))
   choices.set(subject,{score,description:subject+' ('+why+'). Possible feeling: '+change+'. Imagined image: '+image+'.'});
 }
 for(const m of memories){
  if(m.category!=='shared'||(!m.pinned&&m.importance<3&&m.recallCount<2))continue;
  const strength=memoryStrength(m,now);
  if(strength<15&&!m.pinned)continue;
  add(m.content,m.importance+strength/30+Math.min(3,Math.log2(1+m.recallCount))+(m.pinned?2:0),
   m.pinned?'kept close':m.recallCount>=2?'recalled often':'shared memory',m.lastRecalledAt??m.updatedAt);
 }
 for(const e of episodes){
  if(!['activity','playtest','work','goal'].includes(e.source.kind)||!shared.test(e.content))continue;
  add(e.content,e.kind==='special'?9:5,e.kind==='special'?'marked special':'reviewed memory',e.updatedAt);
 }
 for(const s of activities.sessions){
  if(s.status!=='completed'||!s.turns.some(t=>t.role==='user')||!s.turns.some(t=>t.role==='assistant'))continue;
  add(s.prompt+' '+(s.result??''),4+Math.min(4,s.turns.length/3),'finished together',s.updatedAt,
   s.kind==='story'?'story':s.kind==='words'?'word chain':'challenge');
 }
 return [...choices.values()].sort((a,b)=>b.score-a.score).slice(0,3).map(c=>c.description);
}

export function momentPrompt(moments:readonly string[]){
 return 'Shared song themes. Choose one of these shared themes that feels most meaningful to Mana. Write an original song about why it matters. '+
  'Use the suggested image as fiction, never as a literal memory. No names, quotes, invented history or private details. '+
  'Let the chorus mean something new when it returns. '+moments.slice(0,3).join(' ');
}
