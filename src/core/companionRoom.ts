import {validateWardrobe,type WardrobeState} from './townWardrobe';
import {validateBeachJournal,type BeachJournal} from './beachActivities';
import {validateMarket,type MarketState} from './marketShops';
import {validateResidentNeeds,type ResidentNeedsState} from './residentNeeds';
import {validateMarketItemGifts,validateMarketItemGiftDeclines,type MarketItemGift,type MarketItemGiftDecline} from './residentFoodGifts';
import {validateCraftedBookmarks,validateCraftedPostcards,validateCraftedNotebooks,validateCraftedFlowerCards,validateCraftedFramedPages,validateCraftedPageCharms} from './marketCrafting';
import type {CraftedBookmark as CraftedBookmarkRecord,CraftedPostcard as CraftedPostcardRecord,CraftedNotebook as CraftedNotebookRecord,CraftedFlowerCard as CraftedFlowerCardRecord,CraftedFramedPage as CraftedFramedPageRecord,CraftedPageCharm as CraftedPageCharmRecord} from './marketCrafting';
import {interestRoutineWeight} from './interestRoutines';
import {validateCoastApartmentLife,type CoastApartmentLife} from './coastApartmentLife';
import {validateSharedInterestResponses,type SharedInterestResponses} from './sharedInterestResponses';
import {validateResidentAfternoons,type ResidentAfternoons} from './residentAfternoons';
import {validateSocialOpportunities,type SocialOpportunities} from './socialOpportunities';
import {validateFreeTimeChoices,type FreeTimeChoices} from './freeTimeChoices';
import {validateResidentBoundaries,type ResidentBoundary} from './residentBoundaries';
import {validateResidentLessons,lessonActivityWeight,type ResidentLessons} from './residentTeaching';
import {validateTownPlaceRoutines,type TownPlaceRoutines} from './townPlaceRoutines';
import {validateResidentTownProjects,type ResidentTownProjects} from './residentTownProjects';
import {validateNewsFollowups,type NewsFollowup} from './newsFollowups';
import {validateSmallNews,type SmallNewsRecord} from './smallNews';
import {validateMilestones,type MilestoneRecord} from './milestones';
import {validateGentleCheckins,type GentleCheckin} from './gentleCheckins';
import {validateQuietCompany,type QuietCompanyRecord} from './quietCompany';
import {collaborativeGoals} from './collaborativeCreations';
import {validateCreationShares,type CreationShareRecord} from './creationSharing';
import {validateFavorFollowups,type FavorFollowup} from './favorFollowups';
import {validateFriendshipRepair,type FriendshipRepairState} from './friendshipRepair';
import {gatheringPromisePose} from './gatheringPromises';
import {validateHomeFurnitureActivities,type HomeFurnitureActivities} from './homeFurnitureActivities';
import {validateHomeImprovementNoticing,type HomeImprovementNoticing} from './homeImprovementNoticing';
import {validateHomeImprovements,type HomeImprovementState} from './homeImprovements';
import {validateEventHomeDisplays,type EventHomeDisplays} from './eventHomeDisplays';
import {validateEventAftercare,type EventAftercare} from './eventAftercare';
import {validateHomeVisits,type HomeVisit} from './homeVisits';
import {validateSharedTownEvents,type SharedTownEvent} from './sharedTownEvents';
import {validateTownNoticing,type TownNoticingState} from './townNoticing';
import {validateWorkforcePhoneState,type WorkforcePhoneState,validateWorkforcePhone,type WorkforceMessage} from './workforcePhone';
import {validateCommunityGarden,type CommunityGardenState} from './communityGarden';
import {validateCharacterGatherings,type CharacterGathering} from './characterGatherings';
import {freeTimeActivityWeight,type FreeTimeChoice} from './freeTimeChoices';
import {validateTownDecisionAttempts,type TownDecisionAttempts} from './townDecisionFairness';
import {validateAishiPhone,type AishiPhoneState} from './aishiPhone';
import {validateTownWeather,type TownWeatherSettings} from './townWeather';
import {validateActivityPreferenceAttempts,validateActivityPreferences,activityPreferenceWeight,type ActivityPreferenceAttemptState,type ActivityPreferences} from './activityPreferences';
import {validateEveningWindDown,type EveningWindDownDates} from './eveningWindDown';
import {validatePhoneReadState,type PhoneReadState} from './phoneReadState';
import {buildTownChronicle,mergeTownChronicle,validateTownChronicle,type TownChronicleEntry} from './townChronicle';
import {validateTownDecorations,type TownDecorationSettings} from './townFestivities';
import {townGoalChoice,validateTownPersonalGoals,type TownPersonalGoal} from './townPersonalGoals';
import {validatePetBotFriends,type PetBotFriends} from './petBot';
import {validateActivityKeepsakes,type ActivityKeepsake} from './activityKeepsakes';
import {validateSharedMemories,type SharedMemory} from './residentRelationships';
import {allResidentIds,residentProfiles,type AllResidentId} from './residentProfiles';
import {validateTownGuestbook,type TownGuestbookVisit} from './townGuestbook';
import {validateTownEvents,type CustomTownEvent} from './townEvents';
import {validateOfficeLayout,type OfficeLayout} from './manaverseStreet';
import {validateManaKeepsake,type ManaKeepsake} from './manaKeepsake';
import {validateLibraryStory,type LibraryStory} from './libraryStory';
import {validatePondSketch,type PondSketchGoal} from './pondSketch';
import {readStored,writeStored} from './persistence';
import {isRecord} from './validation';
import {journalClock,validTimeZone} from './clock';
import {validateOfflineRoutineActions,type OfflineRoutineAction} from './offlineRoutineActions';
import {validateOfflineActivityTimeline,type OfflineTimelineEntry} from './offlineActivityTimeline';
import {validatePhone,type PhoneMessage} from './roomPhone';
import {ROOM_BACKGROUND_LIMIT,shopPieceActivity,validRoomBackground,validateRoomShop,type RoomShop} from './roomShop';
import {validateTownEconomy,validateWorkLedger,type TownEconomy,type WorkLedger} from './townEconomy';
import {validateWorkforceLocations,type WorkforceLocationState} from './workforce';
import {validateCoreMemories} from './sceneMemory';
import {validateAishiHangout,type AishiHangout} from './aishiHangouts';

export const ROOM_KEY='mana.companion_room.v1';
export const ROOM_ART='./companion-room/cartoon/';
export interface RoomPosition {u:number;v:number}
export type LunaVisitMemory='beanbag-chat'|'while-mana-slept'|'quiet-company';
export const LUNA_VISIT_MEMORY_LIMIT=8;
const ROOM_ACTIVITIES=['water','read','play','sleep','bed','think','window','remember'] as const;
export type RoomActivity=typeof ROOM_ACTIVITIES[number];
export type RoomPlacements=Record<string,{dx:number;dy:number;mirrored?:true}>;
export const ROOM_WALL_FINISHES=['Original','Warm cream','Cool blue','Lavender'] as const;
export const ROOM_FLOOR_FINISHES=['Original','Honey oak','Dark walnut','Ash gray'] as const;
export interface RoomFinishes {wall:typeof ROOM_WALL_FINISHES[number];floor:typeof ROOM_FLOOR_FINISHES[number]}
export const DEFAULT_ROOM_FINISHES:RoomFinishes={wall:'Original',floor:'Original'};
export const ROOM_PIECE_COLORS=['Original','Rose','Lavender','Sky blue','Sage','Warm cream','Slate'] as const;
export type RoomPieceColors=Partial<Record<string,Exclude<typeof ROOM_PIECE_COLORS[number],'Original'>>>;
type ResidentMemoryProfile=(typeof residentProfiles)[AllResidentId]['memory'];
type ResidentMemoryFields=Partial<Record<ResidentMemoryProfile['coreKey'],string[]>>
 & Partial<Record<ResidentMemoryProfile['visitKey'],LunaVisitMemory[]>>;
