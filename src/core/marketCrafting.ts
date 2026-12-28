import {collaborativeGoals} from './collaborativeCreations';
import type {CharacterGathering} from './characterGatherings';
import {roomEconomy,type EconomyRoom} from './townEconomy';
import {validateMarket,type MarketState,type MarketRoom} from './marketShops';
import {validateProjectCreation,type ProjectCreation} from './projectCreations';
import type {TownPersonalGoal} from './townPersonalGoals';
import {townCharacterIds,type TownCharacter} from './townCharacters';
import {isRecord} from './validation';

export type CraftedBookmarkDecline={recipient:TownCharacter;at:string};
export type CraftedBookmark={id:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];bookmarkPurchaseId:string;paperPurchaseId:string;createdAt:string;giftedTo?:TownCharacter;giftedAt?:string;declines?:CraftedBookmarkDecline[]};
export type CraftedPostcardDecline={recipient:TownCharacter;at:string};
export type CraftedPostcard={id:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];postcardPurchaseId:string;paperPurchaseId:string;createdAt:string;giftedTo?:TownCharacter;giftedAt?:string;declines?:CraftedPostcardDecline[]};
export type CraftedNotebookDecline={recipient:TownCharacter;at:string};
export type CraftedNotebook={id:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];notebookPurchaseId:string;ribbonPurchaseId:string;createdAt:string;giftedTo?:TownCharacter;giftedAt?:string;declines?:CraftedNotebookDecline[]};
export type CraftedFlowerCardDecline={recipient:TownCharacter;at:string};
export type CraftedFlowerCard={id:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];paperPurchaseId:string;bouquetPurchaseId:string;createdAt:string;giftedTo?:TownCharacter;giftedAt?:string;declines?:CraftedFlowerCardDecline[]};
export type CraftedFramedPageDecline={recipient:TownCharacter;at:string};
export type CraftedFramedPage={id:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];framePurchaseId:string;createdAt:string;giftedTo?:TownCharacter;giftedAt?:string;declines?:CraftedFramedPageDecline[]};
export type CraftedPageCharmDecline={recipient:TownCharacter;at:string};
export type CraftedPageCharm={id:string;projectId:string;sourceTitle:string;contributors:TownCharacter[];ornamentPurchaseId:string;ribbonPurchaseId:string;createdAt:string;giftedTo?:TownCharacter;giftedAt?:string;declines?:CraftedPageCharmDecline[]};
type CraftRoom=MarketRoom&EconomyRoom&{personalGoals?:TownPersonalGoal[];characterGatherings?:CharacterGathering[];craftedBookmarks?:CraftedBookmark[];craftedPostcards?:CraftedPostcard[];craftedNotebooks?:CraftedNotebook[];craftedFlowerCards?:CraftedFlowerCard[];craftedFramedPages?:CraftedFramedPage[];craftedPageCharms?:CraftedPageCharm[];marketItemGifts?:{purchaseId:string}[]};
const validAt=(value:unknown):value is string=>typeof value==='string'&&Number.isFinite(Date.parse(value));
export function sharedPageGoals(room:Pick<CraftRoom,'personalGoals'|'characterGatherings'>){return [...(room.personalGoals??[]),...collaborativeGoals(room.characterGatherings??[])];}
function sharedCreation(goal:TownPersonalGoal|undefined):ProjectCreation|undefined{
 if(!goal?.completedAt||!goal.creation||!goal.credits||goal.credits.length<2)return;
 const creation=validateProjectCreation(goal.creation,goal);
 return creation?.credits&&creation.credits.length>=2?creation:undefined;
}
export function validateCraftedBookmarks(raw:unknown,market:MarketState,goals:readonly TownPersonalGoal[]):CraftedBookmark[]{
 if(!Array.isArray(raw))return [];
 const result:CraftedBookmark[]=[],usedPurchases=new Set<string>(),usedProjects=new Set<string>();
 for(const value of raw.slice(-512)){
  if(!isRecord(value))continue;
  const contributors=value.contributors;
  if(typeof value.id!=='string'||!value.id||value.id.length>240||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>220||typeof value.sourceTitle!=='string'||!value.sourceTitle.trim()||value.sourceTitle.length>64||!Array.isArray(contributors)||contributors.length<2||contributors.length>4||contributors.some(id=>!townCharacterIds.includes(id as TownCharacter))||new Set(contributors).size!==contributors.length||typeof value.bookmarkPurchaseId!=='string'||value.bookmarkPurchaseId.length>240||typeof value.paperPurchaseId!=='string'||value.paperPurchaseId.length>240||value.bookmarkPurchaseId===value.paperPurchaseId||!validAt(value.createdAt)||Date.parse(value.createdAt)>Date.now()||result.some(item=>item.id===value.id)||usedProjects.has(value.projectId))continue;
  const goal=goals.find(item=>item.id===value.projectId),creation=goal?sharedCreation(goal):undefined,bookmark=market.purchases.find(item=>item.id===value.bookmarkPurchaseId&&item.buyer==='aishi'&&item.item==='pressed-leaf-bookmark'&&Date.parse(item.at)<=Date.parse(value.createdAt as string)),paper=market.purchases.find(item=>item.id===value.paperPurchaseId&&item.buyer==='aishi'&&item.item==='floral-paper'&&Date.parse(item.at)<=Date.parse(value.createdAt as string));
  if(goal&&(!creation||creation.title!==value.sourceTitle||creation.credits?.length!==contributors.length||!creation.credits.every((id,index)=>id===contributors[index])||Date.parse(value.createdAt as string)<Date.parse(goal.completedAt!))||!bookmark||!paper||usedPurchases.has(bookmark.id)||usedPurchases.has(paper.id))continue;
  const giftedTo=townCharacterIds.find(id=>id===value.giftedTo),giftedAt=validAt(value.giftedAt)&&giftedTo&&Date.parse(value.giftedAt)>=Date.parse(value.createdAt)&&Date.parse(value.giftedAt)<=Date.now()?value.giftedAt:undefined;
  if(value.giftedTo!==undefined&&(!giftedTo||!giftedAt)||value.giftedAt!==undefined&&!giftedAt)continue;
  const declines:CraftedBookmarkDecline[]=[];
  if(Array.isArray(value.declines))for(const decline of value.declines.slice(-32))if(isRecord(decline)&&townCharacterIds.includes(decline.recipient as TownCharacter)&&validAt(decline.at)&&Date.parse(decline.at)>=Date.parse(value.createdAt)&&Date.parse(decline.at)<=Date.now()&&!giftedAt&&!declines.some(item=>item.recipient===decline.recipient&&item.at===decline.at))declines.push({recipient:decline.recipient as TownCharacter,at:decline.at});
  result.push({id:value.id,projectId:value.projectId,sourceTitle:value.sourceTitle.trim(),contributors:contributors as TownCharacter[],bookmarkPurchaseId:bookmark.id,paperPurchaseId:paper.id,createdAt:value.createdAt,...(giftedAt&&giftedTo?{giftedTo,giftedAt}:{}),...(declines.length?{declines}:{})});
  usedProjects.add(value.projectId);usedPurchases.add(bookmark.id);usedPurchases.add(paper.id);
 }
 return result;
}
export function craftedBookmarksForRoom(room:CraftRoom){
 const market=validateMarket(room.market,roomEconomy(room));
 return validateCraftedBookmarks(room.craftedBookmarks,market,sharedPageGoals(room));
}

