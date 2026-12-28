import {journalClock,validTimeZone} from './clock';
import {isRecord} from './validation';

export const beachActivities={
 observe:{label:'Observe the rock pools',point:{x:80,y:74},pose:'think',duration:12000,note:'Watched ripples gathering between the shoreline rocks, leaving the shore undisturbed.'},
 sketch:{label:'Sketch the shoreline',point:{x:59,y:82},pose:'sketch',duration:20000,note:'Finished a small line study of the shoreline and distant lighthouse.'},
 care:{label:'Clear the paper scraps',point:{x:37,y:84},pose:'work',duration:12000,note:'Cleared the three paper scraps beside the beach path.'},
} as const;
export type BeachActivity=keyof typeof beachActivities;
export type BeachRecord={id:string;kind:BeachActivity;day:string;timeZone:string;at:string;elapsed:number};
export type BeachJournal={version:1;records:BeachRecord[]};
export type BeachSession={kind:BeachActivity;day:string;timeZone:string;elapsed:number};
export type BeachPresence={active:boolean;area:string;point?:{x:number;y:number};walking:boolean;visible:boolean;sheltering:boolean};
const kind=(v:unknown):v is BeachActivity=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(beachActivities,v);
export const beachRecordId=(day:string,activity:BeachActivity)=>`beach:${day}:${activity}`;
export function validateBeachJournal(raw:unknown):BeachJournal{
 const records:BeachRecord[]=[],seen=new Set<string>();
 if(!isRecord(raw)||raw.version!==1||!Array.isArray(raw.records))return {version:1,records};
 for(const r of raw.records.slice(-120)){
  if(!isRecord(r)||!kind(r.kind)||typeof r.day!=='string'||r.id!==beachRecordId(r.day,r.kind)||seen.has(String(r.id))||!validTimeZone(r.timeZone)||typeof r.at!=='string'||!Number.isFinite(Date.parse(r.at))||journalClock(new Date(r.at),r.timeZone).date!==r.day||r.elapsed!==beachActivities[r.kind].duration)continue;
  seen.add(r.id as string);records.push({id:r.id as string,kind:r.kind,day:r.day,timeZone:r.timeZone,at:r.at,elapsed:beachActivities[r.kind].duration});
 }
 return {version:1,records};
}
export function atBeachActivity(p:BeachPresence,activity:BeachActivity){
 const target=beachActivities[activity].point;
 return p.active&&p.visible&&!p.sheltering&&p.area==='beach'&&!p.walking&&!!p.point&&Number.isFinite(p.point.x)&&Number.isFinite(p.point.y)&&Math.hypot(p.point.x-target.x,p.point.y-target.y)<=5;
}
export function startBeachActivity(journal:BeachJournal,activity:BeachActivity,presence:BeachPresence,timeZone:string,now=new Date()):BeachSession|undefined{
 if(!kind(activity)||!validTimeZone(timeZone)||!atBeachActivity(presence,activity))return;
 const day=journalClock(now,timeZone).date;
 if(journal.records.some(r=>r.id===beachRecordId(day,activity)))return;
 return {kind:activity,day,timeZone,elapsed:0};
}
/** Credit only small, visible, stationary ticks; gaps and interruptions cancel. */
export function advanceBeachActivity(session:BeachSession,presence:BeachPresence,dt:number,timeZone:string,now=new Date()):BeachSession|undefined{
 if(!Number.isFinite(dt)||dt<=0||dt>1000||timeZone!==session.timeZone||journalClock(now,timeZone).date!==session.day||!atBeachActivity(presence,session.kind))return;
 return {...session,elapsed:Math.min(beachActivities[session.kind].duration,session.elapsed+dt)};
}
export function finishBeachActivity(journal:BeachJournal,session:BeachSession,presence:BeachPresence,timeZone:string,now=new Date()):BeachJournal|undefined{
 if(session.elapsed!==beachActivities[session.kind].duration||!atBeachActivity(presence,session.kind)||session.timeZone!==timeZone||journalClock(now,timeZone).date!==session.day)return;
 const id=beachRecordId(session.day,session.kind);if(journal.records.some(r=>r.id===id))return journal;
 return {version:1,records:[...journal.records,{id,kind:session.kind,day:session.day,timeZone,at:now.toISOString(),elapsed:session.elapsed}].slice(-120)};
}
