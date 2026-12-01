import type {RoomState} from '../core/companionRoom';
import {validateResidentLessons,teachingSubjects,teachingTip} from '../core/residentTeaching';
import {townCharacterName} from '../core/townCharacters';

export default function ResidentLessons({room}:{room:RoomState}){
 const state=validateResidentLessons(room.residentLessons),completed=state.lessons.filter(l=>l.result==='completed').slice(-12).reverse();
 if(!completed.length)return null;
 return <section aria-label="Learning from friends"><h3>Learning from friends</h3><p>Small lessons and real practice, at their own pace.</p>{completed.map(l=><article className="town-project-card" key={l.id}>
  <strong>{teachingSubjects[l.subject].title}</strong><p>{townCharacterName(l.teacher)} taught {townCharacterName(l.learner)}</p><p>{teachingTip(l)}</p>
  <p>{state.practice.filter(p=>p.lessonId===l.id).length} later practice {state.practice.filter(p=>p.lessonId===l.id).length===1?'session':'sessions'} · beginning experience</p>
  <details><summary>Their own words</summary><p>{l.offer}</p><p>{l.reply}</p></details>
 </article>)}</section>;
}