export function validateCraftedPostcards(raw:unknown,market:MarketState,goals:readonly TownPersonalGoal[],bookmarks:readonly CraftedBookmark[]=[]):CraftedPostcard[]{
 if(!Array.isArray(raw))return [];
 const reserved=new Set(bookmarks.flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId])),result:CraftedPostcard[]=[],usedPurchases=new Set<string>(),usedProjects=new Set<string>();
 for(const value of raw.slice(-512)){
  if(!isRecord(value))continue;
  const contributors=value.contributors;
  if(typeof value.id!=='string'||!value.id||value.id.length>240||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>220||typeof value.sourceTitle!=='string'||!value.sourceTitle.trim()||value.sourceTitle.length>64||!Array.isArray(contributors)||contributors.length<2||contributors.length>4||contributors.some(id=>!townCharacterIds.includes(id as TownCharacter))||new Set(contributors).size!==contributors.length||typeof value.postcardPurchaseId!=='string'||value.postcardPurchaseId.length>240||typeof value.paperPurchaseId!=='string'||value.paperPurchaseId.length>240||value.postcardPurchaseId===value.paperPurchaseId||!validAt(value.createdAt)||Date.parse(value.createdAt)>Date.now()||result.some(item=>item.id===value.id)||usedProjects.has(value.projectId))continue;
  const goal=goals.find(item=>item.id===value.projectId),creation=goal?sharedCreation(goal):undefined,postcard=market.purchases.find(item=>item.id===value.postcardPurchaseId&&item.buyer==='aishi'&&item.item==='shore-postcard'&&Date.parse(item.at)<=Date.parse(value.createdAt as string)),paper=market.purchases.find(item=>item.id===value.paperPurchaseId&&item.buyer==='aishi'&&item.item==='floral-paper'&&Date.parse(item.at)<=Date.parse(value.createdAt as string));
  if(goal&&(!creation||creation.title!==value.sourceTitle||creation.credits?.length!==contributors.length||!creation.credits.every((id,index)=>id===contributors[index])||Date.parse(value.createdAt as string)<Date.parse(goal.completedAt!))||!postcard||!paper||reserved.has(postcard.id)||reserved.has(paper.id)||usedPurchases.has(postcard.id)||usedPurchases.has(paper.id))continue;
  const giftedTo=townCharacterIds.find(id=>id===value.giftedTo),giftedAt=validAt(value.giftedAt)&&giftedTo&&Date.parse(value.giftedAt)>=Date.parse(value.createdAt)&&Date.parse(value.giftedAt)<=Date.now()?value.giftedAt:undefined;
  if(value.giftedTo!==undefined&&(!giftedTo||!giftedAt)||value.giftedAt!==undefined&&!giftedAt)continue;
  const declines:CraftedPostcardDecline[]=[];
  if(Array.isArray(value.declines))for(const decline of value.declines.slice(-32))if(isRecord(decline)&&townCharacterIds.includes(decline.recipient as TownCharacter)&&validAt(decline.at)&&Date.parse(decline.at)>=Date.parse(value.createdAt)&&Date.parse(decline.at)<=Date.now()&&!giftedAt&&!declines.some(item=>item.recipient===decline.recipient&&item.at===decline.at))declines.push({recipient:decline.recipient as TownCharacter,at:decline.at});
  result.push({id:value.id,projectId:value.projectId,sourceTitle:value.sourceTitle.trim(),contributors:contributors as TownCharacter[],postcardPurchaseId:postcard.id,paperPurchaseId:paper.id,createdAt:value.createdAt,...(giftedAt&&giftedTo?{giftedTo,giftedAt}:{}),...(declines.length?{declines}:{})});
  usedProjects.add(value.projectId);usedPurchases.add(postcard.id);usedPurchases.add(paper.id);
 }
 return result;
}
export function craftedPostcardsForRoom(room:CraftRoom){
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),bookmarks=validateCraftedBookmarks(room.craftedBookmarks,market,goals);
 return validateCraftedPostcards(room.craftedPostcards,market,goals,bookmarks);
}

