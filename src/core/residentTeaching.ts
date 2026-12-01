import {isRecord} from './validation';
import {isTownCharacter,townCharacterName,type TownCharacter} from './townCharacters';
import {journalClock} from './clock';

export const teachingSubjects={
 sketch:{title:'Sketching small discoveries',teacher:'luna',areas:['park','luna-home'],pose:'sketch',tips:{shapes:'Look for the large simple shapes before adding little details.',light:'Try light lines first, then choose which lines to keep.',observe:'Look back at your subject between a few pencil strokes.'}},
 reading:{title:'Reading a little more thoughtfully',teacher:'lyra',areas:['library','park'],pose:'read',tips:{pause:'Pause after a short passage and think about what happened.',retell:'Try retelling a small part of the story in your own words.',notice:'Notice one detail and ask what it adds to the story.'}},
 repairs:{title:'Careful small repairs',teacher:'tessa',areas:['workshop'],pose:'think',tips:{inspect:'Look carefully at a loose sample part before deciding what needs attention.',sort:'Lay out the loose sample parts in order before trying to fit them.',gentle:'Test the fit of a loose wooden sample gently; stop rather than forcing it.'}},
} as const;
export type TeachingSubject=keyof typeof teachingSubjects;
export type LessonRecord={id:string;subject:TeachingSubject;teacher:TownCharacter;learner:TownCharacter;area:string;attemptedAt:string;result:'considered'|'wait'|'declined'|'accepted'|'interrupted'|'completed';tip?:string;offer?:string;reply?:string;agreedAt?:string;startedAt?:string;completedAt?:string};
export type LessonPractice={id:string;lessonId:string;learner:TownCharacter;subject:TeachingSubject;at:string;area:string;pose:string};
export type ResidentLessons={lessons:LessonRecord[];practice:LessonPractice[]};
const date=(v:unknown):v is string=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const text=(v:unknown):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=180;
export function lessonPair(subject:TeachingSubject,teacher:TownCharacter,learner:TownCharacter){
 return teacher===teachingSubjects[subject].teacher&&teacher!==learner&&(learner!=='mira'||teacher==='luna')&&(subject!=='repairs'||learner!=='mana'&&learner!=='mira');
}
export function validateResidentLessons(raw:unknown,now=Date.now()):ResidentLessons{
 const v=isRecord(raw)?raw:{},lessons:LessonRecord[]=[],practice:LessonPractice[]=[];
 if(Array.isArray(v.lessons))for(const r of v.lessons.slice(-320)){
  if(!isRecord(r)||typeof r.id!=='string'||!r.id||r.id.length>180||lessons.some(l=>l.id===r.id)||typeof r.subject!=='string'||!Object.prototype.hasOwnProperty.call(teachingSubjects,r.subject)||!isTownCharacter(r.teacher)||!isTownCharacter(r.learner)||!date(r.attemptedAt)||Date.parse(r.attemptedAt)>now)continue;
  const subject=r.subject as TeachingSubject,def=teachingSubjects[subject];
  if(!lessonPair(subject,r.teacher,r.learner)||!(def.areas as readonly unknown[]).includes(r.area)||!['considered','wait','declined','accepted','interrupted','completed'].includes(String(r.result)))continue;
  const tip=typeof r.tip==='string'&&Object.prototype.hasOwnProperty.call(def.tips,r.tip)?r.tip:undefined;
  const agreement=tip&&text(r.offer)&&text(r.reply)&&date(r.agreedAt)&&Date.parse(r.agreedAt)>=Date.parse(r.attemptedAt)&&Date.parse(r.agreedAt)<=now;
  const completed=agreement&&date(r.startedAt)&&date(r.completedAt)&&Date.parse(r.startedAt)>=Date.parse(r.agreedAt as string)&&Date.parse(r.completedAt)-Date.parse(r.startedAt)>=45000&&Date.parse(r.completedAt)<=now;
  if((r.result==='accepted'||r.result==='completed')&&!agreement||r.result==='completed'&&!completed)continue;
  lessons.push({id:r.id,subject,teacher:r.teacher,learner:r.learner,area:r.area as string,attemptedAt:r.attemptedAt,result:r.result as LessonRecord['result'],...(tip?{tip}:{}),...(text(r.offer)?{offer:r.offer.trim()}:{}),...(text(r.reply)?{reply:r.reply.trim()}:{}),...(agreement?{agreedAt:r.agreedAt as string}:{}),...(completed?{startedAt:r.startedAt as string,completedAt:r.completedAt as string}:{})});
 }
 if(Array.isArray(v.practice))for(const p of v.practice.slice(-160)){
  if(!isRecord(p)||typeof p.id!=='string'||!p.id||p.id.length>180||practice.some(r=>r.id===p.id)||!date(p.at)||Date.parse(p.at)>now||typeof p.area!=='string'||typeof p.pose!=='string')continue;
  const lesson=lessons.find(l=>l.id===p.lessonId&&l.result==='completed'&&l.learner===p.learner&&l.subject===p.subject&&Date.parse(l.completedAt!)<Date.parse(p.at as string));
  if(!lesson||!practiceMatches(lesson.subject,p.pose,p.area))continue;
  practice.push({id:p.id,lessonId:lesson.id,learner:lesson.learner,subject:lesson.subject,at:p.at,area:p.area,pose:p.pose});
 }
 const kept=[...lessons.filter(l=>l.result==='completed').slice(-100),...lessons.filter(l=>l.result!=='completed').slice(-60)].sort((a,b)=>Date.parse(a.attemptedAt)-Date.parse(b.attemptedAt));
 return {lessons:kept,practice:practice.filter(p=>kept.some(l=>l.id===p.lessonId))};
}
export function practiceMatches(subject:TeachingSubject,pose:string,area:string){
 return subject==='sketch'?pose==='sketch':subject==='reading'?pose==='read':pose==='think'&&area==='workshop';
}
export function teachingTip(lesson:Pick<LessonRecord,'subject'|'tip'>){const tips=teachingSubjects[lesson.subject].tips;return lesson.tip?(tips as Record<string,string>)[lesson.tip]:undefined;}
export function recordLessonPractice(state:ResidentLessons,learner:TownCharacter,pose:string,area:string,id:string,zone:string,now=Date.now()){
 const day=journalClock(new Date(now),zone).date;
 const lesson=[...state.lessons].reverse().find(l=>l.result==='completed'&&l.learner===learner&&Date.parse(l.completedAt!)<now&&practiceMatches(l.subject,pose,area));
 if(!lesson||state.practice.some(p=>p.id===id||p.learner===learner&&p.subject===lesson.subject&&journalClock(new Date(p.at),zone).date===day))return state;
 return {...state,practice:[...state.practice,{id,lessonId:lesson.id,learner,subject:lesson.subject,at:new Date(now).toISOString(),pose,area}].slice(-160)};
}
export function lessonContext(state:ResidentLessons,learner:TownCharacter){
 return state.lessons.filter(l=>l.result==='completed'&&l.learner===learner).slice(-3).map(l=>`I practiced ${teachingSubjects[l.subject].title.toLowerCase()} with ${townCharacterName(l.teacher)}. Their tip: ${teachingTip(l)} I later practiced this activity in ${state.practice.filter(p=>p.lessonId===l.id).length} recorded practice sessions. This is a little experience, not mastery.`);
}
export function lessonActivityWeight(raw:unknown,learner:TownCharacter,pose:string){
 const s=validateResidentLessons(raw);return s.lessons.some(l=>l.result==='completed'&&l.learner===learner&&teachingSubjects[l.subject].pose===pose&&s.practice.filter(p=>p.learner===learner&&p.subject===l.subject).length<3)?1.35:1;
}
export function readTeachingOffer(raw:string,subject:TeachingSubject){try{const v=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));if(!isRecord(v)||!['offer','wait'].includes(String(v.action))||!text(v.text))return;if(v.action==='offer'&&(typeof v.tip!=='string'||!Object.prototype.hasOwnProperty.call(teachingSubjects[subject].tips,v.tip)))return;return {action:v.action as 'offer'|'wait',text:v.text.trim(),tip:v.tip as string|undefined};}catch{return;}}
export function readTeachingReply(raw:string){try{const v=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));return isRecord(v)&&['join','decline'].includes(String(v.choice))&&text(v.text)?{choice:v.choice as 'join'|'decline',text:v.text.trim()}:undefined;}catch{return;}}
