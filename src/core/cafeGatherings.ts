import {gatheringPromiseContext} from './gatheringPromises';
import {gatheringStylePrompt} from './gatheringPreferences';
import {gatheringParticipants,type CharacterGathering} from './characterGatherings';
import type {TownCharacter} from './townCharacters';
import type {GatheringPresence,StaffPlan} from './workforce';
export const CAFE_GROUP_SESSION_MS=60_000;
export const cafeGroupAishiPoint={x:50,y:62};
const spots=[{x:44,y:72},{x:56,y:72},{x:36,y:80},{x:50,y:84},{x:64,y:80}];
export function cafeGroupPoint(plan:CharacterGathering|undefined,id:TownCharacter){
 if(!plan?.group||plan.status!=='going')return;
 const index=gatheringParticipants(plan).indexOf(id);return index<0?undefined:spots[index];
}
export function cafeGroupPlan(plan:CharacterGathering|undefined,id:TownCharacter):StaffPlan|undefined{
 const point=cafeGroupPoint(plan,id);return point?{area:'cafe',point,pose:'idle',status:'Joining the café gathering with friends.',busy:false}:undefined;
}
export function cafeGroupArrivals(plan:CharacterGathering,presence:Partial<Record<TownCharacter,GatheringPresence>>){
 return gatheringParticipants(plan).filter(id=>{const actor=presence[id],point=cafeGroupPoint(plan,id);return !!actor&&!!point&&actor.area==='cafe'&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-point.x,actor.point.y-point.y)<.3;});
}
export type CafeGroupProgress={id:string;cohort:string;elapsed:number;aishiElapsed:number;done:boolean};
export function advanceCafeGroup(previous:CafeGroupProgress|undefined,plan:CharacterGathering,presence:Partial<Record<TownCharacter,GatheringPresence>>,dt:number,visible:boolean,aishiPresent:boolean,now=Date.now()){
 const arrived=cafeGroupArrivals(plan,presence),members=gatheringParticipants(plan);
 const eligible=plan.status==='going'&&now>=Date.parse(plan.startedAt??plan.startsAt)&&now<Date.parse(plan.endsAt)&&arrived.includes(plan.host)&&arrived.length>=3&&(arrived.length===members.length||now>=Date.parse(plan.startsAt)+10*60_000);
 const cohort=arrived.join(':'),same=previous?.id===plan.id&&previous.cohort===cohort;
 const state:CafeGroupProgress=same?{...previous!}:{id:plan.id,cohort,elapsed:0,aishiElapsed:0,done:false};
 if(!eligible||!visible){state.elapsed=0;state.aishiElapsed=0;return {state,arrived,completed:false,attendees:[] as (TownCharacter|'aishi')[]};}
 const delta=Math.max(0,Math.min(250,dt));state.elapsed+=delta;state.aishiElapsed=aishiPresent?state.aishiElapsed+delta:0;
 const completed=!state.done&&state.elapsed>=CAFE_GROUP_SESSION_MS;
 if(completed)state.done=true;
 return {state,arrived,completed,attendees:[...arrived,...(aishiPresent&&state.aishiElapsed>=15_000?['aishi' as const]:[])]};
}
export function cafeGroupConversationPrompt(plan:CharacterGathering,speaker:TownCharacter,arrived:TownCharacter[],turn:number,aishi=false){
 return `NPC café conversation. You are speaking directly to your present friends: ${arrived.filter(id=>id!==speaker).join(', ')}. Host: ${plan.host}. Gathering id ${plan.id}, turn ${turn}. Only these people have actually arrived: ${arrived.join(', ')}. Give one brief friendly present-moment line in your own voice. No narration or assistant framing. Invitations and absent guests are not attendance. Do not invent served drinks, purchases, gifts, completed projects, games or memories. ${aishi?'Aishi has actually joined the group; you may include him naturally.':'Aishi is not a participant in this NPC conversation.'} The gathering is underway, not yet completed.${gatheringStylePrompt(plan)}${gatheringPromiseContext(plan)}`;
}