export function validateCraftedNotebooks(raw:unknown,market:MarketState,goals:readonly TownPersonalGoal[],bookmarks:readonly CraftedBookmark[]=[],postcards:readonly CraftedPostcard[]=[]):CraftedNotebook[]{
 if(!Array.isArray(raw))return [];
 const reserved=new Set([...bookmarks.flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...postcards.flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId])]),result:CraftedNotebook[]=[],usedPurchases=new Set<string>(),usedProjects=new Set<string>();
 for(const value of raw.slice(-512)){
  if(!isRecord(value))continue;
  const contributors=value.contributors;
  if(typeof value.id!=='string'||!value.id||value.id.length>240||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>220||typeof value.sourceTitle!=='string'||!value.sourceTitle.trim()||value.sourceTitle.length>64||!Array.isArray(contributors)||contributors.length<2||contributors.length>4||contributors.some(id=>!townCharacterIds.includes(id as TownCharacter))||new Set(contributors).size!==contributors.length||typeof value.notebookPurchaseId!=='string'||value.notebookPurchaseId.length>240||typeof value.ribbonPurchaseId!=='string'||value.ribbonPurchaseId.length>240||value.notebookPurchaseId===value.ribbonPurchaseId||!validAt(value.createdAt)||Date.parse(value.createdAt)>Date.now()||result.some(item=>item.id===value.id)||usedProjects.has(value.projectId))continue;
  const goal=goals.find(item=>item.id===value.projectId),creation=goal?sharedCreation(goal):undefined,notebook=market.purchases.find(item=>item.id===value.notebookPurchaseId&&item.buyer==='aishi'&&item.item==='pocket-notebook'&&Date.parse(item.at)<=Date.parse(value.createdAt as string)),ribbon=market.purchases.find(item=>item.id===value.ribbonPurchaseId&&item.buyer==='aishi'&&item.item==='reusable-ribbon'&&Date.parse(item.at)<=Date.parse(value.createdAt as string));
  if(goal&&(!creation||creation.title!==value.sourceTitle||creation.credits?.length!==contributors.length||!creation.credits.every((id,index)=>id===contributors[index])||Date.parse(value.createdAt as string)<Date.parse(goal.completedAt!))||!notebook||!ribbon||reserved.has(notebook.id)||reserved.has(ribbon.id)||usedPurchases.has(notebook.id)||usedPurchases.has(ribbon.id))continue;
  const giftedTo=townCharacterIds.find(id=>id===value.giftedTo),giftedAt=validAt(value.giftedAt)&&giftedTo&&Date.parse(value.giftedAt)>=Date.parse(value.createdAt)&&Date.parse(value.giftedAt)<=Date.now()?value.giftedAt:undefined;
  if(value.giftedTo!==undefined&&(!giftedTo||!giftedAt)||value.giftedAt!==undefined&&!giftedAt)continue;
  const declines:CraftedNotebookDecline[]=[];
  if(Array.isArray(value.declines))for(const decline of value.declines.slice(-32))if(isRecord(decline)&&townCharacterIds.includes(decline.recipient as TownCharacter)&&validAt(decline.at)&&Date.parse(decline.at)>=Date.parse(value.createdAt)&&Date.parse(decline.at)<=Date.now()&&!giftedAt&&!declines.some(item=>item.recipient===decline.recipient&&item.at===decline.at))declines.push({recipient:decline.recipient as TownCharacter,at:decline.at});
  result.push({id:value.id,projectId:value.projectId,sourceTitle:creation?.title??value.sourceTitle.trim(),contributors:(creation?.credits??contributors) as TownCharacter[],notebookPurchaseId:notebook.id,ribbonPurchaseId:ribbon.id,createdAt:value.createdAt,...(giftedAt&&giftedTo?{giftedTo,giftedAt}:{}),...(declines.length?{declines}:{})});
  usedProjects.add(value.projectId);usedPurchases.add(notebook.id);usedPurchases.add(ribbon.id);
 }
 return result;
}
export function craftedNotebooksForRoom(room:CraftRoom){
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),bookmarks=craftedBookmarksForRoom(room),postcards=craftedPostcardsForRoom(room);
 return validateCraftedNotebooks(room.craftedNotebooks,market,goals,bookmarks,postcards);
}

