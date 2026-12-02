import {interestReflections,interestTopics,type InterestTopic} from './residentInterests';
import type {ResidentAfternoons} from './residentAfternoons';
import {residentProfiles} from './residentProfiles';
import {journalClock} from './clock';
import type {TownCharacter} from './townCharacters';
import {activeInterestDirections} from './interestDirections';

/** Derived from retained experiences, never another saved schedule or completion record. */
export function interestRoutines(state:ResidentAfternoons|undefined,owner:TownCharacter,zone:string,now=Date.now()){
 if(!state)return [];
 const completed=(id:string)=>Date.parse(state.plans.find(p=>p.id===id)!.endedAt!);
 const directions=activeInterestDirections(state,owner,now),paused=new Set(directions.filter(d=>d.path==='pause').map(d=>d.topic));
 const own=interestReflections(state,owner,now).filter(r=>!paused.has(r.topic)&&now-completed(r.planId)<=28*86400000).sort((a,b)=>completed(a.planId)-completed(b.planId));
 return (Object.keys(interestTopics) as InterestTopic[]).flatMap(topic=>{
  const rows=own.filter(r=>r.topic===topic),last=rows[rows.length-1];
  if(!last||last.decision!=='again')return [];
  const recent=[...rows].reverse(),stop=recent.findIndex(r=>r.decision!=='again'),positive=(stop<0?recent:recent.slice(0,stop)).reverse();
  const days=new Set(positive.map(r=>journalClock(new Date(state.plans.find(p=>p.id===r.planId)!.endedAt!),zone).date));
  if(days.size<2)return [];
  const age=now-completed(last.planId),strength=age<7*86400000?1.6:age<14*86400000?1.35:1.1;
  const activity=directions.some(d=>d.topic===topic&&d.path==='sketchbook')?'sketch':owner==='mana'?'read':owner==='luna'?'write':residentProfiles[owner].activities.find(a=>a.pose==='read')?.pose??residentProfiles[owner].activities.find(a=>a.pose==='think')?.pose??residentProfiles[owner].activities[0].pose;
  return [{topic,activity,strength,reason:last.reason,sourceIds:positive.slice(-2).map(r=>r.planId)}];
 });
}
export function interestRoutineWeight(state:ResidentAfternoons|undefined,owner:TownCharacter,activity:string,zone:string,now=Date.now(),mode?:string){
 if(mode==='rest'||mode==='project')return 1;
 // Multiple topics must not multiply into a compulsory activity.
 return Math.max(1,...interestRoutines(state,owner,zone,now).filter(r=>r.activity===activity).map(r=>r.strength));
}
export function interestRoutineContext(state:ResidentAfternoons|undefined,owner:TownCharacter,zone:string,now=Date.now()){
 const routines=interestRoutines(state,owner,zone,now);
 return routines.length?`Your own emerging interests may gently influence optional home ${routines.map(r=>r.activity==='write'?'notebook time':r.activity==='read'?'reading':r.activity==='sketch'?'sketchbook time':'reflection').join(' or ')}: ${JSON.stringify(routines.map(r=>({subject:interestTopics[r.topic],reason:r.reason,sessions:r.sourceIds})))}. These are repeated personal choices, not permanent favorites, new skills, finished creations, purchases or appointments. Existing interests, work, rest and accepted plans still matter. No new activity has happened yet.`:'';
}
