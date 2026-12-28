import {abortableRequest} from '../core/abortableRequest';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {aishiFoodGiftCandidate,aishiMarketItemGiftCandidate,residentKeepsakeGiftCandidate,residentKeepsakeGiftCandidates,aishiCraftedBookmarkGiftCandidate,aishiCraftedPostcardGiftCandidate,aishiCraftedNotebookGiftCandidate,aishiCraftedFlowerCardGiftCandidate,aishiCraftedPageCharmGiftCandidate,acceptAishiMarketItemGift,acceptResidentKeepsakeGift,acceptAishiCraftedBookmarkGift,acceptAishiCraftedPostcardGift,acceptAishiCraftedNotebookGift,acceptAishiCraftedFlowerCardGift,acceptAishiCraftedPageCharmGift,acceptResidentFoodGift,declineAishiMarketItemGift,declineResidentKeepsakeGift,declineAishiCraftedBookmarkGift,declineAishiCraftedPostcardGift,declineAishiCraftedNotebookGift,declineAishiCraftedFlowerCardGift,declineAishiCraftedPageCharmGift,declineResidentFoodGift,residentFoodGiftCandidates,type GiftOfferCandidate,type GiftPresence} from '../core/residentFoodGifts';
import {marketCatalog} from '../core/marketShops';
import {aishiCraftedFramedPageGiftCandidate,acceptAishiCraftedFramedPageGift,declineAishiCraftedFramedPageGift} from '../core/residentFoodGifts';
import type {EconomyActor} from '../core/townEconomy';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import {useSceneTask} from './useSceneTask';

export type OfferSource={purchaseId:string}|{craftId:string}|{postcardCraftId:string}|{notebookCraftId:string}|{flowerCardCraftId:string}|{framedPageCraftId:string}|{pageCharmCraftId:string};
type Options={room:RefObject<RoomState>;enabled:boolean;ready:boolean;busy:boolean;lease:RefObject<AbortController|undefined>;presence:()=>Partial<Record<EconomyActor,GiftPresence>>;free:(id:TownCharacter)=>boolean;awake:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;onSaved?:(room:RoomState)=>void};
type GiftLine={actor:EconomyActor;text:string};
export type ResidentFoodGiftExchange={id:string;area:string;lines:GiftLine[]};
export type FoodGiftOfferOutcome='accepted'|'declined'|'unavailable';
const adultName=(id:EconomyActor)=>id==='aishi'?'Aishi':townCharacterName(id as TownCharacter);
function decision(raw:string,key:'offer'|'accept'):{choice:boolean;reply:string}|undefined{
 try{
  const clean=raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''),value=JSON.parse(clean);
  if(typeof value?.[key]!=='boolean')return;
  const reply=typeof value.reply==='string'&&value.reply.trim()?value.reply.trim().slice(0,220):value[key]?(key==='offer'?'I picked this up and thought you might like it.':'Thank you, I’ll save it for later.'):key==='offer'?'No need to offer this right now.':'No thank you, maybe another time.';
  return {choice:value[key],reply};
 }catch{return;}
}
const itemName=(candidate:Pick<GiftOfferCandidate,'item'>)=>marketCatalog.find(item=>item.id===candidate.item)?.name.toLowerCase()??'snack';

