import {pavilionCareNeeds,pavilionCareTasks} from '../core/pavilionCare';
import TownPlaceRoutineSummary from './TownPlaceRoutineSummary';
import {useEffect,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {validateResidentTownProjects,townProjectDefinitions,townProjectMaterialKey,townProjectSessionCount,townProjectStage,townProjectFundingNeed,type ResidentTownProject,type TownProjectDefinition} from '../core/residentTownProjects';
import {roomEconomy,chargeActor,economyPatch} from '../core/townEconomy';
import {townCharacterName} from '../core/townCharacters';
import {residentCircles,residentCircleLabel} from '../core/residentCircles';

export default function ResidentTownProjectBoard({room,timeZone}:{room:RefObject<RoomState>;timeZone:string}){
 const [,refresh]=useState(0),[message,setMessage]=useState('');
 useEffect(()=>{const timer=window.setInterval(()=>refresh(v=>v+1),1000);return ()=>window.clearInterval(timer);},[]);
 const wallet=roomEconomy(room.current),state=validateResidentTownProjects(room.current.residentTownProjects,wallet.processed),projects=[state.project,state.wayfinding].filter((p):p is ResidentTownProject=>!!p),circles=residentCircles(room.current.characterGatherings??[],timeZone);
 function contribute(definition:TownProjectDefinition){
  if(townProjectFundingNeed(room.current,definition)===0){setMessage('All remaining materials are already funded.');return;}
  const title=townProjectDefinitions[definition].title.toLowerCase(),paid=chargeActor(room.current,'aishi','town-projects',4,`town-project-board:${definition}:${crypto.randomUUID()}`,`Aishi’s voluntary ${title} contribution`);
  if(!paid){setMessage('Not enough available coins.');return;}
  room.current={...room.current,...economyPatch(room.current,paid)};saveRoom(room.current);setMessage('Added 4 coins from Aishi’s wallet.');refresh(v=>v+1);
 }
 function projectCard(p:ResidentTownProject){
  const def=townProjectDefinitions[p.definition],stage=townProjectStage(p),fundingNeed=townProjectFundingNeed(room.current,p.definition);
  return <article className="town-project-card" key={p.definition}>
   <h4>{def.title}</h4><p>{townCharacterName(p.leader)} proposed: “{p.reason}”</p>
   <p><strong>{p.completedAt?'Built and visible in the park':stage>=0?def.stages[stage].title:'Finishing the project'}</strong></p>
   <progress value={townProjectSessionCount(p)} max={def.stages.reduce((sum,s)=>sum+s.sessions,0)}/>
   <p>{townProjectSessionCount(p)} / {def.stages.reduce((sum,s)=>sum+s.sessions,0)} work sessions · {p.sessions.length} in-person, {p.offlineSessions?.length??0} volunteer-crew sessions while away.</p>
   <p>Shared project fund: {wallet.balances['town-projects']} coins. This project’s materials cost {def.stages.reduce((sum,s)=>sum+s.cost,0)} coins total.</p>
   {def.stages.map((part,index)=>{const paid=wallet.processed.includes(townProjectMaterialKey(index,p.definition)),count=p.sessions.filter(s=>s.stage===index).length+(p.offlineSessions??[]).filter(s=>s.stage===index).length;return <p key={part.id}>{part.title}: {count}/{part.sessions} · {paid?'materials purchased':`${part.cost} coins needed for materials`}</p>;})}
   <h5>Voluntary contributions and design discussion</h5>
   {p.members.map(m=><p key={m.actor}><strong>{townCharacterName(m.actor)}</strong> · {m.leftAt?'Stepped back':m.roles.join(', ')}<br/>{m.reason}</p>)}
   {p.members.filter(m=>!m.leftAt).length<2&&!p.completedAt&&<p>Waiting for another resident to choose to join.</p>}
   {!!townProjectSessionCount(p)&&<details><summary>Work history</summary>{p.sessions.map(s=><p key={s.id}>{s.day} · {townCharacterName(s.actor)} · {def.stages[s.stage].title} · in person</p>)}{(p.offlineSessions??[]).map(s=><p key={s.id}>{s.day} · {s.team.map(townCharacterName).join(' & ')} · {def.stages[s.stage].title} · saved crew progress while away</p>)}</details>}
   {!p.completedAt&&<><button className="btn" disabled={fundingNeed===0} onClick={()=>contribute(p.definition)}>Contribute 4 from Aishi’s wallet</button><p>Residents choose when to volunteer, donate, work, or step back. In-person work needs a walk to the site; offline work needs two active volunteers, available materials, a clear one-hour daytime window and any required adult supervision. Children only decorate alongside an adult.</p></>}
  </article>;
 }
 return <section className="resident-town-project-board" aria-label="Resident-led town projects">
  <section aria-label="Resident community circles">
   <h3>Resident community circles</h3>
   <p>These appear after three completed, fully attended meetups at a familiar time. They describe real repeated gatherings; they never create standing appointments or memberships. Every new meeting needs a fresh invitation, schedule check and reply.</p>
   {!circles.length&&<p>No circle has reached that point yet.</p>}
   {circles.map(circle=>{const count=circle.sessions.length,next=count<5?5:count<8?8:undefined;return <article className="town-project-card" key={circle.id}>
    <h4>{residentCircleLabel(circle.activity)}</h4>
    <p>{circle.sessions.length} completed meetups · first organized by {townCharacterName(circle.founder)} · last met {new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium'}).format(new Date(circle.lastAt))}.</p>
    <p>Residents who attended: {circle.participants.map(townCharacterName).join(', ')}.</p>
    <p>Regular attendees (two or more actual meetups): {circle.regulars.map(townCharacterName).join(', ')}.</p>
    <p><strong>{count>=8?'Long-running circle':count>=5?'Established circle':'Circle taking shape'}</strong>{next?` · ${next-count} more completed meetups to the next recognition.`:''}</p>
    <details><summary>Meetup history</summary>{circle.sessions.slice(-8).reverse().map(plan=><p key={plan.id}>{new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium'}).format(new Date(plan.completedAt!))} · attended by {plan.attendees?.filter(id=>id!=='aishi').map(townCharacterName).join(', ')||'no listed residents'}{plan.circleId?' · continued circle meetup':''}</p>)}</details>
   </article>;})}
  </section>
  <h3>Resident-led town projects</h3>
  {!state.project&&<p>A little reading pavilion is available as a town idea. Residents may propose it during free time; nobody has agreed or spent anything yet.</p>}
  {projects.map(projectCard)}
  {state.project?.completedAt&&state.wayfinding?.completedAt&&<p>Both park improvements remain saved and visible. Residents can keep using the pavilion; future town projects can add other shared places.</p>}
  {state.uses.length>0&&<details><summary>Life at the pavilion</summary>{state.uses.slice(-8).reverse().map(u=><p key={u.id}>{u.actors.map(townCharacterName).join(' & ')} · {u.kind==='read'?'Reading pause':'Quiet company'}</p>)}</details>}
  {state.project?.completedAt&&<><h4>Caring for the pavilion</h4><p>{pavilionCareNeeds(state.uses,state.care).length?'Residents can notice and choose to help with:':'The pavilion is cared for.'}</p>{pavilionCareNeeds(state.uses,state.care).map(n=><p key={n.kind}>{pavilionCareTasks[n.kind].title} · {pavilionCareTasks[n.kind].cost?`${pavilionCareTasks[n.kind].cost} coins for supplies`:'No supplies needed'}</p>)}<p>Residents choose freely, can ask a friend, and finish the care in person. Savings remain protected.</p>{!!state.care?.length&&<details><summary>Care history</summary>{state.care.slice(-8).reverse().map(c=><p key={c.id}>{c.actors.map(townCharacterName).join(' & ')} · {pavilionCareTasks[c.kind].title}<br/>{c.reason}</p>)}</details>}<TownPlaceRoutineSummary room={room.current}/></>}
  {message&&<p role="status">{message}</p>}
 </section>;
}
