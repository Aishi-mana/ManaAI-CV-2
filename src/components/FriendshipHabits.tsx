import {recurringFriendshipHabits} from '../core/recurringFriendships';
import type {CharacterGathering} from '../core/characterGatherings';
import {friendshipHabitSummaries,friendName,friendActivityLabels} from '../core/friendshipHabits';
import type {SharedMemory} from '../core/residentRelationships';

export default function FriendshipHabits({memories,timeZone='Asia/Singapore',plans=[]}:{memories:SharedMemory[];timeZone?:string;plans?:readonly CharacterGathering[]}){
 const habits=friendshipHabitSummaries(memories),recurring=recurringFriendshipHabits(plans,timeZone);
 return <details className="town-friendship-habits"><summary>Friendship habits</summary>
  <p>After sharing an activity on separate occasions, friends may agree to a lunchtime café break or revisit it during free time. Unfinished reading and sketch projects can bring friends back together. Three completed outings on separate days can suggest a familiar time; every new outing still needs agreement. Recent company leaves room for other friends, quiet time and rest.</p>
  {habits.length?habits.map(habit=><article key={`${habit.first}-${habit.second}`}>
   <strong>{friendName(habit.first)} &amp; {friendName(habit.second)}</strong>
   {!!habit.profile.filter(item=>item.sessions>=2).length&&<p>Often shared: {habit.profile.filter(item=>item.sessions>=2).map(item=>`${friendActivityLabels[item.activity]} (${item.sessions} sessions)`).join(', ')}.</p>}
   {recurring.filter(r=>(r.first===habit.first||r.second===habit.first)&&(r.first===habit.second||r.second===habit.second)).map(r=><p key={r.kind+r.time}>A familiar {r.kind==='cafe'?'café break':r.kind==='sketch'?'sketching session':'reading session'} around {r.time} · {r.sessions} completed occasions. Friends may suggest it again, with fresh agreement.</p>)}
   <p>Last shared moment: {new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium'}).format(new Date(habit.lastTogether))}.</p>
   {habit.catchingUp&&<p>A chance to catch up when both are free.</p>}
   <p>{habit.moments} remembered shared {habit.moments===1?'moment':'moments'} · {habit.activities.join(', ')}</p>
  </article>):<p>Shared moments will appear here as everyone spends time together.</p>}
 </details>;
}
