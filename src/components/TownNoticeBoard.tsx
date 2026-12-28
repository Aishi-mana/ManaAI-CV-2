import CharacterGatheringList from './CharacterGatheringList';
import {useState} from 'react';
import {ROOM_CONTACTS,pendingHostVisit,pendingVisitRequest,type PhoneMessage,type RoomContact} from '../core/roomPhone';
import TownEventGrid,{type TownEventGridProps} from './TownEventGrid';
import {townGuestbookNote,type TownGuestbookVisit} from '../core/townGuestbook';
import TownDecorationControls from './TownDecorationControls';
import type {TownDecorationSettings} from '../core/townFestivities';
import {townEventsForMonth} from '../core/townEvents';
import {SceneInteractionDialog} from './SceneInteraction';
import {townPublicCreations,TOWN_PUBLIC_CREATION_CAPACITY,type TownPersonalGoal} from '../core/townPersonalGoals';
import type {SharedMemory} from '../core/residentRelationships';
import {sharedEventDefinitions,type SharedTownEvent} from '../core/sharedTownEvents';
import {townProjectDefinitions,type ResidentTownProjects} from '../core/residentTownProjects';
import ProjectCreationView from './ProjectCreationView';
import {townCharacterName} from '../core/townCharacters';
import {journalClock} from '../core/clock';
import {buildTownChronicle,chronicleGroupSummary,chronicleGroupTitle,mergeTownChronicle,TOWN_CHRONICLE_PAGE_SIZE,type TownChronicleEntry} from '../core/townChronicle';


export type TownNoticePlans=TownEventGridProps&{
 decorationSettings:TownDecorationSettings;
 onDecorationChange:(settings:TownDecorationSettings)=>void;
 messages:PhoneMessage[];
 meetup?:RoomContact;
 meetupPlace:'park'|'cafe';
 meetupStarted:boolean;
 sleeping:boolean;
 timeZone:string;
 guestbookEntries:readonly TownGuestbookVisit[];
 personalGoals:readonly TownPersonalGoal[];
 sharedMemories?:readonly SharedMemory[];
 sharedTownEvents:readonly SharedTownEvent[];
 residentTownProjects?:ResidentTownProjects;
 townChronicle:readonly TownChronicleEntry[];
 onSetTownCreationDisplay:(id:string,display:boolean)=>boolean;
};

