import {abortableRequest} from '../core/abortableRequest';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {CAFE_SERVING_PRICE,chargeActor,economyPatch,postCoins,roomEconomy,spendableCoins} from '../core/townEconomy';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {validateCommunityGarden,type Gardener} from '../core/communityGarden';
import {availableCafeIngredients,bramAtKitchen,cafeDinerPresent,cafeRecipes,finishCafeMeal,prepareCafeBatch,serveCafeMeal,validateCafeKitchen,type CafeRecipe} from '../core/cafeKitchen';
import {townCharacterIds,townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import {sceneTravelMs} from '../core/manaverseMovement';
import {characterAges,INDEPENDENT_MINOR_AGE} from '../core/characterAges';
import {findMealGuardian,hasMealGuardian,residentHunger,RESIDENT_HUNGER_MEAL_AT,satisfyResidentHunger} from '../core/residentNeeds';
import {useSceneTask} from './useSceneTask';
type Job={kind:'cook';source:string;recipe:CafeRecipe;day:string}|{kind:'eat';meal:string;actor:Gardener;recipe:CafeRecipe;day:string};
type Line={actor:Gardener;text:string};
type Options={cookingReserved?:boolean;room:RefObject<RoomState>;enabled:boolean;ready:boolean;day:string;busy:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<Gardener,GatheringPresence>>;free:(id:TownCharacter)=>boolean;open:()=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;onDone:(id:string,title:string,fact:string,people:Gardener[])=>void};
const name=(id:Gardener)=>id==='aishi'?'Aishi':townCharacterName(id);
function reply(raw:string){try{const d=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));return d?.accepted===true&&typeof d.text==='string'&&d.text.trim()?d.text.trim().slice(0,240):undefined;}catch{return;}}
export function useCafeKitchen(options:Options){
 const latest=useRef(options);latest.current=options;
 const [job,setJob]=useState<Job>(),jobRef=useRef<Job|undefined>(undefined),elapsed=useRef(0);
 const [,changed]=useState(0),[pending,setPending]=useState(false),[line,setLine]=useState<Line>(),[message,setMessage]=useState('');
 const active=useRef<AbortController|undefined>(undefined),attempted=useRef(new Map<string,number>()),reaction=useRef<{actor:Gardener;fact:string}|undefined>(undefined);
 function updateJob(j:Job|undefined){jobRef.current=j;elapsed.current=0;setJob(j);}
 function garden(){return validateCommunityGarden(latest.current.room.current.garden);}
 function save(next:ReturnType<typeof garden>){const s=latest.current;s.room.current={...s.room.current,garden:next};saveRoom(s.room.current);changed(v=>v+1);}
 function allowed(){const s=latest.current;return s.enabled&&!s.busy&&s.open()&&document.visibilityState==='visible';}
 function interruptMeal(id:string){
  const s=latest.current,g=garden(),k=validateCafeKitchen(g.kitchen,g.deliveries),meal=k.meals.find(m=>m.id===id&&!m.finishedAt&&!m.interruptedAt);if(!meal)return;
  const at=new Date().toISOString(),receiptId=`cafe:${id}`,refundId=`cafe-refund:${id}`,wallet=roomEconomy(s.room.current),receipt=wallet.receipts.find(item=>item.id===receiptId);
  if(receipt&&!wallet.processed.includes(refundId)){const refunded=postCoins(wallet,{id:refundId,from:'cafe-till',to:meal.payer??meal.actor,amount:receipt.amount,note:'Refund for an interrupted café serving',at});if(refunded)s.room.current={...s.room.current,...economyPatch(s.room.current,refunded)};}
  const kitchen={...k,batches:k.batches.map(batch=>batch.id===meal.batchId?{...batch,remaining:Math.min(3,batch.remaining+1)}:batch),meals:k.meals.map(item=>item.id===id?{...item,interruptedAt:at}:item)};
  save({...g,kitchen:validateCafeKitchen(kitchen,g.deliveries)});
 }
 useEffect(()=>{
  const g=garden();for(const meal of validateCafeKitchen(g.kitchen,g.deliveries).meals.filter(m=>!m.finishedAt&&!m.interruptedAt))interruptMeal(meal.id);
 },[]);
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(!options.enabled)active.current?.abort();},[options.enabled]);
 useEffect(()=>{if(!line)return;const timer=window.setTimeout(()=>setLine(undefined),8000);return ()=>window.clearTimeout(timer);},[line]);
 async function request(kind:'cook'|'eat',id:string,actor:Gardener='aishi',external?:AbortSignal,sponsor?:Gardener){
  const s=latest.current;if(kind==='cook'&&s.cookingReserved)return false;if(!allowed()||!s.ready||jobRef.current||active.current||!bramAtKitchen(s.presence())||(s.lease.current&&s.lease.current.signal!==external))return false;
  const g=garden(),k=validateCafeKitchen(g.kitchen,g.deliveries),source=kind==='cook'?availableCafeIngredients(g,new Date().toISOString()).find(d=>d.id===id):undefined,batch=kind==='eat'?k.batches.find(b=>b.id===id&&b.day===s.day&&b.remaining>0):undefined;
  const payer=sponsor??actor;
  if(kind==='cook'&&!source||kind==='eat'&&(!batch||!cafeDinerPresent(s.presence(),actor)||actor!=='aishi'&&!s.free(actor)||actor!=='aishi'&&!hasMealGuardian(actor,s.presence())))return false;
  if(kind==='eat'&&payer!==actor&&(payer==='aishi'||actor==='aishi'||characterAges[actor]>=18||!s.free(payer)||findMealGuardian(actor as TownCharacter,s.presence())!==payer))return false;
  if(kind==='eat'&&spendableCoins(roomEconomy(s.room.current),s.room.current.personalGoals??[],payer,s.room.current.homeImprovements?.goals)<CAFE_SERVING_PRICE){setMessage('Not enough available coins. Project and home-improvement savings stay protected.');return false;}
  const recipe=(source?.crop??batch?.recipe) as CafeRecipe;
  const controller=new AbortController();active.current=controller;const abort=()=>controller.abort();external?.addEventListener('abort',abort,{once:true});if(external?.aborted)abort();if(!s.lease.current)s.lease.current=controller;
  const timeout=window.setTimeout(abort,90_000);setPending(true);setMessage('');
  try{
   let speaker:TownCharacter='bram',text:string|undefined;
   if(kind==='cook'){
    const prompt=`You are Bram, at your café station. A real basket of ${source!.crop} was delivered by ${name(source!.owner)}, planted by ${name(source!.grower)}. Decide whether to prepare three servings of ${cafeRecipes[recipe].name}: ${cafeRecipes[recipe].description} Only this delivered crop and water are used. Preparation has NOT happened yet. Give a brief intention, not completed cooking.`;
    text=reply(await abortableRequest(controller.signal,()=>s.decide('bram',`${prompt} Return ONLY JSON {"accepted":true or false,"text":"one brief in-character line"}.`,controller.signal)));
   }else if(payer!==actor){
    const offer=`You are ${name(payer)} at Bram's café, seated near ${name(actor)}, who is hungry. You may offer to treat them to one serving of ${cafeRecipes[recipe].name}. It costs ${CAFE_SERVING_PRICE} coins from your available wallet and you can afford it. Decide whether to offer; nothing is charged until they accept and finish. Do not imply the child has accepted yet.`;
    const offered=reply(await abortableRequest(controller.signal,()=>s.decide(payer as TownCharacter,`${offer} Return ONLY JSON {"accepted":true or false,"text":"one brief in-character offer"}.`,controller.signal)));
    if(!offered)return false;
    speaker=actor as TownCharacter;
    const accept=`A real batch of ${cafeRecipes[recipe].name} is available at Bram's café. ${name(payer)} has just offered to treat you to one serving. It will cost you no coins. You are seated; decide whether to accept and eat it. There are ${batch!.remaining} servings left. Nobody has eaten this serving yet. Do not invent ingredients, companions, or past meals.`;
    text=reply(await abortableRequest(controller.signal,()=>s.decide(actor as TownCharacter,`${accept} Return ONLY JSON {"accepted":true or false,"text":"one brief in-character line"}.`,controller.signal)));
   }else{
    speaker=actor==='aishi'?'bram':actor as TownCharacter;
    const prompt=`A real batch of ${cafeRecipes[recipe].name} has been prepared at the café from ${name(batch!.source.grower)}'s garden crop, delivered by ${name(batch!.source.owner)}. ${actor==='aishi'?'Aishi asks for a serving. You are Bram; decide whether to serve it.':`You are ${name(actor)}, seated for a café break. Decide whether you want one serving.`} There are ${batch!.remaining} servings left. Nobody has eaten this serving yet. Do not invent companions, payments, ingredients, recipes or past meals.`;
    const budget=` One serving costs ${CAFE_SERVING_PRICE} coins, charged only if you finish it. Available coins: ${spendableCoins(roomEconomy(s.room.current),s.room.current.personalGoals??[],payer,s.room.current.homeImprovements?.goals)}. Decide with this budget in mind.`;
    text=reply(await abortableRequest(controller.signal,()=>s.decide(speaker,`${prompt}${budget} Return ONLY JSON {"accepted":true or false,"text":"one brief in-character line"}.`,controller.signal)));
   }
   if(!text||controller.signal.aborted||!allowed()||latest.current.day!==s.day||!bramAtKitchen(latest.current.presence())||jobRef.current)return false;
   if(kind==='cook'){
    if(latest.current.cookingReserved)return false;
    if(!availableCafeIngredients(garden(),new Date().toISOString()).some(d=>d.id===id))return false;
    updateJob({kind:'cook',source:id,recipe,day:s.day});
   }else{
    if(actor!=='aishi'&&(!latest.current.free(actor)||!hasMealGuardian(actor,latest.current.presence())))return false;
    if(payer!==actor&&(payer==='aishi'||!latest.current.free(payer)||findMealGuardian(actor as TownCharacter,latest.current.presence())!==payer))return false;
    const presence=latest.current.presence(),supervisor=actor!=='aishi'&&characterAges[actor]<INDEPENDENT_MINOR_AGE?findMealGuardian(actor,presence):undefined;
    const result=serveCafeMeal(garden(),id,actor,presence,new Date().toISOString(),s.day,payer,supervisor);if(!result)return false;
    const wallet=chargeActor(latest.current.room.current,payer,'cafe-till',CAFE_SERVING_PRICE,`cafe:${result.meal.id}`,payer===actor?'Café garden special':`Café garden special for ${name(actor)}`);
    if(!wallet){setMessage('Not enough available coins; no serving was used.');return false;}
    latest.current.room.current={...latest.current.room.current,...economyPatch(latest.current.room.current,wallet)};
    save(result.state);updateJob({kind:'eat',meal:result.meal.id,actor,recipe,day:s.day});
   }
   setLine({actor:speaker,text});return true;
  }catch{setMessage('The café could not finish that request. No new serving was used.');return false;}
  finally{clearTimeout(timeout);external?.removeEventListener('abort',abort);if(latest.current.lease.current===controller)latest.current.lease.current=undefined;if(active.current===controller)active.current=undefined;setPending(false);}
 }
 useEffect(()=>{
  let last=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now(),dt=Math.min(500,now-last);last=now;const j=jobRef.current,s=latest.current;if(!j)return;
   const people=s.presence();
   if(j.kind==='cook'&&s.cookingReserved||!allowed()||s.day!==j.day||j.kind==='cook'&&!bramAtKitchen(people)||j.kind==='eat'&&(!cafeDinerPresent(people,j.actor)||j.actor!=='aishi'&&!s.free(j.actor)||j.actor!=='aishi'&&!hasMealGuardian(j.actor,people))){
    if(j.kind==='eat')interruptMeal(j.meal);updateJob(undefined);setMessage(j.kind==='eat'?'The serving was left unfinished.':'Preparation stopped; the basket is still available.');return;
   }
   elapsed.current+=dt;if(elapsed.current<20_000)return;
   if(j.kind==='cook'){
    const result=prepareCafeBatch(garden(),j.source,people,new Date().toISOString(),s.day);
    if(result){save(result.state);s.onDone(`cafe-cook-bram-${result.batch.id}`,'A garden café special',`Bram prepared three servings of ${cafeRecipes[j.recipe].name.toLowerCase()} from a basket delivered by ${name(result.batch.source.owner)}, planted by ${name(result.batch.source.grower)}.`,['bram']);setMessage('Three fresh servings are ready.');}
   }else{
    const result=finishCafeMeal(garden(),j.meal,people,new Date().toISOString(),s.day);
    if(result){
     const meal=result.kitchen!.meals.find(m=>m.id===j.meal)!,batch=result.kitchen!.batches.find(b=>b.id===meal.batchId)!;
     s.room.current={...s.room.current,needs:satisfyResidentHunger(s.room.current.needs,j.actor,`cafe:${j.meal}`)};save(result);
     const companions=result.kitchen!.meals.filter(m=>m.id!==meal.id&&m.batchId===meal.batchId&&m.finishedAt&&Date.parse(meal.finishedAt!)-Date.parse(m.finishedAt)>=0&&Date.parse(meal.finishedAt!)-Date.parse(m.finishedAt)<=60_000&&cafeDinerPresent(people,m.actor)&&sceneTravelMs('cafe',people[m.actor]!.point,people[j.actor]!.point)<=2000).map(m=>m.actor);
     const diners=[...new Set([j.actor,...companions])],payer=meal.payer??meal.actor,treated=payer!==j.actor?`${name(payer)} treated ${name(j.actor)} to a serving; `:'',fact=`${treated}${diners.map(name).join(' and ')} ${diners.length>1?'each finished a serving together in the café':'finished a serving at the café'} of ${cafeRecipes[j.recipe].name.toLowerCase()}. The garden crop was planted by ${name(batch.source.grower)} and delivered by ${name(batch.source.owner)}; Bram prepared the batch.`;
     s.onDone(`cafe-meal-${j.actor}-${j.meal}`,'Enjoying a garden café special',fact,[...new Set([payer,...diners])]);reaction.current={actor:j.actor,fact};setMessage('Finished a garden café special.');
    }
   }
   updateJob(undefined);
  },250);return ()=>window.clearInterval(timer);
 },[]);
 useSceneTask(options.enabled,options.ready,30_000,options.lease,async signal=>{
  const s=latest.current;if(!allowed()||active.current||jobRef.current)return;
  const memory=reaction.current;if(memory){
   reaction.current=undefined;if(memory.actor==='aishi'||!cafeDinerPresent(s.presence(),memory.actor))return;
   const text=reply(await s.decide(memory.actor,`Completed meal, verified fact: ${memory.fact} Give one short personal reaction in your own voice. Do not invent taste preferences, extra ingredients or absent friends. Return ONLY JSON {"accepted":true,"text":"your reaction"}.`,signal));
   if(text&&!signal.aborted&&allowed()&&cafeDinerPresent(latest.current.presence(),memory.actor))setLine({actor:memory.actor,text});return;
  }
  if(!bramAtKitchen(s.presence()))return;
  const g=garden(),k=validateCafeKitchen(g.kitchen,g.deliveries),batch=k.batches.find(b=>b.day===s.day&&b.remaining>0);
  if(batch){
   const candidate=townCharacterIds.map(id=>{
    const own=spendableCoins(roomEconomy(s.room.current),s.room.current.personalGoals??[],id,s.room.current.homeImprovements?.goals),guardian=findMealGuardian(id,s.presence());
    const sponsor=own>=CAFE_SERVING_PRICE?id:guardian&&guardian!=='aishi'&&s.free(guardian)&&spendableCoins(roomEconomy(s.room.current),s.room.current.personalGoals??[],guardian,s.room.current.homeImprovements?.goals)>=CAFE_SERVING_PRICE?guardian:undefined;
    return {id,sponsor};
   }).find(({id,sponsor})=>id!=='bram'&&residentHunger(s.room.current.needs,id)>=RESIDENT_HUNGER_MEAL_AT&&sponsor!==undefined&&s.free(id)&&cafeDinerPresent(s.presence(),id)&&hasMealGuardian(id,s.presence())&&!k.meals.some(m=>m.actor===id&&m.day===s.day&&!m.interruptedAt)&&Date.now()-(attempted.current.get(`${s.day}:${id}`)??0)>10*60_000);
   if(candidate){attempted.current.set(`${s.day}:${candidate.id}`,Date.now());await request('eat',batch.id,candidate.id,signal,candidate.sponsor);}return;
  }
  if(s.cookingReserved)return;
  const source=availableCafeIngredients(g,new Date().toISOString())[0];if(!source)return;
  if(Date.now()-(attempted.current.get(source.id)??0)<10*60_000)return;
  attempted.current.set(source.id,Date.now());if(attempted.current.size>256)attempted.current.delete(attempted.current.keys().next().value!);await request('cook',source.id,'bram',signal);
 });
 return {job,pending,line,message:message||(options.cookingReserved?'Unused garden produce is being saved for a shared town picnic or supper. Already-prepared servings can still be ordered.':''),state:validateCafeKitchen(options.room.current.garden?.kitchen,options.room.current.garden?.deliveries),ingredients:options.cookingReserved?[]:availableCafeIngredients(garden(),new Date().toISOString()),cook:(id:string)=>request('cook',id),order:(id:string)=>request('eat',id)};
}
