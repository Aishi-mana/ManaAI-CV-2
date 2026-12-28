import {advanceSharedTownEvent,advanceSharedTownEvents,sharedEventDefinitions,validateSharedTownEvents,type SharedTownEvent} from './sharedTownEvents';
import {isRecord} from './validation';
import {journalClock,validTimeZone} from './clock';
import {readStored,writeStored} from './persistence';
import {roomSleepNight,type RoomState} from './companionRoom';
import {manaRoutine,residentOutingSlot} from './manaverseRoutine';
import {townWeather,weatherNeedsShelter,weatherShelterDestination,DEFAULT_TOWN_WEATHER} from './townWeather';
import {workforcePlan} from './workforce';
import {mobileResidentIds,type MobileResidentId,residentProfiles} from './residentProfiles';
import {manaverseDoorways} from './manaversePassage';
import {pendingVisitRequest,pendingHostVisit} from './roomPhone';
import type {ManaverseArea} from '../components/ManaverseMap';
import {advanceOfflineCafeMeals,advanceOfflineCommunityGarden,advanceOfflinePersonalProjects,advanceOfflineResidentEncounters,advanceTownContinuity,synchronizeOfflineActivityTimeline,type OfflineResidentEncounter} from './townContinuity';
import {economyActors,economyPatch,postCoins,roomEconomy,type EconomyActor} from './townEconomy';
import {marketCatalog,validateMarket} from './marketShops';
import {validateResidentNeeds} from './residentNeeds';
import {isTownCharacter,townCharacterIds,townCharacterName,type TownCharacter} from './townCharacters';
import {townProjectDefinitions,validateResidentTownProjects} from './residentTownProjects';
import {rememberSharedActivity,validateSharedMemories,type SharedMemory} from './residentRelationships';
import {characterWindowAvailable,gatheringPlanWindowAvailable,gatheringParticipants,type CharacterGathering} from './characterGatherings';
import {commitmentWindowAvailable} from './residentCommitments';
import {isDestinationGroup} from './destinationGroupSafety';
import {validateTownEvents,type CustomTownEvent} from './townEvents';
import {townGoalChoice,validateTownPersonalGoals} from './townPersonalGoals';
import {advanceCommunityGarden,assignGroupGardenTasks,completeGroupGardenTasks,validateCommunityGarden,type GardenOfflineWork} from './communityGarden';
import {validateBeachJournal} from './beachActivities';
import {interruptOpenCafeMealsAtCheckpoint} from './cafeKitchen';
import {wardrobeItem} from './wardrobeCatalog';
import {offlineRoutineActivityText,validateOfflineRoutineActions} from './offlineRoutineActions';
import {mergeOfflineActivityTimeline,offlineTimelineEntry,offlineTimelineOverlaps} from './offlineActivityTimeline';
import {afternoonWindow,validateResidentAfternoons} from './residentAfternoons';
import {isDestinationOuting,isOutdoorDestinationOuting,validDestinationOuting} from './residentDestinationOutings';
import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';

