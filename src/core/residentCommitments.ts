import type {RoomState} from './companionRoom';
import type {TownCharacter} from './townCharacters';
import {journalClock} from './clock';

type Commitment={id:string;people:TownCharacter[];start:number;end:number;accepted:number;kind:string};
const minute=60000;
/** Only accepted or actually completed plans reserve time; proposals and missed plans do not. */
export function residentCommitments(room:Partial<RoomState>):Commitment[]{
 const records:Commitment[]=[];
 for(const p of room.characterGatherings??[])if(['planned','going','completed'].includes(p.status))records.push({id:p.id,people:[p.host,...(p.group?p.guests??[]:[p.guest])].filter(id=>p.status!=='completed'||!p.group||p.attendees?.includes(id)),start:Date.parse(p.startedAt??p.startsAt),end:Date.parse(p.completedAt??p.endsAt),accepted:Date.parse(p.createdAt),kind:p.favor?'favor':'gathering'});
 for(const v of room.homeVisits??[])if(['agreed','travelling','sharing','returning','completed'].includes(v.status))records.push({id:v.id,people:[v.host,v.guest],start:Date.parse(v.createdAt),end:Date.parse(v.returnedAt??v.deadline),accepted:Date.parse(v.createdAt),kind:'visit'});
 return records.filter(r=>r.people.length&&Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.end>r.start);
}
export function commitmentWindowAvailable(room:Partial<RoomState>,people:readonly TownCharacter[],start:number,end:number,except?:string){
 if(!people.length||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return false;
 for(const id of people){const rest=room.freeTimeChoices?.[id];if(rest?.mode==='rest'&&Date.parse(rest.createdAt)<end&&Date.parse(rest.expiresAt)>start)return false;}
 // Fifteen minutes on each side gives travel and a quiet gap between commitments.
 const records=residentCommitments(room),existing=records.find(r=>r.id===except&&r.start===start&&r.end===end);
 // If an old save contains competing plans, preserve the earlier accepted one.
 return !records.some(r=>r.id!==except&&(!existing||r.accepted<existing.accepted||r.accepted===existing.accepted&&r.id<existing.id)&&r.people.some(id=>people.includes(id))&&start<r.end+15*minute&&end>r.start-15*minute);
}
/** Formal optional bookings have a daily ceiling; ordinary play, hobbies and family routines do not consume it. */
export function residentBookingAvailable(room:Partial<RoomState>,people:readonly TownCharacter[],start:number,end:number,zone:string,except?:string){
 if(!commitmentWindowAvailable(room,people,start,end,except))return false;
 const records=residentCommitments(room),existing=records.find(r=>r.id===except&&r.start===start&&r.end===end),date=journalClock(new Date(start),zone).date;
 return people.every(id=>{
  const booked=records.filter(r=>r.id!==except&&r.people.includes(id)&&journalClock(new Date(r.start),zone).date===date&&(!existing||r.accepted<existing.accepted||r.accepted===existing.accepted&&r.id<existing.id)).reduce((sum,r)=>sum+(r.end-r.start),0);
  return booked+end-start<=(id==='mana'||id==='mira'?45:90)*minute;
 });
}
export function residentCommitmentContext(room:Partial<RoomState>,owner:TownCharacter,zone:string,now=new Date()){
 const date=journalClock(now,zone).date,own=residentCommitments(room).filter(r=>r.people.includes(owner)&&journalClock(new Date(r.start),zone).date===date);
 return own.length?` Your accepted or recorded commitments today (data, not new obligations): ${JSON.stringify(own.slice(-8).map(r=>({kind:r.kind,startsAt:new Date(r.start).toISOString(),endsAt:new Date(r.end).toISOString()})))}. Formal optional bookings are limited to ${owner==='mana'||owner==='mira'?45:90} minutes per town day; ordinary play, hobbies and family time remain separate. Leave room for travel, rest, family and your own interests. You may prefer rest or wait before another optional request; helping friends is never a debt. These records do not prove exhaustion or that a planned activity finished.`:'';
}