export function validateCraftedFlowerCards(raw:unknown,market:MarketState,goals:readonly TownPersonalGoal[],bookmarks:readonly CraftedBookmark[]=[],postcards:readonly CraftedPostcard[]=[],notebooks:readonly CraftedNotebook[]=[]):CraftedFlowerCard[]{
 if(!Array.isArray(raw))return [];
 const reserved=new Set([...bookmarks.flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...postcards.flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...notebooks.flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId])]),result:CraftedFlowerCard[]=[],usedPurchases=new Set<string>(),usedProjects=new Set<string>();
 for(const value of raw.slice(-512)){
  if(!isRecord(value))continue;
  const contributors=value.contributors;
  if(typeof value.id!=='string'||!value.id||value.id.length>240||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>220||typeof value.sourceTitle!=='string'||!value.sourceTitle.trim()||value.sourceTitle.length>64||!Array.isArray(contributors)||contributors.length<2||contributors.length>4||contributors.some(id=>!townCharacterIds.includes(id as TownCharacter))||new Set(contributors).size!==contributors.length||typeof value.paperPurchaseId!=='string'||value.paperPurchaseId.length>240||typeof value.bouquetPurchaseId!=='string'||value.bouquetPurchaseId.length>240||value.paperPurchaseId===value.bouquetPurchaseId||!validAt(value.createdAt)||Date.parse(value.createdAt)>Date.now()||result.some(item=>item.id===value.id)||usedProjects.has(value.projectId))continue;
  const goal=goals.find(item=>item.id===value.projectId),creation=goal?sharedCreation(goal):undefined,paper=market.purchases.find(item=>item.id===value.paperPurchaseId&&item.buyer==='aishi'&&item.item==='floral-paper'&&Date.parse(item.at)<=Date.parse(value.createdAt as string)),bouquet=market.purchases.find(item=>item.id===value.bouquetPurchaseId&&item.buyer==='aishi'&&item.item==='small-bouquet'&&Date.parse(item.at)<=Date.parse(value.createdAt as string));
  if(!creation||creation.title!==value.sourceTitle||creation.credits?.length!==contributors.length||!creation.credits.every((id,index)=>id===contributors[index])||Date.parse(value.createdAt as string)<Date.parse(goal!.completedAt!)||!paper||!bouquet||reserved.has(paper.id)||reserved.has(bouquet.id)||usedPurchases.has(paper.id)||usedPurchases.has(bouquet.id))continue;
   const giftedTo=townCharacterIds.find(id=>id===value.giftedTo),giftedAt=validAt(value.giftedAt)&&giftedTo&&Date.parse(value.giftedAt)>=Date.parse(value.createdAt as string)&&Date.parse(value.giftedAt)<=Date.now()?value.giftedAt:undefined;
   if(value.giftedTo!==undefined&&(!giftedTo||!giftedAt)||value.giftedAt!==undefined&&!giftedAt)continue;
   const declines:CraftedFlowerCardDecline[]=[];
   if(Array.isArray(value.declines))for(const decline of value.declines.slice(-32))if(isRecord(decline)&&townCharacterIds.includes(decline.recipient as TownCharacter)&&validAt(decline.at)&&Date.parse(decline.at)>=Date.parse(value.createdAt as string)&&Date.parse(decline.at)<=Date.now()&&!giftedAt&&!declines.some(item=>item.recipient===decline.recipient&&item.at===decline.at))declines.push({recipient:decline.recipient as TownCharacter,at:decline.at});
   result.push({id:value.id,projectId:value.projectId,sourceTitle:creation.title,contributors:creation.credits!,paperPurchaseId:paper.id,bouquetPurchaseId:bouquet.id,createdAt:value.createdAt,...(giftedAt&&giftedTo?{giftedTo,giftedAt}:{}),...(declines.length?{declines}:{})});
  usedProjects.add(value.projectId);usedPurchases.add(paper.id);usedPurchases.add(bouquet.id);
 }
 return result;
}
export function craftedFlowerCardsForRoom(room:CraftRoom){
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room);
 return validateCraftedFlowerCards(room.craftedFlowerCards,market,goals,craftedBookmarksForRoom(room),craftedPostcardsForRoom(room),craftedNotebooksForRoom(room));
}

export function validateCraftedFramedPages(raw:unknown,market:MarketState,goals:readonly TownPersonalGoal[],giftedPurchaseIds:readonly string[]=[]):CraftedFramedPage[]{
 if(!Array.isArray(raw))return [];
 const result:CraftedFramedPage[]=[],usedPurchases=new Set<string>(),usedProjects=new Set<string>(),giftedPurchases=new Set(giftedPurchaseIds);
 for(const value of raw.slice(-512)){
  if(!isRecord(value))continue;
  const contributors=value.contributors;
  if(typeof value.id!=='string'||!value.id||value.id.length>240||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>220||typeof value.sourceTitle!=='string'||!value.sourceTitle.trim()||value.sourceTitle.length>64||!Array.isArray(contributors)||contributors.length<2||contributors.length>4||contributors.some(id=>!townCharacterIds.includes(id as TownCharacter))||new Set(contributors).size!==contributors.length||typeof value.framePurchaseId!=='string'||value.framePurchaseId.length>240||!validAt(value.createdAt)||Date.parse(value.createdAt)>Date.now()||usedProjects.has(value.projectId))continue;
  const goal=goals.find(item=>item.id===value.projectId),creation=goal?sharedCreation(goal):undefined,frame=market.purchases.find(item=>item.id===value.framePurchaseId&&item.buyer==='aishi'&&item.item==='small-picture-frame'&&!giftedPurchases.has(item.id)&&Date.parse(item.at)<=Date.parse(value.createdAt as string));
  if(!creation||creation.title!==value.sourceTitle||creation.credits?.length!==contributors.length||!creation.credits.every((id,index)=>id===contributors[index])||Date.parse(value.createdAt)<Date.parse(goal!.completedAt!)||!frame||usedPurchases.has(frame.id))continue;
  const giftedTo=townCharacterIds.find(id=>id===value.giftedTo),giftedAt=validAt(value.giftedAt)&&giftedTo&&Date.parse(value.giftedAt)>=Date.parse(value.createdAt)&&Date.parse(value.giftedAt)<=Date.now()?value.giftedAt:undefined;
  if(value.giftedTo!==undefined&&(!giftedTo||!giftedAt)||value.giftedAt!==undefined&&!giftedAt)continue;
  const declines:CraftedFramedPageDecline[]=[];
  if(Array.isArray(value.declines))for(const decline of value.declines.slice(-32))if(isRecord(decline)&&townCharacterIds.includes(decline.recipient as TownCharacter)&&validAt(decline.at)&&Date.parse(decline.at)>=Date.parse(value.createdAt)&&Date.parse(decline.at)<=Date.now()&&!giftedAt&&!declines.some(item=>item.recipient===decline.recipient&&item.at===decline.at))declines.push({recipient:decline.recipient as TownCharacter,at:decline.at});
  result.push({id:value.id,projectId:value.projectId,sourceTitle:creation.title,contributors:creation.credits!,framePurchaseId:frame.id,createdAt:value.createdAt,...(giftedAt&&giftedTo?{giftedTo,giftedAt}:{}),...(declines.length?{declines}:{})});
  usedProjects.add(value.projectId);usedPurchases.add(frame.id);
 }
 return result;
}
export function craftedFramedPagesForRoom(room:CraftRoom){return validateCraftedFramedPages(room.craftedFramedPages,validateMarket(room.market,roomEconomy(room)),sharedPageGoals(room),(room.marketItemGifts??[]).map(item=>item.purchaseId));}