export interface RoomState extends ResidentMemoryFields, ActivityPreferenceAttemptState {apartmentLife?:CoastApartmentLife;wardrobe?:WardrobeState;needs?:ResidentNeedsState;marketItemGifts?:MarketItemGift[];marketItemGiftDeclines?:MarketItemGiftDecline[];craftedBookmarks?:CraftedBookmarkRecord[];craftedPostcards?:CraftedPostcardRecord[];craftedNotebooks?:CraftedNotebookRecord[];craftedFlowerCards?:CraftedFlowerCardRecord[];beachJournal?:BeachJournal;market?:MarketState;sharedInterestResponses?:SharedInterestResponses;residentAfternoons?:ResidentAfternoons;socialOpportunities?:SocialOpportunities;freeTimeChoices?:FreeTimeChoices;residentBoundaries?:ResidentBoundary[];townDecisionAttempts?:TownDecisionAttempts;manaverseRecoveredThrough?:string;aishiHangout?:AishiHangout;residentLessons?:ResidentLessons;townPlaceRoutines?:TownPlaceRoutines;residentTownProjects?:ResidentTownProjects;newsFollowups?:NewsFollowup[];smallNews?:SmallNewsRecord[];milestones?:MilestoneRecord[];gentleCheckins?:GentleCheckin[];quietCompany?:QuietCompanyRecord[];creationRecalls?:CreationShareRecord[];creationShares?:CreationShareRecord[];favorFollowups?:FavorFollowup[];friendshipRepair?:FriendshipRepairState;homeFurnitureActivities?:HomeFurnitureActivities;homeImprovementNoticing?:HomeImprovementNoticing;homeImprovements?:HomeImprovementState;eventHomeDisplays?:EventHomeDisplays;eventAftercare?:EventAftercare;economy?:TownEconomy;townSimulationAt?:string;townNeedsAt?:string;townSimulationTimeZone?:string;offlineRoutineActions?:OfflineRoutineAction[];offlineTimeline?:OfflineTimelineEntry[];townWorkLedger?:WorkLedger;workforceLocations?:WorkforceLocationState;homeVisits?:HomeVisit[];homeVisitAttemptAt?:string;sharedTownEvents?:SharedTownEvent[];layout:2;townNoticing?:TownNoticingState;garden?:CommunityGardenState;workforcePhone?:WorkforceMessage[];workforcePhoneState?:WorkforcePhoneState;characterGatherings?:CharacterGathering[];gatheringProposedAt?:string;aishiPhone?:AishiPhoneState;hangoutInvitedAt?:string;eveningWindDownDates?:EveningWindDownDates;activityPreferences?:ActivityPreferences;weather?:TownWeatherSettings;phoneReadMessages?:PhoneReadState;townDecorations?:TownDecorationSettings;personalGoals?:TownPersonalGoal[];petBotFriends?:PetBotFriends;activityKeepsakes?:ActivityKeepsake[];sharedMemories?:SharedMemory[];petBotMemory?:string[];officeLayout?:OfficeLayout;townEvents?:CustomTownEvent[];townGuestbook?:TownGuestbookVisit[];position:RoomPosition;wateredAt?:string;lastActivity?:RoomActivity;idleActivities?:boolean;activityCooldownUntil?:string;placements?:RoomPlacements;finishes?:RoomFinishes;pieceColors?:RoomPieceColors;energy?:number;sleep?:{night:string;startedAt:string};skipSleepNight?:string;furnitureUses?:Partial<Record<RoomActivity,number>>;shop?:RoomShop;background?:string;backgrounds?:string[];effectStats?:RoomEffectStats;livingPosition?:RoomPosition;phoneMessages?:PhoneMessage[];aiPhone?:true;pondSketch?:PondSketchGoal;libraryStory?:LibraryStory;manaKeepsake?:ManaKeepsake;sharedKeepsake?:ManaKeepsake}
export interface RoomState {townChronicle?:TownChronicleEntry[]}
export interface RoomState {craftedFramedPages?:CraftedFramedPageRecord[];craftedPageCharms?:CraftedPageCharmRecord[]}
export const ROOM_TIMING={walk:20_000,idle:15_000,activity:120_000,cooldown:300_000,homePause:30_000,activityChance:.25} as const;
export const ROOM_ACTIVITY_FURNITURE:Record<RoomActivity,string>={
 water:'Plant',read:'Bookshelf',play:'Game table',sleep:'Beanbag',bed:'Bed',think:'Desk',window:'Window',remember:'Photo board',
};
const ROOM_EFFECT_DEFAULTS={focus:50,happiness:60,knowledge:0,gaming:0};
export type RoomEffectStats=typeof ROOM_EFFECT_DEFAULTS;
const roomEffects:Record<RoomActivity,Partial<RoomEffectStats>>={
 water:{happiness:10,focus:-4},read:{focus:12,knowledge:1},play:{happiness:10,focus:-4,gaming:1},
 sleep:{focus:5},bed:{focus:8},think:{focus:12,knowledge:1},
 window:{happiness:8,focus:-4},remember:{happiness:8},
};
export function roomEffectStats(state:RoomState):RoomEffectStats{
 return state.effectStats??ROOM_EFFECT_DEFAULTS;
}
export function roomMood(energy:number,{focus,happiness}:RoomEffectStats){
 if(energy<20)return {label:'Tired',face:'😔'};
 if(focus<20)return {label:'Unfocused',face:'😑'};
 if(happiness<20)return {label:'Sad',face:'😟'};
 if(energy>80)return {label:'Excited',face:'🤩'};
 if(happiness>80)return {label:'Happy',face:'😆'};
 if(focus>80)return {label:'Motivated',face:'😎'};
 return {label:'Neutral',face:'😐'};
}
export function completeRoomActivity(state:RoomState,activity:RoomActivity){
 const previous=roomEffectStats(state);
 const effect=roomEffects[activity];
 const stats={...previous};
 const energy=roomEnergyAfterActivity(state.energy??100,activity);
 const changes:string[]=[];
 const describe=(name:string,delta:number)=>{if(delta)changes.push(`${name} ${delta>0?'+':''}${delta}`);};
 describe('Energy',energy-(state.energy??100));
 for(const key of Object.keys(previous) as (keyof RoomEffectStats)[]){
  const max=key==='focus'||key==='happiness'?100:9999;
  stats[key]=Math.min(max,Math.max(0,previous[key]+(effect[key]??0)));
  describe(key[0].toUpperCase()+key.slice(1),stats[key]-previous[key]);
 }
 return {energy,stats,changes};
}
export function favoriteRoomActivity(state:RoomState){
 const ranked=ROOM_ACTIVITIES.map(id=>({id,count:state.furnitureUses?.[id]??0})).sort((a,b)=>b.count-a.count);
 return ranked[0].count>=2&&ranked[0].count>ranked[1].count?ranked[0].id:undefined;
}
export function roomEnergyState(energy:number,recovering=false){
 if(recovering)return 'Recovering';
 if(energy>=70)return 'Rested';
 if(energy<=35)return 'Low energy';
 return 'Getting tired';
}
export function chooseRoomActivity(state:RoomState,now:Date,timeZone:string,roll=Math.random(),memories:readonly string[]=[],available:readonly RoomActivity[]=ROOM_ACTIVITIES,freeTime?:FreeTimeChoice):RoomActivity{
 const {time}=journalClock(now,timeZone);
 const morning=time>='06:00'&&time<'12:00';
 const afternoon=time>='12:00'&&time<'18:00';
 const energyState=roomEnergyState(state.energy??100);
 const tired=energyState==='Low energy';
 const rested=energyState==='Rested';
 const favorite=favoriteRoomActivity(state);
 const weights:Record<RoomActivity,number>={
  water:morning?4:2,
  read:tired||(!morning&&!afternoon)?5:2,
  play:tired?1:afternoon&&rested?6:2,
  sleep:tired?8:rested?1:3,
  bed:tired?5:1,
  think:tired?1:(morning||afternoon)&&rested?6:2,
  window:morning?4:2,
  remember:morning||afternoon?2:4,
 };
 if(favorite)weights[favorite]+=1;
 const promisePose=gatheringPromisePose(state.characterGatherings??[],'mana',freeTime?.mode,now.getTime());if(promisePose==='read')weights.read*=2;
 const stats=roomEffectStats(state);
 if(stats.focus<=30){weights.read++;weights.think++;}
 if(stats.happiness<=35){weights.window++;weights.play++;}
 const project=freeTime?.mode==='project'?(state.personalGoals??[]).find(goal=>goal.id===freeTime.projectId&&!goal.completedAt):undefined;
 for(const activity of ROOM_ACTIVITIES)weights[activity]*=interestRoutineWeight(state.residentAfternoons,'mana',activity,timeZone,now.getTime(),freeTime?.mode)*(freeTime?.mode==='rest'||freeTime?.mode==='project'?1:lessonActivityWeight(state.residentLessons,'mana',activity))*freeTimeActivityWeight(freeTime?.mode,activity,project?townGoalChoice(project).activity:undefined)*activityPreferenceWeight('mana',activity,state.activityPreferences??{},memories)*(state.lastActivity===activity? .6:1);
 const choices=ROOM_ACTIVITIES.filter(activity=>available.includes(activity));
 let remaining=roll*choices.reduce((total,activity)=>total+weights[activity],0);
 for(const activity of choices){
  remaining-=weights[activity];
  if(remaining<0)return activity;
 }
 return choices[choices.length-1]??'remember';
}
export function recordFurnitureUse(state:RoomState,activity:RoomActivity):RoomState{
 const count=state.furnitureUses?.[activity]??0;
 return {...state,furnitureUses:{...state.furnitureUses,[activity]:Math.min(10_000,count+1)}};
}
export function roomLighting(now:Date,timeZone:string):'daylight'|'sunset'|'night' {
 const {time}=journalClock(now,timeZone);
 if(time>='06:00'&&time<'18:00')return 'daylight';
 if(time>='18:00'&&time<'19:30')return 'sunset';
 return 'night';
}
const roomThoughts:Partial<Record<RoomActivity,readonly [string,string]>>={
 water:['A little water for you.','I like having something green in here.'],
 read:['Time to get lost in a book.','I think I’ll stay with this page a little longer.'],
 play:['A little playtime sounds good.','I wonder what I should play next.'],
 sleep:['A little nap sounds just right.','I’ll close my eyes for a bit.'],
 think:['Let me give that idea a little more thought.','A quiet moment at my desk might help.'],
 remember:['I feel like looking back for a moment.','I’m glad I can come back to these memories.'],
};
export function roomActivityThought(activity:RoomActivity,now:Date,timeZone:string,hasMemories:boolean,previous?:string){
 if(activity==='window'){
  const lighting=roomLighting(now,timeZone);
  return {daylight:'It’s nice to watch the daylight for a while.',sunset:'I like how the light changes at sunset.',night:'The window feels so quiet at night.'}[lighting];
 }
 if(activity==='remember'&&!hasMemories)return 'Maybe I’ll have something to put here someday.';
 const lines=roomThoughts[activity];
 return lines?.[lines[0]===previous?1:0];
}
export function roomSleepNight(now:Date,timeZone:string){
 const {date,time}=journalClock(now,timeZone);
 if(time>='22:00')return date;
 if(time>='06:00')return undefined;
 const previous=new Date(date+'T12:00:00Z');
 previous.setUTCDate(previous.getUTCDate()-1);
 return previous.toISOString().slice(0,10);
}
const roomEnergyChange:Record<RoomActivity,number>={
 water:-10,read:-5,play:-15,sleep:15,bed:35,think:-15,window:-5,remember:-5,
};
export function roomEnergyAfterActivity(energy:number,activity:RoomActivity){
 return Math.max(0,Math.min(100,energy+roomEnergyChange[activity]));
}
const clamp=(value:number)=>Math.min(1,Math.max(0,value));

