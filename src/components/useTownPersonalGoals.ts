import {PROJECT_ILLUSTRATION_IMAGE_LIMIT,projectCreationIllustrationPrompt,validateProjectCreation,type ProjectCreation} from '../core/projectCreations';
import {validateCharacterGatherings,type CharacterGathering} from '../core/characterGatherings';
import {compactDiaryImage} from '../core/diaryArtwork';
import type {ImageAttachment} from '../core/vision';
import {roomEconomy,economyPatch,postCoins,projectSupplyKey,projectSupplyPrice,townEconomyContext} from '../core/townEconomy';
import {townCharacterIds,townCharacterName} from '../core/townCharacters';
import {nextTownDecisionOwner,recordTownDecisionAttempt} from '../core/townDecisionFairness';
import {useRef,useState,type RefObject} from 'react';
import {saveRoom,roomSleepNight,type RoomState} from '../core/companionRoom';
import {canChooseTownGoal,townDailyIntention,progressTownGoals,townGoalChoice,validateTownPersonalGoals,startTownProject,townProjectMilestone,type TownPersonalGoal,type TownGoalId} from '../core/townPersonalGoals';
import {eveningWindDown} from '../core/eveningWindDown';
import type {SharedMemory,TownCharacter} from '../core/residentRelationships';
import {useSceneTask} from './useSceneTask';

