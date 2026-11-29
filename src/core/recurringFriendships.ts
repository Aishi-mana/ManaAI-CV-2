import {journalClock} from './clock';
import {gatheringParticipants,type CharacterGathering,type GatheringKind} from './characterGatherings';
import type {TownCharacter} from './townCharacters';

export type FriendshipHabit={first:TownCharacter;second:TownCharacter;kind:GatheringKind;time:string;sessions:number;lastAt:string};
/** A familiar option inferred from actual completed days, never a repeating appointment. */
export function recurringFriendshipHabits(history:readonly CharacterGathering[],timeZone:string,now=Date.now()):FriendshipHabit[]{
 const groups=new Map<string,{plan:CharacterGathering;day:string;time:string}[]>();
 for(const plan of history){
  if(plan.group||plan.status!=='completed'||!plan.completedAt||Date.parse(plan.completedAt)>now||Date.parse(plan.completedAt)<now-42*86400000)continue;
  const [first,second]=gatheringParticipants(plan).slice().sort(),clock=journalClock(new Date(plan.startsAt),timeZone);
  const key=`${first}:${second}:${plan.kind}:${clock.time}`,rows=groups.get(key)??[];
  if(!rows.some(row=>row.day===clock.date))rows.push({plan,day:clock.date,time:clock.time});groups.set(key,rows);
 }
 return [...groups.values()].flatMap(rows=>{
  rows.sort((a,b)=>a.plan.startsAt.localeCompare(b.plan.startsAt));if(rows.length<3||Date.parse(rows[rows.length-1].plan.startsAt)-Date.parse(rows[0].plan.startsAt)<6*86400000)return [];
  const last=rows[rows.length-1],people=gatheringParticipants(last.plan).slice().sort();
  return [{first:people[0],second:people[1],kind:last.plan.kind,time:last.time,sessions:rows.length,lastAt:last.plan.completedAt!}];
 });
}