export const MANAVERSE_CHECKPOINT_EVENT='mana:manaverse-checkpoint';
export const MANAVERSE_RETURN_KEY='mana.manaverse-return.v1';
export const MIN_MANAVERSE_AWAY_MS=5*60_000;
export type ReturnTargets={mana:ManaverseArea;luna:ManaverseArea;lyra:ManaverseArea}&Partial<Record<MobileResidentId,ManaverseArea>>;
export type AwayActivityKind='wage'|'allowance'|'purchase'|'meal'|'snack'|'drink'|'routine'|'project'|'garden'|'gathering'|'encounter'|'town-event'|'missed-gathering'|'expired-visit'|'interruption';
export type AwayActivity={id:string;at:string;kind:AwayActivityKind;text:string};
export type AwayIntentionProgress={id:string;owner:TownCharacter;title:string;sessions:number;progress:number;target:number;completed:boolean;lastAt:string};
export type AwayReport={from:string;to:string;timeZone:string;energyAdded:number;missedGatherings:number;completedGatherings:number;completedTownEvents?:number;expiredVisits:number;offlineProjectSessions:number;offlinePersonalProjectSessions?:number;offlineGardenActions?:number;offlineCafeMeals?:number;offlineInterruptedMeals?:number;offlineResidentEncounters?:number;offlineRoutineActions?:number;offlineIntentions?:AwayIntentionProgress[];activityCount:number;activities:AwayActivity[];targets:ReturnTargets;sleeping:boolean;zoneChanged:boolean;dismissed?:true};
export type ManaverseReturnState={checkpoint?:{at:string;timeZone:string};report?:AwayReport};
const areas:string[]=Array.from(new Set(manaverseDoorways.flatMap(([from,,to])=>[from,to])));
const stamp=(value:unknown):value is string=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const activityKinds:AwayActivityKind[]=['wage','allowance','purchase','meal','snack','drink','routine','project','garden','gathering','encounter','town-event','missed-gathering','expired-visit','interruption'];
const awayActivityLimit=48;
const awaySharedMemoryLimit=24;
const characterName=(id:EconomyActor)=>id==='aishi'?'Aishi':townCharacterName(id as TownCharacter);
function rememberRecordedOfflineExperiences(room:RoomState,from:number,to:number,newMealIds:ReadonlySet<string>,newProjectIds:ReadonlySet<string>,newGatheringIds:ReadonlySet<string>,newTownEventIds:ReadonlySet<string>){
 const economy=roomEconomy(room),market=validateMarket(room.market,economy),needs=validateResidentNeeds(room.needs,market,economy),experiences:{id:string;at:string;activity:string;outcome:string;participants:SharedMemory['with'][]}[]=[];
 for(const meal of needs.homeMeals)if(newMealIds.has(meal.id)&&meal.actor!==meal.chef&&Date.parse(meal.at)>=Math.max(from,to-30*24*60*60_000)&&Date.parse(meal.at)<=to){
  experiences.push({id:`offline-meal:${meal.id}`,at:meal.at,activity:'shared home meal',outcome:`We shared a home meal: ${characterName(meal.actor)} ate food prepared by ${characterName(meal.chef)}.`,participants:[meal.actor,meal.chef]});
 }
 const projects=validateResidentTownProjects(room.residentTownProjects,economy.processed);
 for(const project of [projects.project,projects.wayfinding])if(project)for(const session of project.offlineSessions??[]){
  const stage=townProjectDefinitions[project.definition].stages[session.stage];
  if(stage&&newProjectIds.has(session.id)&&Date.parse(session.completedAt)>=Math.max(from,to-30*24*60*60_000)&&Date.parse(session.completedAt)<=to)experiences.push({id:`offline-project:${session.id}`,at:session.completedAt,activity:'shared town project work',outcome:`We worked together on “${stage.title}” for the ${townProjectDefinitions[project.definition].title}. Our session completed that stage; it does not record a separate finished object.`,participants:session.team});
 }
 for(const plan of room.characterGatherings??[])if(newGatheringIds.has(plan.id)&&plan.status==='completed'&&plan.completedAt&&Date.parse(plan.completedAt)>=Math.max(from,to-30*24*60*60_000)&&Date.parse(plan.completedAt)<=to){
  const people=gatheringParticipants(plan);let activity:string,outcome:string;
  if(plan.groupActivity==='beach-care'){activity='agreed Shellglass Beach clean-up';outcome='We completed our agreed supervised clean-up, clearing only the three visible paper scraps beside the beach path. No swimming, shell collection or wider cleanup was recorded.';}
  else if(plan.groupActivity==='beach'){activity=plan.kind==='sketch'?'agreed shoreline sketch outing':'agreed dry-land beach outing';outcome=plan.kind==='sketch'?'We spent our agreed time sketching the shoreline on dry land. No swimming or collected items were recorded.':'We spent our agreed time together on a dry-land beach outing. No swimming or collected items were recorded.';}
  else if(plan.groupActivity==='market'){activity=plan.kind==='sketch'?'agreed market sketch outing':'agreed market browsing trip';outcome=plan.kind==='sketch'?'We spent our agreed time sketching market details. No purchases, gifts or carried items were recorded.':'We spent our agreed time browsing Lantern Market together. No purchases, gifts or carried items were recorded.';}
  else if(plan.groupActivity==='garden'){activity='agreed Community Garden visit';outcome='We visited the Community Garden together and looked at the beds. No tending, harvest or crop changes were recorded.';}
  else if(plan.groupActivity==='park-walk'){activity='agreed quiet park-path walk';outcome=plan.groupCollaboration?.activity==='walk'?`We walked together along the familiar daytime path from the pond toward the east path. The group saved the shared digital walk-note “${plan.groupCollaboration.title}” from planned reflections, not observations; the path and map did not change. No items were collected.`:'We walked together along the familiar daytime path from the pond toward the east path. No items were collected.';}
  else if(plan.kind==='cafe'){activity='agreed café catch-up';outcome='We met for our already agreed café catch-up. No order, meal or exact conversation was recorded.';}
  else if(plan.groupVenue==='workshop'){activity='agreed Workshop sketch-planning time';outcome='We spent our agreed time sketch-planning together at the public Second Street Workshop. No physical craft, lesson or finished object was recorded.';}
  else if(plan.groupVenue==='town-square'){activity='agreed Town Square sketching time';outcome='We spent our agreed time sketching together in the public Town Square. No finished artwork or physical craft was recorded.';}
  else if(plan.groupVenue==='town-hall'&&plan.kind==='read'){activity='agreed Town Hall reading circle';outcome='We spent our agreed time reading together inside the public Town Hall. No book title or exact conversation was recorded.';}
  else if(plan.groupVenue==='town-hall'){activity='agreed Town Hall sketch practice';outcome='We spent our agreed time practicing sketching inside the public Town Hall. No finished artwork or physical craft was recorded.';}
  else if(plan.groupVenue==='lyra-library'&&plan.kind==='read'){activity='agreed reading time at Lyra’s Library';outcome='We spent our agreed time reading together at Lyra’s Library. No book title or exact conversation was recorded.';}
  else if(plan.groupVenue==='lyra-library'){activity='agreed sketching time at Lyra’s Library';outcome='We spent our agreed time sketching together at Lyra’s Library. No finished artwork or exact conversation was recorded.';}
  else if(plan.groupVenue==='coast-apartment-lobby'&&plan.kind==='read'){activity='agreed reading circle in the Coast Lane lounge';outcome='We spent our agreed time reading together in the public Coast Lane lounge. No book title, exact conversation or private apartment visit was recorded.';}
  else if(plan.groupVenue==='coast-apartment-lobby'){activity='agreed sketching time in the Coast Lane lounge';outcome='We spent our agreed time sketching in the public Coast Lane lounge. No private apartment visit or finished artwork was recorded.';}
  else if(plan.groupVenue==='reading-pavilion'&&plan.kind==='read'){activity='agreed Reading Pavilion reading session';outcome='We spent our agreed time reading together at the Reading Pavilion. No book title or exact conversation was recorded.';}
  else if(plan.groupVenue==='reading-pavilion'){activity='agreed Reading Pavilion sketching session';outcome='We spent our agreed time sketching together at the Reading Pavilion. No finished artwork or exact conversation was recorded.';}
  else if(plan.kind==='read'){activity='agreed park reading time';outcome='We spent our agreed time reading together at the park. No book title or exact conversation was recorded.';}
  else{activity='agreed park sketching time';outcome='We spent our agreed time sketching together at the park. No finished artwork or exact conversation was recorded.';}
  experiences.push({id:`offline-gathering:${plan.id}`,at:plan.completedAt,activity,outcome,participants:people});
 }
 for(const event of validateSharedTownEvents(room.sharedTownEvents))if(newTownEventIds.has(event.id)&&event.status==='completed'&&event.completedAt&&event.attendees?.length){
  const definition=sharedEventDefinitions[event.definition],venue=event.venue==='cafe'?'inside the Coffee Shop':event.venue==='park'?'in the park':'in Town Square',attendees=event.attendees.filter((id):id is TownCharacter=>id!=='aishi');
  experiences.push({id:`offline-town-event:${event.id}`,at:event.completedAt,activity:'shared town celebration',outcome:`We attended the ${definition.title} ${venue} with ${attendees.map(townCharacterName).join(', ')}. ${definition.completionFact??'The recorded preparations were ready for the celebration.'}`,participants:attendees});
 }
 let memories=validateSharedMemories(room.sharedMemories);
 experiences.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
 for(const experience of experiences.slice(-awaySharedMemoryLimit))memories=rememberSharedActivity(memories,experience.id,experience.activity,experience.outcome,experience.participants,new Date(experience.at));
 return memories;
}
function recordedAwayActivities(room:RoomState,from:number,to:number,timeZone:string,offlineEncounters:readonly OfflineResidentEncounter[]=[]):{activities:AwayActivity[];activityCount:number}{
 const entries:AwayActivity[]=[],seen=new Set<string>(),inWindow=(at:unknown)=>stamp(at)&&Date.parse(at)>=from&&Date.parse(at)<=to;
 const add=(id:string,at:string,kind:AwayActivityKind,text:string)=>{if(!id||seen.has(id)||!inWindow(at))return;seen.add(id);entries.push({id,at,kind,text:text.slice(0,220)});};
 const economy=roomEconomy(room),market=validateMarket(room.market,economy),itemName=(id:string)=>marketCatalog.find(item=>item.id===id)?.name??'a market item';
 const purchases=new Map(market.purchases.map(purchase=>[purchase.id,purchase]));
 const needs=validateResidentNeeds(room.needs,market,economy);
 const wageGroups=new Map<string,{actor:EconomyActor;day:string;amount:number;count:number;at:string}>();
 for(const receipt of economy.receipts){
  if(!inWindow(receipt.at))continue;
  if(receipt.id.startsWith('wage:')&&economyActors.includes(receipt.to as EconomyActor)){
   const actor=receipt.to as EconomyActor,day=journalClock(new Date(receipt.at),timeZone).date,key=`${actor}:${day}`,group=wageGroups.get(key)??{actor,day,amount:0,count:0,at:receipt.at};
   group.amount+=receipt.amount;group.count++;if(Date.parse(receipt.at)>Date.parse(group.at))group.at=receipt.at;wageGroups.set(key,group);
  }else if(receipt.id.startsWith('allowance:')&&economyActors.includes(receipt.to as EconomyActor)){
   add(`receipt:${receipt.id}`,receipt.at,'allowance',`${characterName(receipt.to as EconomyActor)} received ${receipt.amount} coins in weekly allowance.`);
  }
 }
 for(const group of wageGroups.values())add(`wages:${group.actor}:${group.day}`,group.at,'wage',`${characterName(group.actor)} received ${group.amount} coins in ${group.count} scheduled wage ${group.count===1?'payment':'payments'}.`);
 for(const purchase of market.purchases)if(inWindow(purchase.at))add(`market:${purchase.id}`,purchase.at,'purchase',`${characterName(purchase.buyer)} bought ${itemName(purchase.item)} for ${purchase.price} coins.`);
 for(const purchase of room.wardrobe?.purchases??[])if(inWindow(purchase.at)){
  const item=wardrobeItem(purchase.item),buyer=characterName(purchase.buyer),owner=purchase.owner===purchase.buyer?'':` for ${characterName(purchase.owner)}`;
  add(`wardrobe:${purchase.id}`,purchase.at,'purchase',`${buyer} bought ${item?.name??'an outfit'}${owner} at Thread & Tide for ${purchase.price} coins.`);
 }
 for(const meal of needs.homeMeals)if(inWindow(meal.at))add(`meal:${meal.id}`,meal.at,'meal',`${characterName(meal.actor)} ate a home meal prepared by ${characterName(meal.chef)}.`);
 for(const meal of validateCommunityGarden(room.garden).kitchen?.meals??[])if(meal.offlineFinishedAt)add(`cafe-meal:${meal.id}`,meal.offlineFinishedAt,'meal',`${characterName(meal.actor)} finished a previously served café portion while the town was away.`);
 for(const meal of validateCommunityGarden(room.garden).kitchen?.meals??[])if(meal.interruptedAt)add(`cafe-interruption:${meal.id}`,meal.interruptedAt,'interruption',`${characterName(meal.actor)}’s café meal was interrupted when the town closed; it was not recorded as finished.`);
 for(const snack of needs.snacksEaten)if(inWindow(snack.at))add(`snack:${snack.id}`,snack.at,'snack',`${characterName(snack.actor)} ate ${itemName(purchases.get(snack.purchaseId)?.item??'')}.`);
 for(const drink of needs.drinksTaken)if(inWindow(drink.at)){
  const purchase=drink.purchaseId?purchases.get(drink.purchaseId):undefined,detail=drink.source==='home-water'?'water at home':drink.source==='cafe'?'herbal fruit tea at the café':purchase?itemName(purchase.item):'a drink';
  add(`drink:${drink.id}`,drink.at,'drink',`${characterName(drink.actor)} had ${detail}.`);
 }
 for(const action of validateOfflineRoutineActions(room.offlineRoutineActions))add(action.id,action.at,'routine',offlineRoutineActivityText(action));
 for(const plan of validateResidentAfternoons(room.residentAfternoons,room.smallNews).plans)if(plan.status==='completed'&&plan.endedAt&&plan.arrivedAt&&isDestinationOuting(plan.choice.area)&&validDestinationOuting(plan.owner,plan.choice as unknown as Record<string,unknown>)){
  const place=({beach:'the beach',market:'Lantern Market',square:'Town Square','community-garden':'the Community Garden','town-hall':'Town Hall',workshop:'the Workshop'} as const)[plan.choice.area as 'beach'|'market'|'square'|'community-garden'|'town-hall'|'workshop'];
  add(`afternoon:${plan.id}`,plan.endedAt,'routine',`${townCharacterName(plan.owner)} spent some quiet solo time at ${place}.`);
 }
 const projects=validateResidentTownProjects(room.residentTownProjects,economy.processed);
 for(const project of [projects.project,projects.wayfinding])if(project)for(const session of project.offlineSessions??[]){
  const stage=townProjectDefinitions[project.definition].stages[session.stage];
  if(stage)add(`project:${session.id}`,session.completedAt,'project',`${session.team.map(id=>townCharacterName(id)).join(' and ')} completed “${stage.title}” for the ${townProjectDefinitions[project.definition].title}.`);
 }
 for(const goal of validateTownPersonalGoals(room.personalGoals))for(const session of goal.sessions??[])if(session.action.startsWith('offline-')){
  const choice=townGoalChoice(goal),activity=choice.activity.replace('shared-',''),progress=(goal.sessions??[]).findIndex(saved=>saved.eventId===session.eventId)+1;
  add(`personal-project:${goal.id}:${session.eventId}`,session.at,'project',`${townCharacterName(goal.owner)} completed a scheduled solo ${activity} session for “${choice.title}” (${progress}/${choice.target}). No separate finished creation was recorded.`);
 }
 for(const work of validateCommunityGarden(room.garden).offlineWork??[])add(`garden:${work.id}`,work.at,'garden',`${townCharacterName(work.actor)} ${work.fact} during an available park break.`);
 for(const plan of room.characterGatherings??[])if(plan.status==='completed'&&plan.completedAt&&inWindow(plan.completedAt)){
  const cafe=plan.kind==='cafe'&&(!plan.groupActivity||plan.groupActivity==='lunch'),townSquare=plan.groupVenue==='town-square',townHall=plan.groupVenue==='town-hall',pavilion=plan.groupVenue==='reading-pavilion',apartmentLounge=plan.groupVenue==='coast-apartment-lobby',park=(plan.kind==='read'||plan.kind==='sketch')&&(!plan.groupActivity||plan.groupActivity==='park'||plan.groupActivity==='park-walk'||plan.groupActivity==='creative')&&!['reading-pavilion','lyra-library','coast-apartment-lobby','workshop','town-square','town-hall'].includes(String(plan.groupVenue)),garden=plan.groupActivity==='garden',beach=plan.groupActivity==='beach',beachCare=plan.groupActivity==='beach-care',market=plan.groupActivity==='market';
  if(!cafe&&!park&&!garden&&!beach&&!beachCare&&!market&&!townSquare&&!townHall&&!pavilion&&!apartmentLounge)continue;
  const people=gatheringParticipants(plan),activity=townSquare?'Town Square sketch afternoon':townHall?(plan.kind==='read'?'Town Hall reading circle':'Town Hall sketch afternoon'):pavilion?(plan.kind==='read'?'Reading Pavilion reading circle':'Reading Pavilion sketch afternoon'):apartmentLounge?(plan.kind==='read'?'Coast Lane shared-lounge reading circle':'Coast Lane shared-lounge sketch afternoon'):beachCare?'supervised Shellglass Beach clean-up':beach?'dry-land beach outing':market?'market browsing trip':garden?'Community Garden visit':plan.groupActivity==='park-walk'?'quiet park-path walk':cafe?'café catch-up':plan.kind==='read'?'park reading meetup':'park sketching meetup',limit=beachCare?'Only the three visible paper scraps beside the path were cleared; no swimming, shell collection or wider cleanup was recorded.':apartmentLounge?(plan.kind==='read'?'No book title, exact conversation or private apartment visit was recorded.':'No private apartment visit, finished artwork or physical craft was recorded.'):beach?'No swimming or collected items were recorded.':market?'No purchases, gifts or carried items were recorded.':garden?'No tending, harvest or crop changes were recorded.':plan.groupActivity==='park-walk'?'No items were collected.':cafe?'No meal, purchase or specific conversation was recorded.':plan.kind==='read'?'No book title or specific conversation was recorded.':'No finished artwork or specific conversation was recorded.';
  const pageActivity=plan.groupCollaboration?.activity??plan.collaboration?.activity,pageResult=pageActivity?` The pre-agreed digital ${pageActivity==='read'?'reading reflection':pageActivity==='walk'?'park-walk note':'sketch'} page was saved using only its attending contributors’ own lines; ${pageActivity==='walk'?'it records possible things to notice, not observations, and does not change the route or map. ':pageActivity==='read'?'no book content was recorded. ':'no physical item was added.'}`:'';add(`gathering:${plan.id}`,plan.completedAt,'gathering',`${people.map(id=>townCharacterName(id)).join(' and ')} completed their agreed ${activity}. ${limit}${pageResult}`);
 }
 for(const event of validateSharedTownEvents(room.sharedTownEvents))if(event.status==='completed'&&event.completedAt&&event.attendees?.length&&inWindow(event.completedAt)){
  const definition=sharedEventDefinitions[event.definition],attendees=event.attendees.filter((id):id is TownCharacter=>id!=='aishi');
  add(`town-event:${event.id}`,event.completedAt,'town-event',`${attendees.map(townCharacterName).join(', ')} attended the ${definition.title}. ${definition.completionFact??'Its recorded preparations were ready.'}`);
 }
 for(const encounter of offlineEncounters)if(inWindow(encounter.at)){
  const place=({park:'the park','community-garden':'the Community Garden',beach:'the beach',market:'Lantern Market',cafe:'the Coffee Shop',library:'Lyra’s Library',square:'Town Square','coast-apartments':'the Coast Lane lobby',workshop:'the Second Street Workshop','town-hall':'Town Hall'} as const)[encounter.area];
  add(`away:${encounter.id}`,encounter.at,'encounter',`${encounter.participants.map(townCharacterName).join(' and ')} crossed paths in ${place} during overlapping scheduled free time. No conversation or specific activity was recorded.`);
 }
 for(const plan of room.characterGatherings??[])if(plan.status==='cancelled'&&plan.reason==='The app was away before this gathering could finish.'){
  const people=[...new Set([plan.host,...(plan.group?plan.guests??[]:[plan.guest])])];
  add(`missed:${plan.id}`,plan.startsAt,'missed-gathering',`A scheduled gathering for ${people.map(id=>townCharacterName(id)).join(' and ')} was marked missed while the town was away.`);
 }
 for(const message of room.phoneMessages??[])if(message.expiredAt&&['visit-request','beanbag-request','home-invite','host-invite','library-story-invite'].includes(message.kind)&&inWindow(message.expiredAt))add(`expired-visit:${message.contact}:${message.at}`,message.expiredAt,'expired-visit',`A home-visit request from ${townCharacterName(message.contact)} expired while the town was away.`);
 entries.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
 return {activities:entries.slice(-awayActivityLimit),activityCount:entries.length};
}
function localMinute(date:string,time:string,timeZone:string){
 const from=Date.parse(`${date}T00:00:00Z`)-18*60*60_000,to=from+60*60*60_000;
 for(let at=from;at<=to;at+=60_000){const clock=journalClock(new Date(at),timeZone);if(clock.date===date&&clock.time===time)return at;}
 return undefined;
}
function completePreparedOfflineTownEvents(events:readonly SharedTownEvent[],townEvents:readonly CustomTownEvent[],from:number,to:number,timeZone:string,weather:RoomState['weather'],zoneChanged:boolean){
 const source=validateSharedTownEvents(events),completed=new Set<string>();if(zoneChanged)return {events:source,completed};
 const dateCounts=new Map<string,number>();for(const event of source)if(event.status!=='missed')dateCounts.set(event.date,(dateCounts.get(event.date)??0)+1);
 const usedDates=new Set<string>();
 for(const saved of source.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt))){
  if(!['preparing','ready','gathering'].includes(saved.status)||Date.parse(saved.createdAt)>from||saved.date<journalClock(new Date(from),timeZone).date||saved.date>journalClock(new Date(to),timeZone).date||dateCounts.get(saved.date)!==1||townEvents.some(event=>event.date===saved.date&&event.start<'20:00'&&event.end>'18:00')||usedDates.has(saved.date))continue;
  const definition=sharedEventDefinitions[saved.definition],start=localMinute(saved.date,'18:00',timeZone);if(!definition||start===undefined||start<from)continue;
  const duration=definition.durationMs??(saved.definition==='autumn-harvest'?120_000:40_000),arrivalWindowEnd=start+10*60_000,finish=arrivalWindowEnd+duration;if(finish>to)continue;
  if(saved.tasks.length!==definition.tasks.length||!saved.tasks.every(task=>task.completedAt&&Date.parse(task.completedAt)<=from))continue;
  if(definition.food&&!saved.supper)continue;
  // The live event assigns the full resident cast to the venue. Only Aishi requires
  // his own visible, stationary attendance, so his RSVP never creates offline credit.
  let prepared=advanceSharedTownEvent(saved,{date:saved.date,time:'18:00'},weatherNeedsShelter(townWeather(journalClock(new Date(start),timeZone),weather??DEFAULT_TOWN_WEATHER)));
  if(prepared.status!=='gathering'||!prepared.venue)continue;
  for(let at=start+5*60_000;at<finish;at+=5*60_000)if(weatherNeedsShelter(townWeather(journalClock(new Date(at),timeZone),weather??DEFAULT_TOWN_WEATHER)))prepared={...prepared,venue:'cafe'};
  if(weatherNeedsShelter(townWeather(journalClock(new Date(finish),timeZone),weather??DEFAULT_TOWN_WEATHER)))prepared={...prepared,venue:'cafe'};
  const attendees=[...townCharacterIds];
  if(attendees.length<3||!(definition.requiredAttendees??['edda']).every(id=>attendees.includes(id)))continue;
  const result={...prepared,status:'completed' as const,completedAt:new Date(finish).toISOString(),attendees};
  const index=source.findIndex(event=>event.id===saved.id);if(index>=0){source[index]=result;completed.add(saved.id);usedDates.add(saved.date);}
 }
 return {events:source,completed};
}
function completeArrivedDestinationAfternoons(room:RoomState,timeZone:string,from:number,to:number,zoneChanged:boolean){
 const state=validateResidentAfternoons(room.residentAfternoons,room.smallNews);if(zoneChanged)return {room,completed:0};
 const events:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents)){const definition=sharedEventDefinitions[event.definition];if(definition)events.push({id:`shared:${event.id}`,title:definition.title,date:event.date,start:'18:00',end:'20:00'});}
 let timeline=room.offlineTimeline??[],completed=0;
 const plans=state.plans.map(plan=>{
  const childTownSquare=characterAges[plan.owner]<INDEPENDENT_MINOR_AGE&&plan.choice.area==='square';
  if(plan.status!=='doing'||!plan.arrivedAt||(characterAges[plan.owner]<INDEPENDENT_MINOR_AGE&&!childTownSquare)||!isDestinationOuting(plan.choice.area)||!validDestinationOuting(plan.owner,plan.choice as unknown as Record<string,unknown>))return plan;
  const start=Date.parse(plan.arrivedAt),duration=plan.choice.pose==='window'?30_000:60_000,end=start+duration,created=Date.parse(plan.createdAt),deadline=Date.parse(plan.deadline);
  // Arrival is saved while the resident is visibly at the destination. Children may finish only their familiar, no-cost Town Square pause; other child outings stay excluded.
  if(!Number.isFinite(start)||start<created||start>from||end<=from||end>to||start>deadline||end>deadline)return plan;
  if(!afternoonWindow(room,plan.owner,timeZone,events,new Date(start),end))return plan;
  if(isOutdoorDestinationOuting(plan.choice.area)){
   for(let at=start;at<end;at+=5*60_000)if(weatherNeedsShelter(townWeather(journalClock(new Date(at),timeZone),room.weather??DEFAULT_TOWN_WEATHER)))return plan;
   if(weatherNeedsShelter(townWeather(journalClock(new Date(end),timeZone),room.weather??DEFAULT_TOWN_WEATHER)))return plan;
  }
  if(offlineTimelineOverlaps(timeline,[plan.owner],start,end))return plan;
  const endedAt=new Date(end).toISOString(),entry=offlineTimelineEntry(`afternoon:${plan.id}`,'routine','completed',[plan.owner],plan.arrivedAt,endedAt);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);completed++;
  return {...plan,status:'completed' as const,endedAt};
 });
 return completed?{room:{...room,residentAfternoons:{...state,plans},offlineTimeline:timeline},completed}:{room,completed:0};
}
export function validateManaverseReturn(value:unknown):ManaverseReturnState{
 if(!isRecord(value))return {};
 const result:ManaverseReturnState={};
 if(isRecord(value.checkpoint)&&stamp(value.checkpoint.at)&&validTimeZone(value.checkpoint.timeZone))result.checkpoint={at:value.checkpoint.at,timeZone:value.checkpoint.timeZone};
 const r=value.report;
  if(isRecord(r)&&stamp(r.from)&&stamp(r.to)&&Date.parse(r.to)>Date.parse(r.from)&&validTimeZone(r.timeZone)&&typeof r.sleeping==='boolean'&&typeof r.zoneChanged==='boolean'&&isRecord(r.targets)&&['mana','luna','lyra'].every(id=>typeof (r.targets as Record<string,unknown>)[id]==='string'&&areas.includes((r.targets as Record<string,string>)[id]))&&['energyAdded','missedGatherings','expiredVisits'].every(key=>typeof r[key]==='number'&&Number.isFinite(r[key])&&Number(r[key])>=0)&&Number(r.energyAdded)<=35&&(r.completedGatherings===undefined||typeof r.completedGatherings==='number'&&Number.isFinite(r.completedGatherings)&&Number(r.completedGatherings)>=0)){
  const offlineProjectSessions=typeof r.offlineProjectSessions==='number'&&Number.isInteger(r.offlineProjectSessions)&&r.offlineProjectSessions>=0?Math.min(366,r.offlineProjectSessions):0,offlinePersonalProjectSessions=typeof r.offlinePersonalProjectSessions==='number'&&Number.isInteger(r.offlinePersonalProjectSessions)&&r.offlinePersonalProjectSessions>=0?Math.min(10000,r.offlinePersonalProjectSessions):0,offlineGardenActions=typeof r.offlineGardenActions==='number'&&Number.isInteger(r.offlineGardenActions)&&r.offlineGardenActions>=0?Math.min(366,r.offlineGardenActions):0,offlineCafeMeals=typeof r.offlineCafeMeals==='number'&&Number.isInteger(r.offlineCafeMeals)&&r.offlineCafeMeals>=0?Math.min(192,r.offlineCafeMeals):0,offlineInterruptedMeals=typeof r.offlineInterruptedMeals==='number'&&Number.isInteger(r.offlineInterruptedMeals)&&r.offlineInterruptedMeals>=0?Math.min(192,r.offlineInterruptedMeals):0,offlineResidentEncounters=typeof r.offlineResidentEncounters==='number'&&Number.isInteger(r.offlineResidentEncounters)&&r.offlineResidentEncounters>=0?Math.min(14,r.offlineResidentEncounters):0,offlineRoutineActions=typeof r.offlineRoutineActions==='number'&&Number.isInteger(r.offlineRoutineActions)&&r.offlineRoutineActions>=0?Math.min(20000,r.offlineRoutineActions):0,activities:AwayActivity[]=[];
  const offlineIntentions:AwayIntentionProgress[]=[],seenOfflineIntentions=new Set<string>();
  if(Array.isArray(r.offlineIntentions))for(const value of r.offlineIntentions.slice(-townCharacterIds.length))if(isRecord(value)&&typeof value.id==='string'&&value.id.length>0&&value.id.length<=220&&!seenOfflineIntentions.has(value.id)&&isTownCharacter(value.owner)&&typeof value.title==='string'&&value.title.trim()&&value.title.length<=120&&typeof value.sessions==='number'&&Number.isInteger(value.sessions)&&value.sessions>0&&value.sessions<=366&&typeof value.progress==='number'&&Number.isInteger(value.progress)&&value.progress>=value.sessions&&value.progress<=100&&typeof value.target==='number'&&Number.isInteger(value.target)&&value.target>=1&&value.target<=100&&value.progress<=value.target&&typeof value.completed==='boolean'&&value.completed===(value.progress===value.target)&&stamp(value.lastAt)){seenOfflineIntentions.add(value.id);offlineIntentions.push({id:value.id,owner:value.owner,title:value.title.trim(),sessions:value.sessions,progress:value.progress,target:value.target,completed:value.completed,lastAt:value.lastAt});}
  if(Array.isArray(r.activities))for(const value of r.activities.slice(-awayActivityLimit))if(isRecord(value)&&typeof value.id==='string'&&value.id.length>0&&value.id.length<=300&&stamp(value.at)&&activityKinds.includes(value.kind as AwayActivityKind)&&typeof value.text==='string'&&!!value.text.trim()&&value.text.length<=220&&!activities.some(item=>item.id===value.id))activities.push({id:value.id,at:value.at,kind:value.kind as AwayActivityKind,text:value.text.trim()});
  const activityCount=typeof r.activityCount==='number'&&Number.isInteger(r.activityCount)&&r.activityCount>=activities.length?Math.min(10000,r.activityCount):activities.length;
  result.report={from:r.from,to:r.to,timeZone:r.timeZone,energyAdded:r.energyAdded as number,missedGatherings:Math.floor(r.missedGatherings as number),completedGatherings:typeof r.completedGatherings==='number'?Math.min(10000,Math.floor(r.completedGatherings)):0,...(typeof r.completedTownEvents==='number'&&Number.isInteger(r.completedTownEvents)&&r.completedTownEvents>=0?{completedTownEvents:Math.min(10000,r.completedTownEvents)}:{}),expiredVisits:Math.floor(r.expiredVisits as number),offlineProjectSessions,...(offlinePersonalProjectSessions?{offlinePersonalProjectSessions}:{}),...(offlineGardenActions?{offlineGardenActions}:{}),...(offlineCafeMeals?{offlineCafeMeals}:{}),...(offlineInterruptedMeals?{offlineInterruptedMeals}:{}),...(offlineResidentEncounters?{offlineResidentEncounters}:{}),...(offlineRoutineActions?{offlineRoutineActions}:{}),...(offlineIntentions.length?{offlineIntentions}:{}),activityCount,activities,targets:{...Object.fromEntries(mobileResidentIds.flatMap(id=>isRecord(r.targets)&&typeof r.targets[id]==='string'&&areas.includes(r.targets[id] as string)?[[id,r.targets[id]]]:[])),mana:r.targets.mana as ManaverseArea,luna:r.targets.luna as ManaverseArea,lyra:r.targets.lyra as ManaverseArea},sleeping:r.sleeping,zoneChanged:r.zoneChanged,...(r.dismissed===true?{dismissed:true}:{})};
 }
 return result;
}
export function loadManaverseReturn(){try{return validateManaverseReturn(JSON.parse(readStored(MANAVERSE_RETURN_KEY)??'null'));}catch{return {};}}
export const saveManaverseReturn=(state:ManaverseReturnState)=>writeStored(MANAVERSE_RETURN_KEY,JSON.stringify(validateManaverseReturn(state)));
/** A bounded scheduled-rest allowance, never evidence of observed sleep or work. */
export function scheduledRestMinutes(from:number,to:number,timeZone:string,skipNight?:string){
 let at=Math.max(from,to-7*24*60*60_000),minutes=0;
 while(at<to&&minutes<480){
  const end=Math.min(to,(Math.floor(at/900_000)+1)*900_000),night=roomSleepNight(new Date((at+end)/2),timeZone);
  if(night&&night!==skipNight)minutes+=(end-at)/60_000;
  at=end;
 }
 return Math.min(480,minutes);
}
export function currentReturnTargets(room:RoomState,timeZone:string,now=new Date()):ReturnTargets{
 const clock=journalClock(now,timeZone),night=roomSleepNight(now,timeZone),shelter=weatherNeedsShelter(townWeather(clock,room.weather??DEFAULT_TOWN_WEATHER));
 const manaNight=!!night&&room.skipSleepNight!==night;
 const mana=manaNight?'bedroom':weatherShelterDestination(manaRoutine(clock).place,manaRoutine(clock).place,shelter);
 const resident=(id:'luna'|'lyra'):ManaverseArea=>{
  if(night)return id==='lyra'?'lyra-room':'luna-home';
  const target=residentOutingSlot(id,clock)?.place;
  return shelter&&target==='park'||!target?residentProfiles[id].home:target;
 };
 return {...Object.fromEntries(mobileResidentIds.map(id=>[id,workforcePlan(id,now,timeZone,shelter,room.officeLayout).area])),mana,luna:resident('luna'),lyra:resident('lyra')};
}
export function prepareManaverseReturn(room:RoomState,state:ManaverseReturnState,timeZone:string,now=new Date()){
 const checkpoint=state.checkpoint;
 // The room carries its own recovery watermark, including if the separate checkpoint write was interrupted.
 const recovered=Date.parse(room.manaverseRecoveredThrough??''),savedSimulationAt=Date.parse(room.townSimulationAt??''),from=checkpoint?Math.max(Date.parse(checkpoint.at),Number.isFinite(recovered)&&recovered<=now.getTime()?recovered:-Infinity):0;
 const elapsed=checkpoint?now.getTime()-from:0;
 if(!checkpoint||!Number.isFinite(elapsed)||elapsed<MIN_MANAVERSE_AWAY_MS)return {room,state,reconciled:false,targets:undefined as ReturnTargets|undefined};
 const zoneChanged=checkpoint.timeZone!==timeZone;
 const timelineTimeZone=zoneChanged?checkpoint.timeZone:timeZone;
 const activityFrom=Number.isFinite(savedSimulationAt)&&savedSimulationAt<=now.getTime()?Math.max(now.getTime()-366*24*60*60_000,Math.min(from,savedSimulationAt)):from;
 // Only records created by this catch-up gain memories; old evidence cannot recreate a memory someone deleted.
 const beforeEconomy=roomEconomy(room),beforeMarket=validateMarket(room.market,beforeEconomy),beforeNeeds=validateResidentNeeds(room.needs,beforeMarket,beforeEconomy),beforeMealIds=new Set(beforeNeeds.homeMeals.map(meal=>meal.id)),beforeInterruptedMealIds=new Set((validateCommunityGarden(room.garden).kitchen?.meals??[]).filter(meal=>!!meal.interruptedAt).map(meal=>meal.id));
 const beforeProjects=validateResidentTownProjects(room.residentTownProjects,beforeEconomy.processed),beforeOfflineIds=new Set([...(beforeProjects.project?.offlineSessions??[]),...(beforeProjects.wayfinding?.offlineSessions??[])].map(session=>session.id)),beforeGoalEvidence=new Map(validateTownPersonalGoals(room.personalGoals).map(goal=>[goal.id,new Set(goal.evidence)]));
 const offlineTownEvents=completePreparedOfflineTownEvents(room.sharedTownEvents??[],validateTownEvents(room.townEvents),from,now.getTime(),timeZone,room.weather,zoneChanged);
 room={...room,sharedTownEvents:offlineTownEvents.events};
 room={...room,townSimulationTimeZone:room.townSimulationTimeZone??checkpoint.timeZone};
 if(room.garden){
  const interrupted=interruptOpenCafeMealsAtCheckpoint(room.garden,new Date(from).toISOString());
  if(interrupted.mealIds.length){
   room={...room,garden:interrupted.garden};
   const kitchen=validateCommunityGarden(room.garden).kitchen;
   for(const id of interrupted.mealIds){
    const meal=kitchen?.meals.find(item=>item.id===id);if(!meal)continue;
    const payer=meal.payer??meal.actor,receiptId=`cafe:${meal.id}`,refundId=`cafe-refund:${meal.id}`,wallet=roomEconomy(room),receipt=wallet.receipts.find(item=>item.id===receiptId&&item.from===payer&&item.to==='cafe-till');
    if(receipt&&!wallet.processed.includes(refundId)){
     const refunded=postCoins(wallet,{id:refundId,from:'cafe-till',to:payer,amount:receipt.amount,note:'Refund for an interrupted café serving',at:new Date(from).toISOString()});
     if(refunded)room={...room,...economyPatch(room,refunded)};
    }
   }
  }
 }
 room=synchronizeOfflineActivityTimeline(room,timelineTimeZone,activityFrom,now.getTime());
 const offlineAfternoons=completeArrivedDestinationAfternoons(room,timeZone,from,now.getTime(),zoneChanged);room=offlineAfternoons.room;
 room=advanceTownContinuity(room,timeZone,now,true);
 const offlineCafe=zoneChanged?{room,completedMeals:0}:advanceOfflineCafeMeals(room,timeZone,from,now.getTime());
 room=synchronizeOfflineActivityTimeline(offlineCafe.room,timelineTimeZone,activityFrom,now.getTime());
 const offlinePersonal=zoneChanged?{room,completedSessions:0}:advanceOfflinePersonalProjects(room,timeZone,from,now.getTime());
 room=synchronizeOfflineActivityTimeline(offlinePersonal.room,timelineTimeZone,activityFrom,now.getTime());
 const offlineIntentions=validateTownPersonalGoals(room.personalGoals).flatMap(goal=>{
  const previous=beforeGoalEvidence.get(goal.id)??new Set<string>(),sessions=(goal.sessions??[]).filter(session=>!previous.has(session.eventId)&&Date.parse(session.at)>=from&&Date.parse(session.at)<=now.getTime());
  if(!sessions.length)return [];
  const choice=townGoalChoice(goal),latest=sessions.map(session=>session.at).sort().slice(-1)[0]!;return [{id:goal.id,owner:goal.owner,title:choice.title,sessions:sessions.length,progress:goal.evidence.length,target:choice.target,completed:!!goal.completedAt,lastAt:latest}];
 }).sort((a,b)=>a.lastAt.localeCompare(b.lastAt)).slice(-townCharacterIds.length);
 const afterEconomy=roomEconomy(room),afterMarket=validateMarket(room.market,afterEconomy),afterNeeds=validateResidentNeeds(room.needs,afterMarket,afterEconomy),newMealIds=new Set(afterNeeds.homeMeals.filter(meal=>!beforeMealIds.has(meal.id)).map(meal=>meal.id));
 const afterProjects=validateResidentTownProjects(room.residentTownProjects,afterEconomy.processed),afterOfflineSessions=[...(afterProjects.project?.offlineSessions??[]),...(afterProjects.wayfinding?.offlineSessions??[])],newProjectIds=new Set(afterOfflineSessions.filter(session=>!beforeOfflineIds.has(session.id)).map(session=>session.id)),offlineProjectSessions=newProjectIds.size;
 const energyAdded=zoneChanged?0:Math.max(0,Math.min(100-(room.energy??100),Math.floor(scheduledRestMinutes(from,now.getTime(),timeZone,room.skipSleepNight)/480*35)));
 const night=roomSleepNight(now,timeZone),sleeping=!!night&&room.skipSleepNight!==night;
 let missedGatherings=0,completedGatherings=0,expiredVisits=0;
 const savedPlans=room.characterGatherings??[],savedPlanById=new Map(savedPlans.map(plan=>[plan.id,plan]));
 const gatheringEvents:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents)){
  const definition=sharedEventDefinitions[event.definition];if(definition)gatheringEvents.push({id:`shared:${event.id}`,title:definition.title,date:event.date,start:'18:00',end:'20:00'});
 }
 let gatheringTimeline=room.offlineTimeline??[];
 const overlapsRecordedActions=(people:TownCharacter[],start:number,end:number)=>{
  if(offlineTimelineOverlaps(gatheringTimeline,people,start,end))return true;
  const present=(actor:EconomyActor)=>actor!=='aishi'&&people.includes(actor as TownCharacter),during=(at:string)=>Date.parse(at)>=start&&Date.parse(at)<end;
  if(afterMarket.purchases.some(p=>present(p.buyer)&&during(p.at))||afterNeeds.homeMeals.some(m=>(present(m.actor)||present(m.chef))&&during(m.at))||afterNeeds.snacksEaten.some(s=>present(s.actor)&&during(s.at))||afterNeeds.drinksTaken.some(d=>present(d.actor)&&during(d.at))||afterNeeds.foodGifts.some(g=>(present(g.giver)||people.includes(g.recipient))&&during(g.at))||afterNeeds.drinkGifts.some(g=>(present(g.giver)||people.includes(g.recipient))&&during(g.at))||afterNeeds.foodGiftDeclines.some(g=>(present(g.giver)||people.includes(g.recipient))&&during(g.at)))return true;
  for(const project of [afterProjects.project,afterProjects.wayfinding])if(project)for(const session of project.offlineSessions??[])if(session.team.some(id=>people.includes(id))&&during(session.completedAt))return true;
  return false;
 };
 const outdoorWeatherOkay=(start:number,end:number)=>{
  for(let at=start;at<end;at+=5*60_000)if(weatherNeedsShelter(townWeather(journalClock(new Date(at),timeZone),room.weather??DEFAULT_TOWN_WEATHER)))return false;
  return !weatherNeedsShelter(townWeather(journalClock(new Date(end),timeZone),room.weather??DEFAULT_TOWN_WEATHER));
 };
 const preparedGardenWork=(plan:CharacterGathering)=>{
  if(plan.groupActivity!=='garden-work'||!room.garden)return;
  const day=journalClock(new Date(plan.startsAt),timeZone).date,garden=advanceCommunityGarden(validateCommunityGarden(room.garden),day,room.weather??DEFAULT_TOWN_WEATHER),assignments=assignGroupGardenTasks(garden,day,gatheringParticipants(plan));
  return assignments?{day,garden,assignments}:undefined;
 };
 const eligibleOfflineGathering=(plan:CharacterGathering)=>{
   const start=Date.parse(plan.startsAt),end=Date.parse(plan.endsAt),created=Date.parse(plan.createdAt),people=gatheringParticipants(plan);
   const cafe=plan.kind==='cafe'&&(!plan.groupActivity||plan.groupActivity==='lunch'),apartmentLounge=plan.groupVenue==='coast-apartment-lobby',workshop=plan.groupVenue==='workshop',townSquare=plan.groupVenue==='town-square',townHall=plan.groupVenue==='town-hall',pavilion=plan.groupVenue==='reading-pavilion',park=(plan.kind==='read'||plan.kind==='sketch')&&(!plan.groupActivity||plan.groupActivity==='park'||plan.groupActivity==='park-walk'||plan.groupActivity==='creative')&&!['reading-pavilion','lyra-library','coast-apartment-lobby','workshop','town-square','town-hall'].includes(String(plan.groupVenue)),library=plan.groupVenue==='lyra-library',destination=isDestinationGroup(plan),garden=plan.groupActivity==='garden',gardenWork=plan.groupActivity==='garden-work',beach=plan.groupActivity==='beach',beachCare=plan.groupActivity==='beach-care',market=plan.groupActivity==='market';
    if(zoneChanged||plan.status!=='planned'||(!cafe&&!park&&!library&&!apartmentLounge&&!workshop&&!townSquare&&!townHall&&!pavilion&&!garden&&!gardenWork&&!beach&&!beachCare&&!market&&!destination)||plan.interestInvite||plan.favor||plan.promises?.length||plan.afterEvent||plan.change||!people.length||created>from||start<from||end>now.getTime())return false;
   if(gardenWork&&!preparedGardenWork(plan))return false;
   if(beachCare){
    const day=journalClock(new Date(start),timeZone).date,alreadyCleared=validateBeachJournal(room.beachJournal).records.some(record=>record.kind==='care'&&record.day===day),sameDayPlans=savedPlans.filter(other=>other.id!==plan.id&&other.groupActivity==='beach-care'&&other.status!=='cancelled'&&journalClock(new Date(other.startsAt),timeZone).date===day);
    if(alreadyCleared||sameDayPlans.length)return false;
   }
  if(plan.groupActivity?!gatheringPlanWindowAvailable(plan,timeZone,gatheringEvents):!characterWindowAvailable(people,plan.startsAt,plan.endsAt,timeZone,gatheringEvents))return false;
  if(!commitmentWindowAvailable(room,people,start,end,plan.id))return false;
   if((park||pavilion||garden||gardenWork||beach||beachCare||market||townSquare)&&!outdoorWeatherOkay(start,end))return false;
  if(overlapsRecordedActions(people,start,end))return false;
  return !savedPlans.some(other=>other.id!==plan.id&&other.status!=='cancelled'&&Date.parse(other.startsAt)<end&&Date.parse(other.endsAt)>start&&gatheringParticipants(other).some(id=>people.includes(id)));
 };
 const recoveredPlans=new Map<string,CharacterGathering>();
 for(const plan of [...savedPlans].sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))){
  if(eligibleOfflineGathering(plan)){
   const duration=plan.groupActivity==='creative'?90_000:60_000,completedAt=new Date(Math.min(Date.parse(plan.endsAt)-1_000,Date.parse(plan.startsAt)+duration)).toISOString();
   if(plan.groupActivity==='garden-work'){
    const prepared=preparedGardenWork(plan),result=prepared&&completeGroupGardenTasks(prepared.garden,{day:prepared.day,assignments:prepared.assignments},completedAt);
    if(!prepared||!result){missedGatherings++;recoveredPlans.set(plan.id,{...plan,status:'cancelled',reason:'The garden tasks were no longer available when the town resumed.'});continue;}
    const records:GardenOfflineWork[]=prepared.assignments.map((assignment,index)=>{const name=townCharacterName(assignment.actor),fact=result.facts[index]??'completed a garden task';return {id:`offline-group-garden:${plan.id}:${assignment.actor}`,actor:assignment.actor,task:assignment.task,day:prepared.day,at:new Date(Date.parse(completedAt)+index).toISOString(),fact:fact.startsWith(`${name} `)?fact.slice(name.length+1):fact};});
    room={...room,garden:{...result.state,offlineWork:[...(result.state.offlineWork??[]),...records].slice(-1024)}};
   }
   completedGatherings++;
   const completed={...plan,status:'completed' as const,startedAt:plan.startsAt,completedAt,...(plan.group?{attendees:gatheringParticipants(plan)}:{})};
   const entry=offlineTimelineEntry(plan.id,'gathering','completed',gatheringParticipants(plan),plan.startsAt,completedAt);if(entry)gatheringTimeline=mergeOfflineActivityTimeline(gatheringTimeline,[entry]);
   recoveredPlans.set(plan.id,completed);continue;
  }
  if(plan.status==='going'||plan.status==='planned'&&(Date.parse(plan.endsAt)<=now.getTime()||now.getTime()>Date.parse(plan.startsAt)+10*60_000)){
   missedGatherings++;recoveredPlans.set(plan.id,{...plan,status:'cancelled',reason:'The app was away before this gathering could finish.'});
  }
 }
 const characterGatherings=room.characterGatherings?.map(plan=>recoveredPlans.get(plan.id)??plan);
 if(characterGatherings)room={...room,characterGatherings,offlineTimeline:gatheringTimeline};
 const offlineGarden=zoneChanged?{room,completedActions:0}:advanceOfflineCommunityGarden(room,timeZone,from,now.getTime());
 room=synchronizeOfflineActivityTimeline(offlineGarden.room,timelineTimeZone,activityFrom,now.getTime());
 const offlineSocial=zoneChanged?{room,encounters:[] as OfflineResidentEncounter[]}:advanceOfflineResidentEncounters(room,timeZone,from,now.getTime());
 room=synchronizeOfflineActivityTimeline(offlineSocial.room,timelineTimeZone,activityFrom,now.getTime());
 const pending=[pendingVisitRequest(room.phoneMessages??[]),pendingHostVisit(room.phoneMessages??[])].filter(Boolean);
 const phoneMessages=room.phoneMessages?.map(message=>{
  if(!pending.some(request=>request?.at===message.at&&request.contact===message.contact&&request.kind===message.kind))return message;
  const due=Date.parse(message.scheduledFor??message.at);
  if(due>now.getTime()||now.getTime()-due<30*60_000)return message;
  expiredVisits++;return {...message,expiredAt:now.toISOString()};
 });
 const pondSketch=room.pondSketch?.status==='invited'?{...room.pondSketch,status:'deferred' as const,updatedAt:now.toISOString()}:room.pondSketch;
 const returnClock=journalClock(now,timeZone);
 const sharedTownEvents=room.sharedTownEvents?advanceSharedTownEvents(room.sharedTownEvents,returnClock,weatherNeedsShelter(townWeather(returnClock,room.weather??DEFAULT_TOWN_WEATHER))):undefined;
 const next:RoomState={...room,manaverseRecoveredThrough:now.toISOString(),...(sharedTownEvents?{sharedTownEvents}:{}),...(pondSketch?{pondSketch}:{}),...(energyAdded?{energy:(room.energy??100)+energyAdded}:{}),sleep:sleeping?{night:night!,startedAt:now.toISOString()}:undefined,...(phoneMessages?{phoneMessages}:{}),...(characterGatherings?{characterGatherings}:{})};
 const newGatheringIds=new Set((characterGatherings??[]).filter(plan=>plan.status==='completed'&&savedPlanById.get(plan.id)?.status==='planned'&&plan.completedAt&&Date.parse(plan.completedAt)>=from&&Date.parse(plan.completedAt)<=now.getTime()).map(plan=>plan.id));
 const sharedMemories=rememberRecordedOfflineExperiences(next,activityFrom,now.getTime(),newMealIds,newProjectIds,newGatheringIds,offlineTownEvents.completed),nextWithMemories=synchronizeOfflineActivityTimeline(sharedMemories.length?{...next,sharedMemories}:next,timelineTimeZone,activityFrom,now.getTime());
 const {activities,activityCount}=recordedAwayActivities(nextWithMemories,activityFrom,now.getTime(),timeZone,offlineSocial.encounters);
 const targets=currentReturnTargets(next,timeZone,now);
 const offlineRoutineActions=validateOfflineRoutineActions(nextWithMemories.offlineRoutineActions).filter(action=>Date.parse(action.at)>=from&&Date.parse(action.at)<=now.getTime()).length;
 const offlineInterruptedMeals=(validateCommunityGarden(nextWithMemories.garden).kitchen?.meals??[]).filter(meal=>!beforeInterruptedMealIds.has(meal.id)&&!!meal.interruptedAt&&Date.parse(meal.interruptedAt)>=from&&Date.parse(meal.interruptedAt)<=now.getTime()).length;
 const report:AwayReport={from:new Date(from).toISOString(),to:now.toISOString(),timeZone,energyAdded,missedGatherings,completedGatherings,completedTownEvents:offlineTownEvents.completed.size,expiredVisits,offlineProjectSessions,offlinePersonalProjectSessions:offlinePersonal.completedSessions,offlineGardenActions:offlineGarden.completedActions,offlineCafeMeals:offlineCafe.completedMeals,offlineInterruptedMeals,offlineResidentEncounters:offlineSocial.encounters.length,...(offlineRoutineActions?{offlineRoutineActions}:{}),...(offlineIntentions.length?{offlineIntentions}:{}),activityCount,activities,targets,sleeping,zoneChanged};
 return {room:nextWithMemories,state:{...state,checkpoint:{at:now.toISOString(),timeZone},report},reconciled:true,targets};
}