export function useTownPersonalGoals(room:RefObject<RoomState>,enabled:boolean,ready:boolean,lease:RefObject<AbortController|undefined>,
 choose:(owner:TownCharacter,memories:SharedMemory[],signal:AbortSignal,budget:string)=>Promise<TownPersonalGoal|undefined>,options:{timeZone?:string;onMilestone?:(milestone:ReturnType<typeof townProjectMilestone>)=>void;onCompleted?:(goal:TownPersonalGoal)=>void;onCreated?:(goal:TownPersonalGoal)=>void;create?:(goal:TownPersonalGoal,signal:AbortSignal)=>Promise<ProjectCreation|undefined>}={}){
 const [goals,setGoals]=useState(()=>room.current.personalGoals??[]);
 const current=useRef({enabled,options});current.current={enabled,options};
 useSceneTask(enabled,ready,60_000,lease,async signal=>{
  const zone=options.timeZone??'Asia/Singapore';
  if(roomSleepNight(new Date(),zone)||eveningWindDown(new Date(),zone))return;
  const owner=nextTownDecisionOwner(room.current.townDecisionAttempts,'goals',[...townCharacterIds.filter(id=>id!=='mana'),'mana' as const].filter(owner=>canChooseTownGoal(room.current.personalGoals??[],owner)));
  if(!owner)return;
  room.current={...room.current,townDecisionAttempts:recordTownDecisionAttempt(room.current.townDecisionAttempts,'goals',owner)};saveRoom(room.current);
  const goal=await choose(owner,room.current.sharedMemories??[],signal,townEconomyContext(room.current,owner)+' Project supply budgets: reading notes 5 coins, sketches 6, bottle labels 4, workshop parts 12. Choose an affordable goal or deliberately save toward it. Supplies are charged only when work advances.');
  if(signal.aborted||!goal||!current.current.enabled||roomSleepNight(new Date(),current.current.options.timeZone??'Asia/Singapore')||eveningWindDown(new Date(),current.current.options.timeZone??'Asia/Singapore')||goal.owner!==owner||!canChooseTownGoal(room.current.personalGoals??[],owner))return;
  const next=validateTownPersonalGoals([...(room.current.personalGoals??[]),goal]);
  room.current={...room.current,personalGoals:next};
  saveRoom(room.current);
  setGoals(next);
 });
 const creationAttempts=useRef<Record<string,number>>({});
 useSceneTask(enabled,ready,45_000,lease,async signal=>{
  const opts=current.current.options;
  if(!opts.create||roomSleepNight(new Date(),opts.timeZone??'Asia/Singapore'))return;
  const pending=(room.current.personalGoals??[]).find(goal=>goal.creationPending&&!goal.creation&&goal.completedAt&&Date.parse(goal.completedAt)<=Date.now()&&Date.now()-(creationAttempts.current[goal.id]??0)>=30*60_000);
  if(!pending)return;
  creationAttempts.current[pending.id]=Date.now();
  const result=await opts.create(pending,signal);
  if(signal.aborted||!current.current.enabled)return;
  const latest=(room.current.personalGoals??[]).find(goal=>goal.id===pending.id);
  if(!latest||latest.creation||!latest.creationPending)return;
  const creation=validateProjectCreation(result,latest);
  if(!creation)return;
  const next=(room.current.personalGoals??[]).map(goal=>goal===latest?{...goal,creation,creationPending:undefined}:goal);
  room.current={...room.current,personalGoals:next};saveRoom(room.current);setGoals(next);
  current.current.options.onCreated?.(next.find(goal=>goal.id===latest.id)!);
 });
 function record(eventId:string,action:string,outcome:string,participants:readonly SharedMemory['with'][]){
  const previous=room.current.personalGoals??[];
  let next=progressTownGoals(previous,eventId,action,outcome,participants,new Date(),options.timeZone??'Asia/Singapore');
  if(next===previous)return [];
  let wallet=roomEconomy(room.current);
  next=next.map(goal=>{const old=previous.find(g=>g.id===goal.id);if(!old||goal.evidence.length<=old.evidence.length)return goal;
   if(old.evidence.length===0){const paid=postCoins(wallet,{id:projectSupplyKey(goal),from:goal.owner,to:'supplies',amount:projectSupplyPrice(goal),note:'Supplies used for a personal project',at:new Date().toISOString()});if(!paid)return old;wallet=paid;}
   if(goal.completedAt&&!old.completedAt)wallet=postCoins(wallet,{id:`project-award:${goal.id}`,from:'earnings',to:goal.owner,amount:20,note:'Town award for a finished personal project',at:new Date().toISOString()})??wallet;return goal;});
  room.current={...room.current,...economyPatch(room.current,wallet),personalGoals:next};
  saveRoom(room.current);
  setGoals(next);
  const advanced=next.filter(goal=>goal.evidence.length>(previous.find(old=>old.id===goal.id)?.evidence.length??0));
  advanced.forEach(goal=>current.current.options.onMilestone?.(townProjectMilestone(goal,action)));
  advanced.filter(goal=>goal.completedAt).forEach(goal=>current.current.options.onCompleted?.(goal));
  return advanced;
 }
 function start(owner:TownCharacter,choice:TownGoalId){
  const project=startTownProject(room.current.personalGoals??[],owner,choice);if(!project)return false;
  const next=validateTownPersonalGoals([...(room.current.personalGoals??[]),project]);
  room.current={...room.current,personalGoals:next};saveRoom(room.current);setGoals(next);return true;
 }
 async function saveIllustration(id:string,image:ImageAttachment){
  const compact=await compactDiaryImage(image);
  if(compact.dataUrl.length>PROJECT_ILLUSTRATION_IMAGE_LIMIT)throw Error('This picture is still too large to attach. Generate it again at a smaller size.');
  const previous=room.current.personalGoals??[],target=previous.find(goal=>goal.id===id);
  const plans=room.current.characterGatherings??[];
  const shared=target?undefined:plans.find(plan=>id===`shared-page-${plan.id}`&&plan.collaboration||id===`shared-group-page-${plan.id}`&&plan.groupCollaboration);
  if(target){
   if(!target.completedAt||!target.creation)throw Error('This finished project is no longer available.');
   if(target.creation.illustration)throw Error('This project already has a saved illustration.');
   const stored=previous.reduce((sum,goal)=>sum+(goal.creation?.illustration?.dataUrl.length??0),0)+plans.reduce((sum,plan)=>sum+(plan.collaboration?.illustration?.dataUrl.length??0)+(plan.groupCollaboration?.illustration?.dataUrl.length??0),0);
   if(stored+compact.dataUrl.length>3_500_000)throw Error('Project artwork storage is full. Remove some saved project illustrations before adding another.');
   const next=validateTownPersonalGoals(previous.map(goal=>goal.id===id&&goal.creation?{...goal,creation:{...goal.creation,illustration:{...compact,prompt:projectCreationIllustrationPrompt(goal.creation)}}}:goal));
   const updated=next.find(goal=>goal.id===id);
   if(!updated?.creation?.illustration)throw Error('The picture could not be attached to this project.');
   room.current={...room.current,personalGoals:next};saveRoom(room.current);setGoals(next);return;
  }
  if(!shared||shared.status!=='completed'||!shared.startedAt||!shared.completedAt||Date.parse(shared.completedAt)<Date.parse(shared.startedAt))throw Error('This finished shared page is no longer available.');
  let creation:ProjectCreation|undefined;
  if(shared.collaboration&&id===`shared-page-${shared.id}`){
   const work=shared.collaboration,credits=[shared.host,shared.guest];
   creation={version:1,projectId:id,sessionIds:[shared.id],createdAt:shared.completedAt,kind:shared.kind==='sketch'?'sketch':'notes',title:work.title,design:work.design,lines:work.contributions.map(value=>`${townCharacterName(value.owner)}: ${value.text}`),credits};
  }else if(shared.groupCollaboration&&id===`shared-group-page-${shared.id}`&&shared.attendees){
   const work=shared.groupCollaboration,contributions=work.contributions.filter(value=>shared.attendees!.includes(value.owner));
   if(contributions.length>=2){const credits=contributions.map(value=>value.owner),reading=work.activity==='read'||work.activity==='walk';creation={version:1,projectId:id,sessionIds:[shared.id],createdAt:shared.completedAt,kind:reading?'notes':'sketch',title:work.title,design:work.design,lines:contributions.map(value=>`${townCharacterName(value.owner)}: ${value.text}`),credits,...(work.format?{format:work.format}:{})};}
  }
  if(!creation)throw Error('This shared page is no longer available.');
  if(shared.collaboration?.illustration||shared.groupCollaboration?.illustration)throw Error('This shared page already has a saved illustration.');
  const stored=previous.reduce((sum,goal)=>sum+(goal.creation?.illustration?.dataUrl.length??0),0)+plans.reduce((sum,plan)=>sum+(plan.collaboration?.illustration?.dataUrl.length??0)+(plan.groupCollaboration?.illustration?.dataUrl.length??0),0);
  if(stored+compact.dataUrl.length>3_500_000)throw Error('Project artwork storage is full. Remove some saved project illustrations before adding another.');
  const illustration={...compact,prompt:projectCreationIllustrationPrompt(creation)};
  const nextPlans=validateCharacterGatherings(plans.map(plan=>plan.id!==shared.id?plan:plan.collaboration?{...plan,collaboration:{...plan.collaboration,illustration}}:{...plan,groupCollaboration:{...plan.groupCollaboration!,illustration}}));
  const updated=nextPlans.find(plan=>plan.id===shared.id);
  if(!updated?.collaboration?.illustration&&!updated?.groupCollaboration?.illustration)throw Error('The picture could not be attached to this shared page.');
  room.current={...room.current,characterGatherings:nextPlans};saveRoom(room.current);setGoals(value=>[...value]);
 }
 function removeIllustration(id:string){
  const previous=room.current.personalGoals??[],target=previous.find(goal=>goal.id===id);
  if(target?.creation?.illustration){
   const next=validateTownPersonalGoals(previous.map(goal=>{if(goal.id!==id||!goal.creation)return goal;const {illustration,...creation}=goal.creation;return {...goal,creation};}));
   room.current={...room.current,personalGoals:next};saveRoom(room.current);setGoals(next);return;
  }
  const plans=room.current.characterGatherings??[],shared=plans.find(plan=>id===`shared-page-${plan.id}`&&plan.collaboration?.illustration||id===`shared-group-page-${plan.id}`&&plan.groupCollaboration?.illustration);
  if(!shared)return;
  const nextPlans=validateCharacterGatherings(plans.map(plan=>{
   if(plan.id!==shared.id)return plan;
   if(plan.collaboration?.illustration){const {illustration,...collaboration}=plan.collaboration;return {...plan,collaboration};}
   if(plan.groupCollaboration?.illustration){const {illustration,...groupCollaboration}=plan.groupCollaboration;return {...plan,groupCollaboration};}
   return plan;
  }));
  room.current={...room.current,characterGatherings:nextPlans};saveRoom(room.current);setGoals(value=>[...value]);
 }
 function preferred(owner:TownCharacter,shared=false){
  const goal=goals.find(goal=>goal.owner===owner&&!goal.completedAt);
  if(!goal||townDailyIntention([goal],owner,new Date(),options.timeZone??'Asia/Singapore')?.done)return;
  const activity=townGoalChoice(goal).activity;
  if(!shared&&activity.startsWith('shared-'))return;
  return activity.replace('shared-','');
 }
 return {goals,record,preferred,start,saveIllustration,removeIllustration};
}
