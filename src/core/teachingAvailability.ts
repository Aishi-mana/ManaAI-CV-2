import {scheduleWindowAvailable} from './scheduleWindow';
import {characterWindowAvailable} from './characterGatherings';
import {workforcePlan} from './workforce';
import type {TownCharacter} from './townCharacters';
import type {CustomTownEvent} from './townEvents';

export function teachingWindowAvailable(pair:{teacher:TownCharacter;learner:TownCharacter;area:string},zone:string,events:readonly CustomTownEvent[],now=Date.now(),onDutyTeacher=false,onDutyLearner=false){
 const end=now+120000;
 const teachingAtWork=pair.teacher==='tessa'&&pair.area==='workshop'&&onDutyTeacher;
 const learningAtWork=teachingAtWork&&pair.learner==='orion'&&onDutyLearner;
 const dutyIds=[...(teachingAtWork?['tessa' as const]:[]),...(learningAtWork?['orion' as const]:[])];
 // Paused artwork cannot establish that a job is still in progress at closing time.
 if(!scheduleWindowAvailable(now,end,at=>dutyIds.every(id=>{
  const plan=workforcePlan(id,new Date(at),zone);
  return plan.area==='workshop'&&plan.busy;
 })))return false;
 const freeIds=[...(teachingAtWork?[]:[pair.teacher]),...(learningAtWork?[]:[pair.learner])];
 return characterWindowAvailable(freeIds,new Date(now).toISOString(),new Date(end).toISOString(),zone,events);
}
