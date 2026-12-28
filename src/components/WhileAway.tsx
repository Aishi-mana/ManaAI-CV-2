import {createPortal} from 'react-dom';
import {mobileResidentIds,residentProfiles} from '../core/residentProfiles';
import {townCharacterName} from '../core/townCharacters';
import {manaversePlaces} from './ManaverseMap';
import type {AwayReport} from '../core/manaverseReturn';
import {useManaverseSceneViewport} from './SceneInteraction';
export default function WhileAway({report,onDismiss}:{report?:AwayReport;onDismiss?:()=>void}){
 const {marker,pane,sceneOverlayStyle}=useManaverseSceneViewport();
 if(!report||onDismiss&&report.dismissed)return <span ref={marker} hidden/>;
 const minutes=Math.floor((Date.parse(report.to)-Date.parse(report.from))/60000),duration=minutes<60?`${minutes} minutes`:minutes<1440?`${Math.floor(minutes/60)} hours`:`${Math.floor(minutes/1440)} days`;
 const date=new Intl.DateTimeFormat(undefined,{timeZone:report.timeZone,dateStyle:'medium',timeStyle:'short'});
 const eventTime=new Intl.DateTimeFormat(undefined,{timeZone:report.timeZone,dateStyle:'short',timeStyle:'short'}),visibleActivities=report.activities.slice(-12);
 return <><span ref={marker} hidden/>{pane&&sceneOverlayStyle&&createPortal(<div className="manaverse-away-summary-layer" style={sceneOverlayStyle} data-scene-interaction-overlay onWheel={event=>event.stopPropagation()}><aside className="manaverse-away-summary" aria-label="While you were away">
  <details><summary>While you were away · {duration}</summary>
   <p>Routine update for {date.format(new Date(report.to))}.</p>
   <ul><li>Mana: {report.sleeping?'Resting in bed':`Current routine at ${manaversePlaces[report.targets.mana]}`}.</li>
    <li>Luna: Current routine at {manaversePlaces[report.targets.luna]}.</li><li>Lyra: Current routine at {manaversePlaces[report.targets.lyra]}.</li>
    {mobileResidentIds.map(id=>report.targets[id]&&<li key={id}>{residentProfiles[id].name}: Current routine at {manaversePlaces[report.targets[id]!] }.</li>)}
    <li>Pet Bot: {report.sleeping?'Charging at home':'At home, ready to roam'}.</li></ul>
   {report.energyAdded>0&&<p>Scheduled night-rest allowance: +{report.energyAdded} energy for Mana.</p>}
   {report.completedGatherings>0&&<p>{report.completedGatherings} already agreed resident {report.completedGatherings===1?'plan was':'plans were'} completed while the town was away.</p>}
   {!!report.completedTownEvents&&<p>{report.completedTownEvents} fully prepared town {report.completedTownEvents===1?'celebration was':'celebrations were'} completed while the town was away.</p>}
   {report.missedGatherings>0&&<p>{report.missedGatherings} gathering {report.missedGatherings===1?'was':'were'} missed or interrupted.</p>}
   {report.expiredVisits>0&&<p>{report.expiredVisits} old visit {report.expiredVisits===1?'plan expired':'plans expired'}.</p>}
   {report.offlineProjectSessions>0&&<p>Volunteer crews completed {report.offlineProjectSessions} shared project {report.offlineProjectSessions===1?'work session':'work sessions'} while the town was away.</p>}
   {!!report.offlinePersonalProjectSessions&&<p>Residents completed {report.offlinePersonalProjectSessions} scheduled solo sessions on projects they had already started. These are progress notes, not finished creations.</p>}
   {!!report.offlineRoutineActions&&<p>Residents also spent time on {report.offlineRoutineActions} scheduled personal activity {report.offlineRoutineActions===1?'period':'periods'} at home, in the park, or at a public place already on their schedule. Residents age 13 and up may use supported public routines; younger residents are limited to scheduled daytime park and Town Square breaks, plus a quiet thinking pause on Manaverse Street when already scheduled there. Outdoor breaks require suitable weather. Choices use current needs, quiet/rest preferences, and saved interests where relevant. These records do not imply a conversation, skill gain, shared activity, purchase, or finished creation.</p>}
   {!!report.offlineIntentions?.length&&<section className="manaverse-away-activities" aria-label="Resident project progress">
    <h4>Saved project progress</h4>
    <ul>{report.offlineIntentions.map(intention=><li key={intention.id}>{townCharacterName(intention.owner)}: “{intention.title}” advanced by {intention.sessions} {intention.sessions===1?'session':'sessions'} ({intention.progress}/{intention.target}). {intention.completed?'The planned sessions are complete; no creation was made while away.':'The saved project is still in progress.'}</li>)}</ul>
   </section>}
   {!!report.offlineGardenActions&&<p>Residents with saved gardening experience completed {report.offlineGardenActions} scheduled garden {report.offlineGardenActions===1?'task':'tasks'} during free park breaks.</p>}
   {!!report.offlineCafeMeals&&<p>{report.offlineCafeMeals} already served café {report.offlineCafeMeals===1?'portion was':'portions were'} finished after saved payment, schedule, and supervision checks.</p>}
   {!!report.offlineInterruptedMeals&&<p>{report.offlineInterruptedMeals} café {report.offlineInterruptedMeals===1?'meal was':'meals were'} in progress when the town closed and recorded as interrupted, not finished.</p>}
   {!!report.offlineResidentEncounters&&<p>{report.offlineResidentEncounters} brief public-place {report.offlineResidentEncounters===1?'encounter was':'encounters were'} recorded where residents’ saved schedules already overlapped. These are co-presence memories only; no conversation or activity was invented.</p>}
   {report.zoneChanged&&<p>The town timezone changed; routines were updated without an offline rest allowance.</p>}
   <section className="manaverse-away-activities" aria-label="Recorded town activity">
    <h4>Recorded town activity</h4>
    {visibleActivities.length?<><ul>{visibleActivities.map(activity=><li key={activity.id}><time dateTime={activity.at}>{eventTime.format(new Date(activity.at))}</time> · {activity.text}</li>)}</ul>{report.activityCount>visibleActivities.length&&<p className="hint-soft">Showing the latest {visibleActivities.length} of {report.activityCount} recorded events.</p>}</>:<p>No timestamped town events were saved for this away period.</p>}
   </section>
   <p className="hint-soft">This covers routine changes, saved volunteer-crew and solo-project progress, careful work on already planted garden beds, fully agreed small-group plans, and town celebrations whose preparations were complete before closing and whose full scheduled session fit this away period. Brief resident encounters are recorded only when saved routines place the same free residents together in one public place for the whole window; repeated pairings, declines, commitments, weather, and child-supervision rules are checked. That proves only shared presence, never conversation or a specific activity. Garden work requires a resident’s saved garden history and a clear, scheduled park break; it never creates new plantings, deliveries, meals, dialogue, social memories, or Aishi’s attendance. A café portion can finish only if it was already served and paid, the saved schedule confirms the full meal interval at the café, and required child supervision is also confirmed; it creates no dialogue or social memories.</p>
  </details>
  {onDismiss&&<button type="button" className="btn" onClick={onDismiss}>Got it</button>}
 </aside></div>,pane)}</>;
}