interface Footprint {left:number;right:number;top:number;bottom:number}
export interface RoomObject {id:string;image:string;x:number;y:number;width:number;footprint?:Footprint;mirrored?:true;activity?:'water'|'read'|'sleep'}
export type RoomCatalogPiece=RoomObject&{name:string;footprint:Footprint};
// The artwork is laid out in the same 799 × 698 coordinates as walking.
export const ROOM_OBJECTS:readonly RoomObject[]=[
 {id:'rug',image:'rug.webp',x:307,y:384,width:307},
 {id:'window',image:'window.webp',x:159,y:75,width:153},
 {id:'sign',image:'mana_sign.webp',x:326,y:54,width:68},
 {id:'top-shelf',image:'top_shelf.webp',x:406,y:55,width:113},
 {id:'photo-board',image:'photo_frame.webp',x:539,y:137,width:63},
 {id:'desk',image:'desk.webp',x:334,y:151,width:189,footprint:{left:347,right:523,top:270,bottom:319}},
 {id:'table',image:'coffee_table.webp',x:403,y:415,width:124,footprint:{left:391,right:533,top:439,bottom:525}},
 {id:'chair',image:'beanie_bag.webp',x:576,y:295,width:113,footprint:{left:568,right:695,top:356,bottom:412}},
 {id:'plant',image:'plant.webp',x:428,y:565,width:65,footprint:{left:438,right:481,top:607,bottom:637}},
 {id:'bed',image:'bed.webp',x:18,y:310,width:244,footprint:{left:22,right:257,top:394,bottom:502}},
 {id:'bookshelf',image:'bookshelf.webp',x:690,y:207,width:100,footprint:{left:695,right:783,top:416,bottom:448}},
];
export const ROOM_CATALOG=[
 {id:'reading-seat',name:'Rose beanbag',image:'beanie_bag.webp',x:590,y:365,width:113,footprint:{left:582,right:709,top:426,bottom:482}},
 {id:'side-table',name:'Side table',image:'coffee_table.webp',x:259,y:375,width:124,footprint:{left:247,right:389,top:399,bottom:485}},
 {id:'small-plant',name:'Small potted plant',image:'plant.webp',x:171,y:414,width:42,footprint:{left:175,right:210,top:440,bottom:462}},
] as const satisfies readonly RoomCatalogPiece[];
export function roomCatalog(shop?:RoomShop):RoomCatalogPiece[]{
 const generated=(shop?.pieces??[]).filter(piece=>piece.owned).map(piece=>{
  const plant=/\b(planter|fern|plant)\b/i.test(piece.name);
  const width=Math.min(plant?65:102,(plant?71:130)/piece.aspect),height=width*piece.aspect;
  const x=321-width/2,y=465-height;
  const footprintWidth=plant?width*.66:width+4;
  return {id:piece.id,name:piece.name,image:piece.image,x,y,width,activity:shopPieceActivity(piece.name),
   footprint:{left:321-footprintWidth/2,right:321+footprintWidth/2,top:465-Math.min(40,height*.4),bottom:468}};
 });
 return [...ROOM_CATALOG,...generated];
}
// Bounds of the visible artwork in wall coordinates. Removing the wall's
// slope lets us check the artwork against the edges and nearby decorations.
const wallMounts:Record<string,{side:'left'|'right';left:number;right:number;top:number;bottom:number}>={
 window:{side:'left',left:159,right:312,top:23,bottom:190},
 sign:{side:'left',left:329,right:391,top:30,bottom:144},
 'top-shelf':{side:'right',left:406,right:518,top:24,bottom:132},
 'photo-board':{side:'right',left:539,right:600,top:59,bottom:169},
};
export const movableRoomObject=(object:RoomObject)=>!!object.footprint||object.id==='rug'||(object.id!=='window'&&!!wallMounts[object.id]);
function wallBounds(object:RoomObject,mount:typeof wallMounts[string]){
 const original=ROOM_OBJECTS.find(item=>item.id===object.id)!;
 const dx=object.x-original.x;
 const heightOffset=object.y-original.y-(mount.side==='left'?-.5:.5)*dx;
 return {left:mount.left+dx,right:mount.right+dx,top:mount.top+heightOffset,bottom:mount.bottom+heightOffset};
}
const footprints=(objects:readonly RoomObject[])=>objects.flatMap(object=>object.footprint?[object.footprint]:[]);
export function arrangedRoom(placements:RoomPlacements={},shop?:RoomShop):RoomObject[]{
 const objects=[...ROOM_OBJECTS,...roomCatalog(shop).filter(piece=>placements[piece.id])];
 return objects.map(object=>{
  const offset=placements[object.id];
  if(!offset)return object;
  const {dx,dy,mirrored}=offset,box=object.footprint;
  const axis=2*object.x+object.width;
  return {...object,x:object.x+dx,y:object.y+dy,mirrored,footprint:box&&{
   left:(mirrored?axis-box.right:box.left)+dx,right:(mirrored?axis-box.left:box.right)+dx,
   top:box.top+dy,bottom:box.bottom+dy,
  }};
 });
}
export const livingFurnishings=arrangedRoom({
 chair:{dx:-95,dy:-12},table:{dx:8,dy:-15},rug:{dx:8,dy:-15},
 bookshelf:{dx:-28,dy:-25},plant:{dx:-215,dy:-135},
}).filter(piece=>['sign','top-shelf','photo-board','chair','table','rug','bookshelf','plant'].includes(piece.id));
interface Point {x:number;y:number}
export function sharedRoomFurnitureDepth(object:RoomObject){
 const footprint=object.footprint;
 return footprint?Math.round((footprint.top+footprint.bottom)/2)*2+1:1;
}
export function sharedRoomActorDepth(feet:Point){
 return Math.round(feet.y)*2;
}
export function roomPoint({u,v}:RoomPosition){
 return {x:400+360*(u-v),y:239+207*(u+v)};
}
export function roomCatalogOffsets(piece:RoomCatalogPiece,near={dx:0,dy:0}){
 const x=(piece.footprint.left+piece.footprint.right)/2;
 const y=(piece.footprint.top+piece.footprint.bottom)/2;
 const grid=[.12,.27,.42,.57,.72,.87];
 return grid.flatMap(u=>grid.map(v=>roomPoint({u,v})))
  .map(point=>({dx:Math.round(point.x-x),dy:Math.round(point.y-y)}))
  .sort((a,b)=>Math.hypot(a.dx-near.dx,a.dy-near.dy)-Math.hypot(b.dx-near.dx,b.dy-near.dy));
}
function floorPosition(x:number,y:number):RoomPosition {
 const dx=(x-400)/360,dy=(y-239)/207;
 return {u:clamp((dy+dx)/2),v:clamp((dy-dx)/2)};
}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const contains=(box:Footprint,p:Point)=>p.x>box.left&&p.x<box.right&&p.y>box.top&&p.y<box.bottom;
export function roomDropPosition(point:{x:number;y:number},objects:readonly RoomObject[]){
 const x=point.x*799/100,y=point.y*698/100;
 const position=roomPosition(x,y,objects);
 return distance({x,y},roomPoint(position))<=2?position:undefined;
}

