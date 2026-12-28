import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';
import {marketShopOwners} from './coastResidents';
import {DRINK_ITEM_IDS,marketCatalog,marketOwnerPresent,marketStock,purchaseMarketItem,atMarketStall,SNACK_ITEM_IDS,validateMarket,type MarketItem,type MarketPresence,type MarketRoom,type MarketState} from './marketShops';
import {economyActors,roomEconomy,spendableCoins,type EconomyActor} from './townEconomy';
import {residentProfiles} from './residentProfiles';
import {rememberSharedActivity,type SharedMemory} from './residentRelationships';
import {residentDrinkServings,residentHunger,residentSnackServings,residentThirst,validateResidentNeeds,type ResidentNeedsRoom} from './residentNeeds';
import {townCharacterIds,type TownCharacter} from './townCharacters';
import {isRecord} from './validation';
import {craftedBookmarksForRoom,craftedPostcardsForRoom,craftedNotebooksForRoom,craftedFlowerCardsForRoom,craftedFramedPagesForRoom,craftedPageCharmsForRoom,updateCraftedBookmark,updateCraftedPostcard,updateCraftedNotebook,updateCraftedFlowerCard,updateCraftedFramedPage,updateCraftedPageCharm,type CraftedBookmark,type CraftedPostcard,type CraftedNotebook,type CraftedFlowerCard,type CraftedFramedPage,type CraftedPageCharm} from './marketCrafting';

type GiftRoom=MarketRoom&ResidentNeedsRoom&{sharedMemories?:SharedMemory[];marketItemGifts?:MarketItemGift[];marketItemGiftDeclines?:MarketItemGiftDecline[];craftedBookmarks?:CraftedBookmark[];craftedPostcards?:CraftedPostcard[];craftedNotebooks?:CraftedNotebook[];craftedFlowerCards?:CraftedFlowerCard[];craftedFramedPages?:CraftedFramedPage[];craftedPageCharms?:CraftedPageCharm[];personalGoals?:import('./townPersonalGoals').TownPersonalGoal[];characterGatherings?:import('./characterGatherings').CharacterGathering[]};
export type GiftPresence=MarketPresence&{blocked?:boolean;pose?:string};
export type FoodGiftKind='food'|'drink';
export type ResidentFoodGiftCandidate={id:string;giver:EconomyActor;recipient:TownCharacter;kind:FoodGiftKind;item:MarketItem;source:'carried'|'market';purchaseId?:string;price:number};
export const PHYSICAL_GIFT_ITEM_IDS=['herb-seeds','small-bouquet','pocket-notebook','pressed-leaf-bookmark','reusable-ribbon','floral-paper','small-picture-frame','shore-postcard','ceramic-shell'] as const satisfies readonly MarketItem[];
export type MarketItemGift={id:string;giver:EconomyActor;recipient:TownCharacter;purchaseId:string;at:string};
export type MarketItemGiftDecline={id:string;giver:EconomyActor;recipient:TownCharacter;purchaseId:string;at:string};
export type AishiMarketItemGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'item';item:MarketItem;source:'carried';purchaseId:string;price:0};
export type ResidentKeepsakeGiftCandidate={id:string;giver:TownCharacter;recipient:TownCharacter;kind:'resident-keepsake';item:MarketItem;source:'carried';purchaseId:string;price:0};
export type AishiCraftedBookmarkGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'crafted-bookmark';item:'pressed-leaf-bookmark';source:'crafted';craftId:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];price:0};
export type AishiCraftedPostcardGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'crafted-postcard';item:'shore-postcard';source:'crafted';craftId:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];price:0};
export type AishiCraftedNotebookGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'crafted-notebook';item:'pocket-notebook';source:'crafted';notebookCraftId:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];price:0};
export type AishiCraftedFlowerCardGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'crafted-flower-card';item:'handmade-flower-card';source:'crafted';flowerCardCraftId:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];price:0};
export type AishiCraftedFramedPageGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'crafted-framed-page';item:'handmade-framed-page';source:'crafted';framedPageCraftId:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];price:0};
export type AishiCraftedPageCharmGiftCandidate={id:string;giver:'aishi';recipient:TownCharacter;kind:'crafted-page-charm';item:'handmade-page-charm';source:'crafted';pageCharmCraftId:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];price:0};
export type GiftOfferCandidate=ResidentFoodGiftCandidate|AishiMarketItemGiftCandidate|ResidentKeepsakeGiftCandidate|AishiCraftedBookmarkGiftCandidate|AishiCraftedPostcardGiftCandidate|AishiCraftedNotebookGiftCandidate|AishiCraftedFlowerCardGiftCandidate|AishiCraftedFramedPageGiftCandidate|AishiCraftedPageCharmGiftCandidate;

export function aishiCraftedFlowerCardGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,flowerCardCraftId:string,at:string):AishiCraftedFlowerCardGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const craft=craftedFlowerCardsForRoom(room).find(item=>item.id===flowerCardCraftId&&!item.giftedTo);if(!craft)return;
 const time=Date.parse(at);if(craft.declines?.some(decline=>decline.recipient===recipient&&time-Date.parse(decline.at)>=0&&time-Date.parse(decline.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:`crafted-flower-card-gift:aishi:${recipient}:${craft.id}`,giver:'aishi',recipient,kind:'crafted-flower-card',item:'handmade-flower-card',source:'crafted',flowerCardCraftId:craft.id,projectId:craft.projectId,sourceTitle:craft.sourceTitle,contributors:craft.contributors,price:0};
}
function recordCraftedFlowerCardGift<T extends GiftRoom>(room:T,candidate:AishiCraftedFlowerCardGiftCandidate,at:string):T|undefined{
 const next=updateCraftedFlowerCard(room,candidate.flowerCardCraftId,craft=>({...craft,giftedTo:candidate.recipient,giftedAt:at}));if(!next)return;
 const id=`crafted-flower-card-gift:${candidate.flowerCardCraftId}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'pressed-flower card gift',`Aishi gave ${residentName(candidate.recipient)} a handmade pressed-flower card inspired by a saved shared digital page. The page’s credited contributors made the digital page; Aishi made the physical card from his own purchased supplies.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function acceptAishiCraftedFlowerCardGift<T extends GiftRoom>(room:T,candidate:AishiCraftedFlowerCardGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedFlowerCardGiftCandidate(room,people,candidate.recipient,candidate.flowerCardCraftId,at);if(!live||live.id!==candidate.id)return;
 return recordCraftedFlowerCardGift(room,candidate,at);
}
export function declineAishiCraftedFlowerCardGift<T extends GiftRoom>(room:T,candidate:AishiCraftedFlowerCardGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedFlowerCardGiftCandidate(room,people,candidate.recipient,candidate.flowerCardCraftId,at);if(!live||live.id!==candidate.id)return;
 const next=updateCraftedFlowerCard(room,candidate.flowerCardCraftId,craft=>({...craft,declines:[...(craft.declines??[]),{recipient:candidate.recipient,at}].slice(-32)}));if(!next)return;
 const id=`crafted-flower-card-decline:${candidate.flowerCardCraftId}:${candidate.recipient}:${Date.parse(at).toString(36)}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'pressed-flower card offer',`Aishi offered a handmade pressed-flower card inspired by a saved shared page to ${residentName(candidate.recipient)}. They declined; it stayed with Aishi.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function aishiCraftedFramedPageGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,framedPageCraftId:string,at:string):AishiCraftedFramedPageGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const craft=craftedFramedPagesForRoom(room).find(item=>item.id===framedPageCraftId&&!item.giftedTo);if(!craft)return;
 const time=Date.parse(at);if(craft.declines?.some(decline=>decline.recipient===recipient&&time-Date.parse(decline.at)>=0&&time-Date.parse(decline.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:`crafted-framed-page-gift:aishi:${recipient}:${craft.id}`,giver:'aishi',recipient,kind:'crafted-framed-page',item:'handmade-framed-page',source:'crafted',framedPageCraftId:craft.id,projectId:craft.projectId,sourceTitle:craft.sourceTitle,contributors:craft.contributors,price:0};
}
function recordCraftedFramedPageGift<T extends GiftRoom>(room:T,candidate:AishiCraftedFramedPageGiftCandidate,at:string):T|undefined{
 const next=updateCraftedFramedPage(room,candidate.framedPageCraftId,craft=>({...craft,giftedTo:candidate.recipient,giftedAt:at}));if(!next)return;
 const id=`crafted-framed-page-gift:${candidate.framedPageCraftId}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'framed page gift',`Aishi gave ${residentName(candidate.recipient)} a handmade framed print of “${candidate.sourceTitle}”.`,['aishi',candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function acceptAishiCraftedFramedPageGift<T extends GiftRoom>(room:T,candidate:AishiCraftedFramedPageGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedFramedPageGiftCandidate(room,people,candidate.recipient,candidate.framedPageCraftId,at);if(!live||live.id!==candidate.id)return;
 return recordCraftedFramedPageGift(room,candidate,at);
}
export function declineAishiCraftedFramedPageGift<T extends GiftRoom>(room:T,candidate:AishiCraftedFramedPageGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedFramedPageGiftCandidate(room,people,candidate.recipient,candidate.framedPageCraftId,at);if(!live||live.id!==candidate.id)return;
 const next=updateCraftedFramedPage(room,candidate.framedPageCraftId,craft=>({...craft,declines:[...(craft.declines??[]),{recipient:candidate.recipient,at}].slice(-32)}));if(!next)return;
 const id=`crafted-framed-page-decline:${candidate.framedPageCraftId}:${candidate.recipient}:${Date.parse(at).toString(36)}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'framed page offer',`Aishi offered ${residentName(candidate.recipient)} a framed print of “${candidate.sourceTitle}”. They declined; it stayed with Aishi.`,['aishi',candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}

export function aishiCraftedPageCharmGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,pageCharmCraftId:string,at:string):AishiCraftedPageCharmGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const craft=craftedPageCharmsForRoom(room).find(item=>item.id===pageCharmCraftId&&!item.giftedTo);if(!craft)return;
 const time=Date.parse(at);if(craft.declines?.some(decline=>decline.recipient===recipient&&time-Date.parse(decline.at)>=0&&time-Date.parse(decline.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:'crafted-page-charm-gift:aishi:'+recipient+':'+craft.id,giver:'aishi',recipient,kind:'crafted-page-charm',item:'handmade-page-charm',source:'crafted',pageCharmCraftId:craft.id,projectId:craft.projectId,sourceTitle:craft.sourceTitle,contributors:craft.contributors,price:0};
}
function recordCraftedPageCharmGift<T extends GiftRoom>(room:T,candidate:AishiCraftedPageCharmGiftCandidate,at:string):T|undefined{
 const next=updateCraftedPageCharm(room,candidate.pageCharmCraftId,craft=>({...craft,giftedTo:candidate.recipient,giftedAt:at}));if(!next)return;
 const id='crafted-page-charm-gift:'+candidate.pageCharmCraftId,memories=rememberSharedActivity(next.sharedMemories??[],id,'hanging charm gift','Aishi gave '+residentName(candidate.recipient)+' a handmade ceramic ornament charm inspired by a saved shared page. The page contributors retain credit for the digital page.',[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function acceptAishiCraftedPageCharmGift<T extends GiftRoom>(room:T,candidate:AishiCraftedPageCharmGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedPageCharmGiftCandidate(room,people,candidate.recipient,candidate.pageCharmCraftId,at);if(!live||live.id!==candidate.id)return;
 return recordCraftedPageCharmGift(room,candidate,at);
}
export function declineAishiCraftedPageCharmGift<T extends GiftRoom>(room:T,candidate:AishiCraftedPageCharmGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedPageCharmGiftCandidate(room,people,candidate.recipient,candidate.pageCharmCraftId,at);if(!live||live.id!==candidate.id)return;
 const next=updateCraftedPageCharm(room,candidate.pageCharmCraftId,craft=>({...craft,declines:[...(craft.declines??[]),{recipient:candidate.recipient,at}].slice(-32)}));if(!next)return;
 const id='crafted-page-charm-decline:'+candidate.pageCharmCraftId+':'+candidate.recipient+':'+Date.parse(at).toString(36),memories=rememberSharedActivity(next.sharedMemories??[],id,'hanging charm offer','Aishi offered a handmade ceramic ornament charm inspired by a saved shared page to '+residentName(candidate.recipient)+'. They declined; it stayed with Aishi.',[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}

const GIFT_COOLDOWN_MS=48*60*60_000,GIFT_DECLINE_COOLDOWN_MS=24*60*60_000;
const preferences:Partial<Record<TownCharacter,readonly MarketItem[]>>={
 mana:['berry-bun','seasonal-fruit'],mira:['apple-slices','honey-oat-biscuit'],
 'git-coffee':['honey-oat-biscuit','berry-bun'],'office-coffee':['apple-slices','seasonal-fruit'],tavi:['berry-bun','honey-oat-biscuit'],
};
const drinkPreferences:Partial<Record<TownCharacter,readonly MarketItem[]>>={
 mana:['berry-infusion','spring-water'],mira:['spring-water','lemonade'],
 'git-coffee':['berry-infusion','spring-water'],'office-coffee':['spring-water','berry-infusion'],tavi:['lemonade','berry-infusion'],
};
const residentName=(id:EconomyActor)=>id==='aishi'?'Aishi':id==='mana'?'Mana':residentProfiles[id].name;
const validAt=(at:string)=>Number.isFinite(Date.parse(at));
function hasRecentGift(needs:ReturnType<typeof validateResidentNeeds>,recipient:TownCharacter,at:string){
 const time=Date.parse(at);return [...needs.foodGifts,...needs.drinkGifts].some(gift=>{const elapsed=time-Date.parse(gift.at);return gift.recipient===recipient&&elapsed>=0&&elapsed<GIFT_COOLDOWN_MS;});
}
function hasRecentDecline(needs:ReturnType<typeof validateResidentNeeds>,recipient:TownCharacter,at:string){
 const time=Date.parse(at);return needs.foodGiftDeclines.some(decline=>{const elapsed=time-Date.parse(decline.at);return decline.recipient===recipient&&elapsed>=0&&elapsed<GIFT_DECLINE_COOLDOWN_MS;});
}
function carriedPurchase(needs:ReturnType<typeof validateResidentNeeds>,room:GiftRoom,giver:EconomyActor,kind:FoodGiftKind,purchaseId?:string){
 const used=new Set(kind==='food'?needs.snacksEaten.map(item=>item.purchaseId):needs.usedMarketDrinks),gifted=new Set((kind==='food'?needs.foodGifts:needs.drinkGifts).map(gift=>gift.purchaseId));
 return room.market?.purchases.find(purchase=>purchase.buyer===giver&&(!purchaseId||purchase.id===purchaseId)&&(kind==='food'?SNACK_ITEM_IDS.includes(purchase.item as typeof SNACK_ITEM_IDS[number]):DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number]))&&!used.has(purchase.id)&&!gifted.has(purchase.id));
}
function peopleAreStationaryTogether(people:Partial<Record<EconomyActor,GiftPresence>>,giver:EconomyActor,recipient:TownCharacter){
 const from=people[giver],to=people[recipient],fromPoint=from?.point,toPoint=to?.point;
 return !!from?.active&&!from.walking&&!from.blocked&&from.pose!=='sleep'&&!!fromPoint&&!!to?.active&&!to.walking&&!to.blocked&&to.pose!=='sleep'&&!!toPoint&&from.area===to.area&&Math.hypot(fromPoint.x-toPoint.x,fromPoint.y-toPoint.y)<=12;
}
function hasRequiredGiftGuardian(actor:TownCharacter,people:Partial<Record<EconomyActor,GiftPresence>>){
 if(characterAges[actor]>=INDEPENDENT_MINOR_AGE)return true;
 const child=people[actor],point=child?.point;if(!child?.active||child.walking||child.blocked||child.pose==='sleep'||!point)return false;
 const guardians:EconomyActor[]=actor==='mira'?['luna']:actor==='mana'?['lyra','aishi']:economyActors.filter(id=>id!=='aishi'&&characterAges[id]>=18);
 return guardians.some(id=>{const adult=people[id];return !!adult?.active&&!adult.walking&&!adult.blocked&&adult.pose!=='sleep'&&!!adult.point&&adult.area===child.area&&Math.hypot(adult.point.x-point.x,adult.point.y-point.y)<=12;});
}
function keepsakeGiftSupervisionAllows(giver:TownCharacter,recipient:TownCharacter,people:Partial<Record<EconomyActor,GiftPresence>>){
 return hasRequiredGiftGuardian(giver,people)&&hasRequiredGiftGuardian(recipient,people);
}
function peopleAreTogether(people:Partial<Record<EconomyActor,GiftPresence>>,giver:EconomyActor,recipient:TownCharacter){
 return characterAges[recipient]<18&&peopleAreStationaryTogether(people,giver,recipient);
}
function recipientHasNoItems(needs:ReturnType<typeof validateResidentNeeds>,room:GiftRoom,recipient:TownCharacter,kind:FoodGiftKind){
 return kind==='food'?residentSnackServings(needs,room.market,recipient)===0:residentDrinkServings(needs,room.market,recipient)===0;
}
export function validateMarketItemGifts(raw:unknown,market:MarketState):MarketItemGift[]{
 if(!Array.isArray(raw))return [];
 const result:MarketItemGift[]=[];
 for(const v of raw.slice(-2048))if(isRecord(v)&&typeof v.id==='string'&&v.id.length<=240&&typeof v.purchaseId==='string'&&v.purchaseId.length<=240&&economyActors.includes(v.giver as EconomyActor)&&townCharacterIds.includes(v.recipient as TownCharacter)&&typeof v.at==='string'&&validAt(v.at)&&!result.some(gift=>gift.id===v.id||gift.purchaseId===v.purchaseId)){
  const purchase=market.purchases.find(entry=>entry.id===(v.purchaseId as string)&&entry.buyer===v.giver&&PHYSICAL_GIFT_ITEM_IDS.includes(entry.item as typeof PHYSICAL_GIFT_ITEM_IDS[number])&&Date.parse(entry.at)<=Date.parse(v.at as string));
  if(purchase)result.push({id:v.id,giver:v.giver as EconomyActor,recipient:v.recipient as TownCharacter,purchaseId:v.purchaseId,at:v.at});
 }
 return result;
}
export function validateMarketItemGiftDeclines(raw:unknown,market:MarketState):MarketItemGiftDecline[]{
 if(!Array.isArray(raw))return [];
 const result:MarketItemGiftDecline[]=[];
 for(const v of raw.slice(-2048))if(isRecord(v)&&typeof v.id==='string'&&v.id.length<=240&&typeof v.purchaseId==='string'&&v.purchaseId.length<=240&&economyActors.includes(v.giver as EconomyActor)&&townCharacterIds.includes(v.recipient as TownCharacter)&&typeof v.at==='string'&&validAt(v.at)&&!result.some(item=>item.id===v.id)){
  const purchase=market.purchases.find(entry=>entry.id===(v.purchaseId as string)&&entry.buyer===v.giver&&PHYSICAL_GIFT_ITEM_IDS.includes(entry.item as typeof PHYSICAL_GIFT_ITEM_IDS[number])&&Date.parse(entry.at)<=Date.parse(v.at as string));
  if(purchase)result.push({id:v.id,giver:v.giver as EconomyActor,recipient:v.recipient as TownCharacter,purchaseId:v.purchaseId,at:v.at});
 }
 return result;
}
function stillOwnedPhysicalPurchase(room:GiftRoom,giver:EconomyActor,purchaseId:string,at:string){
  const market=validateMarket(room.market,roomEconomy(room)),gifted=validateMarketItemGifts(room.marketItemGifts,market),crafted=new Set([...craftedBookmarksForRoom(room).flatMap(bookmark=>[bookmark.bookmarkPurchaseId,bookmark.paperPurchaseId]),...craftedPostcardsForRoom(room).flatMap(postcard=>[postcard.postcardPurchaseId,postcard.paperPurchaseId]),...craftedNotebooksForRoom(room).flatMap(notebook=>[notebook.notebookPurchaseId,notebook.ribbonPurchaseId]),...craftedFramedPagesForRoom(room).map(page=>page.framePurchaseId),...craftedPageCharmsForRoom(room).flatMap(charm=>[charm.ornamentPurchaseId,charm.ribbonPurchaseId])]),purchase=market.purchases.find(entry=>entry.id===purchaseId&&entry.buyer===giver&&PHYSICAL_GIFT_ITEM_IDS.includes(entry.item as typeof PHYSICAL_GIFT_ITEM_IDS[number])&&!crafted.has(entry.id)&&Date.parse(entry.at)<=Date.parse(at));
 return purchase&&!gifted.some(gift=>gift.purchaseId===purchaseId)?purchase:undefined;
}
function recentPhysicalGift(room:GiftRoom,recipient:TownCharacter,at:string){
 const time=Date.parse(at),market=validateMarket(room.market,roomEconomy(room)),gifts=validateMarketItemGifts(room.marketItemGifts,market);
 return gifts.some(gift=>gift.recipient===recipient&&time-Date.parse(gift.at)>=0&&time-Date.parse(gift.at)<GIFT_COOLDOWN_MS);
}
export function aishiCraftedBookmarkGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,craftId:string,at:string):AishiCraftedBookmarkGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const craft=craftedBookmarksForRoom(room).find(item=>item.id===craftId&&!item.giftedTo);
 if(!craft)return;
 const time=Date.parse(at);if(craft.declines?.some(decline=>decline.recipient===recipient&&time-Date.parse(decline.at)>=0&&time-Date.parse(decline.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:`crafted-bookmark-gift:aishi:${recipient}:${craft.id}`,giver:'aishi',recipient,kind:'crafted-bookmark',item:'pressed-leaf-bookmark',source:'crafted',craftId:craft.id,projectId:craft.projectId,sourceTitle:craft.sourceTitle,contributors:craft.contributors,price:0};
}
function recordCraftedBookmarkGift<T extends GiftRoom>(room:T,candidate:AishiCraftedBookmarkGiftCandidate,at:string):T|undefined{
 const next=updateCraftedBookmark(room,candidate.craftId,craft=>({...craft,giftedTo:candidate.recipient,giftedAt:at}));if(!next)return;
 const id=`crafted-bookmark-gift:${candidate.craftId}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'handmade bookmark gift',`Aishi gave ${residentName(candidate.recipient)} a handmade bookmark inspired by a saved shared digital page. The page’s credited contributors made the digital page; Aishi crafted the physical bookmark from his own purchased supplies.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function acceptAishiCraftedBookmarkGift<T extends GiftRoom>(room:T,candidate:AishiCraftedBookmarkGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedBookmarkGiftCandidate(room,people,candidate.recipient,candidate.craftId,at);if(!live||live.id!==candidate.id)return;
 return recordCraftedBookmarkGift(room,candidate,at);
}
export function declineAishiCraftedBookmarkGift<T extends GiftRoom>(room:T,candidate:AishiCraftedBookmarkGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedBookmarkGiftCandidate(room,people,candidate.recipient,candidate.craftId,at);if(!live||live.id!==candidate.id)return;
 const next=updateCraftedBookmark(room,candidate.craftId,craft=>({...craft,declines:[...(craft.declines??[]),{recipient:candidate.recipient,at}].slice(-32)}));if(!next)return;
 const id=`crafted-bookmark-decline:${candidate.craftId}:${candidate.recipient}:${Date.parse(at).toString(36)}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'handmade bookmark offer',`Aishi offered a handmade bookmark inspired by a saved shared page to ${residentName(candidate.recipient)}. They declined; it stayed with Aishi.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function aishiCraftedPostcardGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,craftId:string,at:string):AishiCraftedPostcardGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const craft=craftedPostcardsForRoom(room).find(item=>item.id===craftId&&!item.giftedTo);
 if(!craft)return;
 const time=Date.parse(at);if(craft.declines?.some(decline=>decline.recipient===recipient&&time-Date.parse(decline.at)>=0&&time-Date.parse(decline.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:`crafted-postcard-gift:aishi:${recipient}:${craft.id}`,giver:'aishi',recipient,kind:'crafted-postcard',item:'shore-postcard',source:'crafted',craftId:craft.id,projectId:craft.projectId,sourceTitle:craft.sourceTitle,contributors:craft.contributors,price:0};
}
function recordCraftedPostcardGift<T extends GiftRoom>(room:T,candidate:AishiCraftedPostcardGiftCandidate,at:string):T|undefined{
 const next=updateCraftedPostcard(room,candidate.craftId,craft=>({...craft,giftedTo:candidate.recipient,giftedAt:at}));if(!next)return;
 const id=`crafted-postcard-gift:${candidate.craftId}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'handmade postcard gift',`Aishi gave ${residentName(candidate.recipient)} a handmade postcard inspired by a saved shared digital page. The page’s credited contributors made the digital page; Aishi prepared the physical postcard from his own purchased supplies.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function acceptAishiCraftedPostcardGift<T extends GiftRoom>(room:T,candidate:AishiCraftedPostcardGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedPostcardGiftCandidate(room,people,candidate.recipient,candidate.craftId,at);if(!live||live.id!==candidate.id)return;
 return recordCraftedPostcardGift(room,candidate,at);
}
export function declineAishiCraftedPostcardGift<T extends GiftRoom>(room:T,candidate:AishiCraftedPostcardGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedPostcardGiftCandidate(room,people,candidate.recipient,candidate.craftId,at);if(!live||live.id!==candidate.id)return;
 const next=updateCraftedPostcard(room,candidate.craftId,craft=>({...craft,declines:[...(craft.declines??[]),{recipient:candidate.recipient,at}].slice(-32)}));if(!next)return;
 const id=`crafted-postcard-decline:${candidate.craftId}:${candidate.recipient}:${Date.parse(at).toString(36)}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'handmade postcard offer',`Aishi offered a handmade postcard inspired by a saved shared page to ${residentName(candidate.recipient)}. They declined; it stayed with Aishi.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function aishiCraftedNotebookGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,craftId:string,at:string):AishiCraftedNotebookGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const craft=craftedNotebooksForRoom(room).find(item=>item.id===craftId&&!item.giftedTo);if(!craft)return;
 const time=Date.parse(at);if(craft.declines?.some(decline=>decline.recipient===recipient&&time-Date.parse(decline.at)>=0&&time-Date.parse(decline.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:`crafted-notebook-gift:aishi:${recipient}:${craft.id}`,giver:'aishi',recipient,kind:'crafted-notebook',item:'pocket-notebook',source:'crafted',notebookCraftId:craft.id,projectId:craft.projectId,sourceTitle:craft.sourceTitle,contributors:craft.contributors,price:0};
}
function recordCraftedNotebookGift<T extends GiftRoom>(room:T,candidate:AishiCraftedNotebookGiftCandidate,at:string):T|undefined{
 const next=updateCraftedNotebook(room,candidate.notebookCraftId,craft=>({...craft,giftedTo:candidate.recipient,giftedAt:at}));if(!next)return;
 const id=`crafted-notebook-gift:${candidate.notebookCraftId}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'handmade notebook gift',`Aishi gave ${residentName(candidate.recipient)} a ribbon-bound notebook inspired by a saved shared digital page. The page’s credited contributors made the digital page; Aishi prepared the physical notebook from his own purchased supplies.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function acceptAishiCraftedNotebookGift<T extends GiftRoom>(room:T,candidate:AishiCraftedNotebookGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedNotebookGiftCandidate(room,people,candidate.recipient,candidate.notebookCraftId,at);if(!live||live.id!==candidate.id)return;
 return recordCraftedNotebookGift(room,candidate,at);
}
export function declineAishiCraftedNotebookGift<T extends GiftRoom>(room:T,candidate:AishiCraftedNotebookGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient))return;
 const live=aishiCraftedNotebookGiftCandidate(room,people,candidate.recipient,candidate.notebookCraftId,at);if(!live||live.id!==candidate.id)return;
 const next=updateCraftedNotebook(room,candidate.notebookCraftId,craft=>({...craft,declines:[...(craft.declines??[]),{recipient:candidate.recipient,at}].slice(-32)}));if(!next)return;
 const id=`crafted-notebook-decline:${candidate.notebookCraftId}:${candidate.recipient}:${Date.parse(at).toString(36)}`,memories=rememberSharedActivity(next.sharedMemories??[],id,'handmade notebook offer',`Aishi offered a ribbon-bound notebook inspired by a saved shared page to ${residentName(candidate.recipient)}. They declined; it stayed with Aishi.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...next,sharedMemories:memories} as T;
}
export function aishiMarketItemGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,purchaseId:string,at:string):AishiMarketItemGiftCandidate|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',recipient))return;
 const purchase=stillOwnedPhysicalPurchase(room,'aishi',purchaseId,at);if(!purchase)return;
 const declines=validateMarketItemGiftDeclines(room.marketItemGiftDeclines,validateMarket(room.market,roomEconomy(room))),time=Date.parse(at);
 if(declines.some(item=>item.giver==='aishi'&&item.recipient===recipient&&item.purchaseId===purchaseId&&time-Date.parse(item.at)>=0&&time-Date.parse(item.at)<24*60*60_000))return;
 return {id:`market-item-gift:aishi:${recipient}:${purchaseId}`,giver:'aishi',recipient,kind:'item',item:purchase.item,source:'carried',purchaseId,price:0};
}
export function residentKeepsakeGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,giver:TownCharacter,recipient:TownCharacter,purchaseId:string,at:string):ResidentKeepsakeGiftCandidate|undefined{
 if(!validAt(at)||giver===recipient||giver==='mallow'||!keepsakeGiftSupervisionAllows(giver,recipient,people)||!peopleAreStationaryTogether(people,giver,recipient)||recentPhysicalGift(room,recipient,at))return;
 const purchase=stillOwnedPhysicalPurchase(room,giver,purchaseId,at);if(!purchase)return;
 const declines=validateMarketItemGiftDeclines(room.marketItemGiftDeclines,validateMarket(room.market,roomEconomy(room))),time=Date.parse(at);
 if(declines.some(item=>item.giver===giver&&item.recipient===recipient&&item.purchaseId===purchaseId&&time-Date.parse(item.at)>=0&&time-Date.parse(item.at)<GIFT_DECLINE_COOLDOWN_MS))return;
 return {id:`market-item-gift:${giver}:${recipient}:${purchaseId}`,giver,recipient,kind:'resident-keepsake',item:purchase.item,source:'carried',purchaseId,price:0};
}
function recordPhysicalGift<T extends GiftRoom>(room:T,candidate:Pick<AishiMarketItemGiftCandidate|ResidentKeepsakeGiftCandidate,'giver'|'recipient'|'purchaseId'|'item'>,at:string):T{
  const gift:MarketItemGift={id:`market-item-gift:${candidate.purchaseId}`,giver:candidate.giver,recipient:candidate.recipient,purchaseId:candidate.purchaseId,at},memories=rememberSharedActivity(room.sharedMemories??[],gift.id,'market keepsake gift',`${residentName(candidate.giver)} offered ${marketCatalog.find(item=>item.id===candidate.item)?.name.toLowerCase()??'a keepsake'} to ${residentName(candidate.recipient)}, and ${residentName(candidate.recipient)} accepted. It changed hands once; it was not a purchase by the recipient.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...room,marketItemGifts:[...validateMarketItemGifts(room.marketItemGifts,validateMarket(room.market,roomEconomy(room))),gift].slice(-2048),sharedMemories:memories} as T;
}
export function acceptAishiMarketItemGift<T extends GiftRoom>(room:T,candidate:AishiMarketItemGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient)||!stillOwnedPhysicalPurchase(room,'aishi',candidate.purchaseId,at))return;
 const live=aishiMarketItemGiftCandidate(room,people,candidate.recipient,candidate.purchaseId,at);if(!live||live.id!==candidate.id)return;
 return recordPhysicalGift(room,candidate,at);
}
export function declineAishiMarketItemGift<T extends GiftRoom>(room:T,candidate:AishiMarketItemGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||!peopleAreStationaryTogether(people,'aishi',candidate.recipient)||!stillOwnedPhysicalPurchase(room,'aishi',candidate.purchaseId,at))return;
 const live=aishiMarketItemGiftCandidate(room,people,candidate.recipient,candidate.purchaseId,at);
 if(!live||live.id!==candidate.id)return;
 const decline:MarketItemGiftDecline={id:`market-item-gift-decline:aishi:${candidate.recipient}:${candidate.purchaseId}:${Date.parse(at).toString(36)}`,giver:'aishi',recipient:candidate.recipient,purchaseId:candidate.purchaseId,at},memories=rememberSharedActivity(room.sharedMemories??[],decline.id,'market keepsake offer',`Aishi offered ${marketCatalog.find(item=>item.id===candidate.item)?.name.toLowerCase()??'a keepsake'} to ${residentName(candidate.recipient)}. They declined; the item stayed in Aishi’s bag.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...room,marketItemGiftDeclines:[...validateMarketItemGiftDeclines(room.marketItemGiftDeclines,validateMarket(room.market,roomEconomy(room))),decline].slice(-2048),sharedMemories:memories} as T;
}
export function acceptResidentKeepsakeGift<T extends GiftRoom>(room:T,candidate:ResidentKeepsakeGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||candidate.giver===candidate.recipient||!keepsakeGiftSupervisionAllows(candidate.giver,candidate.recipient,people)||!peopleAreStationaryTogether(people,candidate.giver,candidate.recipient)||recentPhysicalGift(room,candidate.recipient,at)||!stillOwnedPhysicalPurchase(room,candidate.giver,candidate.purchaseId,at))return;
 const live=residentKeepsakeGiftCandidate(room,people,candidate.giver,candidate.recipient,candidate.purchaseId,at);if(!live||live.id!==candidate.id)return;
 return recordPhysicalGift(room,candidate,at);
}
export function declineResidentKeepsakeGift<T extends GiftRoom>(room:T,candidate:ResidentKeepsakeGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!validAt(at)||candidate.giver===candidate.recipient||!keepsakeGiftSupervisionAllows(candidate.giver,candidate.recipient,people)||!peopleAreStationaryTogether(people,candidate.giver,candidate.recipient)||recentPhysicalGift(room,candidate.recipient,at)||!stillOwnedPhysicalPurchase(room,candidate.giver,candidate.purchaseId,at))return;
 const live=residentKeepsakeGiftCandidate(room,people,candidate.giver,candidate.recipient,candidate.purchaseId,at);if(!live||live.id!==candidate.id)return;
 const decline:MarketItemGiftDecline={id:`market-item-gift-decline:${candidate.giver}:${candidate.recipient}:${candidate.purchaseId}:${Date.parse(at).toString(36)}`,giver:candidate.giver,recipient:candidate.recipient,purchaseId:candidate.purchaseId,at},memories=rememberSharedActivity(room.sharedMemories??[],decline.id,'market keepsake offer',`${residentName(candidate.giver)} offered ${marketCatalog.find(item=>item.id===candidate.item)?.name.toLowerCase()??'a keepsake'} to ${residentName(candidate.recipient)}. They declined; the item stayed with ${residentName(candidate.giver)}.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...room,marketItemGiftDeclines:[...validateMarketItemGiftDeclines(room.marketItemGiftDeclines,validateMarket(room.market,roomEconomy(room))),decline].slice(-2048),sharedMemories:memories} as T;
}
function giftCandidatesForPair(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,giver:TownCharacter,recipient:TownCharacter,at:string):ResidentFoodGiftCandidate[]{
 const market=room.market;if(!market||!peopleAreTogether(people,giver,recipient))return [];
 const needs=validateResidentNeeds(room.needs,market,roomEconomy(room));if(hasRecentGift(needs,recipient,at)||hasRecentDecline(needs,recipient,at))return [];
 const kinds:FoodGiftKind[]=residentThirst(needs,recipient)>=50&&residentDrinkServings(needs,market,recipient)===0?['drink','food']:['food'];
 const results:ResidentFoodGiftCandidate[]=[];
 for(const kind of kinds){
  if(!recipientHasNoItems(needs,room,recipient,kind))continue;
  const carried=carriedPurchase(needs,room,giver,kind);
  if(carried){results.push({id:`gift-offer:${giver}:${recipient}:${kind}:${carried.id}`,giver,recipient,kind,item:carried.item,source:'carried',purchaseId:carried.id,price:0});continue;}
  const person=people[giver],ownerPresence=people[marketShopOwners.produce];if(!person||person.area!=='market'||!atMarketStall(person,'produce')||!marketOwnerPresent('produce',ownerPresence))continue;
  const available=spendableCoins(roomEconomy(room),room.personalGoals??[],giver,room.homeImprovements?.goals);
  const ids=kind==='food'?(preferences[recipient]??['berry-bun','seasonal-fruit']):(drinkPreferences[recipient]??['spring-water','berry-infusion']);
  const item=ids.map(id=>marketCatalog.find(entry=>entry.id===id)).find(entry=>!!entry&&entry.price<=available&&marketStock(market,entry.id)>0&& (kind==='food'?SNACK_ITEM_IDS.includes(entry.id as typeof SNACK_ITEM_IDS[number]):DRINK_ITEM_IDS.includes(entry.id as typeof DRINK_ITEM_IDS[number])));
  if(item)results.push({id:`gift-offer:${giver}:${recipient}:${kind}:${item.id}`,giver,recipient,kind,item:item.id,source:'market',price:item.price});
 }
 return results;
}

/** Candidates only describe possible offers. They do not buy or transfer anything. */
export function residentFoodGiftCandidates(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):ResidentFoodGiftCandidate[]{
 if(!room.market||!validAt(at))return [];
 const candidates:ResidentFoodGiftCandidate[]=[],adults=townCharacterIds.filter(id=>id!=='mallow'&&characterAges[id]>=18),children=townCharacterIds.filter(id=>characterAges[id]<18);
 for(const giver of adults)for(const recipient of children)candidates.push(...giftCandidatesForPair(room,people,giver,recipient,at));
 return candidates.sort((a,b)=>Math.max(residentHunger(room.needs,b.recipient),residentThirst(room.needs,b.recipient))-Math.max(residentHunger(room.needs,a.recipient),residentThirst(room.needs,a.recipient)));
}

/** Residents may offer an owned keepsake when nearby; children under 13 need their trusted adult present. */
export function residentKeepsakeGiftCandidates(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):ResidentKeepsakeGiftCandidate[]{
 if(!room.market||!validAt(at))return [];
 const residents=townCharacterIds,market=validateMarket(room.market,roomEconomy(room)),candidates:ResidentKeepsakeGiftCandidate[]=[];
 for(const giver of residents)for(const recipient of residents){
  if(giver===recipient||!peopleAreStationaryTogether(people,giver,recipient)||recentPhysicalGift(room,recipient,at))continue;
  const purchases=market.purchases.filter(item=>item.buyer===giver&&PHYSICAL_GIFT_ITEM_IDS.includes(item.item as typeof PHYSICAL_GIFT_ITEM_IDS[number]));
  for(const purchase of purchases){const candidate=residentKeepsakeGiftCandidate(room,people,giver,recipient,purchase.id,at);if(candidate){candidates.push(candidate);break;}}
 }
 return candidates;
}

/** Aishi's explicit phone action creates the same offer, but the child still decides. */
export function aishiFoodGiftCandidate(room:GiftRoom,people:Partial<Record<EconomyActor,GiftPresence>>,recipient:TownCharacter,purchaseId:string,at:string):ResidentFoodGiftCandidate|undefined{
 if(!room.market||!validAt(at)||!peopleAreTogether(people,'aishi',recipient))return;
 const needs=validateResidentNeeds(room.needs,room.market,roomEconomy(room)),purchase=room.market.purchases.find(entry=>entry.id===purchaseId&&entry.buyer==='aishi');
 if(hasRecentGift(needs,recipient,at)||hasRecentDecline(needs,recipient,at)||!purchase)return;
 const kind:FoodGiftKind|undefined=SNACK_ITEM_IDS.includes(purchase.item as typeof SNACK_ITEM_IDS[number])?'food':DRINK_ITEM_IDS.includes(purchase.item as typeof DRINK_ITEM_IDS[number])?'drink':undefined;
 if(!kind||!recipientHasNoItems(needs,room,recipient,kind)||!carriedPurchase(needs,room,'aishi',kind,purchaseId))return;
 return {id:`gift-offer:aishi:${recipient}:${kind}:${purchaseId}`,giver:'aishi',recipient,kind,item:purchase.item,source:'carried',purchaseId,price:0};
}

function recordGift<T extends GiftRoom>(room:T,candidate:ResidentFoodGiftCandidate,purchaseId:string,at:string):T{
 const {giver,recipient,kind}=candidate,needs=validateResidentNeeds(room.needs,room.market,roomEconomy(room)),id=`${kind}-gift:${purchaseId}`,gift={id,giver,recipient,purchaseId,at},field=kind==='food'?'foodGifts':'drinkGifts',records=kind==='food'?needs.foodGifts:needs.drinkGifts;
 const memories=rememberSharedActivity(room.sharedMemories??[],id,`${kind} gift`,`${residentName(giver)} offered ${marketCatalog.find(item=>item.id===candidate.item)!.name.toLowerCase()} to ${residentName(recipient)}, and ${residentName(recipient)} accepted. It was saved in their bag for later; this does not show that it was eaten or drunk.`,[giver,recipient],new Date(at));
 return {...room,needs:{...needs,[field]:[...records,gift].slice(-2048)},sharedMemories:memories} as T;
}

/** Commit only after the recipient has accepted and both residents are still together. */
export function acceptResidentFoodGift<T extends GiftRoom>(room:T,candidate:ResidentFoodGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!room.market||!validAt(at)||!peopleAreTogether(people,candidate.giver,candidate.recipient))return;
 const needs=validateResidentNeeds(room.needs,room.market,roomEconomy(room));if(hasRecentGift(needs,candidate.recipient,at)||hasRecentDecline(needs,candidate.recipient,at)||!recipientHasNoItems(needs,room,candidate.recipient,candidate.kind))return;
 if(candidate.source==='carried'){
  const purchase=carriedPurchase(needs,room,candidate.giver,candidate.kind,candidate.purchaseId);return purchase?recordGift(room,candidate,purchase.id,at):undefined;
 }
 const person=people[candidate.giver],ownerPresence=people[marketShopOwners.produce],market=room.market;
 const isKind=candidate.kind==='food'?SNACK_ITEM_IDS.includes(candidate.item as typeof SNACK_ITEM_IDS[number]):DRINK_ITEM_IDS.includes(candidate.item as typeof DRINK_ITEM_IDS[number]);
 const item=marketCatalog.find(entry=>entry.id===candidate.item);
 if(!person||person.area!=='market'||!atMarketStall(person,'produce')||!marketOwnerPresent('produce',ownerPresence)||!isKind||!item||item.price!==candidate.price||marketStock(market,candidate.item)<=0||spendableCoins(roomEconomy(room),room.personalGoals??[],candidate.giver,room.homeImprovements?.goals)<candidate.price)return;
 const purchaseId=`market:foodgift-${candidate.giver}-${candidate.recipient}-${Date.parse(at).toString(36)}-${Math.random().toString(36).slice(2,8)}`,result=purchaseMarketItem(room,candidate.item,purchaseId,person,at,{buyer:candidate.giver,ownerPresence,people});
 return result.error?undefined:recordGift(result.room,candidate,purchaseId,at);
}

/** A declined offer stays with its giver and pauses further food offers to that child for a day. */
export function declineResidentFoodGift<T extends GiftRoom>(room:T,candidate:ResidentFoodGiftCandidate,people:Partial<Record<EconomyActor,GiftPresence>>,at:string):T|undefined{
 if(!room.market||!validAt(at)||!peopleAreTogether(people,candidate.giver,candidate.recipient))return;
 const needs=validateResidentNeeds(room.needs,room.market,roomEconomy(room));if(hasRecentGift(needs,candidate.recipient,at)||hasRecentDecline(needs,candidate.recipient,at)||!recipientHasNoItems(needs,room,candidate.recipient,candidate.kind))return;
 if(candidate.source==='carried'&&!carriedPurchase(needs,room,candidate.giver,candidate.kind,candidate.purchaseId))return;
 if(candidate.source==='market'&&(!atMarketStall(people[candidate.giver]!, 'produce')||!marketOwnerPresent('produce',people[marketShopOwners.produce])||marketStock(room.market,candidate.item)<=0||spendableCoins(roomEconomy(room),room.personalGoals??[],candidate.giver,room.homeImprovements?.goals)<candidate.price))return;
 const name=marketCatalog.find(item=>item.id===candidate.item)?.name??'a market item',id=`gift-decline:${candidate.giver}:${candidate.recipient}:${candidate.kind}:${Date.parse(at).toString(36)}`,decline={id,giver:candidate.giver,recipient:candidate.recipient,kind:candidate.kind,at};
 const memories=rememberSharedActivity(room.sharedMemories??[],id,'food or drink offer',`${residentName(candidate.giver)} offered ${name.toLowerCase()} to ${residentName(candidate.recipient)}. ${residentName(candidate.recipient)} declined; nothing was purchased or transferred.`,[candidate.giver,candidate.recipient],new Date(at));
 return {...room,needs:{...needs,foodGiftDeclines:[...needs.foodGiftDeclines,decline].slice(-2048)},sharedMemories:memories} as T;
}
