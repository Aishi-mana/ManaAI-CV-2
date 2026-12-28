import type {CommunityGardenState,Gardener} from './communityGarden';
import {validateHarvestStock,type HarvestDelivery} from './gardenHarvest';
import {isRecord} from './validation';
import {isTownCharacter} from './townCharacters';
import type {GatheringPresence} from './workforce';
import {sceneTravelMs} from './manaverseMovement';
import {characterAges} from './characterAges';
export const cafeKitchenCounter={x:40,y:50};
export const cafeMealSeat={x:63,y:57};
export const cafeRecipes={strawberry:{name:'Garden strawberry compote',description:'Gently warmed garden strawberries with water.',crop:'strawberry'},carrot:{name:'Garden carrot soup',description:'A simple garden-carrot and water soup.',crop:'carrot'}} as const;
export type CafeRecipe=keyof typeof cafeRecipes;
export type CafeBatch={id:string;recipe:CafeRecipe;source:HarvestDelivery;preparedAt:string;day:string;remaining:number};
export type CafeMeal={id:string;batchId:string;actor:Gardener;payer?:Gardener;supervisor?:Gardener;servedAt:string;day:string;finishedAt?:string;offlineFinishedAt?:string;interruptedAt?:string};
export type CafeKitchenState={used:string[];batches:CafeBatch[];meals:CafeMeal[]};
const validAt=(v:unknown):v is string=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const validDay=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&validAt(v+'T12:00:00Z')&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const actor=(v:unknown):v is Gardener=>v==='aishi'||isTownCharacter(v);
export function validateCafeKitchen(raw:unknown,deliveries:HarvestDelivery[]=[]):CafeKitchenState{
 const value=isRecord(raw)?raw:{},batches:CafeBatch[]=[],meals:CafeMeal[]=[],seen=new Set<string>();
 if(Array.isArray(value.batches))for(const v of value.batches.slice(-64)){
  if(!isRecord(v)||!['strawberry','carrot'].includes(String(v.recipe))||typeof v.recipe!=='string'||!validAt(v.preparedAt)||!validDay(v.day)||!Number.isInteger(v.remaining)||Number(v.remaining)<0||Number(v.remaining)>3)continue;
  const source=validateHarvestStock({deliveries:[v.source]}).deliveries[0];if(!source||source.crop!==v.recipe||source.to!=='bram'||source.area!=='cafe'||Date.parse(source.deliveredAt)>Date.parse(v.preparedAt)||seen.has(source.id))continue;
  const id='dish-'+source.id;seen.add(source.id);batches.push({id,recipe:v.recipe as CafeRecipe,source,preparedAt:v.preparedAt,day:v.day,remaining:Number(v.remaining)});
 }
 const mealIds=new Set<string>();
 if(Array.isArray(value.meals))for(const v of value.meals.slice(-192)){
  if(!isRecord(v)||typeof v.id!=='string'||!v.id||v.id.length>240||mealIds.has(v.id)||!actor(v.actor)||!validAt(v.servedAt)||!validDay(v.day))continue;
  const payer=actor(v.payer)?v.payer:v.actor,supervisor=actor(v.supervisor)&&v.supervisor!==v.actor&&(v.supervisor==='aishi'||characterAges[v.supervisor]>=18)?v.supervisor:undefined;
  if(payer!==v.actor&&(v.actor==='aishi'||characterAges[v.actor]>=18||payer!=='aishi'&&characterAges[payer]<18))continue;
  const finished=validAt(v.finishedAt)&&Date.parse(v.finishedAt)>=Date.parse(v.servedAt)+20_000?v.finishedAt:undefined;
  const offlineFinished=finished&&validAt(v.offlineFinishedAt)&&Date.parse(v.offlineFinishedAt)===Date.parse(finished)?finished:undefined;
  const interrupted=!finished&&validAt(v.interruptedAt)&&Date.parse(v.interruptedAt)>=Date.parse(v.servedAt)?v.interruptedAt:undefined;
  const b=batches.find(b=>b.id===v.batchId);if(!b||b.day!==v.day||Date.parse(v.servedAt)<Date.parse(b.preparedAt)||!interrupted&&meals.filter(m=>m.batchId===b.id&&!m.interruptedAt).length>=3)continue;
  mealIds.add(v.id);meals.push({id:v.id,batchId:b.id,actor:v.actor,...(payer!==v.actor?{payer}:{}),...(supervisor?{supervisor}:{}),servedAt:v.servedAt,day:v.day,...(finished?{finishedAt:finished}:{}),...(offlineFinished?{offlineFinishedAt:offlineFinished}:{}),...(interrupted?{interruptedAt:interrupted}:{})});
 }
 for(const b of batches)b.remaining=Math.min(b.remaining,3-meals.filter(m=>m.batchId===b.id&&!m.interruptedAt).length);
 const validSources=new Set([...deliveries.map(d=>d.id),...batches.map(b=>b.source.id)]);
 const used=[...new Set([...(Array.isArray(value.used)?value.used.filter((v):v is string=>typeof v==='string'&&validSources.has(v)):[]),...batches.map(b=>b.source.id)])].slice(-128);
 return {used,batches,meals};
}
export function availableCafeIngredients(garden:CommunityGardenState,at:string){
 const k=garden.kitchen??{used:[],batches:[],meals:[]};return (garden.deliveries??[]).filter(d=>d.to==='bram'&&d.area==='cafe'&&(d.crop==='strawberry'||d.crop==='carrot')&&Date.parse(d.deliveredAt)<=Date.parse(at)&&!k.used.includes(d.id)&&!k.batches.some(b=>b.source.id===d.id));
}
export function bramAtKitchen(people:Partial<Record<Gardener,GatheringPresence>>){const b=people.bram;return b?.area==='cafe'&&!b.walking&&!b.blocked&&sceneTravelMs('cafe',b.point,cafeKitchenCounter)<500;}
export function cafeDinerPresent(people:Partial<Record<Gardener,GatheringPresence>>,id:Gardener){const p=people[id];return id!=='bram'&&p?.area==='cafe'&&!p.walking&&!p.blocked&&p.point.x>=28&&p.point.x<=80&&p.point.y>=50&&p.point.y<=90;}
export function prepareCafeBatch(garden:CommunityGardenState,deliveryId:string,people:Partial<Record<Gardener,GatheringPresence>>,at:string,day:string){
 if(!validAt(at)||!validDay(day)||!bramAtKitchen(people))return;
 const source=availableCafeIngredients(garden,at).find(d=>d.id===deliveryId);if(!source)return;
 const old=validateCafeKitchen(garden.kitchen,garden.deliveries),recipe=source.crop as CafeRecipe;
 const batch:CafeBatch={id:'dish-'+source.id,recipe,source,preparedAt:at,day,remaining:3};
 const next=validateCafeKitchen({...old,used:[...old.used,source.id],batches:[...old.batches,batch]},garden.deliveries);
 return {state:{...garden,kitchen:next},batch};
}
export function serveCafeMeal(garden:CommunityGardenState,batchId:string,id:Gardener,people:Partial<Record<Gardener,GatheringPresence>>,at:string,day:string,payer:Gardener=id,supervisor?:Gardener){
 if(!actor(id)||!validAt(at)||!bramAtKitchen(people)||!cafeDinerPresent(people,id))return;
 if(!actor(payer)||payer!==id&&(id==='aishi'||characterAges[id]>=18||payer!=='aishi'&&characterAges[payer]<18||!cafeDinerPresent(people,payer)))return;
 const k=validateCafeKitchen(garden.kitchen,garden.deliveries),b=k.batches.find(b=>b.id===batchId&&b.day===day&&b.remaining>0&&Date.parse(b.preparedAt)<=Date.parse(at));
 if(!b||id!=='aishi'&&k.meals.some(m=>m.actor===id&&m.day===day&&!m.interruptedAt))return;
 if(id!=='aishi'&&characterAges[id]<18&&supervisor!==undefined&&(supervisor===id||supervisor!=='aishi'&&characterAges[supervisor]<18||!cafeDinerPresent(people,supervisor)))return;
 const meal:CafeMeal={id:'meal-'+id+'-'+at,batchId:b.id,actor:id,...(payer!==id?{payer}:{}),...(supervisor?{supervisor}:{}),servedAt:at,day};
 return {meal,state:{...garden,kitchen:{...k,batches:k.batches.map(x=>x.id===b.id?{...x,remaining:x.remaining-1}:x),meals:[...k.meals,meal].slice(-192)}}};
}
export function finishCafeMeal(garden:CommunityGardenState,id:string,people:Partial<Record<Gardener,GatheringPresence>>,at:string,day:string,offline=false){
 if(!validAt(at))return;const k=validateCafeKitchen(garden.kitchen,garden.deliveries),meal=k.meals.find(m=>m.id===id&&!m.finishedAt&&!m.interruptedAt&&m.day===day);
 if(!meal||Date.parse(at)-Date.parse(meal.servedAt)<20_000||!cafeDinerPresent(people,meal.actor))return;
 return {...garden,kitchen:{...k,meals:k.meals.map(m=>m.id===id?{...m,finishedAt:at,...(offline?{offlineFinishedAt:at}:{})}:m)}};
}
/** A serving in progress at the saved close checkpoint is paused without recording that anyone ate it. */
export function interruptOpenCafeMealsAtCheckpoint(garden:CommunityGardenState,at:string){
 if(!validAt(at))return {garden,mealIds:[] as string[]};
 const checkpoint=Date.parse(at),k=validateCafeKitchen(garden.kitchen,garden.deliveries),mealIds:string[]=[];
 const meals=k.meals.map(meal=>{
  const start=Date.parse(meal.servedAt);
  if(meal.finishedAt||meal.interruptedAt||start>checkpoint||checkpoint>=start+20_000)return meal;
  mealIds.push(meal.id);return {...meal,interruptedAt:at};
 });
 return mealIds.length?{garden:{...garden,kitchen:{...k,meals}},mealIds}:{garden,mealIds};
}