export function roomPosition(x:number,y:number,objects:readonly RoomObject[]=ROOM_OBJECTS):RoomPosition {
 const furniture=footprints(objects);
 const position=floorPosition(x,y),point=roomPoint(position);
 const box=furniture.find(item=>contains(item,point));
 if(!box)return position;
 const options=[{x:box.left-1,y:point.y},{x:box.right+1,y:point.y},{x:point.x,y:box.top-1},{x:point.x,y:box.bottom+1}]
  .map(option=>floorPosition(option.x,option.y)).filter(option=>!furniture.some(item=>contains(item,roomPoint(option))));
 if(!options.length){
  for(const u of [.15,.4,.65,.9]){
   for(const v of [.15,.4,.65,.9]){
    if(!furniture.some(item=>contains(item,roomPoint({u,v}))))options.push({u,v});
   }
  }
 }
 return options.sort((a,b)=>distance(point,roomPoint(a))-distance(point,roomPoint(b)))[0]??PLANT_POSITION;
}
export const PLANT_POSITION=floorPosition(410,605);

/** Stand beside the pot, leaving room for Mana's body and pointing the can toward it. */
export function plantCareApproach(piece:RoomObject,objects:readonly RoomObject[]){
 const box=piece.footprint;
 const y=(box?.bottom??piece.y+70)+6;
 const levels=[y,box?(box.top+box.bottom)/2:y-20,box?box.top+6:y-35];
 const candidates=levels.flatMap(y=>[{x:piece.x+piece.width+48,y,facing:-1},{x:piece.x-48,y,facing:1}]);
 for(const candidate of candidates){
  const position=roomPosition(candidate.x,candidate.y,objects),actual=roomPoint(position);
  if(Math.hypot(actual.x-candidate.x,actual.y-candidate.y)<1)return {position,facing:candidate.facing};
 }
 // A blocked side still needs body clearance; approach from the clear foreground.
 return {position:roomPosition(piece.x+piece.width/2,y+65,objects),facing:1};
}


