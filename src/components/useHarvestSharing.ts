import {abortableRequest} from '../core/abortableRequest';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {GIFT_WRAP_PRICE,HARVEST_PRICE,chargeActor,economyPatch,postCoins,roomEconomy} from '../core/townEconomy';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {gardenCrops,validateCommunityGarden,type Gardener} from '../core/communityGarden';
import {canShareHarvest,deliverHarvest,harvestDestination,type HarvestLot,type HarvestDelivery} from '../core/gardenHarvest';
import {townCharacterIds,townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import {useSceneTask} from './useSceneTask';

type Options={room:RefObject<RoomState>;enabled:boolean;ready:boolean;busy:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<Gardener,GatheringPresence>>;free:(id:TownCharacter)=>boolean;awake:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;onDone:(id:string,fact:string,people:Gardener[])=>void};
export type HarvestExchange={delivery:HarvestDelivery;lines:{actor:TownCharacter;text:string}[]};
const name=(id:Gardener)=>id==='aishi'?'Aishi':townCharacterName(id);
function decision(raw:string,key:'offer'|'accept'){
 try{const d=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));return d?.[key]===true&&typeof d.reply==='string'&&d.reply.trim()?d.reply.trim().slice(0,240):undefined;}catch{return;}
}
export function useHarvestSharing(options:Options){
 const latest=useRef(options);latest.current=options;
 const [,changed]=useState(0),[exchange,setExchange]=useState<HarvestExchange>(),[pending,setPending]=useState(false),[message,setMessage]=useState('');
 const active=useRef<AbortController|undefined>(undefined),attempted=useRef(new Map<string,number>());
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(!options.enabled)active.current?.abort();},[options.enabled]);
 useEffect(()=>{if(!exchange)return;const timer=window.setTimeout(()=>setExchange(undefined),8000);return ()=>window.clearTimeout(timer);},[exchange]);
 function valid(b:HarvestLot,to:TownCharacter){const s=latest.current;return s.enabled&&!s.busy&&document.visibilityState==='visible'&&s.awake(to)&&(b.owner==='aishi'||s.awake(b.owner)&&s.free(b.owner))&&canShareHarvest(b,to,s.presence());}
 async function share(id:string,to:TownCharacter,externalSignal?:AbortSignal){
  const s=latest.current,b=s.room.current.garden?.stock?.find(b=>b.id===id);
  if(!b||!valid(b,to)||active.current||!s.ready||(s.lease.current&&s.lease.current.signal!==externalSignal)){if(b?.owner==='aishi')setMessage('The offer could not finish. Your basket is still yours. Try again when you are together and ready.');return false;}
  const controller=new AbortController();active.current=controller;
  const abort=()=>controller.abort();externalSignal?.addEventListener('abort',abort,{once:true});
  if(externalSignal?.aborted)controller.abort();
  if(!s.lease.current)s.lease.current=controller;
  const timer=window.setTimeout(abort,90_000);setPending(true);setMessage('');
  try{
   const crop=gardenCrops[b.crop].name.toLowerCase(),kind=b.crop==='lavender'?'a lavender gift to display here at home':'garden produce for the café';
   const fact=`${name(b.owner)} is offering ${crop} to ${name(to)} as ${kind}. Planted by ${name(b.grower)}, harvested by ${name(b.owner)} at ${b.at}. ${b.crop==='lavender'?'The giver pays 2 coins for wrapping only if accepted.':'The café pays the grower 6 coins only if accepted.'} Both are physically together in ${harvestDestination(b.crop,to)}. This is only an offer; nothing has changed hands yet. Do not invent recipes, meals, prior gifts, or anyone else's presence.`;
   const lines:HarvestExchange['lines']=[];
   if(b.owner!=='aishi'){
    const offer=decision(await abortableRequest(controller.signal,()=>s.decide(b.owner as TownCharacter,`${fact} Decide for yourself whether to offer it. Return ONLY JSON {"offer":true or false,"reply":"one short in-character line to the recipient"}.`,controller.signal)),'offer');
    if(!offer)return false;lines.push({actor:b.owner,text:offer});
   }
   if(controller.signal.aborted||!valid(b,to))return false;
   const reply=decision(await abortableRequest(controller.signal,()=>latest.current.decide(to,`${fact} Decide for yourself whether to accept. Return ONLY JSON {"accept":true or false,"reply":"one short in-character line to the giver"}.`,controller.signal)),'accept');
   if(!reply||controller.signal.aborted||!valid(b,to)){setMessage('The basket was not shared. It stays with its owner.');return false;}
   const now=latest.current,result=deliverHarvest(validateCommunityGarden(now.room.current.garden),id,to,now.presence(),new Date().toISOString());
   if(!result)return false;
   const wallet=b.crop==='lavender'?chargeActor(now.room.current,b.owner,'supplies',GIFT_WRAP_PRICE,`gift:${id}`,'Lavender gift wrapping'):postCoins(roomEconomy(now.room.current),{id:`harvest:${id}`,from:'cafe-till',to:b.grower,amount:HARVEST_PRICE,note:'Garden produce sold to the café',at:new Date().toISOString()});
   if(!wallet){setMessage('The payment could not be covered. The basket stays with its owner.');return false;}
   now.room.current={...now.room.current,...economyPatch(now.room.current,wallet),garden:result.state};saveRoom(now.room.current);changed(v=>v+1);
   lines.push({actor:to,text:reply});setExchange({delivery:result.delivery,lines});
   const outcome=`${name(b.owner)} handed ${crop} to ${name(to)} ${b.crop==='lavender'?'at home, where it was placed on display':'at the Coffee Shop for the café'}. The crop was planted by ${name(b.grower)} and harvested by ${name(b.owner)}.`;
   now.onDone(`garden-share-${result.delivery.area}-${id}`,outcome,[b.owner,to]);setMessage(`Shared ${crop} with ${name(to)}.`);return true;
  }catch{setMessage('The basket was not shared. It stays with its owner.');return false;}
  finally{clearTimeout(timer);externalSignal?.removeEventListener('abort',abort);if(latest.current.lease.current===controller)latest.current.lease.current=undefined;if(active.current===controller)active.current=undefined;setPending(false);}
 }
 useSceneTask(options.enabled,options.ready,90_000,options.lease,async signal=>{
  const s=latest.current;if(s.busy||active.current)return;
  const people=s.presence(),stock=s.room.current.garden?.stock??[];
  for(const b of stock){
   if(b.owner==='aishi')continue;
   for(const to of townCharacterIds){
    const key=`${b.id}:${to}`;if(Date.now()-(attempted.current.get(key)??0)<30*60_000||!valid(b,to)||!canShareHarvest(b,to,people))continue;
    attempted.current.set(key,Date.now());if(attempted.current.size>256)attempted.current.delete(attempted.current.keys().next().value!);
    await share(b.id,to,signal);return;
   }
  }
 });
 return {stock:options.room.current.garden?.stock??[],deliveries:options.room.current.garden?.deliveries??[],share,pending,message,exchange};
}
