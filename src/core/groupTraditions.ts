import {journalClock} from './clock';
import {gatheringParticipants,type CharacterGathering} from './characterGatherings';
import {residentGroupSlots,type ResidentGroupSlot} from './residentGroupPlans';
import type {TownCharacter} from './townCharacters';
import type {CustomTownEvent} from './townEvents';
import {isRecord} from './validation';
import type {CommunityGardenState} from './communityGarden';

export type GroupTradition={sources:string[];lastTogether:string;weekday:number;time:string};
const day=86400000;
const roster=(p:CharacterGathering)=>gatheringParticipants(p).slice().sort().join(':');
const weekday=(date:string)=>new Date(date+'T12:00:00Z').getUTCDay();
function observed(p:CharacterGathering,now:number){return !!p.groupActivity&&p.status==='completed'&&!!p.completedAt&&Date.parse(p.completedAt)<=now&&Date.parse(p.completedAt)>=Date.parse(p.startedAt??'')&&Date.parse(p.completedAt)<=Date.parse(p.endsAt)&&gatheringParticipants(p).every(id=>p.attendees?.includes(id));}
export function validateGroupTradition(raw:unknown,plan:Record<string,unknown>):GroupTradition|undefined{
 if(!isRecord(raw)||!plan.groupActivity||plan.group!==true||!Array.isArray(raw.sources)||raw.sources.length!==2||new Set(raw.sources).size!==2||raw.sources.some(id=>typeof id!=='string'||!id||id.length>220||id===plan.id)||typeof raw.lastTogether!=='string'||!Number.isFinite(Date.parse(raw.lastTogether))||Date.parse(raw.lastTogether)>Date.parse(String(plan.createdAt))||!Number.isInteger(raw.weekday)||Number(raw.weekday)<0||Number(raw.weekday)>6||typeof raw.time!=='string'||!/^(?:1[0-6]):(?:00|30)$/.test(raw.time))return;
 return {sources:raw.sources as string[],lastTogether:raw.lastTogether,weekday:Number(raw.weekday),time:raw.time};
}
/** Completed days suggest an option; only a new own-model choice makes another occasion. */
export function groupTraditionSlots(host:TownCharacter,candidates:readonly TownCharacter[],history:readonly CharacterGathering[],zone:string,events:readonly CustomTownEvent[],now=new Date(),shelter=false,garden?:CommunityGardenState,pavilionComplete=false):ResidentGroupSlot[]{
 const at=now.getTime(),groups=new Map<string,CharacterGathering[]>();
 for(const p of history){if(!observed(p,at)||p.groupActivity==='beach-care'||Date.parse(p.completedAt!)<at-28*day||!gatheringParticipants(p).includes(host))continue;const c=journalClock(new Date(p.startsAt),zone),key=`${roster(p)}:${p.groupActivity}:${weekday(c.date)}:${c.time}`,rows=groups.get(key)??[];if(!rows.some(row=>journalClock(new Date(row.startsAt),zone).date===c.date))rows.push(p);groups.set(key,rows);}
 const result:ResidentGroupSlot[]=[];
 for(const rows of groups.values()){
  rows.sort((a,b)=>a.startsAt.localeCompare(b.startsAt));if(rows.length<2)continue;const sources=rows.slice(-2),last=sources[1],first=sources[0],people=gatheringParticipants(last),guests=people.filter(id=>id!==host),clock=journalClock(new Date(last.startsAt),zone);
  if(Date.parse(last.startsAt)-Date.parse(first.startsAt)<6*day||at-Date.parse(last.completedAt!)<6*day||at-Date.parse(last.completedAt!)>21*day||!guests.every(id=>candidates.includes(id)))continue;
  // Remember even a declined/skipped offer across reopening; never turn a tradition into nagging.
  if(history.some(p=>p.groupTradition&&p.groupActivity===last.groupActivity&&p.groupTradition.sources.some(id=>history.some(source=>source.id===id&&roster(source)===roster(last)))&&Date.parse(p.createdAt)<=at&&at-Date.parse(p.createdAt)<6*day))continue;
  const tradition:GroupTradition={sources:sources.map(p=>p.id),lastTogether:last.completedAt!,weekday:weekday(clock.date),time:clock.time};
  const slots=residentGroupSlots(host,guests,zone,events,now,shelter,{activity:last.groupActivity!,weekday:tradition.weekday,time:tradition.time},garden,pavilionComplete);
  for(const s of slots)if(guests.every(id=>s.available.includes(id)))result.push({...s,id:'tradition:'+last.id+':'+s.id,available:guests,tradition});
 }
 return result.sort((a,b)=>a.startsAt.localeCompare(b.startsAt)).slice(0,4);
}
export function groupTraditionGrounded(plan:CharacterGathering,history:readonly CharacterGathering[],zone:string,now=Date.now()){
 const t=plan.groupTradition;if(!t)return true;
 if(plan.group!==true||!plan.groupActivity||plan.groupActivity==='beach-care'||t.sources.length!==2||t.sources[0]===t.sources[1])return false;
 const originalSlot=plan.change?.original??{startsAt:plan.startsAt},planned=journalClock(new Date(originalSlot.startsAt),zone);
 if(planned.time!==t.time||weekday(planned.date)!==t.weekday)return false;
 const sources=t.sources.map(id=>history.find(p=>p.id===id));if(sources.some(p=>!p||p.group!==true||p.groupActivity!==plan.groupActivity||!observed(p,Math.min(now,Date.parse(plan.createdAt)))))return false;
 const [a,b]=sources as CharacterGathering[];
 return roster(a)===roster(b)&&roster(plan)===roster(b)&&Date.parse(b.startsAt)-Date.parse(a.startsAt)>=6*day&&b.completedAt===t.lastTogether&&Date.parse(plan.createdAt)-Date.parse(t.lastTogether)>=6*day&&Date.parse(plan.createdAt)-Date.parse(t.lastTogether)<=21*day&&sources.every(p=>{const c=journalClock(new Date(p!.startsAt),zone);return c.time===t.time&&weekday(c.date)===t.weekday;});
}