function clearSegment(a:Point,b:Point,furniture:Footprint[]){
 return furniture.every(box=>{
  let start=0,end=1;
  for(const [origin,delta,min,max] of [[a.x,b.x-a.x,box.left,box.right],[a.y,b.y-a.y,box.top,box.bottom]]){
   if(delta===0){if(origin<=min||origin>=max)return true;continue;}
   const first=(min-origin)/delta,second=(max-origin)/delta;
   start=Math.max(start,Math.min(first,second));
   end=Math.min(end,Math.max(first,second));
  }
  return start>=end;
 });
}

export function roomRoute(origin:RoomPosition,target:RoomPosition,objects:readonly RoomObject[]=ROOM_OBJECTS):RoomPosition[]{
 const furniture=footprints(objects);
 const nodes=[roomPoint(origin),roomPoint(target)];
 for(const box of furniture){
  for(const x of [box.left-1,box.right+1]){
   for(const y of [box.top-1,box.bottom+1]){
    if(distance({x,y},roomPoint(floorPosition(x,y)))<.01)nodes.push({x,y});
   }
  }
 }
 const costs=nodes.map((_,i)=>i===0?0:Infinity),previous=nodes.map(()=>-1);
 const pending=new Set(nodes.map((_,i)=>i));
 while(pending.size){
  const next=[...pending].reduce((a,b)=>costs[a]<=costs[b]?a:b);
  if(!Number.isFinite(costs[next])||next===1)break;
  pending.delete(next);
  for(const candidate of pending){
   const cost=costs[next]+distance(nodes[next],nodes[candidate]);
   if(cost<costs[candidate]&&clearSegment(nodes[next],nodes[candidate],furniture)){
    costs[candidate]=cost;
    previous[candidate]=next;
   }
  }
 }
 if(previous[1]<0)return [];
 const route=[target];
 for(let index=previous[1];index>0;index=previous[index]){
  const {x,y}=nodes[index];
  route.unshift(floorPosition(x,y));
 }
 return route;
}

export function roomPlacementProblem(id:string,objects:readonly RoomObject[]){
 const object=objects.find(item=>item.id===id);
 if(!object||!movableRoomObject(object))return 'This piece is fixed to the room.';
 const mount=wallMounts[id];
 if(mount){
  const bounds=wallBounds(object,mount);
  const [left,right]=mount.side==='left'?[18,398]:[402,782];
  if(bounds.left<left||bounds.right>right||bounds.top<22||bounds.bottom>205)return 'Keep the decoration on its wall.';
  if(objects.some(other=>{
   const otherMount=wallMounts[other.id];
   if(other.id===id||otherMount?.side!==mount.side)return false;
   const nearby=wallBounds(other,otherMount);
   return bounds.left<nearby.right&&bounds.right>nearby.left&&bounds.top<nearby.bottom&&bounds.bottom>nearby.top;
  }))return 'Leave space between wall decorations.';
  return;
 }
 // Ground-contact points follow the isometric artwork. The padded walking
 // footprint can extend past these points, especially beside the walls.
 const box=object.footprint;
 const ground=box?[{x:(box.left+box.right)/2,y:box.bottom-6},
  {x:box.left+12,y:(box.top+box.bottom)/2},{x:box.right-12,y:(box.top+box.bottom)/2}]
  :[{x:object.x+12,y:object.y+105},{x:object.x+object.width-12,y:object.y+85},
    {x:object.x+object.width/2,y:object.y+176},{x:object.x+object.width/2,y:object.y+15}];
 const original=ROOM_OBJECTS.find(item=>item.id===id);
 if((!original||object.x!==original.x||object.y!==original.y||object.mirrored)&&
   ground.some(point=>distance(point,roomPoint(floorPosition(point.x,point.y)))>2))return 'Keep the piece on the floor.';
 if(box&&objects.some(other=>other.id!==id&&other.footprint&&
   box.left<other.footprint.right+4&&box.right>other.footprint.left-4&&
   box.top<other.footprint.bottom+4&&box.bottom>other.footprint.top-4))return 'Leave space between furniture.';
 const center=roomPosition(400,445,objects);
 const waypoints=[roomPoint({u:.3,v:.3}),roomPoint({u:.3,v:.8}),roomPoint({u:.8,v:.3}),roomPoint({u:.8,v:.8})];
 if(waypoints.some(point=>!roomRoute(center,roomPosition(point.x,point.y,objects),objects).length))return 'Leave Mana a route around the room.';
}