export function validateCraftedPageCharms(raw:unknown,market:MarketState,goals:readonly TownPersonalGoal[],bookmarks:readonly CraftedBookmark[]=[],postcards:readonly CraftedPostcard[]=[],notebooks:readonly CraftedNotebook[]=[],flowerCards:readonly CraftedFlowerCard[]=[],framedPages:readonly CraftedFramedPage[]=[],giftedPurchaseIds:readonly string[]=[]):CraftedPageCharm[]{
 if(!Array.isArray(raw))return [];
 const reserved=new Set([...bookmarks.flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...postcards.flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...notebooks.flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId]),...flowerCards.flatMap(item=>[item.paperPurchaseId,item.bouquetPurchaseId]),...framedPages.map(item=>item.framePurchaseId)]),gifted=new Set(giftedPurchaseIds),result:CraftedPageCharm[]=[],usedPurchases=new Set<string>(),usedProjects=new Set<string>();
 for(const value of raw.slice(-512)){
  if(!isRecord(value))continue;
  const contributors=value.contributors;
  if(typeof value.id!=='string'||!value.id||value.id.length>240||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>220||typeof value.sourceTitle!=='string'||!value.sourceTitle.trim()||value.sourceTitle.length>64||!Array.isArray(contributors)||contributors.length<2||contributors.length>4||contributors.some(id=>!townCharacterIds.includes(id as TownCharacter))||new Set(contributors).size!==contributors.length||typeof value.ornamentPurchaseId!=='string'||value.ornamentPurchaseId.length>240||typeof value.ribbonPurchaseId!=='string'||value.ribbonPurchaseId.length>240||value.ornamentPurchaseId===value.ribbonPurchaseId||!validAt(value.createdAt)||Date.parse(value.createdAt)>Date.now()||result.some(item=>item.id===value.id)||usedProjects.has(value.projectId))continue;
  const goal=goals.find(item=>item.id===value.projectId),creation=goal?sharedCreation(goal):undefined,ornament=market.purchases.find(item=>item.id===value.ornamentPurchaseId&&item.buyer==='aishi'&&item.item==='ceramic-shell'&&!gifted.has(item.id)&&Date.parse(item.at)<=Date.parse(value.createdAt as string)),ribbon=market.purchases.find(item=>item.id===value.ribbonPurchaseId&&item.buyer==='aishi'&&item.item==='reusable-ribbon'&&!gifted.has(item.id)&&Date.parse(item.at)<=Date.parse(value.createdAt as string));
  if(!creation||creation.title!==value.sourceTitle||creation.credits?.length!==contributors.length||!creation.credits.every((id,index)=>id===contributors[index])||Date.parse(value.createdAt as string)<Date.parse(goal!.completedAt!)||!ornament||!ribbon||reserved.has(ornament.id)||reserved.has(ribbon.id)||usedPurchases.has(ornament.id)||usedPurchases.has(ribbon.id))continue;
  const giftedTo=townCharacterIds.find(id=>id===value.giftedTo),giftedAt=validAt(value.giftedAt)&&giftedTo&&Date.parse(value.giftedAt)>=Date.parse(value.createdAt as string)&&Date.parse(value.giftedAt)<=Date.now()?value.giftedAt:undefined;
  if(value.giftedTo!==undefined&&(!giftedTo||!giftedAt)||value.giftedAt!==undefined&&!giftedAt)continue;
  const declines:CraftedPageCharmDecline[]=[];
  if(Array.isArray(value.declines))for(const decline of value.declines.slice(-32))if(isRecord(decline)&&townCharacterIds.includes(decline.recipient as TownCharacter)&&validAt(decline.at)&&Date.parse(decline.at)>=Date.parse(value.createdAt as string)&&Date.parse(decline.at)<=Date.now()&&!giftedAt&&!declines.some(item=>item.recipient===decline.recipient&&item.at===decline.at))declines.push({recipient:decline.recipient as TownCharacter,at:decline.at});
  result.push({id:value.id,projectId:value.projectId,sourceTitle:creation.title,contributors:creation.credits!,ornamentPurchaseId:ornament.id,ribbonPurchaseId:ribbon.id,createdAt:value.createdAt,...(giftedAt&&giftedTo?{giftedTo,giftedAt}:{}),...(declines.length?{declines}:{})});
  usedProjects.add(value.projectId);usedPurchases.add(ornament.id);usedPurchases.add(ribbon.id);
 }
 return result;
}
export function craftedPageCharmsForRoom(room:CraftRoom){
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),bookmarks=craftedBookmarksForRoom(room),postcards=craftedPostcardsForRoom(room),notebooks=craftedNotebooksForRoom(room),flowerCards=craftedFlowerCardsForRoom(room),framedPages=craftedFramedPagesForRoom(room);
 return validateCraftedPageCharms(room.craftedPageCharms,market,goals,bookmarks,postcards,notebooks,flowerCards,framedPages,(room.marketItemGifts??[]).map(item=>item.purchaseId));
}

