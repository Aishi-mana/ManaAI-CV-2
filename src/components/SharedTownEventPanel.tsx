import {harvestSupperMenu} from '../core/harvestSupper';
import {festivalSupplyPrice} from '../core/townEconomy';
import {useEffect,useState} from 'react';
import {sharedEventDefinitions,type SharedTownEvent} from '../core/sharedTownEvents';
import {townCharacterName} from '../core/townCharacters';
export type SharedEventControls={events:readonly SharedTownEvent[];schedule:(date:string,definition?:string)=>void;rsvp:(id:string,value:SharedTownEvent['aishi'])=>void;feedback:string;join?:(event:SharedTownEvent)=>void;help?:(event:SharedTownEvent,task:string)=>void};
export default function SharedTownEventPanel({events,schedule,rsvp,feedback,join,help}:SharedEventControls){
 const [definition,setDefinition]=useState('winter-lantern'),active=events.find(e=>e.definition===definition&&!['completed','missed'].includes(e.status)),[date,setDate]=useState(active?.date??'');
 useEffect(()=>{setDate(active?.date??'');},[definition,active?.id,active?.date]);
 return <section className="shared-town-events" aria-label="Shared town stories"><h4>Town stories</h4><p>Plan together, prepare over several days, and share an evening in town. Supplies come from the town festival fund; check Wallet to see its balance or contribute.</p>
 {events.filter(e=>!['completed','missed'].includes(e.status)).concat(events.filter(e=>['completed','missed'].includes(e.status)).slice(-2)).sort((a,b)=>a.date.localeCompare(b.date)).map(event=>{const d=sharedEventDefinitions[event.definition],completed=event.tasks.filter(t=>t.completedAt).length;return <article className="town-project-card" key={event.id}>
  <h5>{event.definition==='spring-picnic'?'🌸':event.definition==='summer-music'?'🎵':event.definition==='autumn-harvest'?'🍂':'🏮'} {d.title}</h5><p><time dateTime={event.date}>{event.date}</time> · 18:00–20:00 · {event.venue==='cafe'?'Coffee Shop · weather shelter':event.venue==='park'||d.outdoorVenue==='park'&&!event.venue?'Park':'Town Square'}</p>
  <p role="status">{event.status==='preparing'?`Preparing · ${completed}/${d.tasks.length} tasks finished`:event.status==='ready'?'Everything is ready for the evening':event.status==='gathering'?'Friends are walking over / gathering':event.status==='completed'?'A shared evening to remember':'The evening passed without a recorded gathering'}</p>
  {event.postponements>0&&<p>Moved to the next evening because preparations needed more time.</p>}
  {event.definition==='summer-music'&&<p>Nova’s short chime set needs a completed rehearsal and an audience in the same venue. Listen at the gathering using town sound settings. No food or singing is promised.</p>}
  {d.food&&<p>{event.supper?`Ready to share: ${harvestSupperMenu(event.supper)} · 12 portions from four delivered baskets.`:`Preparation waits for four unused food baskets delivered to Bram, including ${d.food.requiredCrop==='strawberry'?'strawberries':'carrots'}. During preparation week, unused food baskets are saved for this story. The food uses only the actual delivered crops and water.`}</p>}
  {event.invitation&&<blockquote><p>{event.invitation}</p><footer>Edda</footer></blockquote>}
  <ol>{d.tasks.map(task=>{const saved=event.tasks.find(t=>t.id===task.id);return <li key={task.id}><strong>{task.title}</strong> · {task.cost??festivalSupplyPrice[task.id]??0} coins for supplies · {townCharacterName(task.owner)}<br/><small>{saved?.completedAt?'Finished':saved?.acceptedAt?'Agreed · walking / preparing':task.after.some(id=>!event.tasks.find(t=>t.id===id)?.completedAt)?'Waiting for earlier preparations':`${task.daysBefore} days before · not agreed yet`}</small>{saved?.reply&&<p>{saved.reply}</p>}{help&&event.status==='preparing'&&saved?.acceptedAt&&!saved.completedAt&&<button className="btn" onClick={()=>help(event,task.id)}>Walk over to help</button>}</li>;})}</ol>
  {!['completed','missed'].includes(event.status)&&<div className="town-event-actions" role="group" aria-label="Festival invitation"><button className="btn" aria-pressed={event.aishi==='going'} onClick={()=>rsvp(event.id,'going')}>I’d like to come</button><button className="btn" aria-pressed={event.aishi==='declined'} onClick={()=>rsvp(event.id,'declined')}>Sit this one out</button>{event.status==='gathering'&&join&&<button className="btn" onClick={()=>join(event)}>Walk over and join</button>}</div>}
  {event.status==='completed'&&<p>Attended: {event.attendees?.map(id=>id==='aishi'?'Aishi':townCharacterName(id)).join(', ')}.</p>}
 </article>;})}
 <label>Town story <select value={definition} onChange={e=>setDefinition(e.target.value)}>{Object.values(sharedEventDefinitions).map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
 {(!active||!active.tasks.some(t=>t.acceptedAt))&&<form onSubmit={e=>{e.preventDefault();schedule(date,definition);}}><label>{sharedEventDefinitions[definition].title} date <input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label><button className="btn">Plan this evening</button><small>Preparations start in the week before the festival. Your RSVP does not move your avatar or count as attendance.</small></form>}
 {feedback&&<p role="status">{feedback}</p>}
 </section>;
}