export function useResidentFoodGifts(options:Options){
 const latest=useRef(options);latest.current=options;
 const active=useRef<AbortController|undefined>(undefined),attempted=useRef(new Map<string,number>());
 const [pending,setPending]=useState(false),[message,setMessage]=useState(''),[exchange,setExchange]=useState<ResidentFoodGiftExchange>();
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(!options.enabled)active.current?.abort();},[options.enabled]);
 useEffect(()=>{if(!exchange)return;const timer=window.setTimeout(()=>setExchange(undefined),8000);return()=>window.clearTimeout(timer);},[exchange]);

 function refreshed(candidate:GiftOfferCandidate):GiftOfferCandidate|undefined{
  const s=latest.current,at=new Date().toISOString(),people=s.presence();
  if(!s.enabled||s.busy||!s.free(candidate.recipient)||!s.awake(candidate.recipient))return;
  if(candidate.giver!=='aishi'&&(!s.free(candidate.giver)||!s.awake(candidate.giver)))return;
  if(candidate.kind==='crafted-bookmark')return aishiCraftedBookmarkGiftCandidate(s.room.current,people,candidate.recipient,candidate.craftId,at);
   if(candidate.kind==='crafted-postcard')return aishiCraftedPostcardGiftCandidate(s.room.current,people,candidate.recipient,candidate.craftId,at);
   if(candidate.kind==='crafted-notebook')return aishiCraftedNotebookGiftCandidate(s.room.current,people,candidate.recipient,candidate.notebookCraftId,at);
   if(candidate.kind==='crafted-flower-card')return aishiCraftedFlowerCardGiftCandidate(s.room.current,people,candidate.recipient,candidate.flowerCardCraftId,at);
   if(candidate.kind==='crafted-framed-page')return aishiCraftedFramedPageGiftCandidate(s.room.current,people,candidate.recipient,candidate.framedPageCraftId,at);
   if(candidate.kind==='crafted-page-charm')return aishiCraftedPageCharmGiftCandidate(s.room.current,people,candidate.recipient,candidate.pageCharmCraftId,at);
   if(candidate.kind==='resident-keepsake')return residentKeepsakeGiftCandidate(s.room.current,people,candidate.giver,candidate.recipient,candidate.purchaseId,at);
  if(candidate.kind==='item')return aishiMarketItemGiftCandidate(s.room.current,people,candidate.recipient,candidate.purchaseId,at);
  if(candidate.giver==='aishi')return candidate.purchaseId?aishiFoodGiftCandidate(s.room.current,people,candidate.recipient,candidate.purchaseId,at):undefined;
  return residentFoodGiftCandidates(s.room.current,people,at).find(item=>item.id===candidate.id);
 }

 async function offer(candidate:GiftOfferCandidate,externalSignal?:AbortSignal):Promise<FoodGiftOfferOutcome>{
  const s=latest.current;
  if(!s.enabled||!s.ready||s.busy||active.current||!refreshed(candidate)||s.lease.current&&s.lease.current.signal!==externalSignal){
   if(candidate.giver==='aishi')setMessage('The offer is not available right now. Your item stays in your bag.');
   return 'unavailable';
  }
  const controller=new AbortController();active.current=controller;
  const abort=()=>controller.abort();externalSignal?.addEventListener('abort',abort,{once:true});if(externalSignal?.aborted)controller.abort();
  if(!externalSignal)s.lease.current=controller;
  const timer=window.setTimeout(abort,90_000);setPending(true);setMessage('');
  try{
   const current=refreshed(candidate);if(!current)return 'unavailable';
    const giver=adultName(current.giver),recipient=adultName(current.recipient),item=itemName(current),area=s.presence()[current.recipient]?.area??'';
    const isCrafted=current.kind==='crafted-bookmark'||current.kind==='crafted-postcard'||current.kind==='crafted-notebook'||current.kind==='crafted-flower-card'||current.kind==='crafted-framed-page'||current.kind==='crafted-page-charm',isResidentKeepsake=current.kind==='resident-keepsake',craftedName=current.kind==='crafted-postcard'?'postcard':current.kind==='crafted-notebook'?'ribbon-bound notebook':current.kind==='crafted-flower-card'?'pressed-flower card':current.kind==='crafted-framed-page'?'framed print':current.kind==='crafted-page-charm'?'hanging charm':'bookmark';
    const source=isCrafted?`${giver} made one handmade ${craftedName} inspired by the saved shared digital page “${current.sourceTitle}”. Its credited page contributors are ${current.contributors.map(townCharacterName).join(' and ')}; they made the digital page, not this physical ${craftedName}. Aishi used his own purchased supplies.`:isResidentKeepsake?`${giver} owns one unused ${item} from a recorded market purchase. They are offering an item they already own; no purchase is being made.`:current.kind==='item'?`${giver} owns one unused ${item} from a recorded market purchase.`:current.source==='market'?`${giver} is at the produce stall and could buy ${item} for ${recipient} only if the offer is accepted; ${giver} does not own it yet.`:`${giver} has an unused ${item} in their bag.`;
    const context=isCrafted?`${giver} and ${recipient} are together in ${area||'the same place'}. ${source} If accepted, the handmade ${craftedName} changes ownership once and is saved in ${recipient}'s keepsakes. A decline leaves it with ${giver}. Do not say the other page contributors physically helped make it.`:isResidentKeepsake?`${giver} and ${recipient} are together in ${area||'the same place'}. ${source} If accepted, the keepsake changes ownership once and is saved in ${recipient}'s bag. If declined, it stays with ${giver}. This is a voluntary gift, not a sale, and neither resident owes the other anything.`:current.kind==='item'?`${giver} and ${recipient} are together in ${area||'the same place'}. ${source} If accepted, the item changes ownership once and is saved in ${recipient}'s market bag. A declined offer leaves it with ${giver}. This is an optional keepsake gift, not a purchase or an assumption about the recipient's interests.`:`${giver} and ${recipient} are together in ${area||'the same place'}. ${source} ${recipient} currently has no unused ${current.kind==='food'?'snack':'drink'} recorded. If accepted, it will be kept in ${recipient}'s bag for later; it is not eaten or drunk now. Both residents can choose freely. Do not claim that anyone is hungry or thirsty unless the need is explicitly included below, and do not invent prior gifts or purchases.`;
   const lines:GiftLine[]=[];
    if(current.giver==='aishi')lines.push({actor:'aishi',text:isCrafted?`I made a ${craftedName} inspired by “${current.sourceTitle}”. Would you like it?`:current.kind==='item'?`Would you like this ${item}?`:`Would you like this ${item} to keep for later?`});
   else{
     const ownershipGuidance=current.source==='market'?'This market item has not been bought yet; only offer it as something you could buy after they accept.':'This item is already owned or crafted; describe it accurately and do not imply it is a sale.';
     const giverDecision=decision(await abortableRequest(controller.signal,()=>latest.current.decide(current.giver as TownCharacter,`${context} Decide for yourself whether to make this offer now. It is fine to wait. ${ownershipGuidance} Return ONLY JSON {"offer":true or false,"reply":"one short natural line"}.`,controller.signal)),'offer');
    if(!giverDecision||controller.signal.aborted||!refreshed(current))return 'unavailable';
    if(!giverDecision.choice)return 'unavailable';
    lines.push({actor:current.giver,text:giverDecision.reply});
   }
   if(controller.signal.aborted||!refreshed(current))return 'unavailable';
   const child=decision(await abortableRequest(controller.signal,()=>latest.current.decide(current.recipient,`${context} ${recipient}, decide for yourself whether to accept. You may decline without guilt or conflict. Return ONLY JSON {"accept":true or false,"reply":"one short natural line to ${giver}"}.`,controller.signal)),'accept');
   if(!child||controller.signal.aborted||!refreshed(current))return 'unavailable';
   const now=latest.current,at=new Date().toISOString(),people=now.presence();
   let updated:RoomState|undefined;
    if(current.kind==='crafted-bookmark')updated=child.choice?acceptAishiCraftedBookmarkGift(now.room.current,current,people,at):declineAishiCraftedBookmarkGift(now.room.current,current,people,at);
    else if(current.kind==='crafted-postcard')updated=child.choice?acceptAishiCraftedPostcardGift(now.room.current,current,people,at):declineAishiCraftedPostcardGift(now.room.current,current,people,at);
    else if(current.kind==='crafted-notebook')updated=child.choice?acceptAishiCraftedNotebookGift(now.room.current,current,people,at):declineAishiCraftedNotebookGift(now.room.current,current,people,at);
    else if(current.kind==='crafted-flower-card')updated=child.choice?acceptAishiCraftedFlowerCardGift(now.room.current,current,people,at):declineAishiCraftedFlowerCardGift(now.room.current,current,people,at);
    else if(current.kind==='crafted-framed-page')updated=child.choice?acceptAishiCraftedFramedPageGift(now.room.current,current,people,at):declineAishiCraftedFramedPageGift(now.room.current,current,people,at);
    else if(current.kind==='crafted-page-charm')updated=child.choice?acceptAishiCraftedPageCharmGift(now.room.current,current,people,at):declineAishiCraftedPageCharmGift(now.room.current,current,people,at);
    else if(current.kind==='item')updated=child.choice?acceptAishiMarketItemGift(now.room.current,current,people,at):declineAishiMarketItemGift(now.room.current,current,people,at);
    else if(current.kind==='resident-keepsake')updated=child.choice?acceptResidentKeepsakeGift(now.room.current,current,people,at):declineResidentKeepsakeGift(now.room.current,current,people,at);
   else updated=child.choice?acceptResidentFoodGift(now.room.current,current,people,at):declineResidentFoodGift(now.room.current,current,people,at);
   if(!updated){if(current.giver==='aishi')setMessage('That offer could not finish. Your item stays in your bag.');return 'unavailable';}
   now.room.current=updated;saveRoom(updated);now.onSaved?.(updated);lines.push({actor:current.recipient,text:child.reply});
   setExchange({id:current.id,area:people[current.recipient]?.area??area,lines});
    setMessage(isCrafted?(child.choice?`${recipient} accepted the handmade ${craftedName}.`:`${recipient} declined. The handmade ${craftedName} stayed with ${giver}.`):isResidentKeepsake?(child.choice?`${recipient} accepted the ${item.toLowerCase()}.`:`${recipient} declined. The ${item.toLowerCase()} stayed with ${giver}.`):current.kind==='item'?(child.choice?`${recipient} accepted the ${item.toLowerCase()}.`:`${recipient} declined. The ${item.toLowerCase()} stayed with ${giver}.`):child.choice?`${recipient} accepted the ${current.kind==='food'?'snack':'drink'} and saved it for later.`:`${recipient} declined. The item stayed with ${giver}.`);
   return child.choice?'accepted':'declined';
  }catch{
   if(candidate.giver==='aishi')setMessage('The offer did not finish. Your item stays in your bag.');
   return 'unavailable';
  }finally{
   window.clearTimeout(timer);externalSignal?.removeEventListener('abort',abort);
   if(latest.current.lease.current===controller)latest.current.lease.current=undefined;
   if(active.current===controller)active.current=undefined;
   setPending(false);
  }
 }

 async function offerFromAishi(recipient:TownCharacter,source:OfferSource):Promise<FoodGiftOfferOutcome>{
    const s=latest.current,at=new Date().toISOString(),people=s.presence(),candidate='craftId'in source?aishiCraftedBookmarkGiftCandidate(s.room.current,people,recipient,source.craftId,at):'postcardCraftId'in source?aishiCraftedPostcardGiftCandidate(s.room.current,people,recipient,source.postcardCraftId,at):'notebookCraftId'in source?aishiCraftedNotebookGiftCandidate(s.room.current,people,recipient,source.notebookCraftId,at):'flowerCardCraftId'in source?aishiCraftedFlowerCardGiftCandidate(s.room.current,people,recipient,source.flowerCardCraftId,at):'framedPageCraftId'in source?aishiCraftedFramedPageGiftCandidate(s.room.current,people,recipient,source.framedPageCraftId,at):'pageCharmCraftId'in source?aishiCraftedPageCharmGiftCandidate(s.room.current,people,recipient,source.pageCharmCraftId,at):aishiFoodGiftCandidate(s.room.current,people,recipient,source.purchaseId,at)??aishiMarketItemGiftCandidate(s.room.current,people,recipient,source.purchaseId,at);
  if(!candidate){setMessage('Stand near a resident with an unused item, and try again.');return 'unavailable';}
  return offer(candidate);
 }

 useSceneTask(options.enabled,options.ready,60_000,options.lease,async signal=>{
  const s=latest.current;if(s.busy||active.current)return;
   const at=new Date().toISOString(),people=s.presence(),candidates:GiftOfferCandidate[]=[...residentFoodGiftCandidates(s.room.current,people,at),...residentKeepsakeGiftCandidates(s.room.current,people,at)];
  for(const candidate of candidates){
   if(!s.free(candidate.recipient)||!s.awake(candidate.recipient)||candidate.giver!=='aishi'&&(!s.free(candidate.giver)||!s.awake(candidate.giver)))continue;
   const last=attempted.current.get(candidate.id)??0;if(Date.now()-last<30*60_000)continue;
   attempted.current.set(candidate.id,Date.now());if(attempted.current.size>512)attempted.current.delete(attempted.current.keys().next().value!);
   await offer(candidate,signal);return;
  }
 });

 return {pending,message,exchange,offerFromAishi};
}