export default function TownNoticeBoard({messages,meetup,meetupPlace,meetupStarted,sleeping,timeZone,guestbookEntries,decorationSettings,onDecorationChange,personalGoals,sharedMemories,sharedTownEvents,residentTownProjects,townChronicle,onSetTownCreationDisplay,...calendar}:TownNoticePlans){
 const [open,setOpen]=useState(false);
 const [page,setPage]=useState<'notices'|'guestbook'|'decorations'|'creations'|'chronicle'>('notices');
 const [chroniclePage,setChroniclePage]=useState(0);
 const [chronicleFilter,setChronicleFilter]=useState<'all'|'gatherings'|'projects'|'display'|'overlap'>('all');
 const [chronicleSearch,setChronicleSearch]=useState('');
 const home=pendingVisitRequest(messages);
 const host=pendingHostVisit(messages);
 const time=new Intl.DateTimeFormat(undefined,{timeZone,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
 const guestbookDate=new Intl.DateTimeFormat(undefined,{dateStyle:'long',timeZone:'UTC'});
 const displayed=townPublicCreations(personalGoals),displayedIds=new Set(displayed.map(goal=>goal.id));
 const finishedPages=personalGoals.filter(goal=>!!goal.completedAt&&!!goal.creation).slice().sort((a,b)=>Date.parse(b.completedAt!)-Date.parse(a.completedAt!));
 const atCapacity=displayed.length>=TOWN_PUBLIC_CREATION_CAPACITY;
 const chronicle=mergeTownChronicle(townChronicle,buildTownChronicle({sharedTownEvents,characterGatherings:calendar.characterGatherings,residentTownProjects,personalGoals,sharedMemories}));
 const normalizedChronicleSearch=chronicleSearch.trim().toLocaleLowerCase();
 const filteredChronicle=chronicle.filter(entry=>{
  const typeMatches=chronicleFilter==='all'||chronicleFilter==='gatherings'&&(entry.kind==='celebration'||entry.kind==='resident-group')||chronicleFilter==='projects'&&entry.kind==='resident-project'||chronicleFilter==='display'&&entry.kind==='resident-display'||chronicleFilter==='overlap'&&entry.kind==='resident-encounter';
  if(!typeMatches||!normalizedChronicleSearch)return typeMatches;
  const people=entry.kind==='celebration'||entry.kind==='resident-group'?entry.attendees:entry.kind==='resident-project'||entry.kind==='resident-display'?entry.contributors:entry.participants;
  const names=people.map(id=>id==='aishi'?'Aishi':townCharacterName(id)).join(' ');
  const publicText=entry.kind==='celebration'?`${sharedEventDefinitions[entry.definition].title} ${entry.venue} ${names} ${entry.preparations.map(item=>`${townCharacterName(item.owner)} ${sharedEventDefinitions[entry.definition].tasks.find(task=>task.id===item.taskId)?.title??''}`).join(' ')}`:
   entry.kind==='resident-group'?`${entry.tradition?'familiar group tradition ':''}${chronicleGroupTitle(entry)} ${chronicleGroupSummary(entry)} ${entry.venue} ${names}`:
   entry.kind==='resident-project'?`${townProjectDefinitions[entry.definition].title} Manaverse Park ${names}`:
   entry.kind==='resident-display'?`${entry.title} Town Hall ${names}`:
   `Residents overlapped at ${entry.place} ${names}`;
  return publicText.toLocaleLowerCase().includes(normalizedChronicleSearch);
 });
 const chroniclePageCount=Math.max(1,Math.ceil(filteredChronicle.length/TOWN_CHRONICLE_PAGE_SIZE)),visibleChroniclePage=Math.min(chroniclePage,chroniclePageCount-1),visibleChronicle=filteredChronicle.slice(visibleChroniclePage*TOWN_CHRONICLE_PAGE_SIZE,(visibleChroniclePage+1)*TOWN_CHRONICLE_PAGE_SIZE);
 const chronicleDate=new Intl.DateTimeFormat(undefined,{dateStyle:'long',timeZone:'UTC'});
 const meetupName=meetupPlace==='cafe'?'Coffee Shop':'Park';
 const notices=[
  ...(meetup?[{id:meetupPlace,title:`${meetupName} meetup with ${ROOM_CONTACTS[meetup].name}`,place:meetupPlace==='cafe'?'Coffee Shop':'Manaverse Park',
   status:meetupStarted?'In progress':'When both arrive',scheduledFor:undefined}]:[]),
  ...[home&&{id:'home',title:`Visit with ${ROOM_CONTACTS[home.contact].name}`,place:'Mana’s Living Space',
   status:sleeping?'Waiting for Mana to wake up':'Proposed',scheduledFor:home.scheduledFor},
  host&&{id:'host',title:host.kind==='library-story-invite'?'Lyra’s framed-note story':`Visit with ${ROOM_CONTACTS[host.contact].name}`,
   place:host.contact==='luna'?'Luna’s Home':'Lyra’s Library',
   status:host.confirmed?'Confirmed':sleeping?'Waiting for Mana to wake up':'Proposed',scheduledFor:host.scheduledFor}]
   .filter(notice=>notice!==undefined),
 ].sort((a,b)=>(a.scheduledFor??'').localeCompare(b.scheduledFor??''));

 return <>
  <button type="button" className="town-notice-button" aria-expanded={open} aria-label="Notice board" onClick={()=>setOpen(value=>!value)}>
   <span aria-hidden="true">Notice board</span>
  </button>
  {open&&<SceneInteractionDialog title="Town notice board" onClose={()=>setOpen(false)}><div className="town-notice-panel">
   <div className="town-notice-pages" role="group" aria-label="Town Hall pages">
    <button className="btn" type="button" aria-pressed={page==='notices'} onClick={()=>setPage('notices')}>Notices</button>
    <button className="btn" type="button" aria-pressed={page==='guestbook'} onClick={()=>setPage('guestbook')}>Guestbook</button>
    <button className="btn" type="button" aria-pressed={page==='decorations'} onClick={()=>setPage('decorations')}>Decorations</button>
    <button className="btn" type="button" aria-pressed={page==='creations'} onClick={()=>setPage('creations')}>Art display</button>
    <button className="btn" type="button" aria-pressed={page==='chronicle'} onClick={()=>setPage('chronicle')}>Town chronicle</button>
   </div>
   {page==='creations'?<section className="town-public-creations" aria-label="Public town art display">
    <h4>Town Hall art display</h4>
    <p>Show a saved project page here for the town to see. Its creator and contributor credits stay with it. Displayed pages remain up until you take them down; up to {TOWN_PUBLIC_CREATION_CAPACITY} pages fit.</p>
    <p>{displayed.length} / {TOWN_PUBLIC_CREATION_CAPACITY} displayed</p>
    {displayed.length?displayed.map(goal=><article className="town-public-creation" key={goal.id}>
     <p className="town-public-creation-byline">Displayed by Aishi · created by {goal.creation?.credits?.map(townCharacterName).join(' & ')??townCharacterName(goal.owner)}</p>
     {goal.creation&&<ProjectCreationView creation={goal.creation} owner={goal.owner}/>}
     <button className="btn" type="button" onClick={()=>onSetTownCreationDisplay(goal.id,false)}>Take down</button>
    </article>):<p>No pages are on display yet.</p>}
    <details className="town-public-creation-picker"><summary>Choose a finished page to display</summary>
     {finishedPages.length?finishedPages.map(goal=><div className="town-public-creation-option" key={goal.id}>
      <span><strong>{goal.creation?.title}</strong><small>{goal.creation?.credits?.map(townCharacterName).join(' & ')??townCharacterName(goal.owner)}{displayedIds.has(goal.id)?' · On display':''}</small></span>
      {displayedIds.has(goal.id)?<button className="btn" type="button" onClick={()=>onSetTownCreationDisplay(goal.id,false)}>Take down</button>:
       <button className="btn" type="button" disabled={atCapacity} onClick={()=>onSetTownCreationDisplay(goal.id,true)}>Display page</button>}
     </div>):<p>Finished project pages will appear here when they have been saved.</p>}
    </details>
   </section>:page==='chronicle'?<section className="town-chronicle" aria-label="Town chronicle">
    <h4>Public town history</h4>
    <p>Completed public celebrations, resident-led group plans, park improvements, and recorded public co-presence, using only saved attendance and activity records.</p>
    <div className="town-chronicle-filters">
     <label>Show <select value={chronicleFilter} onChange={event=>{setChronicleFilter(event.target.value as typeof chronicleFilter);setChroniclePage(0);}}>
      <option value="all">All public history</option><option value="gatherings">Gatherings</option><option value="projects">Town projects</option><option value="display">Art display changes</option><option value="overlap">Schedule overlaps</option>
     </select></label>
     <label>Search <input type="search" value={chronicleSearch} onChange={event=>{setChronicleSearch(event.target.value);setChroniclePage(0);}} placeholder="Place, resident, or title" /></label>
    </div>
    {filteredChronicle.length>TOWN_CHRONICLE_PAGE_SIZE&&<nav className="town-chronicle-controls" aria-label="Town history pages">
     <button className="btn" type="button" disabled={visibleChroniclePage===0} onClick={()=>setChroniclePage(Math.max(0,visibleChroniclePage-1))}>Newer entries</button>
     <span aria-live="polite">Showing {visibleChroniclePage*TOWN_CHRONICLE_PAGE_SIZE+1}–{Math.min((visibleChroniclePage+1)*TOWN_CHRONICLE_PAGE_SIZE,filteredChronicle.length)} of {filteredChronicle.length}</span>
     <button className="btn" type="button" disabled={visibleChroniclePage>=chroniclePageCount-1} onClick={()=>setChroniclePage(Math.min(chroniclePageCount-1,visibleChroniclePage+1))}>Older entries</button>
    </nav>}
    {filteredChronicle.length?visibleChronicle.map(entry=>{
     if(entry.kind==='resident-group'){
      const day=journalClock(new Date(entry.at),timeZone).date;
      return <article className="town-chronicle-entry" key={entry.id}>
       <h5>{entry.tradition?'A familiar group plan returned':chronicleGroupTitle(entry)}</h5>
       <time dateTime={day}>{chronicleDate.format(new Date(`${day}T12:00:00Z`))}</time>
       <p>{entry.venue} · Present: {entry.attendees.map(id=>id==='aishi'?'Aishi':townCharacterName(id)).join(', ')}</p>
       <p>{entry.tradition?`The same residents completed this ${chronicleGroupTitle(entry).toLowerCase()} after two earlier completed gatherings with the same group and activity. This records a repeated pattern, not a standing plan or proof that everyone enjoyed each occasion.`:chronicleGroupSummary(entry)}</p>
      </article>;
     }
     if(entry.kind==='resident-project'){
      const day=journalClock(new Date(entry.at),timeZone).date;
      return <article className="town-chronicle-entry" key={entry.id}>
       <h5>{townProjectDefinitions[entry.definition].title}</h5>
       <time dateTime={day}>{chronicleDate.format(new Date(`${day}T12:00:00Z`))}</time>
       <p>Manaverse Park · Completed by {entry.contributors.map(townCharacterName).join(', ')}</p>
       <p>The residents completed this shared public improvement.</p>
      </article>;
     }
     if(entry.kind==='resident-encounter'){
      const day=journalClock(new Date(entry.at),timeZone).date;
      return <article className="town-chronicle-entry" key={entry.id}>
       <h5>Residents overlapped at {entry.place}</h5>
       <time dateTime={day}>{chronicleDate.format(new Date(`${day}T12:00:00Z`))}</time>
       <p>Present: {entry.participants.map(townCharacterName).join(', ')}</p>
       <p>Their scheduled free time overlapped in this public place. No conversation or specific activity was recorded.</p>
      </article>;
     }
     if(entry.kind==='resident-display'){
      const day=journalClock(new Date(entry.at),timeZone).date;
      return <article className="town-chronicle-entry" key={entry.id}>
       <h5>{entry.action==='displayed'?'A shared project page joined the public display':'A shared project page was taken down'}</h5>
       <time dateTime={day}>{chronicleDate.format(new Date(`${day}T12:00:00Z`))}</time>
       <p>Town Hall · {entry.action==='displayed'?'Displayed by Aishi':'Taken down by Aishi'} · “{entry.title}”</p>
       <p>Page credit: {entry.contributors.map(townCharacterName).join(', ')}. The Chronicle records the display change, not who viewed the page or what they thought of it.</p>
      </article>;
     }
     const definition=sharedEventDefinitions[entry.definition];
     return <article className="town-chronicle-entry" key={entry.id}>
      <h5>{definition.title}</h5>
      <time dateTime={entry.day}>{chronicleDate.format(new Date(entry.day+'T12:00:00Z'))}</time>
      <p>{entry.venue} · Present: {entry.attendees.map(id=>id==='aishi'?'Aishi':townCharacterName(id)).join(', ')||'No attendance recorded'}</p>
      {entry.preparations.length>0&&<details><summary>Recorded preparations</summary><ul>{entry.preparations.map(item=>{const task=definition.tasks.find(candidate=>candidate.id===item.taskId);return task?<li key={item.taskId}>{townCharacterName(item.owner)} · {task.title}</li>:null;})}</ul></details>}
     </article>;
    }):<p>{chronicle.length?'No public history matches this filter.':'No completed public town history has been recorded yet.'}</p>}
   </section>:page==='guestbook'?(
    <section className="town-guestbook" aria-label="Guestbook">
     {guestbookEntries.length===0?<p>Entries appear here after characters attend a Town Square event.</p>:
      guestbookEntries.map(visit=><article key={JSON.stringify([visit.date,visit.id])}>
       <h4>{visit.title}</h4>
       <time dateTime={visit.date}>{guestbookDate.format(new Date(visit.date+'T12:00:00Z'))}</time>
       {visit.guests.map(guest=><blockquote key={guest}>
        <p>{townGuestbookNote(guest,visit)}</p>
        <footer>{guest}</footer>
       </blockquote>)}
      </article>)}
    </section>
   ):page==='decorations'?<TownDecorationControls settings={decorationSettings} onChange={onDecorationChange} clock={calendar.townEventClock}
    events={townEventsForMonth(calendar.townEventClock.date.slice(0,7),calendar.customTownEvents,calendar.townEventClock).filter(event=>event.active)}/>:<>
   <h4>Town Square events</h4>
   {open&&<TownEventGrid {...calendar} gatheringTimeZone={timeZone}/>}
   <CharacterGatheringList onCancel={calendar.onCancelCharacterGathering} plans={calendar.characterGatherings??[]} timeZone={timeZone}/>
   <h4>Meetups and visits</h4>
   {notices.length===0?<p>No upcoming meetups or visits.</p>:<ul>
    {notices.map(notice=><li key={notice.id}>
     <strong>{notice.title}</strong>
     <div>{notice.place} · {notice.status}</div>
     {notice.scheduledFor&&<time dateTime={notice.scheduledFor}>{time.format(new Date(notice.scheduledFor))}</time>}
    </li>)}
   </ul>}
   </>}
  </div></SceneInteractionDialog>}
 </>;
}