export function craftSharedBookmark<T extends CraftRoom>(room:T,projectId:string,at=new Date().toISOString()):{room?:T;error?:string} {
 if(!validAt(at)||!projectId||projectId.length>220)return {error:'This page cannot be used for a bookmark yet.'};
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),goal=goals.find(item=>item.id===projectId),creation=sharedCreation(goal);
 if(!creation)return {error:'Only a completed shared page with its saved contributors can become a bookmark.'};
 const crafts=validateCraftedBookmarks(room.craftedBookmarks,market,goals);
 if(crafts.some(item=>item.projectId===projectId))return {error:'This shared page already has a handmade bookmark.'};
 const gifts=new Set((room.marketItemGifts??[]).map(item=>item.purchaseId)),reserved=new Set([...crafts.flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...craftedPostcardsForRoom(room).flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...craftedNotebooksForRoom(room).flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId]),...craftedFlowerCardsForRoom(room).flatMap(item=>[item.paperPurchaseId,item.bouquetPurchaseId]),...craftedPageCharmsForRoom(room).flatMap(item=>[item.ornamentPurchaseId,item.ribbonPurchaseId])]);
 const bookmark=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='pressed-leaf-bookmark'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 const paper=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='floral-paper'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 if(!bookmark||!paper)return {error:'Bring one purchased leaf bookmark and one sheet of floral paper home first.'};
 const record:CraftedBookmark={id:`craft:bookmark:${Date.parse(at).toString(36)}:${Math.random().toString(36).slice(2,8)}`,projectId,sourceTitle:creation.title,contributors:creation.credits!,bookmarkPurchaseId:bookmark.id,paperPurchaseId:paper.id,createdAt:at};
 return {room:{...room,craftedBookmarks:[...crafts,record].slice(-512)}};
}

export function craftSharedPagePostcard<T extends CraftRoom>(room:T,projectId:string,at=new Date().toISOString()):{room?:T;error?:string}{
 if(!validAt(at)||!projectId||projectId.length>220)return {error:'This page cannot be used for a postcard yet.'};
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),goal=goals.find(item=>item.id===projectId),creation=sharedCreation(goal);
 if(!creation)return {error:'Only a completed shared page with its saved contributors can become a postcard.'};
 const postcards=craftedPostcardsForRoom(room);
 if(postcards.some(item=>item.projectId===projectId))return {error:'This shared page already has a handmade postcard.'};
 const gifts=new Set((room.marketItemGifts??[]).map(item=>item.purchaseId)),reserved=new Set([...craftedBookmarksForRoom(room).flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...postcards.flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...craftedNotebooksForRoom(room).flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId]),...craftedFlowerCardsForRoom(room).flatMap(item=>[item.paperPurchaseId,item.bouquetPurchaseId]),...craftedPageCharmsForRoom(room).flatMap(item=>[item.ornamentPurchaseId,item.ribbonPurchaseId])]);
 const postcard=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='shore-postcard'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 const paper=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='floral-paper'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 if(!postcard||!paper)return {error:'Bring one purchased shore postcard and one sheet of floral paper home first.'};
 const record:CraftedPostcard={id:`craft:postcard:${Date.parse(at).toString(36)}:${Math.random().toString(36).slice(2,8)}`,projectId,sourceTitle:creation.title,contributors:creation.credits!,postcardPurchaseId:postcard.id,paperPurchaseId:paper.id,createdAt:at};
 return {room:{...room,craftedPostcards:[...postcards,record].slice(-512)}};
}

