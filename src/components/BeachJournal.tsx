import {useEffect,useState,type RefObject} from 'react';
import type {RoomState} from '../core/companionRoom';
import {beachActivities,validateBeachJournal} from '../core/beachActivities';

export function ShoreSketch(){return <svg className="shore-sketch" viewBox="0 0 300 130" role="img" aria-label="A small line sketch of waves, shore rocks and a distant lighthouse"><g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 59h170m30 0h76M180 59l5-32h16l5 32M182 27l11-10 11 10zm5-10V9h12v8m-15 20h18M12 86q20-10 40 0t40 0t40 0t40 0t40 0t40 0t36 0M12 106q20-10 40 0t40 0t40 0t40 0t40 0t40 0t36 0M22 124l12-17 18-3 20 20m-16 0 17-19 15 3 10 16m120 0 12-22 23-5 23 27"/></g></svg>;}
export default function BeachJournal({room,compact=false}:{room:RefObject<RoomState>;compact?:boolean}){
 const [,refresh]=useState(0);useEffect(()=>{const timer=window.setInterval(()=>refresh(n=>n+1),1000);return ()=>clearInterval(timer);},[]);
 const records=validateBeachJournal(room.current.beachJournal).records;
 const content=<>{!records.length?<p>No shore notes yet. Visit Shellglass Beach to look around, sketch or care for the path.</p>:records.slice().reverse().map(r=><article className="beach-note" key={r.id}><h4>{beachActivities[r.kind].label}</h4><p>{beachActivities[r.kind].note}</p>{r.kind==='sketch'&&<ShoreSketch/>}<small>{r.day} · Aishi’s shore journal</small></article>)}</>;
 return compact?<details className="beach-journal"><summary>Shore journal · {records.length} {records.length===1?'entry':'entries'}</summary>{content}</details>:<div className="room-phone-list beach-journal"><h3>Your shore journal</h3>{content}</div>;
}
