import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {advanceBeachActivity,atBeachActivity,beachActivities,beachRecordId,finishBeachActivity,startBeachActivity,validateBeachJournal,type BeachActivity,type BeachPresence,type BeachSession} from '../core/beachActivities';
import {journalClock} from '../core/clock';
import BeachJournal from './BeachJournal';
import {SceneInteractionDialog,SceneInteractionHotspot} from './SceneInteraction';

export function BeachPaperScraps({cleared}:{cleared:boolean}){return cleared?null:<div className="beach-paper-scraps" aria-label="Three paper scraps beside the beach path">{[[-1,-1],[1,1],[0,2]].map(([x,y],i)=><svg key={i} viewBox="0 0 24 18" style={{left:`${37+x}%`,top:`${84+y}%`}} aria-hidden="true"><path d="m3 2 16 1 2 11-6 2-12-3z" fill="#fff3db" stroke="#6c5346" strokeWidth="1.5"/><path d="m6 6 8 1m-7 3 10 1" stroke="#ad8e7a"/></svg>)}</div>;}
export default function BeachActivities({room,presence,timeZone,onMove,onPose}:{room:RefObject<RoomState>;presence:BeachPresence;timeZone:string;onMove:(point:{x:number;y:number})=>void;onPose:(pose:string|undefined)=>void}){
 const [open,setOpen]=useState(false),[selected,setSelected]=useState<BeachActivity>('observe'),[session,setSession]=useState<BeachSession>(),[message,setMessage]=useState('');
 const show=(kind:BeachActivity)=>{setSelected(session?.kind??kind);setOpen(true);};
 const running=useRef(session),live=useRef({presence,timeZone,onPose});live.current={presence,timeZone,onPose};
 const cancel=(text='Stopped. You can try again when you’re ready.')=>{running.current=undefined;setSession(undefined);live.current.onPose(undefined);setMessage(text);};
 useEffect(()=>{
  let previous=performance.now();
  const tick=()=>{const now=performance.now(),dt=now-previous;previous=now;const active=running.current;if(!active)return;
   const s=live.current,p={...s.presence,visible:s.presence.visible&&document.visibilityState==='visible'&&!document.querySelector('.companion-room .room-phone-overlay')},next=advanceBeachActivity(active,p,dt,s.timeZone);
   if(!next){cancel('The activity stopped before it was finished.');return;}
   running.current=next;setSession(next);
   if(next.elapsed===beachActivities[next.kind].duration){const journal=finishBeachActivity(validateBeachJournal(room.current.beachJournal),next,p,s.timeZone);if(journal){const updated={...room.current,beachJournal:journal};saveRoom(updated);room.current=updated;cancel('Added to your shore journal.');}else cancel('The activity stopped before it was finished.');}
  };
  const timer=window.setInterval(tick,200),hide=()=>{if(document.visibilityState!=='visible'&&running.current)cancel('The activity stopped while you were away.');};document.addEventListener('visibilitychange',hide);
  const phone=(event:MouseEvent)=>{if(running.current&&(event.target as Element).closest('.room-phone-button'))cancel('The activity stopped before it was finished.');};document.addEventListener('click',phone,true);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide);document.removeEventListener('click',phone,true);running.current=undefined;live.current.onPose(undefined);};
 },[room]);
 useEffect(()=>{if(running.current&&!atBeachActivity(presence,running.current.kind))cancel('The activity stopped before it was finished.');},[presence.active,presence.area,presence.point?.x,presence.point?.y,presence.walking,presence.visible,presence.sheltering]);
 const journal=validateBeachJournal(room.current.beachJournal),activity=beachActivities[selected],day=journalClock(new Date(),timeZone).date,done=journal.records.some(r=>r.id===beachRecordId(day,selected)),near=atBeachActivity(presence,selected);
 return <>
  <SceneInteractionHotspot label="Observe the rock pools" x={91} y={42} width={15} height={15} onClick={()=>show('observe')}/>
  <SceneInteractionHotspot label="Sketch the shoreline" x={63} y={52} width={13} height={10} onClick={()=>show('sketch')}/>
  <SceneInteractionHotspot label="Clear the paper scraps" x={37} y={85} width={8} height={9} onClick={()=>show('care')}/>
  <SceneInteractionHotspot label="Shore activities and journal" x={40} y={55} width={14} height={24} onClick={()=>show(selected)}/>
  {!open&&message&&<span className="scene-interaction-announcement" role="status">{message}</span>}
  {open&&<SceneInteractionDialog title="A little time by the shore" onClose={()=>setOpen(false)}><section className="beach-activities" aria-label="Beach activities"><div className="beach-choices" role="group" aria-label="Choose a beach activity">{(Object.keys(beachActivities) as BeachActivity[]).map(kind=><button type="button" className="btn" key={kind} disabled={!!session} aria-pressed={selected===kind} onClick={()=>{setSelected(kind);setMessage('');}}>{beachActivities[kind].label}</button>)}</div>
  <p>{selected==='observe'?'Look at the shallow water between the rocks without collecting anything.':selected==='sketch'?'Make a small line study of the sea and distant lighthouse.':'Pick up the three paper scraps beside the path.'}</p>
  {session?<><progress value={session.elapsed} max={activity.duration} aria-label="Beach activity progress"/><button type="button" className="btn" onClick={()=>cancel()}>Stop activity</button></>:done?<p>You’ve recorded this activity today. There’s no need to repeat it.</p>:!presence.active?<p>Dive in as Aishi to take part.</p>:presence.sheltering?<p>Wait for the weather to clear before starting.</p>:!near?<button type="button" className="btn" onClick={()=>{onMove(activity.point);setOpen(false);}}>Walk to the activity</button>:<button type="button" className="btn" onClick={()=>{const started=startBeachActivity(journal,selected,presence,timeZone);if(started){running.current=started;setSession(started);setMessage('');onPose(activity.pose);setOpen(false);}}}>Start {activity.label.toLowerCase()}</button>}
  {message&&<p role="status">{message}</p>}<BeachJournal room={room} compact/>
 </section></SceneInteractionDialog>}
 </>;
}
