import {useState} from 'react';
import {APARTMENT_CARE_MEETING_POINT,coastApartmentCarePlan,type ApartmentCarePlan,type CoastApartmentLife,type CoastMoveIn} from '../core/coastApartmentLife';
import {COAST_APARTMENTS_PER_FLOOR,coastApartmentRoomSlots,coastApartmentTenantIds,coastResidents} from '../core/coastResidents';
import {journalClock} from '../core/clock';
import {SceneInteractionDialog,SceneInteractionHotspot} from './SceneInteraction';

export default function ApartmentHouseBoard({life,timeZone='Asia/Singapore',playerPresent=false,playerPoint,playerWalking=false,planLeaderPresent=false,onJoinPlan,onFinishPlan,onCancelPlan,onOfferRouteCard}:{life:CoastApartmentLife;timeZone?:string;playerPresent?:boolean;playerPoint?:{x:number;y:number};playerWalking?:boolean;planLeaderPresent?:boolean;onJoinPlan:(planId:string)=>void;onFinishPlan:(planId:string)=>void;onCancelPlan:(planId:string)=>void;onOfferRouteCard:(resident:CoastMoveIn['resident'])=>void}){
  const [open,setOpen]=useState(false),clock=journalClock(new Date(),timeZone),day=clock.date,plan=coastApartmentCarePlan(day),lobbyHour=clock.time.startsWith('19:');
 const session=life.careSession,sessionPlan=session?coastApartmentCarePlan(session.planId.slice(0,10)):undefined,sessionIsToday=!!session&&!!sessionPlan&&sessionPlan.id===session.planId&&sessionPlan.day===day;
 const atMeetingPoint=!!playerPoint&&Math.hypot(playerPoint.x-APARTMENT_CARE_MEETING_POINT.x,playerPoint.y-APARTMENT_CARE_MEETING_POINT.y)<=4;
 const canJoinToday=!!plan&&playerPresent&&!playerWalking&&lobbyHour&&planLeaderPresent&&!session;
 const canResumeToday=!!plan&&sessionIsToday&&plan.id===session?.planId&&playerPresent&&!playerWalking&&lobbyHour&&planLeaderPresent;
 const canFinishToday=canResumeToday&&atMeetingPoint&&!playerWalking;
 const weekPlans=Array.from({length:7},(_,offset)=>{const date=new Date(`${day}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+offset);return coastApartmentCarePlan(date.toISOString().slice(0,10));}).filter((item):item is ApartmentCarePlan=>!!item);
 const arrivals=life.moveIns.filter(entry=>entry.phase==='arrived'&&!entry.routeCardOfferedAt);
 const routeCardOffers=life.moveIns.filter(entry=>entry.phase==='arrived'&&entry.routeCardOfferedAt).sort((a,b)=>b.routeCardOfferedAt!.localeCompare(a.routeCardOfferedAt!)).slice(0,5);
 const recentCare=[...life.careRecords].sort((a,b)=>b.completedAt.localeCompare(a.completedAt)).slice(0,4);
 return <>
  <SceneInteractionHotspot label="Apartment house board" x={94.8} y={56.4} width={5.5} height={14} onClick={()=>setOpen(true)}/>
  {open&&<SceneInteractionDialog title="Coast Lane house board" onClose={()=>setOpen(false)}>
   <div className="apartment-house-board">
    <section className="apartment-house-board-card">
     <h3>Resident requests this week</h3>
     <p>Neighbors suggest small, optional shared-space plans for the 19:00 lobby pause. Joining means walking over first; completion is recorded only after you arrive with the resident pair.</p>
     {weekPlans.length?<ul className="apartment-house-week">{weekPlans.map(item=>{
      const completed=life.careRecords.some(record=>record.id===item.id),isToday=item.day===day;
      return <li key={item.id}>
       <div><strong>{new Date(`${item.day}T12:00:00Z`).toLocaleDateString(undefined,{timeZone,weekday:'short',month:'short',day:'numeric'})} · {item.title}</strong><small>Suggested by {coastResidents[item.leader].name} · with {coastResidents[item.partner].name}. {item.description}</small></div>
       {isToday&&completed?<span role="status">Completed today</span>:isToday&&sessionIsToday&&session?.planId===item.id?canFinishToday?<button type="button" className="btn" onClick={()=>onFinishPlan(item.id)}>Finish together</button>:<button type="button" className="btn" disabled={!canResumeToday} onClick={()=>{onJoinPlan(item.id);setOpen(false);}}>Resume walk</button>:isToday?<button type="button" className="btn" disabled={!canJoinToday} onClick={()=>{onJoinPlan(item.id);setOpen(false);}}>Join plan</button>:<span>19:00</span>}
      </li>;
     })}</ul>:<p>No shared-space plans are scheduled in the next seven days.</p>}
     {sessionIsToday&&session?.planId===plan?.id&&<small role="status">{canFinishToday?'You have arrived with the resident pair. Finish the shared task here.':!planLeaderPresent?'The resident pair is unavailable; the plan remains unfinished.':!lobbyHour?'The lobby pause has ended. This plan remains unfinished.':playerWalking||!atMeetingPoint?'Aishi is heading to the shared lobby spot. Close the board to watch the walk.':'The plan is paused until everyone is ready.'}</small>}
     {session&&!sessionIsToday&&<p role="status">A saved lobby plan was interrupted before completion. It can’t be recorded after its scheduled day.</p>}
     {session&&!sessionIsToday&&<button type="button" className="btn" onClick={()=>onCancelPlan(session.planId)}>Clear unfinished plan</button>}
     {sessionIsToday&&session?.planId===plan?.id&&<button type="button" className="btn" onClick={()=>onCancelPlan(session.planId)}>Leave this plan unfinished</button>}
     {plan&&!life.careRecords.some(record=>record.id===plan.id)&&!sessionIsToday&&!canJoinToday&&<small>{!playerPresent?'Dive in as Aishi to join the lobby plan.':playerWalking?'Let Aishi finish his current walk first.':!lobbyHour?'Join during the 19:00 lobby pause.':!planLeaderPresent?'The resident pair is not available in the lobby right now.':session?'Clear the unfinished plan before joining another.':'The plan is not available right now.'}</small>}
    </section>
    <section className="apartment-house-board-card">
     <h3>New-neighbor route cards</h3>
     {arrivals.length?arrivals.map(entry=><div className="apartment-house-board-arrival" key={entry.resident}>
      <p><strong>{coastResidents[entry.resident].name}</strong> has arrived at Coast Lane. Tavi can offer a hand-drawn guide to the shared spaces; taking or using it is their choice.</p>
      <button type="button" className="btn" disabled={!playerPresent} onClick={()=>onOfferRouteCard(entry.resident)}>Ask Tavi to offer a route card</button>
     </div>):<p>No recent move-in is waiting for a route-card offer. Tavi only offers one after a resident actually arrives.</p>}
     {!playerPresent&&arrivals.length>0&&<small>Dive in as Aishi to ask Tavi to offer a route card.</small>}
     {routeCardOffers.length>0&&<details className="apartment-house-board-history">
      <summary>Recent route-card offers · {routeCardOffers.length}</summary>
      <ul>{routeCardOffers.map(entry=><li key={entry.resident}>{new Date(entry.routeCardOfferedAt!).toLocaleDateString(undefined,{timeZone})}: Tavi offered {coastResidents[entry.resident].name} a hand-drawn guide to shared spaces. Acceptance or use was not recorded.</li>)}</ul>
     </details>}
    </section>
    <section className="apartment-house-board-card">
     <h3>Resident directory</h3>
     <div className="apartment-house-directory">
      <article><strong>Tavi · Building manager</strong><small>Manager suite beside the lobby stair</small></article>
      {coastApartmentTenantIds.map((resident,index)=>{const slot=coastApartmentRoomSlots[index]??coastApartmentRoomSlots[0];return <article key={resident}>
       <strong>{coastResidents[resident].name}</strong><small>{coastResidents[resident].role}</small><small>Unit {String(index%COAST_APARTMENTS_PER_FLOOR+1).padStart(2,'0')} · Floor {slot.floor}</small>
      </article>;})}
     </div>
     <small>Directory details are public building information; private apartment interiors are not listed.</small>
    </section>
    {recentCare.length>0&&<details className="apartment-house-board-history">
     <summary>Recent shared-space plans · {recentCare.length}</summary>
     <ul>{recentCare.map(record=><li key={record.id}>{new Date(record.completedAt).toLocaleDateString(undefined,{timeZone})}: {coastResidents[record.leader].name} and {coastResidents[record.partner].name} finished “{record.kind==='plant-check'?'checking the lobby plant':record.kind==='route-card-review'?'reviewing the shared route cards':'resetting the lobby seating'}.”</li>)}</ul>
    </details>}
   </div>
  </SceneInteractionDialog>}
 </>;
}
