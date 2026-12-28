import {journalClock} from './clock';
import {gatheringParticipants,type CharacterGathering} from './characterGatherings';
import {residentGroupSlots,type ResidentGroupActivity,type ResidentGroupSlot} from './residentGroupPlans';
import {townCharacterName,type TownCharacter,townCharacterIds} from './townCharacters';
import type {CustomTownEvent} from './townEvents';
import type {CommunityGardenState} from './communityGarden';

const day=86_400_000;
export type ResidentCircle={id:string;founder:TownCharacter;activity:ResidentGroupActivity;weekday:number;time:string;firstAt:string;lastAt:string;sessions:CharacterGathering[];participants:TownCharacter[];regulars:TownCharacter[]};
export type ResidentCircleSlot=ResidentGroupSlot&{circle:{id:string;founder:TownCharacter;sessions:number;regulars:TownCharacter[]}};

export function residentCircleId(founder:TownCharacter,activity:ResidentGroupActivity,weekday:number,time:string){return `resident-circle:${founder}:${activity}:${weekday}:${time}`;}
export function residentCircleLabel(activity:ResidentGroupActivity){return ({lunch:'Café lunch circle',park:'Park reading and sketch circle','park-walk':'Quiet park-path walk circle',creative:'Creative afternoon circle',garden:'Community Garden visit circle','garden-work':'Community Garden workday circle',beach:'Beach walk circle','beach-care':'Beach clean-up group',market:'Market stroll circle'} satisfies Record<ResidentGroupActivity,string>)[activity];}

function parseCircleId(id:string){
 const match=/^resident-circle:([a-z-]+):(lunch|park|park-walk|creative|garden|garden-work|beach|market):([0-6]):((?:0\d|1\d|2[0-3])):(00|30)$/.exec(id);
 if(!match||!townCharacterIds.includes(match[1] as TownCharacter))return;
 return {founder:match[1] as TownCharacter,activity:match[2] as ResidentGroupActivity,weekday:Number(match[3]),time:`${match[4]}:${match[5]}`};
}
function validMeeting(plan:CharacterGathering,now:number){
 return plan.group===true&&!!plan.groupActivity&&plan.status==='completed'&&!!plan.completedAt&&Date.parse(plan.completedAt)<=now&&Date.parse(plan.completedAt)>=Date.parse(plan.startedAt??'')&&Date.parse(plan.completedAt)<=Date.parse(plan.endsAt)&&gatheringParticipants(plan).every(id=>plan.attendees?.includes(id));
}

/** Infer a circle only from three completed, fully attended, differently dated group plans. */
export function residentCircles(history:readonly CharacterGathering[],zone:string,now=Date.now()):ResidentCircle[]{
 const groups=new Map<string,{founder:TownCharacter;activity:ResidentGroupActivity;weekday:number;time:string;meetings:CharacterGathering[]}>();
 for(const plan of history){
  if(!validMeeting(plan,now)||plan.groupActivity==='beach-care'||now-Date.parse(plan.completedAt!)>120*day)continue;
  const clock=journalClock(new Date(plan.startsAt),zone),weekday=new Date(`${clock.date}T12:00:00Z`).getUTCDay(),generated=residentCircleId(plan.host,plan.groupActivity!,weekday,clock.time),saved=parseCircleId(plan.circleId??'');
  if(plan.circleId&&!saved||saved&&(saved.activity!==plan.groupActivity||saved.weekday!==weekday||saved.time!==clock.time))continue;
  const id=plan.circleId??generated,identity=saved??{founder:plan.host,activity:plan.groupActivity!,weekday,time:clock.time},group=groups.get(id)??{...identity,meetings:[]};
  if(!group.meetings.some(item=>item.id===plan.id))group.meetings.push(plan);groups.set(id,group);
 }
 const result:ResidentCircle[]=[];
 for(const [id,group]of groups){
  const sessions=group.meetings.sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)),dates=[...new Set(sessions.map(plan=>journalClock(new Date(plan.startsAt),zone).date))];
  if(sessions.length<3||dates.length<3)continue;
  const first=sessions[0]!,last=sessions[sessions.length-1]!;
  if(Date.parse(last.startsAt)-Date.parse(first.startsAt)<12*day||now-Date.parse(last.completedAt!)>45*day)continue;
  const counts=new Map<TownCharacter,number>();for(const plan of sessions)for(const actor of gatheringParticipants(plan))if(plan.attendees?.includes(actor))counts.set(actor,(counts.get(actor)??0)+1);
  const participants=[...counts.keys()].sort(),regulars=participants.filter(actor=>(counts.get(actor)??0)>=2);
  if(participants.length<3||!regulars.includes(group.founder))continue;
  result.push({id,founder:group.founder,activity:group.activity,weekday:group.weekday,time:group.time,firstAt:first.completedAt!,lastAt:last.completedAt!,sessions,participants,regulars});
 }
 return result.sort((a,b)=>Date.parse(b.lastAt)-Date.parse(a.lastAt)||a.id.localeCompare(b.id));
}

/** Future circles remain one-time suggestions; every new outing needs fresh replies. */
export function residentCircleSlots(host:TownCharacter,candidates:readonly TownCharacter[],history:readonly CharacterGathering[],zone:string,events:readonly CustomTownEvent[],now=new Date(),shelter=false,garden?:CommunityGardenState,pavilionComplete=false):ResidentCircleSlot[]{
 const circles=residentCircles(history,zone,now.getTime()).filter(circle=>circle.participants.includes(host)),slots:ResidentCircleSlot[]=[];
 for(const circle of circles){
  const familiar={activity:circle.activity,weekday:circle.weekday,time:circle.time};
  for(const slot of residentGroupSlots(host,candidates,zone,events,now,shelter,familiar,garden,pavilionComplete))slots.push({...slot,id:`circle:${circle.id}:${slot.id}`,circle:{id:circle.id,founder:circle.founder,sessions:circle.sessions.length,regulars:circle.regulars}});
 }
 return slots.sort((a,b)=>a.startsAt.localeCompare(b.startsAt)).slice(0,8);
}

export function residentCircleGrounded(id:string,host:TownCharacter,activity:ResidentGroupActivity,startsAt:string,history:readonly CharacterGathering[],zone:string,now=Date.now()){
 const circle=residentCircles(history,zone,now).find(item=>item.id===id);if(!circle||!circle.participants.includes(host)||circle.activity!==activity||!Number.isFinite(Date.parse(startsAt)))return false;
 const clock=journalClock(new Date(startsAt),zone),weekday=new Date(`${clock.date}T12:00:00Z`).getUTCDay();
 return weekday===circle.weekday&&clock.time===circle.time;
}

export function residentCircleSummary(circle:ResidentCircle){
 const milestone=circle.sessions.length>=8?'Long-running':circle.sessions.length>=5?'Established':'Taking shape';
 return {label:residentCircleLabel(circle.activity),founder:townCharacterName(circle.founder),milestone,sessions:circle.sessions.length,participants:circle.participants.map(townCharacterName),regulars:circle.regulars.map(townCharacterName),lastAt:circle.lastAt};
}