export function craftSharedPageNotebook<T extends CraftRoom>(room:T,projectId:string,at=new Date().toISOString()):{room?:T;error?:string}{
 if(!validAt(at)||!projectId||projectId.length>220)return {error:'This shared page cannot be used for a notebook yet.'};
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),goal=goals.find(item=>item.id===projectId),creation=sharedCreation(goal);
 if(!creation)return {error:'Only a completed shared page with its saved contributors can inspire a notebook.'};
 const notebooks=craftedNotebooksForRoom(room);
 if(notebooks.some(item=>item.projectId===projectId))return {error:'This shared page already has a handmade notebook.'};
 const gifts=new Set((room.marketItemGifts??[]).map(item=>item.purchaseId)),reserved=new Set([...craftedBookmarksForRoom(room).flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...craftedPostcardsForRoom(room).flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...notebooks.flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId]),...craftedFlowerCardsForRoom(room).flatMap(item=>[item.paperPurchaseId,item.bouquetPurchaseId]),...craftedPageCharmsForRoom(room).flatMap(item=>[item.ornamentPurchaseId,item.ribbonPurchaseId])]);
 const notebook=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='pocket-notebook'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 const ribbon=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='reusable-ribbon'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 if(!notebook||!ribbon)return {error:'Bring one purchased pocket notebook and one reusable ribbon home first.'};
 const record:CraftedNotebook={id:`craft:notebook:${Date.parse(at).toString(36)}:${Math.random().toString(36).slice(2,8)}`,projectId,sourceTitle:creation.title,contributors:creation.credits!,notebookPurchaseId:notebook.id,ribbonPurchaseId:ribbon.id,createdAt:at};
 return {room:{...room,craftedNotebooks:[...notebooks,record].slice(-512)}};
}

export function craftSharedPageFlowerCard<T extends CraftRoom>(room:T,projectId:string,at=new Date().toISOString()):{room?:T;error?:string}{
 if(!validAt(at)||!projectId||projectId.length>220)return {error:'This shared page cannot be used for a flower card yet.'};
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),goal=goals.find(item=>item.id===projectId),creation=sharedCreation(goal);
 if(!creation)return {error:'Only a completed shared page with its saved contributors can inspire a flower card.'};
 const cards=craftedFlowerCardsForRoom(room);if(cards.some(item=>item.projectId===projectId))return {error:'This shared page already has a handmade flower card.'};
 const gifts=new Set((room.marketItemGifts??[]).map(item=>item.purchaseId)),reserved=new Set([...craftedBookmarksForRoom(room).flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...craftedPostcardsForRoom(room).flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...craftedNotebooksForRoom(room).flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId]),...cards.flatMap(item=>[item.paperPurchaseId,item.bouquetPurchaseId]),...craftedPageCharmsForRoom(room).flatMap(item=>[item.ornamentPurchaseId,item.ribbonPurchaseId])]);
 const paper=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='floral-paper'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at)),bouquet=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='small-bouquet'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 if(!paper||!bouquet)return {error:'Bring one sheet of floral paper and a purchased small bouquet home first.'};
 const record:CraftedFlowerCard={id:`craft:flower-card:${Date.parse(at).toString(36)}:${Math.random().toString(36).slice(2,8)}`,projectId,sourceTitle:creation.title,contributors:creation.credits!,paperPurchaseId:paper.id,bouquetPurchaseId:bouquet.id,createdAt:at};
 return {room:{...room,craftedFlowerCards:[...cards,record].slice(-512)}};
}

export function craftSharedPageFramedPrint<T extends CraftRoom>(room:T,projectId:string,at=new Date().toISOString()):{room?:T;error?:string}{
 if(!validAt(at)||!projectId||projectId.length>220)return {error:'This shared page cannot be framed yet.'};
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),goal=goals.find(item=>item.id===projectId),creation=sharedCreation(goal);
 if(!creation)return {error:'Only a completed shared page with its saved contributors can be framed.'};
 const frames=craftedFramedPagesForRoom(room);if(frames.some(item=>item.projectId===projectId))return {error:'This shared page already has a framed print.'};
 const gifts=new Set((room.marketItemGifts??[]).map(item=>item.purchaseId)),reserved=new Set([...frames.map(item=>item.framePurchaseId),...craftedPageCharmsForRoom(room).flatMap(item=>[item.ornamentPurchaseId,item.ribbonPurchaseId])]);
 const frame=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='small-picture-frame'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 if(!frame)return {error:'Bring one purchased small picture frame home first.'};
 const record:CraftedFramedPage={id:`craft:framed-page:${Date.parse(at).toString(36)}:${Math.random().toString(36).slice(2,8)}`,projectId,sourceTitle:creation.title,contributors:creation.credits!,framePurchaseId:frame.id,createdAt:at};
 return {room:{...room,craftedFramedPages:[...frames,record].slice(-512)}};
}

export function craftSharedPageCharm<T extends CraftRoom>(room:T,projectId:string,at=new Date().toISOString()):{room?:T;error?:string}{
 if(!validAt(at)||!projectId||projectId.length>220)return {error:'This shared page cannot be used for a hanging charm yet.'};
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),goal=goals.find(item=>item.id===projectId),creation=sharedCreation(goal);
 if(!creation)return {error:'Only a completed shared page with its saved contributors can inspire a hanging charm.'};
 const charms=craftedPageCharmsForRoom(room);if(charms.some(item=>item.projectId===projectId))return {error:'This shared page already has a hanging charm.'};
 const gifts=new Set((room.marketItemGifts??[]).map(item=>item.purchaseId)),reserved=new Set([...craftedBookmarksForRoom(room).flatMap(item=>[item.bookmarkPurchaseId,item.paperPurchaseId]),...craftedPostcardsForRoom(room).flatMap(item=>[item.postcardPurchaseId,item.paperPurchaseId]),...craftedNotebooksForRoom(room).flatMap(item=>[item.notebookPurchaseId,item.ribbonPurchaseId]),...craftedFlowerCardsForRoom(room).flatMap(item=>[item.paperPurchaseId,item.bouquetPurchaseId]),...craftedFramedPagesForRoom(room).map(item=>item.framePurchaseId),...charms.flatMap(item=>[item.ornamentPurchaseId,item.ribbonPurchaseId])]);
 const ornament=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='ceramic-shell'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at)),ribbon=market.purchases.find(item=>item.buyer==='aishi'&&item.item==='reusable-ribbon'&&!gifts.has(item.id)&&!reserved.has(item.id)&&Date.parse(item.at)<=Date.parse(at));
 if(!ornament||!ribbon)return {error:'Bring one purchased ceramic shell ornament and one reusable ribbon home first.'};
 const record:CraftedPageCharm={id:'craft:page-charm:'+Date.parse(at).toString(36)+':'+Math.random().toString(36).slice(2,8),projectId,sourceTitle:creation.title,contributors:creation.credits!,ornamentPurchaseId:ornament.id,ribbonPurchaseId:ribbon.id,createdAt:at};
 return {room:{...room,craftedPageCharms:[...charms,record].slice(-512)}};
}