export function validateRoom(value:unknown,moveInDetectedAt?:string,clockFallback?:string,validationAt=Date.now()):RoomState {
 const point=isRecord(value)&&isRecord(value.position)?value.position:{};
 const coordinate=(value:unknown,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?clamp(value):fallback;
 const u=coordinate(point.u,.42),v=coordinate(point.v,.65);
 const position=isRecord(value)&&value.layout===2?{u,v}:roomPosition(80+318*u+95*v,426-174*u+62*v);
 const wateredAt=isRecord(value)&&typeof value.wateredAt==='string'&&Number.isFinite(Date.parse(value.wateredAt))?value.wateredAt:undefined;
 const activity=isRecord(value)?value.lastActivity:undefined;
 const lastActivity=ROOM_ACTIVITIES.find(id=>id===activity);
 const idleActivities=isRecord(value)?value.idleActivities:undefined;
 const cooldown=isRecord(value)?value.activityCooldownUntil:undefined;
 const activityCooldownUntil=typeof cooldown==='string'&&Number.isFinite(Date.parse(cooldown))?cooldown:undefined;
 const day=(day:unknown):day is string=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day));
 const energy=isRecord(value)?value.energy:undefined;
 const rawSleep=isRecord(value)?value.sleep:undefined;
 const sleep=isRecord(rawSleep)&&day(rawSleep.night)&&typeof rawSleep.startedAt==='string'&&Number.isFinite(Date.parse(rawSleep.startedAt))
  ?{night:rawSleep.night,startedAt:rawSleep.startedAt}:undefined;
 const skipSleepNight=isRecord(value)&&day(value.skipSleepNight)?value.skipSleepNight:undefined;
 const rawPlacements=isRecord(value)&&isRecord(value.placements)?value.placements:{};
 const shop=validateRoomShop(isRecord(value)?value.shop:undefined);
 const economy=validateTownEconomy(isRecord(value)?value.economy:undefined,shop?.coins);
 const market=validateMarket(isRecord(value)?value.market:undefined,economy);
 const needs=validateResidentNeeds(isRecord(value)?value.needs:undefined,market,economy);
 const marketItemGifts=validateMarketItemGifts(isRecord(value)?value.marketItemGifts:undefined,market);
 const marketItemGiftDeclines=validateMarketItemGiftDeclines(isRecord(value)?value.marketItemGiftDeclines:undefined,market);
 const catalog=roomCatalog(shop);
 const catalogIds=new Set(catalog.map(piece=>piece.id));
 const rawFinishes=isRecord(value)&&isRecord(value.finishes)?value.finishes:{};
 const rawColors=isRecord(value)&&isRecord(value.pieceColors)?value.pieceColors:{};
 const pieceColors:RoomPieceColors={};
 const wall=ROOM_WALL_FINISHES.find(finish=>finish===rawFinishes.wall)??DEFAULT_ROOM_FINISHES.wall;
 const floor=ROOM_FLOOR_FINISHES.find(finish=>finish===rawFinishes.floor)??DEFAULT_ROOM_FINISHES.floor;
 const placements:RoomPlacements={};
 const rawUses=isRecord(value)&&isRecord(value.furnitureUses)?value.furnitureUses:{};
 const furnitureUses:NonNullable<RoomState['furnitureUses']>={};
 for(const id of ROOM_ACTIVITIES){
  const count=rawUses[id];
  if(typeof count==='number'&&Number.isInteger(count)&&count>0&&count<=10_000)furnitureUses[id]=count;
 }
 for(const object of [...ROOM_OBJECTS.filter(movableRoomObject),...catalog]){
  const color=ROOM_PIECE_COLORS.find(color=>color===rawColors[object.id]);
  if(color&&color!=='Original')pieceColors[object.id]=color;
  const offset=rawPlacements[object.id];
  if(isRecord(offset)&&typeof offset.dx==='number'&&typeof offset.dy==='number'&&
    Number.isInteger(offset.dx)&&Number.isInteger(offset.dy)&&Math.abs(offset.dx)<=799&&Math.abs(offset.dy)<=698&&
    (offset.dx||offset.dy||catalogIds.has(object.id)||(offset.mirrored===true&&object.footprint))){
   placements[object.id]={dx:offset.dx,dy:offset.dy,...(offset.mirrored===true&&object.footprint?{mirrored:true as const}:{})};
  }
 }
 const backgrounds=isRecord(value)&&Array.isArray(value.backgrounds)
  ?[...new Set(value.backgrounds.slice(0,ROOM_BACKGROUND_LIMIT).filter(validRoomBackground))]:[];
 const residentMemories:ResidentMemoryFields={};
 const rawRoom=isRecord(value)?value:{};
 for(const resident of allResidentIds){
  const {coreKey,visitKey,limit}=residentProfiles[resident].memory;
  const core=validateCoreMemories(rawRoom[coreKey],limit);
  if(core.length)residentMemories[coreKey]=core;
  const storedVisits=rawRoom[visitKey];
  const visits=Array.isArray(storedVisits)
   ?storedVisits.slice(0,LUNA_VISIT_MEMORY_LIMIT).filter((memory):memory is LunaVisitMemory=>memory==='beanbag-chat'||memory==='while-mana-slept'||memory==='quiet-company')
   :[];
  if(visits.length)residentMemories[visitKey]=visits;
 }
 const manaKeepsake=validateManaKeepsake(isRecord(value)?value.manaKeepsake:undefined);
 const sharedKeepsake=validateManaKeepsake(isRecord(value)?value.sharedKeepsake:undefined);
 const libraryStory=validateLibraryStory(isRecord(value)?value.libraryStory:undefined);
 const pondSketch=validatePondSketch(isRecord(value)?value.pondSketch:undefined);
 const workforcePhone=validateWorkforcePhone(isRecord(value)?value.workforcePhone:undefined);
 const phoneMessages=validatePhone(isRecord(value)?value.phoneMessages:undefined);
 const living=isRecord(value)&&isRecord(value.livingPosition)?value.livingPosition:undefined;
 const livingPosition=living?{u:coordinate(living.u,.75),v:coordinate(living.v,.75)}:undefined;
 const rawEffects=isRecord(value)&&isRecord(value.effectStats)?value.effectStats:undefined;
 const effectStats={...ROOM_EFFECT_DEFAULTS};
 if(rawEffects){
  for(const key of Object.keys(effectStats) as (keyof RoomEffectStats)[]){
   const number=rawEffects[key];
   const max=key==='focus'||key==='happiness'?100:9999;
   if(typeof number==='number'&&Number.isInteger(number)&&number>=0&&number<=max)effectStats[key]=number;
  }
 }
 const weather=isRecord(value)&&value.weather!==undefined?validateTownWeather(value.weather):undefined;
 const phoneReadMessages=validatePhoneReadState(isRecord(value)?value.phoneReadMessages:undefined);
 const townGuestbook=validateTownGuestbook(isRecord(value)?value.townGuestbook:undefined);
 const townDecorations=isRecord(value)&&value.townDecorations!==undefined?validateTownDecorations(value.townDecorations):undefined;
 const townEvents=validateTownEvents(isRecord(value)?value.townEvents:undefined);
 const officeLayout=validateOfficeLayout(isRecord(value)?value.officeLayout:undefined);
  const rawRoomClock=isRecord(value)?value:{};
  // An absent town clock is not evidence that the town ran since a plant was
  // watered (or since the epoch). Start migration at detection time, including
  // the epoch sentinel persisted by earlier versions of this validator.
  const stableClockFallback=clockFallback??new Date().toISOString();
  const nowIso=Number.isFinite(Date.parse(stableClockFallback))?stableClockFallback:new Date().toISOString();
  const townSimulationAt=typeof rawRoomClock.townSimulationAt==='string'&&Number.isFinite(Date.parse(rawRoomClock.townSimulationAt))&&Date.parse(rawRoomClock.townSimulationAt)!==0&&Date.parse(rawRoomClock.townSimulationAt)<=validationAt?rawRoomClock.townSimulationAt:nowIso;
  const townNeedsAt=typeof rawRoomClock.townNeedsAt==='string'&&Number.isFinite(Date.parse(rawRoomClock.townNeedsAt))&&Date.parse(rawRoomClock.townNeedsAt)!==0&&Date.parse(rawRoomClock.townNeedsAt)<=validationAt?rawRoomClock.townNeedsAt:townSimulationAt;
  const townSimulationTimeZone=validTimeZone(rawRoomClock.townSimulationTimeZone)?rawRoomClock.townSimulationTimeZone:undefined;
  const offlineRoutineActions=validateOfflineRoutineActions(rawRoomClock.offlineRoutineActions);
  const offlineTimeline=validateOfflineActivityTimeline(rawRoomClock.offlineTimeline);
  const townWorkLedger=validateWorkLedger(rawRoomClock.townWorkLedger);
  const workforceLocations=validateWorkforceLocations(rawRoomClock.workforceLocations);
 const characterGatherings=validateCharacterGatherings(isRecord(value)?value.characterGatherings:undefined);
 const gatheringProposedAt=isRecord(value)&&typeof value.gatheringProposedAt==='string'&&Number.isFinite(Date.parse(value.gatheringProposedAt))?value.gatheringProposedAt:undefined;
 const personalGoals=validateTownPersonalGoals(isRecord(value)?value.personalGoals:undefined);
 const craftedBookmarks=validateCraftedBookmarks(isRecord(value)?value.craftedBookmarks:undefined,market,[...personalGoals,...collaborativeGoals(characterGatherings)]);
  const craftedPostcards=validateCraftedPostcards(isRecord(value)?value.craftedPostcards:undefined,market,[...personalGoals,...collaborativeGoals(characterGatherings)],craftedBookmarks);
 const craftedNotebooks=validateCraftedNotebooks(isRecord(value)?value.craftedNotebooks:undefined,market,[...personalGoals,...collaborativeGoals(characterGatherings)],craftedBookmarks,craftedPostcards);
 const craftedFlowerCards=validateCraftedFlowerCards(isRecord(value)?value.craftedFlowerCards:undefined,market,[...personalGoals,...collaborativeGoals(characterGatherings)],craftedBookmarks,craftedPostcards,craftedNotebooks);
  const craftedFramedPages=validateCraftedFramedPages(isRecord(value)?value.craftedFramedPages:undefined,market,[...personalGoals,...collaborativeGoals(characterGatherings)],marketItemGifts.map(item=>item.purchaseId));
 const craftedPageCharms=validateCraftedPageCharms(isRecord(value)?value.craftedPageCharms:undefined,market,[...personalGoals,...collaborativeGoals(characterGatherings)],craftedBookmarks,craftedPostcards,craftedNotebooks,craftedFlowerCards,craftedFramedPages,marketItemGifts.map(item=>item.purchaseId));
 const townDecisionAttempts=validateTownDecisionAttempts(isRecord(value)?value.townDecisionAttempts:undefined);
 const activityPreferences=validateActivityPreferences(isRecord(value)?value.activityPreferences:undefined);
 const activityPreferenceAttempts=validateActivityPreferenceAttempts(isRecord(value)?value.activityPreferenceAttempts:undefined);
 const aishiHangout=validateAishiHangout(isRecord(value)?value.aishiHangout:undefined);
 const eveningWindDownDates=validateEveningWindDown(isRecord(value)?value.eveningWindDownDates:undefined);
 const petBotFriends=validatePetBotFriends(isRecord(value)?value.petBotFriends:undefined);
 const activityKeepsakes=validateActivityKeepsakes(isRecord(value)?value.activityKeepsakes:undefined);
 const sharedMemories=validateSharedMemories(isRecord(value)?value.sharedMemories:undefined);
 const petBotMemory=validateCoreMemories(isRecord(value)?value.petBotMemory:undefined);
 const townChronicle=validateTownChronicle(isRecord(value)?value.townChronicle:undefined);
 const clockForMoveIn=isRecord(value)?value.townSimulationAt:undefined;
 const stableMoveInDetectedAt=moveInDetectedAt??(typeof clockForMoveIn==='string'&&Number.isFinite(Date.parse(clockForMoveIn))?clockForMoveIn:wateredAt??'1970-01-01T00:00:00.000Z');
 return {layout:2,apartmentLife:validateCoastApartmentLife(isRecord(value)?value.apartmentLife:undefined,stableMoveInDetectedAt),wardrobe:validateWardrobe(isRecord(value)?value.wardrobe:undefined,economy),needs,...(marketItemGifts.length?{marketItemGifts}:{}),...(marketItemGiftDeclines.length?{marketItemGiftDeclines}:{}),...(craftedBookmarks.length?{craftedBookmarks}:{}),...(craftedPostcards.length?{craftedPostcards}:{}),...(craftedNotebooks.length?{craftedNotebooks}:{}),...(craftedFlowerCards.length?{craftedFlowerCards}:{}),beachJournal:validateBeachJournal(isRecord(value)?value.beachJournal:undefined),sharedInterestResponses:validateSharedInterestResponses(isRecord(value)?value.sharedInterestResponses:undefined,characterGatherings),residentAfternoons:validateResidentAfternoons(isRecord(value)?value.residentAfternoons:undefined,isRecord(value)?value.smallNews:undefined),socialOpportunities:validateSocialOpportunities(isRecord(value)?value.socialOpportunities:undefined),freeTimeChoices:validateFreeTimeChoices(isRecord(value)?value.freeTimeChoices:undefined,validationAt),residentBoundaries:validateResidentBoundaries(isRecord(value)?value.residentBoundaries:undefined),...(Object.keys(townDecisionAttempts).length?{townDecisionAttempts}:{}),...(aishiHangout?{aishiHangout}:{}),homeFurnitureActivities:validateHomeFurnitureActivities(isRecord(value)?value.homeFurnitureActivities:undefined),homeImprovementNoticing:validateHomeImprovementNoticing(isRecord(value)?value.homeImprovementNoticing:undefined),homeImprovements:validateHomeImprovements(isRecord(value)?value.homeImprovements:undefined),eventHomeDisplays:validateEventHomeDisplays(isRecord(value)?value.eventHomeDisplays:undefined),eventAftercare:validateEventAftercare(isRecord(value)?value.eventAftercare:undefined),economy,market,position,homeVisits:validateHomeVisits(isRecord(value)?value.homeVisits:undefined),...(isRecord(value)&&typeof value.homeVisitAttemptAt==='string'&&Number.isFinite(Date.parse(value.homeVisitAttemptAt))?{homeVisitAttemptAt:value.homeVisitAttemptAt}:{}),sharedTownEvents:validateSharedTownEvents(isRecord(value)?value.sharedTownEvents:undefined),...(isRecord(value)&&value.townNoticing?{townNoticing:validateTownNoticing(value.townNoticing)}:{}),...(isRecord(value)&&value.garden?{garden:validateCommunityGarden(value.garden)}:{}),...(characterGatherings.length?{characterGatherings}:{}),...(gatheringProposedAt?{gatheringProposedAt}:{}),...(isRecord(value)&&value.aishiPhone?{aishiPhone:validateAishiPhone(value.aishiPhone)}:{}),...(isRecord(value)&&typeof value.hangoutInvitedAt==='string'&&Number.isFinite(Date.parse(value.hangoutInvitedAt))?{hangoutInvitedAt:value.hangoutInvitedAt}:{}),...(Object.keys(eveningWindDownDates).length?{eveningWindDownDates}:{}),...(Object.keys(activityPreferences).length?{activityPreferences}:{}),...(Object.keys(activityPreferenceAttempts).length?{activityPreferenceAttempts}:{}),...(weather?{weather}:{}),...(Object.keys(phoneReadMessages).length?{phoneReadMessages}:{}),...(townDecorations?{townDecorations}:{}),...(personalGoals.length?{personalGoals}:{}),...(Object.keys(petBotFriends).length?{petBotFriends}:{}),...(activityKeepsakes.length?{activityKeepsakes}:{}),...(sharedMemories.length?{sharedMemories}:{}),...(townGuestbook.length?{townGuestbook}:{}),...(townEvents.length?{townEvents}:{}),...(officeLayout?{officeLayout}:{}),...(wateredAt?{wateredAt}:{}),...(lastActivity?{lastActivity}:{}),
  ...(typeof idleActivities==='boolean'?{idleActivities}:{}),...(activityCooldownUntil?{activityCooldownUntil}:{}),
  townSimulationAt,townNeedsAt,...(townSimulationTimeZone?{townSimulationTimeZone}:{}),...(offlineRoutineActions.length?{offlineRoutineActions}:{}),...(offlineTimeline.length?{offlineTimeline}:{}),townWorkLedger,...(Object.keys(workforceLocations).length?{workforceLocations}:{}),
  ...(Object.keys(placements).length?{placements}:{}),
  ...(townChronicle.length?{townChronicle}:{}),
  ...(wall!=='Original'||floor!=='Original'?{finishes:{wall,floor}}:{}),
  ...(Object.keys(pieceColors).length?{pieceColors}:{}),
  ...(shop?{shop}:{}),
  ...(isRecord(value)&&validRoomBackground(value.background)?{background:value.background}:{}),
  ...(backgrounds.length?{backgrounds}:{}),
  ...(livingPosition?{livingPosition}:{}),
  ...residentMemories,
  ...(manaKeepsake?{manaKeepsake}:{}),
  ...(sharedKeepsake?.shared?{sharedKeepsake}:{}),
  ...(libraryStory?{libraryStory}:{}),
  ...(pondSketch?{pondSketch}:{}),
  ...(workforcePhone.length?{workforcePhone}:{}),
  ...(isRecord(value)&&typeof value.manaverseRecoveredThrough==='string'&&Number.isFinite(Date.parse(value.manaverseRecoveredThrough))&&Date.parse(value.manaverseRecoveredThrough)<=validationAt?{manaverseRecoveredThrough:value.manaverseRecoveredThrough}:{}),
  ...(isRecord(value)&&value.residentLessons?{residentLessons:validateResidentLessons(value.residentLessons)}:{}),
  ...(isRecord(value)&&value.townPlaceRoutines?{townPlaceRoutines:validateTownPlaceRoutines(value.townPlaceRoutines,validateResidentTownProjects(value.residentTownProjects,validateTownEconomy(value.economy).processed).uses)}:{}),
  ...(isRecord(value)&&value.residentTownProjects?{residentTownProjects:validateResidentTownProjects(value.residentTownProjects,validateTownEconomy(value.economy).processed)}:{}),
  ...(isRecord(value)&&value.newsFollowups?{newsFollowups:validateNewsFollowups(value.newsFollowups)}:{}),
  ...(isRecord(value)&&value.smallNews?{smallNews:validateSmallNews(value.smallNews)}:{}),
  ...(isRecord(value)&&value.milestones?{milestones:validateMilestones(value.milestones)}:{}),
  ...(isRecord(value)&&value.gentleCheckins?{gentleCheckins:validateGentleCheckins(value.gentleCheckins)}:{}),
  ...(isRecord(value)&&value.quietCompany?{quietCompany:validateQuietCompany(value.quietCompany)}:{}),
  ...(isRecord(value)&&value.creationRecalls?{creationRecalls:validateCreationShares(value.creationRecalls)}:{}),
  ...(isRecord(value)&&value.creationShares?{creationShares:validateCreationShares(value.creationShares,[...personalGoals,...collaborativeGoals(characterGatherings)])}:{}),
  ...(isRecord(value)&&value.favorFollowups?{favorFollowups:validateFavorFollowups(value.favorFollowups)}:{}),
  ...(isRecord(value)&&value.friendshipRepair?{friendshipRepair:validateFriendshipRepair(value.friendshipRepair,characterGatherings)}:{}),
  ...(isRecord(value)&&value.workforcePhoneState?{workforcePhoneState:validateWorkforcePhoneState(value.workforcePhoneState,workforcePhone)}:{}),
  ...(phoneMessages.length?{phoneMessages}:{}),
  ...(isRecord(value)&&value.aiPhone===true?{aiPhone:true as const}:{}),
  ...(petBotMemory.length?{petBotMemory}:{}),
  ...(rawEffects?{effectStats}:{}),
  ...(typeof energy==='number'&&Number.isInteger(energy)&&energy>=0&&energy<=100?{energy}:{}),
  ...(sleep?{sleep}:{}),...(skipSleepNight?{skipSleepNight}:{}),
   ...(Object.keys(furnitureUses).length?{furnitureUses}:{}),...(craftedFramedPages.length?{craftedFramedPages}:{}),...(craftedPageCharms.length?{craftedPageCharms}:{})};
}
export function loadRoom():RoomState {
 try{
  const loadTime=new Date().toISOString(),stored=JSON.parse(readStored(ROOM_KEY)??'null'),room=validateRoom(stored,loadTime,loadTime);
  const archived=mergeTownChronicle(room.townChronicle,buildTownChronicle(room));
  const knownChronicleIds=new Set((room.townChronicle??[]).map(entry=>entry.id));
  const chronicleChanged=archived.length!==(room.townChronicle?.length??0)||archived.some(entry=>!knownChronicleIds.has(entry.id));
  if(chronicleChanged)room.townChronicle=archived;
  if(room.placements){
   const placements=room.placements;
   const placed=roomCatalog(room.shop).filter(piece=>placements[piece.id]);
   const previous={...placements};
   for(const piece of placed)delete placements[piece.id];
   for(const piece of placed){
    const offset=previous[piece.id];
    for(const candidate of [offset,...roomCatalogOffsets(piece,offset)]){
     placements[piece.id]={...candidate,...(offset.mirrored?{mirrored:true as const}:{})};
     if(!roomPlacementProblem(piece.id,arrangedRoom(placements,room.shop)))break;
     delete placements[piece.id];
    }
   }
  }
  const location=roomPoint(room.position);
  // Furniture can move between layouts without invalidating an older backup.
  room.position=roomPosition(location.x,location.y,arrangedRoom(room.placements,room.shop));
  // Persist the current resident roster once so a later app update can distinguish
  // genuinely new arrivals from residents who were already here before this feature.
  const storedResidents=isRecord(stored)&&isRecord(stored.apartmentLife)&&Array.isArray(stored.apartmentLife.knownResidentIds)?stored.apartmentLife.knownResidentIds:[];
  const rosterChanged=room.apartmentLife?.knownResidentIds.some(id=>!storedResidents.includes(id))??false;
  if(chronicleChanged||rosterChanged||!isRecord(stored))saveRoom(room);
  return room;
 }
 catch{const now=new Date().toISOString();return validateRoom(null,now,now);}
}
export function saveRoom(state:RoomState){
 const next=validateRoom(state);
 try{
  const previous=JSON.parse(readStored(ROOM_KEY)??'null');
  next.townChronicle=mergeTownChronicle(previous?.townChronicle,next.townChronicle??[]);
 }catch{/* A damaged earlier save must not block the current save. */}
 next.townChronicle=mergeTownChronicle(next.townChronicle,buildTownChronicle(next));
 // Speech may finish while a scene still holds an earlier snapshot. Retain only
 // recall timing for memories that snapshot still contains; never restore deleted memories.
 try{
  const previous=validateSharedMemories(JSON.parse(readStored(ROOM_KEY)??'null')?.sharedMemories);
  const recallTimes=new Map(previous.map(memory=>[memory.id,memory.lastRecallOfferedAt]));
  next.sharedMemories=next.sharedMemories?.map(memory=>{
   const stamp=recallTimes.get(memory.id);
   return stamp&&Date.parse(stamp)>Date.parse(memory.lastRecallOfferedAt??'1970-01-01')?{...memory,lastRecallOfferedAt:stamp}:memory;
  });
 }catch{/* A damaged earlier save must not prevent saving current state. */}
 writeStored(ROOM_KEY,JSON.stringify(next));
 state.townChronicle=next.townChronicle;
}




