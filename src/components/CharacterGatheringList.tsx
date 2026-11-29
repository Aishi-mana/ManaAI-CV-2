import {sharedEventDefinitions} from '../core/sharedTownEvents';
import {journalClock} from '../core/clock';
import {townCharacterName} from '../core/townCharacters';
import {gatheringParticipants,type CharacterGathering} from '../core/characterGatherings';
export default function CharacterGatheringList({plans,timeZone,date,onCancel}:{onCancel?:(id:string)=>void;plans:readonly CharacterGathering[];timeZone:string;date?:string}){
 const format=new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium',timeStyle:'short'});
 const selected=plans.filter(plan=>!date||journalClock(new Date(plan.startsAt),timeZone).date===date).slice().sort((a,b)=>b.startsAt.localeCompare(a.startsAt)).slice(0,12);
 return <section aria-label="Character gatherings"><h4>Character gatherings</h4><p>Optional one-time plans. Changes wait for everyone to agree.</p>
  {selected.length?selected.map(plan=><article className="town-project-card" key={plan.id}>
   <strong>{plan.title}</strong><p>Hosted by {townCharacterName(plan.host)} · With {gatheringParticipants(plan).filter(id=>id!==plan.host).map(townCharacterName).join(', ')||'No accepted guests'} · {plan.kind==='cafe'?'Coffee Shop':'Park'}{plan.status==='pending'?' · Original offer':''}</p>
   <time dateTime={plan.startsAt}>{format.format(new Date(plan.startsAt))}</time>
   {plan.afterEvent&&<aside><strong>After {sharedEventDefinitions[plan.afterEvent.definition].title}</strong><p>A follow-up between two recorded attendees. The original event is not being repeated.</p></aside>}
   {plan.friendship&&<aside aria-label="Friendship routine choice"><strong>{plan.friendship.mode==='lunch'?'Making time for a lunchtime café break':'Revisiting a familiar shared activity'}</strong><p>{townCharacterName(plan.host)}: {plan.friendship.reason}</p>{plan.friendship.projects&&<p>Returning to unfinished projects together · progress is recorded only after the activity finishes.</p>}{plan.friendship.habit&&<p>A familiar {plan.friendship.habit.time} outing · {plan.friendship.habit.sessions} completed occasions. Each new occasion is optional.</p>}<small>A one-time free-time choice based on remembered experiences; fresh agreement is required for changes. Work and sleep keep priority.</small></aside>}
   <p role={plan.status==='pending'?'status':undefined}>{plan.status==='pending'?'Discussing a change · Not agreed yet':plan.status==='planned'?'Agreed · Waiting for the time':plan.status==='going'?'Walking to meet / spending time together':plan.status==='completed'?'Shared activity completed':'Declined / cancelled / missed'}{plan.reason?` · ${plan.reason}`:''}</p>
   {plan.change&&<aside aria-label="Changed gathering plan"><p>Originally: {plan.change.original.kind==='cafe'?'Café catch-up':plan.change.original.kind==='read'?'Park reading':'Park sketching'} · {format.format(new Date(plan.change.original.startsAt))}</p>
    {plan.status==='pending'&&plan.change.candidate&&<p>Suggested alternative: {plan.change.candidate.kind==='cafe'?'Café catch-up':plan.change.candidate.kind==='read'?'Park reading':'Park sketching'} · {format.format(new Date(plan.change.candidate.startsAt))}. Waiting for fresh replies from everyone.</p>}
    <details><summary>Changes and replies</summary><p>{townCharacterName(plan.host)} · Original invitation: {plan.change.originalMessage}</p><p>{townCharacterName(plan.guest)} · Original reply: {plan.change.originalReply}</p>{plan.change.messages.map((message,index)=><p key={index}>{townCharacterName(message.speaker)} · {message.decision==='alternative'?'Offered an alternative':message.decision==='propose'?'Suggested a change':message.decision==='accept'?'Accepted':'Declined'}: {message.text}{message.slot?` · ${format.format(new Date(message.slot.startsAt))}`:''}</p>)}</details>
   </aside>}
   {plan.group&&plan.status==='completed'&&<p>Attended: {plan.attendees?.map(id=>id==='aishi'?'Aishi':townCharacterName(id)).join(', ')}</p>}
   {onCancel&&(plan.status==='pending'||plan.status==='planned'||plan.status==='going')&&<button className="btn" onClick={()=>onCancel(plan.id)}>Cancel gathering</button>}
   <details><summary>{plan.group?'Invitations and replies':'Invitation and reply'}</summary><p>{townCharacterName(plan.host)}: {plan.message}</p>{plan.group?plan.invitations?.map(reply=><p key={reply.guest}>{townCharacterName(reply.guest)} · {reply.accepted?'Accepted':plan.status==='pending'&&plan.guests?.includes(reply.guest)?'Suggested a change':'Declined'}: {reply.reply}</p>):<p>{townCharacterName(plan.guest)}: {plan.reply}</p>}</details>
  </article>):<p>No character-organized gatherings{date?' on this date':' yet'}.</p>}
 </section>;
}