export function updateCraftedPostcard<T extends CraftRoom>(room:T,craftId:string,update:(craft:CraftedPostcard)=>CraftedPostcard):T|undefined{
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),bookmarks=craftedBookmarksForRoom(room),postcards=validateCraftedPostcards(room.craftedPostcards,market,goals,bookmarks),current=postcards.find(item=>item.id===craftId);
 if(!current||current.giftedTo)return;
 const changed=update(current),next=validateCraftedPostcards(postcards.map(item=>item.id===craftId?changed:item),market,goals,bookmarks);
 if(next.length!==postcards.length||!next.some(item=>item.id===craftId))return;
 return {...room,craftedPostcards:next};
}

export function updateCraftedNotebook<T extends CraftRoom>(room:T,craftId:string,update:(craft:CraftedNotebook)=>CraftedNotebook):T|undefined{
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),bookmarks=craftedBookmarksForRoom(room),postcards=craftedPostcardsForRoom(room),notebooks=validateCraftedNotebooks(room.craftedNotebooks,market,goals,bookmarks,postcards),current=notebooks.find(item=>item.id===craftId);
 if(!current||current.giftedTo)return;
 const changed=update(current),next=validateCraftedNotebooks(notebooks.map(item=>item.id===craftId?changed:item),market,goals,bookmarks,postcards);
 if(next.length!==notebooks.length||!next.some(item=>item.id===craftId))return;
 return {...room,craftedNotebooks:next};
}

export function updateCraftedBookmark<T extends CraftRoom>(room:T,craftId:string,update:(craft:CraftedBookmark)=>CraftedBookmark):T|undefined{
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),crafts=validateCraftedBookmarks(room.craftedBookmarks,market,goals),current=crafts.find(item=>item.id===craftId);
 if(!current||current.giftedTo)return;
 const changed=update(current),next=validateCraftedBookmarks(crafts.map(item=>item.id===craftId?changed:item),market,goals);
 if(next.length!==crafts.length||!next.some(item=>item.id===craftId))return;
 return {...room,craftedBookmarks:next};
}

export function updateCraftedFlowerCard<T extends CraftRoom>(room:T,craftId:string,update:(craft:CraftedFlowerCard)=>CraftedFlowerCard):T|undefined{
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),bookmarks=craftedBookmarksForRoom(room),postcards=craftedPostcardsForRoom(room),notebooks=craftedNotebooksForRoom(room),cards=validateCraftedFlowerCards(room.craftedFlowerCards,market,goals,bookmarks,postcards,notebooks),current=cards.find(item=>item.id===craftId);
 if(!current||current.giftedTo)return;
 const changed=update(current),next=validateCraftedFlowerCards(cards.map(item=>item.id===craftId?changed:item),market,goals,bookmarks,postcards,notebooks);
 if(next.length!==cards.length||!next.some(item=>item.id===craftId))return;
 return {...room,craftedFlowerCards:next};
}
export function updateCraftedFramedPage<T extends CraftRoom>(room:T,craftId:string,update:(craft:CraftedFramedPage)=>CraftedFramedPage):T|undefined{
 const market=validateMarket(room.market,roomEconomy(room)),goals=sharedPageGoals(room),frames=craftedFramedPagesForRoom(room),current=frames.find(item=>item.id===craftId);
 if(!current||current.giftedTo)return;
 const changed=update(current),next=validateCraftedFramedPages(frames.map(item=>item.id===craftId?changed:item),market,goals);
 if(next.length!==frames.length||!next.some(item=>item.id===craftId))return;
 return {...room,craftedFramedPages:next};
}
export function updateCraftedPageCharm<T extends CraftRoom>(room:T,craftId:string,update:(craft:CraftedPageCharm)=>CraftedPageCharm):T|undefined{
 const charms=craftedPageCharmsForRoom(room),current=charms.find(item=>item.id===craftId);
 if(!current||current.giftedTo)return;
 const changed=update(current),next=validateCraftedPageCharms(charms.map(item=>item.id===craftId?changed:item),validateMarket(room.market,roomEconomy(room)),sharedPageGoals(room),craftedBookmarksForRoom(room),craftedPostcardsForRoom(room),craftedNotebooksForRoom(room),craftedFlowerCardsForRoom(room),craftedFramedPagesForRoom(room),(room.marketItemGifts??[]).map(item=>item.purchaseId));
 if(next.length!==charms.length||!next.some(item=>item.id===craftId))return;
 return {...room,craftedPageCharms:next};
}
