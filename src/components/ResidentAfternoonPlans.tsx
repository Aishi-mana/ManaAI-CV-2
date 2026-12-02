import {townCharacterName} from '../core/townCharacters';
import type {ResidentAfternoons} from '../core/residentAfternoons';
import {interestSummary,interestNote,interestTopics} from '../core/residentInterests';
import {activeInterestDirections,interestDirectionPaths} from '../core/interestDirections';
export default function ResidentAfternoonPlans({state,timeZone}:{state?:ResidentAfternoons;timeZone:string}){
 const plans=state?.plans.slice(-12).reverse()??[];
 const format=new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium',timeStyle:'short'});
 const directions=activeInterestDirections(state,undefined);
 return <section aria-label="Residents' own afternoon plans"><h4>A little time for themselves</h4><p>Residents choose freely when their afternoon is available.</p>{directions.length>0&&<section aria-label="Personal interest directions"><h4>Personal directions for now</h4>{directions.map(d=><article key={d.id}><strong>{townCharacterName(d.owner)} · {interestTopics[d.topic]} · {interestDirectionPaths[d.path]}</strong><p>{d.reason}</p><small>A personal intention, open to change.</small></article>)}</section>}{plans.length?plans.map(p=>{
  const previous=p.choice.step&&state?.plans.find(source=>source.id===p.choice.step!.sourceId&&source.owner===p.owner&&source.status==='completed');
  const note=state&&p.status==='completed'&&interestNote(state,p.owner,p.id);
  const perspective=p.perspective;
  return <article className="town-project-card" key={p.id}><strong>{townCharacterName(p.owner)} · {p.choice.title}</strong><p>{p.reason}</p><small>{format.format(new Date(p.createdAt))} · {p.choice.area==='park'?'Park':'At home'}<br/>{p.status==='doing'?'On the way / spending time':p.status==='completed'?'Finished a short session':'Interrupted · Did not finish'}{p.choice.continueFrom?' · Revisiting an earlier plan':''}</small>{previous&&<p>Returning to: {previous.choice.title}</p>}{perspective&&<p>{townCharacterName(perspective.friend)} said: “{perspective.reply}”<br/>{perspective.approach==='aside'?'Chose to set this perspective aside':perspective.approach==='adapt'?'Chose to adapt this perspective':'Chose to try this perspective'} · {perspective.focus}</p>}{note&&<p><strong>A thought to keep</strong><br/>{note}</p>}{p.choice.interest&&state&&interestSummary(state,p.owner,timeZone).filter(r=>r.topic===p.choice.interest).map(r=><p key={r.topic}>Now: {r.status} · {r.reason}</p>)}</article>;
 }):<p>No personal afternoon plans yet.</p>}</section>;
}
