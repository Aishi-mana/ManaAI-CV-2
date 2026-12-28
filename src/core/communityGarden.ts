import {validateCafeKitchen,type CafeKitchenState} from './cafeKitchen';
import {validateHarvestStock,type HarvestLot,type HarvestDelivery} from './gardenHarvest';
import type {StreetPoint} from './manaverseStreet';
import {isRecord} from './validation';
import {isTownCharacter,townCharacterName,type TownCharacter} from './townCharacters';
import {townWeather,DEFAULT_TOWN_WEATHER,type TownWeatherSettings} from './townWeather';
export type Gardener=TownCharacter|'aishi';
export const gardenEntry={x:50,y:93};
export const parkGardenGate={x:50,y:8};
export const gardenBeds=[{id:'west',name:'West bed',x:22},{id:'middle',name:'Middle bed',x:50},{id:'east',name:'East bed',x:78}] as const;
export type GardenBedId=typeof gardenBeds[number]['id'];
export const gardenCrops={strawberry:{name:'Strawberries',ready:4,color:'#db4b67'},carrot:{name:'Carrots',ready:3,color:'#ed9a47'},lavender:{name:'Lavender',ready:4,color:'#a17ce5'}} as const;
export type GardenCrop=keyof typeof gardenCrops;
export type GardenAction='plant'|'water'|'tend'|'harvest';
export type GardenTask={bed:GardenBedId;action:GardenAction;crop?:GardenCrop};
export type GroupGardenAssignment={actor:TownCharacter;task:GardenTask};
export type GroupGardenWork={day:string;assignments:GroupGardenAssignment[]};
export type GardenJob={id:string;actor:TownCharacter;task:GardenTask;day:string;phase:'going'|'working'|'returning'};
export type GardenBed={id:GardenBedId;crop?:GardenCrop;plantedAt?:string;plantedBy?:Gardener;growth:number;grownThrough?:string;wateredOn?:string;tendedOn?:string};
export type GardenOfflineWork={id:string;actor:TownCharacter;task:GardenTask;day:string;at:string;fact:string};
export type CommunityGardenState={beds:GardenBed[];lastWorked:Partial<Record<Gardener,string>>;harvests:number;stock?:HarvestLot[];deliveries?:HarvestDelivery[];kitchen?:CafeKitchenState;offlineWork?:GardenOfflineWork[]};
const validDay=(s:unknown):s is string=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const dateStamp=(s:unknown):s is string=>typeof s==='string'&&Number.isFinite(Date.parse(s));
export function validateCommunityGarden(raw:unknown):CommunityGardenState{
 const value=isRecord(raw)?raw:{};
 const beds=gardenBeds.map(({id}):GardenBed=>{
  const b=Array.isArray(value.beds)?value.beds.find(item=>isRecord(item)&&item.id===id):undefined;
  if(!isRecord(b)||typeof b.crop!=='string'||!Object.prototype.hasOwnProperty.call(gardenCrops,b.crop)||typeof b.plantedAt!=='string'||!Number.isFinite(Date.parse(b.plantedAt))||!(b.plantedBy==='aishi'||isTownCharacter(b.plantedBy)))return {id,growth:0};
  return {id,crop:b.crop as GardenCrop,plantedAt:b.plantedAt,plantedBy:b.plantedBy as Gardener,growth:typeof b.growth==='number'&&Number.isFinite(b.growth)?Math.max(0,Math.min(4,b.growth)):0,...(validDay(b.grownThrough)?{grownThrough:b.grownThrough}:{}),...(validDay(b.wateredOn)?{wateredOn:b.wateredOn}:{}),...(validDay(b.tendedOn)?{tendedOn:b.tendedOn}:{})};
 });
 const lastWorked:CommunityGardenState['lastWorked']={};
 if(isRecord(value.lastWorked))for(const [id,day] of Object.entries(value.lastWorked))if((id==='aishi'||isTownCharacter(id))&&validDay(day))lastWorked[id as Gardener]=day;
 const stock=validateHarvestStock(value);
 const offlineWork:GardenOfflineWork[]=[];
 if(Array.isArray(value.offlineWork))for(const entry of value.offlineWork.slice(-1024)){
  if(!isRecord(entry))continue;const rawTask=entry.task;
  const hasCrop=!!rawTask&&isRecord(rawTask)&&typeof rawTask.crop==='string'&&Object.prototype.hasOwnProperty.call(gardenCrops,rawTask.crop);
  if(typeof entry.id!=='string'||!entry.id||entry.id.length>240||offlineWork.some(saved=>saved.id===entry.id)||!isTownCharacter(entry.actor)||!validDay(entry.day)||!dateStamp(entry.at)||typeof entry.fact!=='string'||!entry.fact.trim()||entry.fact.length>180||!isRecord(rawTask)||!gardenBeds.some(bed=>bed.id===rawTask.bed)||!['plant','water','tend','harvest'].includes(String(rawTask.action))||rawTask.action==='plant'&&!hasCrop)continue;
  const task={bed:rawTask.bed as GardenBedId,action:rawTask.action as GardenAction,...(hasCrop?{crop:rawTask.crop as GardenCrop}:{})};
  offlineWork.push({id:entry.id,actor:entry.actor,task,day:entry.day,at:entry.at,fact:entry.fact.trim()});
 }
 return {beds,lastWorked,...stock,...(value.kitchen?{kitchen:validateCafeKitchen(value.kitchen,stock.deliveries)}:{}),...(offlineWork.length?{offlineWork}:{}),harvests:typeof value.harvests==='number'&&Number.isFinite(value.harvests)?Math.max(0,Math.min(100000,Math.floor(value.harvests))):0};
}
export function gardenApproach(bed:GardenBedId,action?:GardenAction):StreetPoint{
 const x=gardenBeds.find(b=>b.id===bed)!.x;
 // The can pours to the right and below Mana's hand. Stand left of the bed,
 // clear of its wooden edge, so the stream falls into its near-left soil.
 return action==='water'?{x:x-12.5,y:56}:{x,y:64};
}
export function isGardenFloor({x,y}:StreetPoint){
 if(y>=78&&y<=99)return x>=36&&x<=64;
 return x>=5&&x<=95&&y>=34&&y<=78&&!gardenBeds.some(b=>Math.abs(x-b.x)<12.3&&y>=38&&y<=59.5);
}
export const gardenReady=(b:GardenBed)=>!!b.crop&&b.growth>=gardenCrops[b.crop].ready;
export function gardenStage(b:GardenBed){return !b.crop?'Empty':gardenReady(b)?'Ready to gather':b.growth>=1.5?'Growing':b.growth>=.5?'Seedlings':'Newly planted';}
/** Natural crop growth is deterministic; resident work is recorded separately. */
export function advanceCommunityGarden(state:CommunityGardenState,day:string,settings:TownWeatherSettings=DEFAULT_TOWN_WEATHER){
 if(!validDay(day))return state;
 let changed=false;
 const beds=state.beds.map(b=>{
  if(!b.crop||!b.plantedAt)return b;
  const from=b.grownThrough??b.plantedAt.slice(0,10);if(from>=day||gardenReady(b))return b;
  let growth=b.growth;const end=Date.parse(day+'T12:00:00Z'),begin=Math.max(Date.parse(from+'T12:00:00Z'),end-366*86400000);
  for(let at=begin;at<end;at+=86400000){
   const date=new Date(at).toISOString().slice(0,10),weather=townWeather({date,time:'12:00'},{...settings,mode:'automatic'});
   const watered=!!b.wateredOn&&b.wateredOn===date||weather.kind==='rain';
   const seasonal=weather.season==='winter'?(b.crop==='lavender'?.2:0):weather.season==='autumn'?.75:1;
   growth=Math.min(gardenCrops[b.crop].ready,growth+seasonal*(watered?1:.25)*(b.tendedOn&&b.tendedOn===date?1.2:1));
  }
  changed=true;return {...b,growth,grownThrough:day};
 });
 return changed?{...state,beds}:state;
}
export function availableGardenTasks(state:CommunityGardenState,day:string,actor:Gardener):GardenTask[]{
 if(actor!=='aishi'&&(state.lastWorked[actor]??'')>=day)return [];
 return state.beds.flatMap((b):GardenTask[]=>!b.crop?[{bed:b.id,action:'plant',crop:'strawberry'},{bed:b.id,action:'plant',crop:'carrot'},{bed:b.id,action:'plant',crop:'lavender'}]:gardenReady(b)?(state.stock?.length??0)<64?[{bed:b.id,action:'harvest'}]:[]:[...((b.wateredOn??'')<day?[{bed:b.id,action:'water' as const}]:[]),...((b.tendedOn??'')<day?[{bed:b.id,action:'tend' as const}]:[])]);
}
/** Assign three willing residents one available task each, on separate beds. */
export function assignGroupGardenTasks(state:CommunityGardenState,day:string,people:readonly TownCharacter[]):GroupGardenAssignment[]|undefined{
 if(people.length!==3||new Set(people).size!==3)return;
 const priority:Record<GardenAction,number>={water:0,tend:1,plant:2,harvest:3};
 const remainingHarvestSlots=Math.max(0,64-(state.stock?.length??0));let harvests=0;
 const choices=people.map(actor=>availableGardenTasks(state,day,actor).slice().sort((a,b)=>priority[a.action]-priority[b.action]||gardenBeds.findIndex(bed=>bed.id===a.bed)-gardenBeds.findIndex(bed=>bed.id===b.bed)||String(a.crop??'').localeCompare(String(b.crop??''))));
 const result:GroupGardenAssignment[]=[];
 function choose(index:number,used:Set<GardenBedId>):boolean{
  if(index===people.length)return true;
  for(const task of choices[index]??[]){if(used.has(task.bed)||task.action==='harvest'&&harvests>=remainingHarvestSlots)continue;used.add(task.bed);if(task.action==='harvest')harvests++;result.push({actor:people[index]!,task});if(choose(index+1,used))return true;result.pop();if(task.action==='harvest')harvests--;used.delete(task.bed);}
  return false;
 }
 return choose(0,new Set())?result.slice():undefined;
}
/** Apply a visible group's distinct-bed tasks as one atomic garden update. */
export function completeGroupGardenTasks(state:CommunityGardenState,work:GroupGardenWork,at:string):{state:CommunityGardenState;facts:string[]}|undefined{
 if(!validDay(work.day)||!dateStamp(at)||work.assignments.length!==3||new Set(work.assignments.map(a=>a.actor)).size!==3||new Set(work.assignments.map(a=>a.task.bed)).size!==3)return;
 let next=state;const facts:string[]=[];
 for(let i=0;i<work.assignments.length;i++){
  const assignment=work.assignments[i]!,result=completeGardenTask(next,assignment.task,assignment.actor,new Date(Date.parse(at)+i).toISOString(),work.day);if(!result)return;next=result.state;facts.push(`${townCharacterName(assignment.actor)} ${result.fact}.`);
 }
 return {state:next,facts};
}
export function completeGardenTask(state:CommunityGardenState,task:GardenTask,actor:Gardener,at:string,day:string){
 if(!(actor==='aishi'||isTownCharacter(actor))||!Number.isFinite(Date.parse(at))||!validDay(day)||!availableGardenTasks(state,day,actor).some(t=>t.bed===task.bed&&t.action===task.action&&t.crop===task.crop))return;
 if(task.action==='harvest'&&(state.stock?.length??0)>=64)return;
 const bed=state.beds.find(b=>b.id===task.bed)!;
 const next:GardenBed=task.action==='plant'?{id:bed.id,crop:task.crop,plantedAt:at,plantedBy:actor,growth:0,grownThrough:day,wateredOn:day}:task.action==='harvest'?{id:bed.id,growth:0}:task.action==='water'?{...bed,wateredOn:day}:{...bed,tendedOn:day};
 const label=gardenBeds.find(b=>b.id===bed.id)!.name,crop=gardenCrops[(task.crop??bed.crop)!].name;
 const fact=task.action==='plant'?`planted ${crop.toLowerCase()} in the ${label.toLowerCase()}`:task.action==='water'?`watered the ${crop.toLowerCase()} in the ${label.toLowerCase()}`:task.action==='tend'?`tended the soil around the ${crop.toLowerCase()} in the ${label.toLowerCase()}`:`gathered mature ${crop.toLowerCase()} from the ${label.toLowerCase()}`;
 return {state:{...state,...(task.action==='harvest'?{stock:[...(state.stock??[]),{id:`harvest-${actor}-${bed.id}-${at}`,crop:bed.crop!,grower:bed.plantedBy!,owner:actor,at}]}:{}),beds:state.beds.map(b=>b.id===bed.id?next:b),lastWorked:{...state.lastWorked,[actor]:day},harvests:state.harvests+(task.action==='harvest'?1:0)},fact};
}
export function gardenTaskLabel(t:GardenTask){return t.action==='plant'?`Plant ${gardenCrops[t.crop!].name.toLowerCase()}`:t.action==='water'?'Water':t.action==='tend'?'Tend the soil':'Gather mature plants';}
export function gardenJobPlan(job:GardenJob|undefined,actor:TownCharacter){
 if(!job||job.actor!==actor)return;
 return {area:job.phase==='returning'?'park' as const:'community-garden' as const,point:job.phase==='returning'?parkGardenGate:gardenApproach(job.task.bed,job.task.action),pose:job.phase==='working'?'think':'idle',facing:1,status:job.phase==='returning'?'Returning from the Community Garden.':job.phase==='going'?'Walking to the Community Garden bed.':`${gardenTaskLabel(job.task)} at the Community Garden.`,busy:false};
}
