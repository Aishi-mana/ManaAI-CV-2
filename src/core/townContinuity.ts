import type {RoomState} from './companionRoom';
import {journalClock} from './clock';
import {advanceResidentNeeds,RESIDENT_HUNGER_STEP_MS,residentDrinkConsumption,residentHomeCooking,residentSnackEating,validateResidentNeeds,findMealGuardian,hasMealGuardian,satisfyResidentHunger,residentHunger,residentThirst,residentRestfulness,type NeedsPresence} from './residentNeeds';
import {residentMarketShopping} from './residentMarketShopping';
import {residentClothingShopping} from './residentClothingShopping';
import {restockMarket,type MarketPresence} from './marketShops';
import {CAFE_SERVING_PRICE,economyActors,economyPatch,observeTownWork,observeWeeklyChildAllowance,postCoins,projectSupplyKey,projectSupplyPrice,roomEconomy,type EconomyActor,type WorkLedger} from './townEconomy';
import {mobileResidentIds} from './residentProfiles';
import {residentProfiles,type ResidentId} from './residentProfiles';
import {workforcePlan,type GatheringPresence,type StaffPlan} from './workforce';
import {residentOutingSlot,manaRoutine} from './manaverseRoutine';
import {commitmentWindowAvailable,residentCommitments} from './residentCommitments';
import {characterWindowAvailable} from './characterGatherings';
import {residentBoundaryAllows} from './residentBoundaries';
import {residentCircleGrounded,residentCircles} from './residentCircles';
import {rememberSharedActivity,validateSharedMemories} from './residentRelationships';
import {weatherNeedsShelter,townWeather,DEFAULT_TOWN_WEATHER} from './townWeather';
import {childResident,finishOfflineTownProjectSession,townProjectDefinitions,townProjectMaterialKey,townProjectStage,validateResidentTownProjects,type TownProjectOfflineSession} from './residentTownProjects';
import {progressTownGoals,townGoalChoice,validateTownPersonalGoals} from './townPersonalGoals';
import {validateMarket} from './marketShops';
import {townEventCalendar,validateTownEvents,type CustomTownEvent} from './townEvents';
import {validateSharedTownEvents,sharedEventDefinitions} from './sharedTownEvents';
import {scheduleWindowAvailable} from './scheduleWindow';
import {advanceCommunityGarden,availableGardenTasks,completeGardenTask,validateCommunityGarden,type CommunityGardenState,type GardenOfflineWork,type GardenTask} from './communityGarden';
import {bramAtKitchen,cafeDinerPresent,finishCafeMeal,validateCafeKitchen} from './cafeKitchen';
import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';
import {townCharacterIds,type TownCharacter} from './townCharacters';
import {activeInterestDirections,interestDirectionOption} from './interestDirections';
import {chibiActionArt} from './spriteTemplate';
import {offlinePublicRoutineAreas,offlinePublicRoutinePoses,offlineRoutineOutdoorAreas,offlineRoutinePublicAreaAllowed,validateOfflineRoutineActions,type OfflineRoutineAction} from './offlineRoutineActions';
import {mergeOfflineActivityTimeline,offlineTimelineEntry,offlineTimelineOverlaps,type OfflineTimelineEntry,type OfflineTimelineActor} from './offlineActivityTimeline';
import {validateResidentAfternoons} from './residentAfternoons';
import {isDestinationOuting,validDestinationOuting} from './residentDestinationOutings';

const MAX_CATCH_UP_MS=366*24*60*60_000;
const MAX_OFFLINE_WAGE_GAP_MS=30_000;

function localInstant(day:string,time:string,timeZone:string){
 const desired=Date.parse(`${day}T${time}:00Z`);if(!Number.isFinite(desired))return;
 let at=desired;
 for(let i=0;i<4;i++){
  const shown=journalClock(new Date(at),timeZone),actual=Date.parse(`${shown.date}T${shown.time}:00Z`);if(!Number.isFinite(actual))return;
  if(actual===desired)return at;at+=desired-actual;
 }
 const shown=journalClock(new Date(at),timeZone);return shown.date===day&&shown.time===time?at:undefined;
}

function nextLocalDay(day:string){const next=new Date(`${day}T12:00:00Z`);next.setUTCDate(next.getUTCDate()+1);return next.toISOString().slice(0,10);}

/** Index only recorded outcomes; this timeline never creates or advances an activity. */
export function synchronizeOfflineActivityTimeline<T extends RoomState>(room:T,timeZone:string,from:number,to:number):T{
 const additions:OfflineTimelineEntry[]=[],seen=new Set<string>(),economy=roomEconomy(room),market=validateMarket(room.market,economy),needs=validateResidentNeeds(room.needs,market,economy);
 const add=(sourceId:string,kind:OfflineTimelineEntry['kind'],status:OfflineTimelineEntry['status'],actors:readonly OfflineTimelineActor[],start:number,end:number)=>{
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||end<from||start>to)return;
  const entry=offlineTimelineEntry(sourceId,kind,status,actors,new Date(start).toISOString(),new Date(Math.max(start+1,end)).toISOString());if(entry&&!seen.has(entry.id)){seen.add(entry.id);additions.push(entry);}
 };
 for(const action of validateOfflineRoutineActions(room.offlineRoutineActions))add(action.id,'routine','completed',[action.owner],Date.parse(action.startAt),Date.parse(action.endAt));
 for(const plan of validateResidentAfternoons(room.residentAfternoons,room.smallNews).plans)if(plan.status==='completed'&&plan.arrivedAt&&plan.endedAt&&isDestinationOuting(plan.choice.area)&&validDestinationOuting(plan.owner,plan.choice as unknown as Record<string,unknown>))add(`afternoon:${plan.id}`,'routine','completed',[plan.owner],Date.parse(plan.arrivedAt),Date.parse(plan.endedAt));
 for(const goal of validateTownPersonalGoals(room.personalGoals))for(const session of goal.sessions??[])if(session.action.startsWith('offline-')){const end=Date.parse(session.at);add(`solo:${goal.id}:${session.eventId}`,'personal-project','completed',[goal.owner],end-30*60_000,end);}
 const projects=validateResidentTownProjects(room.residentTownProjects,economy.processed);
 for(const project of [projects.project,projects.wayfinding])if(project)for(const session of project.offlineSessions??[])add(session.id,'town-project','completed',session.team,Date.parse(session.startedAt),Date.parse(session.completedAt));
 for(const work of validateCommunityGarden(room.garden).offlineWork??[]){const end=Date.parse(work.at);add(work.id,'garden','completed',[work.actor],end-12_000,end);}
 const kitchen=validateCafeKitchen(room.garden?.kitchen,room.garden?.deliveries);
 for(const meal of kitchen.meals){const start=Date.parse(meal.servedAt),actors:OfflineTimelineActor[]=[meal.actor,...(meal.payer&&meal.payer!==meal.actor?[meal.payer]:[]),...(meal.supervisor&&meal.supervisor!==meal.actor&&meal.supervisor!==meal.payer?[meal.supervisor]:[])];if(meal.finishedAt)add(`meal:${meal.id}`,'cafe-meal','completed',actors,start,Date.parse(meal.finishedAt));else if(meal.interruptedAt)add(`meal:${meal.id}`,'cafe-meal','interrupted',actors,start,Date.parse(meal.interruptedAt));}
 for(const plan of room.characterGatherings??[]){const actors:OfflineTimelineActor[]=[plan.host,...(plan.group?plan.guests??[]:[plan.guest])];if(plan.status==='completed'&&plan.completedAt)add(plan.id,'gathering','completed',actors,Date.parse(plan.startedAt??plan.startsAt),Date.parse(plan.completedAt));else if(plan.status==='cancelled'&&plan.reason==='The app was away before this gathering could finish.')add(plan.id,'gathering','missed',actors,Date.parse(plan.startsAt),Date.parse(plan.endsAt));}
 for(const event of validateSharedTownEvents(room.sharedTownEvents))if(event.attendees?.length){const start=localInstant(event.date,'18:00',timeZone);if(start!==undefined&&event.status==='completed'&&event.completedAt)add(event.id,'town-event','completed',event.attendees,start,Date.parse(event.completedAt));else if(start!==undefined&&event.status==='missed')add(event.id,'town-event','missed',event.attendees,start,start+2*60*60_000);}
 for(const meal of needs.homeMeals)add(meal.id,'home-meal','completed',[meal.actor,meal.chef],Date.parse(meal.at),Date.parse(meal.at));
 for(const gift of [...needs.foodGifts,...needs.drinkGifts])add(gift.id,'gift','completed',[gift.giver,gift.recipient],Date.parse(gift.at),Date.parse(gift.at));
 for(const decline of needs.foodGiftDeclines)add(decline.id,'gift','interrupted',[decline.giver,decline.recipient],Date.parse(decline.at),Date.parse(decline.at));
 for(const event of needs.snacksEaten)add(event.id,'snack','completed',[event.actor],Date.parse(event.at),Date.parse(event.at));
 for(const event of needs.drinksTaken)add(event.id,'drink','completed',[event.actor],Date.parse(event.at),Date.parse(event.at));
 for(const purchase of market.purchases)add(purchase.id,'purchase','completed',[purchase.buyer],Date.parse(purchase.at),Date.parse(purchase.at));
 for(const purchase of room.wardrobe?.purchases??[])add(`wardrobe:${purchase.id}`,'purchase','completed',[purchase.buyer],Date.parse(purchase.at),Date.parse(purchase.at));
 for(const receipt of economy.receipts)if(townCharacterIds.includes(receipt.to as TownCharacter)){
  const end=Date.parse(receipt.at);
  if(receipt.id.startsWith('wage:'))add(receipt.id,'work','completed',[receipt.to as TownCharacter],end-5*60_000,end);
  else if(receipt.id.startsWith('allowance:'))add(receipt.id,'allowance','completed',[receipt.to as TownCharacter],end,end);
 }
 for(const memory of validateSharedMemories(room.sharedMemories))if(memory.id.startsWith('offline-encounter:')){const end=Date.parse(memory.at);add(memory.id,'encounter','completed',[memory.owner,memory.with],end-15*60_000,end);}
 return {...room,offlineTimeline:mergeOfflineActivityTimeline(room.offlineTimeline,additions)} as T;
}

function offlineGardenTask(garden:CommunityGardenState,day:string,actor:TownCharacter,weather:{kind:string}):GardenTask|undefined{
 const tasks=availableGardenTasks(garden,day,actor).filter(task=>task.action!=='plant');
 const harvest=tasks.find(task=>task.action==='harvest');if(harvest)return harvest;
 return (weather.kind==='rain'?undefined:tasks.find(task=>task.action==='water'))??tasks.find(task=>task.action==='tend')??tasks.find(task=>task.action==='water');
}

function gardenRecordedConflict(room:RoomState,ignoreFreeTimeChoice?:TownCharacter){
 const economy=roomEconomy(room),market=validateMarket(room.market,economy),needs=validateResidentNeeds(room.needs,market,economy),goals=validateTownPersonalGoals(room.personalGoals),projects=validateResidentTownProjects(room.residentTownProjects,economy.processed);
 return (owner:TownCharacter,start:number,end:number)=>{
 const during=(at:string)=>Date.parse(at)>=start&&Date.parse(at)<end;
  if(offlineTimelineOverlaps(room.offlineTimeline,[owner],start,end))return true;
  if(market.purchases.some(record=>record.buyer===owner&&during(record.at))||(room.wardrobe?.purchases??[]).some(record=>record.buyer===owner&&during(record.at))||needs.homeMeals.some(record=>(record.actor===owner||record.chef===owner)&&during(record.at))||needs.snacksEaten.some(record=>record.actor===owner&&during(record.at))||needs.drinksTaken.some(record=>record.actor===owner&&during(record.at))||needs.foodGifts.some(record=>(record.giver===owner||record.recipient===owner)&&during(record.at))||needs.drinkGifts.some(record=>(record.giver===owner||record.recipient===owner)&&during(record.at))||needs.foodGiftDeclines.some(record=>(record.giver===owner||record.recipient===owner)&&during(record.at)))return true;
  if((room.characterGatherings??[]).some(plan=>['planned','going','completed'].includes(plan.status)&&[plan.host,...(plan.group?plan.guests??[]:[plan.guest])].includes(owner)&&start<Date.parse(plan.endsAt)&&end>Date.parse(plan.startsAt)))return true;
  if(goals.some(goal=>goal.owner===owner&&(goal.sessions??[]).some(session=>during(session.at))))return true;
  const free=room.freeTimeChoices?.[owner];if(owner!==ignoreFreeTimeChoice&&free&&Date.parse(free.createdAt)<end&&Date.parse(free.expiresAt)>start)return true;
  if((room.offlineRoutineActions??[]).some(action=>action.owner===owner&&start<Date.parse(action.endAt)&&end>Date.parse(action.startAt)))return true;
  for(const project of [projects.project,projects.wayfinding])if(project)for(const session of [...project.sessions,...(project.offlineSessions??[])])if(('actor'in session&&session.actor===owner||'team'in session&&session.team.includes(owner))&&start<Date.parse(session.completedAt)&&end>Date.parse(session.startedAt))return true;
  return (room.homeImprovements?.goals??[]).some(goal=>goal.owner===owner&&[goal.purchasedAt,goal.installedAt].some(at=>!!at&&during(at)));
 };
}

const routineActivityLength=30*60_000;
function routineHash(value:string){let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);return hash>>>0;}
function routineWindowTimes(owner:TownCharacter,day:string){
 const lastHour=characterAges[owner]<18?16:19,times=Array.from({length:lastHour-9},(_,index)=>`${String(index+10).padStart(2,'0')}:00`),offset=routineHash(`${owner}:${day}`)%times.length;
 return [...times.slice(offset),...times.slice(0,offset)];
}
function routineTownEvents(room:RoomState){
 const events:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents))if(event.status!=='missed'){
  const definition=sharedEventDefinitions[event.definition];if(definition)events.push({id:`shared:${event.id}`,title:definition.title,date:event.date,start:'18:00',end:'20:00'});
 }
 return events;
}
function supportedRoutinePoses(owner:TownCharacter,area:string){
 const home=owner==='mana'?'bedroom':residentProfiles[owner].home;
 const authored=owner==='mana'?['read','sketch','think','window','play']:residentProfiles[owner].activities.map(activity=>activity.pose);
 const publicArea=(offlinePublicRoutineAreas as readonly string[]).includes(area),areas=owner==='mana'?['bedroom','living','park']:[home,'park'];
 if(publicArea&&!offlineRoutinePublicAreaAllowed(owner,area))return [];
 const allowedPublicPoses=publicArea?offlinePublicRoutinePoses[area as keyof typeof offlinePublicRoutinePoses]:undefined;
 return authored.filter((pose,index)=>authored.indexOf(pose)===index&&['read','sketch','write','think','window','bottle','play'].includes(pose)&&!!chibiActionArt(owner,pose)&&(publicArea?!!allowedPublicPoses?.includes(pose):areas.includes(area)));
}
function offlineRoutinePose(room:RoomState,owner:TownCharacter,area:string,at:number,available:string[],needs:RoomState['needs']):{pose:string;basis:OfflineRoutineAction['basis']}|undefined{
 if(!available.length)return;
 if(residentHunger(needs,owner)>=80||residentThirst(needs,owner)>=80)return;
 if(residentRestfulness(needs,owner)<=35){const pose=['window','think','read'].find(item=>available.includes(item));return pose?{pose,basis:'rest'}:undefined;}
 const choice=room.freeTimeChoices?.[owner],choiceActive=!!choice&&Date.parse(choice.createdAt)<=at&&Date.parse(choice.expiresAt)>at;
 if(choiceActive&&choice?.mode==='project')return;
 if(choiceActive&&choice?.mode==='rest'){
  const pose=['window','think','read'].find(item=>available.includes(item));if(pose)return {pose,basis:'rest'};
 }
 if(choiceActive&&choice?.mode==='quiet'){
  const pose=['read','think','window'].find(item=>available.includes(item));if(pose)return {pose,basis:'quiet'};
 }
 const direction=activeInterestDirections(room.residentAfternoons,owner,at).map(interestDirectionOption).find(option=>option&&option.area===area&&available.includes(option.pose));
 if(direction)return {pose:direction.pose,basis:'interest'};
 const index=routineHash(`${owner}:${new Date(at).toISOString().slice(0,10)}:${area}`)%available.length;
 return {pose:available[index]!,basis:'routine'};
}
function advanceOfflineResidentRoutines<T extends RoomState>(room:T,timeZone:string,from:number,to:number,needsAt:ReadonlyMap<number,RoomState['needs']>):T{
 if(!Number.isFinite(from)||!Number.isFinite(to)||to-from<routineActivityLength)return room;
 let records=validateOfflineRoutineActions(room.offlineRoutineActions),timeline=room.offlineTimeline??[];const known=new Set(records.map(action=>action.id)),events=routineTownEvents(room),settings=room.weather??DEFAULT_TOWN_WEATHER;
 let day=journalClock(new Date(from),timeZone).date;const lastDay=journalClock(new Date(to),timeZone).date;
 while(day<=lastDay){
  for(const owner of townCharacterIds){
   const id=`offline-routine:${owner}:${day}`;if(known.has(id))continue;
   const times=routineWindowTimes(owner,day);
   for(const time of times){
    const start=localInstant(day,time,timeZone);if(start===undefined||start<from||start+routineActivityLength>to)continue;
    const end=start+routineActivityLength,isoStart=new Date(start).toISOString(),isoEnd=new Date(end).toISOString();
    const firstPlan=scheduledPlan(owner,new Date(start),timeZone,room),publicArea=!!firstPlan&&(offlinePublicRoutineAreas as readonly string[]).includes(firstPlan.area);
    if(!firstPlan||publicArea&&!offlineRoutinePublicAreaAllowed(owner,firstPlan.area)||!publicArea&&!['park',owner==='mana'?'bedroom':residentProfiles[owner].home].includes(firstPlan.area)||firstPlan.busy||firstPlan.pose==='sleep')continue;
    if(!characterWindowAvailable([owner],isoStart,isoEnd,timeZone,events))continue;
    const freeChoice=room.freeTimeChoices?.[owner],choiceAtWindow=!!freeChoice&&Date.parse(freeChoice.createdAt)<end&&Date.parse(freeChoice.expiresAt)>start;
    const { [owner]: _freeChoice, ...otherChoices }=room.freeTimeChoices??{};
    const commitmentRoom=choiceAtWindow&&freeChoice?.mode!=='project'?{...room,freeTimeChoices:otherChoices}:room;
    if(!commitmentWindowAvailable(commitmentRoom,[owner],start,end))continue;
    const stableSchedule=scheduleWindowAvailable(start,end,at=>{
     const plan=scheduledPlan(owner,new Date(at),timeZone,room);if(!plan||plan.area!==firstPlan.area||plan.busy||plan.pose==='sleep')return false;
     if((offlineRoutineOutdoorAreas as readonly string[]).includes(plan.area)&&weatherNeedsShelter(townWeather(journalClock(new Date(at),timeZone),settings)))return false;
     return true;
    });if(!stableSchedule)continue;
    const available=supportedRoutinePoses(owner,firstPlan.area);if(!available.length)continue;
    const selected=offlineRoutinePose(room,owner,firstPlan.area,start,available,needsAt.get(start)??room.needs);if(!selected)continue;
    const conflicts=gardenRecordedConflict({...room,offlineTimeline:timeline},choiceAtWindow&&freeChoice?.mode!=='project'?owner:undefined);
    if(conflicts(owner,start,end))continue;
    const action:OfflineRoutineAction={id,owner,day,startAt:isoStart,endAt:isoEnd,at:isoEnd,area:firstPlan.area as OfflineRoutineAction['area'],pose:selected.pose,basis:selected.basis};
    records=validateOfflineRoutineActions([...records,action]);
    const entry=offlineTimelineEntry(action.id,'routine','completed',[owner],isoStart,isoEnd);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);
    known.add(id);break;
   }
  }
  if(day===lastDay)break;day=nextLocalDay(day);
 }
 return (records.length||timeline!==room.offlineTimeline?{...room,...(records.length?{offlineRoutineActions:records}:{}),...(timeline!==room.offlineTimeline?{offlineTimeline:timeline}:{})}:room) as T;
}

/**
 * Let a resident with saved garden-work history continue one small task on a
 * genuinely free park break. Only already-planted beds can be watered, tended
 * or harvested; this never plants, delivers, cooks, or writes social memories.
 */
export function advanceOfflineCommunityGarden<T extends RoomState>(room:T,timeZone:string,from:number,to:number):{room:T;completedActions:number}{
 if(!Number.isFinite(from)||!Number.isFinite(to)||to-from<30*60_000||!room.garden)return {room,completedActions:0};
 const startBound=Math.max(from,to-MAX_CATCH_UP_MS);let garden=validateCommunityGarden(room.garden),completedActions=0,timeline=room.offlineTimeline??[];const recordedConflict=gardenRecordedConflict(room);
 let day=journalClock(new Date(startBound),timeZone).date;const lastDay=journalClock(new Date(to),timeZone).date,settings=room.weather??DEFAULT_TOWN_WEATHER;
 const rawEvents:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents)){
  const definition=sharedEventDefinitions[event.definition];if(definition)rawEvents.push({id:`shared:${event.id}`,title:definition.title,date:event.date,start:'18:00',end:'20:00'});
 }
 while(day<=lastDay){
  garden=advanceCommunityGarden(garden,day,settings);
  const alreadyWorked=garden.offlineWork?.some(work=>work.day===day)||Object.values(garden.lastWorked).some(workDay=>!!workDay&&workDay>=day);
  if(!alreadyWorked){
   const experienced=townCharacterIds.filter(id=>!!garden.lastWorked[id]&&garden.lastWorked[id]!<day),dayIndex=Math.floor(Date.parse(`${day}T12:00:00Z`)/86_400_000);
   for(let offset=0;offset<experienced.length;offset++){
    const owner=experienced[(dayIndex+offset)%experienced.length];if(!owner)continue;
    const needsGuardian=characterAges[owner]<INDEPENDENT_MINOR_AGE,guardians:TownCharacter[]=needsGuardian?(owner==='mana'?['lyra']:owner==='mira'?['luna']:townCharacterIds.filter(id=>characterAges[id]>=18)):[];
    for(let minute=10*60;minute<17*60;minute+=30){
     const time=`${String(Math.floor(minute/60)).padStart(2,'0')}:${minute%60?'30':'00'}`,start=localInstant(day,time,timeZone);if(start===undefined)continue;
     const end=start+30*60_000,finished=start+12_000;if(start<startBound||end>to)continue;
     const outdoorOkay=(()=>{for(let at=start;at<end;at+=5*60_000)if(weatherNeedsShelter(townWeather(journalClock(new Date(at),timeZone),settings)))return false;return !weatherNeedsShelter(townWeather(journalClock(new Date(end),timeZone),settings));})();if(!outdoorOkay)continue;
     const childPlan=scheduledPlan(owner,new Date(start+15*60_000),timeZone,room);if(!childPlan||childPlan.area!=='park'||childPlan.busy||childPlan.pose==='sleep')continue;
     const guardian=needsGuardian?guardians.find(id=>{const plan=scheduledPlan(id,new Date(start+15*60_000),timeZone,room);return !!plan&&plan.area==='park'&&!plan.busy&&plan.pose!=='sleep';}):undefined;if(needsGuardian&&!guardian)continue;
     const people=[owner,...(guardian?[guardian]:[])];if(!characterWindowAvailable(people,new Date(start).toISOString(),new Date(end).toISOString(),timeZone,rawEvents)||!commitmentWindowAvailable(room,people,start,end)||offlineTimelineOverlaps(timeline,people,start,end)||people.some(id=>recordedConflict(id,start,end)))continue;
     const freeForWholeWindow=scheduleWindowAvailable(start,end,at=>{
      const clock=journalClock(new Date(at),timeZone),resident=scheduledPlan(owner,new Date(at),timeZone,room,clock);
      if(!resident||resident.area!=='park'||resident.busy||resident.pose==='sleep')return false;
      if(guardian){const adult=scheduledPlan(guardian,new Date(at),timeZone,room,clock);if(!adult||adult.area!=='park'||adult.busy||adult.pose==='sleep')return false;}
      return !townEventCalendar(new Date(at),timeZone,rawEvents).active.length;
     });if(!freeForWholeWindow)continue;
     const task=offlineGardenTask(garden,day,owner,townWeather(journalClock(new Date(start),timeZone),settings));if(!task)continue;
     const at=new Date(finished).toISOString(),result=completeGardenTask(garden,task,owner,at,day);if(!result)continue;
     const record:GardenOfflineWork={id:`offline-garden:${day}:${owner}:${task.bed}:${task.action}`,actor:owner,task,day,at,fact:result.fact};
     garden={...result.state,offlineWork:[...(result.state.offlineWork??[]),record].slice(-1024)};
     const entry=offlineTimelineEntry(record.id,'garden','completed',[owner,...(guardian?[guardian]:[])],new Date(start).toISOString(),at);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);
     completedActions++;break;
    }
    if(garden.offlineWork?.some(work=>work.day===day))break;
   }
  }
  if(day===lastDay)break;day=nextLocalDay(day);
 }
 return {room:{...room,garden,...(timeline!==room.offlineTimeline?{offlineTimeline:timeline}:{})} as T,completedActions};
}

export function scheduledPlan(id:string,at:Date,timeZone:string,room:RoomState,clock=journalClock(at,timeZone)):StaffPlan|undefined{
 if((mobileResidentIds as readonly string[]).includes(id)){
  const actor=id as typeof mobileResidentIds[number];
  return workforcePlan(actor,at,timeZone,false,room.officeLayout,room.workforceLocations?.[actor]?.session??0,clock);
 }
 const hour=Number(clock.time.slice(0,2)),weekday=new Date(clock.date+'T12:00:00Z').getUTCDay();
 if(id==='mana'){
  const place=manaRoutine(clock).place,night=hour>=22||hour<6;
  const pose=night?'sleep':place==='office'?'think':place==='workshop'?'play':place==='cafe'?'idle':place==='park'?'play':place==='square'?'idle':'read';
  const point=place==='bedroom'?{x:70,y:70}:place==='living'?{x:48,y:72}:place==='office'?{x:56,y:80}:place==='workshop'?{x:57,y:76}:place==='cafe'?{x:52,y:82}:place==='park'?{x:48,y:76}:{x:50,y:82};
  return {area:place,point,pose,status:pose==='sleep'?'Mana is asleep in bed.':`Mana is spending time in ${place.replaceAll('-',' ')}.`,busy:false};
 }
 if(id==='luna'||id==='lyra'){
  const resident=id as ResidentId,profile=residentProfiles[resident],night=hour>=22||hour<6;
  if(night)return {area:resident==='lyra'?'lyra-room':profile.home,point:profile.sleep.activity.position,pose:'sleep',status:profile.sleep.activity.status,busy:false};
  const outing=residentOutingSlot(resident,clock);
  if(outing){
   const pose=outing.place==='park'?'sketch':outing.place==='library'?'read':'idle';
   return {area:outing.place,point:outing.place==='park'?{x:50,y:76}:outing.place==='library'?{x:46,y:70}:{x:50,y:80},pose,status:`${profile.name} is spending some time at the ${outing.place}.`,busy:outing.place==='office'};
  }
  const activity=profile.activities[(hour+weekday)%profile.activities.length];
  return {area:profile.home,point:activity.position,pose:activity.pose,status:activity.status,busy:false};
 }
 return undefined;
}

export type OfflineEncounterArea='park'|'community-garden'|'beach'|'market'|'cafe'|'library'|'square'|'coast-apartments'|'workshop'|'town-hall';
export type OfflineResidentEncounter={id:string;at:string;area:OfflineEncounterArea;participants:TownCharacter[]};
const offlineEncounterLength=15*60_000,offlineEncounterStep=15*60_000,offlineEncounterLimit=2,offlineEncounterLookback=7*24*60*60_000;
const offlineEncounterAreas:readonly OfflineEncounterArea[]=['park','community-garden','beach','market','cafe','library','square','coast-apartments','workshop','town-hall'];
const indoorEncounterAreas:readonly OfflineEncounterArea[]=['cafe','library','coast-apartments','workshop','town-hall'];
const offlineEncounterPlace:Record<OfflineEncounterArea,string>={park:'the park','community-garden':'the Community Garden',beach:'the beach',market:'Lantern Market',cafe:'the Coffee Shop',library:'Lyra’s Library',square:'Town Square','coast-apartments':'the Coast Lane lobby',workshop:'the Second Street Workshop','town-hall':'Town Hall'};
const encounterPairKey=(a:TownCharacter,b:TownCharacter)=>[a,b].sort().join(':');
const encounterHash=(value:string)=>{let hash=2166136261;for(let index=0;index<value.length;index++)hash=Math.imul(hash^value.charCodeAt(index),16777619);return hash>>>0;};

/** Record brief co-presence only where saved routines independently place available residents together. */
export function advanceOfflineResidentEncounters<T extends RoomState>(room:T,timeZone:string,from:number,to:number):{room:T;encounters:OfflineResidentEncounter[]}{
 if(!Number.isFinite(from)||!Number.isFinite(to)||to-from<offlineEncounterLength)return {room,encounters:[]};
 const lower=Math.max(from,to-offlineEncounterLookback),first=Math.ceil(lower/offlineEncounterStep)*offlineEncounterStep;
 if(first+offlineEncounterLength>to)return {room,encounters:[]};
 const memories=validateSharedMemories(room.sharedMemories),daysWithEncounter=new Set<string>(),recentPairs=new Set<string>();
 for(const memory of memories){
  if(!memory.id.startsWith('offline-encounter:')||Date.parse(memory.at)<lower||Date.parse(memory.at)>to)continue;
  const eventId=memory.id.split(':').slice(0,-2).join(':'),parts=eventId.split(':'),day=parts[1],signature=parts[parts.length-1];
  if(day)daysWithEncounter.add(day);
  const participants=signature?.split('+').filter((id):id is TownCharacter=>townCharacterIds.includes(id as TownCharacter))??[];
  for(let i=0;i<participants.length;i++)for(let j=i+1;j<participants.length;j++)recentPairs.add(encounterPairKey(participants[i]!,participants[j]!));
 }
 const events:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents))if(event.status!=='missed'){
  const definition=sharedEventDefinitions[event.definition];if(definition)events.push({id:`shared:${event.id}`,title:definition.title,date:event.date,start:'18:00',end:'20:00'});
 }
 const economy=roomEconomy(room),market=validateMarket(room.market,economy),needs=validateResidentNeeds(room.needs,market,economy),occupied=new Map<TownCharacter,number[]>();let timeline=room.offlineTimeline??[];
 const addOccupied=(id:unknown,at:unknown)=>{if(typeof id!=='string'||!townCharacterIds.includes(id as TownCharacter)||typeof at!=='string')return;const time=Date.parse(at);if(!Number.isFinite(time))return;const list=occupied.get(id as TownCharacter)??[];list.push(time);occupied.set(id as TownCharacter,list);};
 for(const purchase of market.purchases)addOccupied(purchase.buyer,purchase.at);
 for(const purchase of room.wardrobe?.purchases??[])addOccupied(purchase.buyer,purchase.at);
 for(const meal of needs.homeMeals){addOccupied(meal.actor,meal.at);addOccupied(meal.chef,meal.at);}
 for(const event of [...needs.snacksEaten,...needs.drinksTaken])addOccupied(event.actor,event.at);
 for(const event of [...needs.foodGifts,...needs.drinkGifts,...needs.foodGiftDeclines]){addOccupied(event.giver,event.at);addOccupied(event.recipient,event.at);}
 for(const goal of validateTownPersonalGoals(room.personalGoals))for(const session of goal.sessions??[])addOccupied(goal.owner,session.at);
 const projects=validateResidentTownProjects(room.residentTownProjects,economy.processed);
 for(const project of [projects.project,projects.wayfinding])if(project)for(const session of project.offlineSessions??[])for(const id of session.team)addOccupied(id,session.completedAt);
 for(const work of validateCommunityGarden(room.garden).offlineWork??[])addOccupied(work.actor,work.at);
 for(const meal of validateCafeKitchen(room.garden?.kitchen,room.garden?.deliveries).meals)if(meal.offlineFinishedAt)addOccupied(meal.actor,meal.offlineFinishedAt);
 const actionConflicts=(people:readonly TownCharacter[],start:number,end:number)=>offlineTimelineOverlaps(timeline,people,start,end)||people.some(id=>(occupied.get(id)??[]).some(at=>at>=start&&at<end)||(room.offlineRoutineActions??[]).some(action=>action.owner===id&&start<Date.parse(action.endAt)&&end>Date.parse(action.startAt)));
 const plansCache=new Map<number,Map<TownCharacter,StaffPlan|undefined>>();
 const plansAt=(at:number)=>{const cached=plansCache.get(at);if(cached)return cached;const date=new Date(at),clock=journalClock(date,timeZone),plans=new Map<TownCharacter,StaffPlan|undefined>();for(const id of townCharacterIds)plans.set(id,scheduledPlan(id,date,timeZone,room,clock));plansCache.set(at,plans);return plans;};
 const circles=residentCircles(room.characterGatherings??[],timeZone,to).filter(circle=>circle.activity==='park'||circle.activity==='creative');
 const candidates=new Map<string,OfflineResidentEncounter[]>(),weatherCache=new Map<number,boolean>();
 const weatherAllows=(area:OfflineEncounterArea,start:number)=>{
  if(indoorEncounterAreas.includes(area))return true;
  const cached=weatherCache.get(start);if(cached!==undefined)return cached;
  const end=start+offlineEncounterLength;let okay=true;
  for(let at=start;at<end;at+=5*60_000)if(weatherNeedsShelter(townWeather(journalClock(new Date(at),timeZone),room.weather??DEFAULT_TOWN_WEATHER))){okay=false;break;}
  if(okay&&weatherNeedsShelter(townWeather(journalClock(new Date(end-1),timeZone),room.weather??DEFAULT_TOWN_WEATHER)))okay=false;
  weatherCache.set(start,okay);return okay;
 };
 const addCandidate=(area:OfflineEncounterArea,participantsInput:readonly TownCharacter[],start:number,eligibleAtWindow:ReadonlySet<TownCharacter>)=>{
  const participants=[...new Set(participantsInput)].sort((a,b)=>townCharacterIds.indexOf(a)-townCharacterIds.indexOf(b));
  if(participants.length<2||participants.length>4)return;
  const end=start+offlineEncounterLength,clock=journalClock(new Date(start),timeZone),day=clock.date;
  if(daysWithEncounter.has(day)||clock.time<'10:00'||clock.time>='20:00'||participants.some(id=>!eligibleAtWindow.has(id)))return;
  if(participants.some(id=>characterAges[id]<18)&&clock.time>='17:00'&&!characterWindowAvailable(participants,new Date(start).toISOString(),new Date(end).toISOString(),timeZone,events))return;
  for(let i=0;i<participants.length;i++)for(let j=i+1;j<participants.length;j++){
   const a=participants[i]!,b=participants[j]!;if(recentPairs.has(encounterPairKey(a,b))||!residentBoundaryAllows(room,a,b,start))return;
  }
  if(!weatherAllows(area,start))return;
  for(const at of [start,start+Math.floor(offlineEncounterLength/2),end-1]){
   const plans=plansAt(at),points=participants.map(id=>{const plan=plans.get(id);return plan?.area===area&&!plan.busy&&plan.pose!=='sleep'?plan.point:undefined;});
   if(points.some(point=>!point))return;
   for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)if(Math.hypot(points[i]!.x-points[j]!.x,points[i]!.y-points[j]!.y)>12)return;
  }
  const at=new Date(end).toISOString(),signature=participants.join('+'),id=`offline-encounter:${day}:${clock.time.replace(':','')}:${area}:${signature}`;
  const event:OfflineResidentEncounter={id,at,area,participants},list=candidates.get(day)??[];
  if(!list.some(candidate=>candidate.id===id))list.push(event);
  candidates.set(day,list);
 };
 for(let start=first;start+offlineEncounterLength<=to;start+=offlineEncounterStep){
  const clock=journalClock(new Date(start),timeZone),day=clock.date;if(daysWithEncounter.has(day))continue;
  const plans=plansAt(start),startIso=new Date(start).toISOString(),end=start+offlineEncounterLength,endIso=new Date(end).toISOString(),lateMinor=(id:TownCharacter)=>characterAges[id]<18&&clock.time>='17:00';
  for(const area of offlineEncounterAreas){
   const presentAtStart=townCharacterIds.filter(id=>{const plan=plans.get(id);return plan?.area===area&&!plan.busy&&plan.pose!=='sleep';});
   const eligibleAtWindow=new Set(presentAtStart.filter(id=>(lateMinor(id)||characterWindowAvailable([id],startIso,endIso,timeZone,events))&&commitmentWindowAvailable(room,[id],start,end)&&!actionConflicts([id],start,end)));
   const eligible=presentAtStart.filter(id=>eligibleAtWindow.has(id));
   for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++)addCandidate(area,[eligible[i]!,eligible[j]!],start,eligibleAtWindow);
   if(area==='park')for(const circle of circles){
    if(!residentCircleGrounded(circle.id,circle.founder,circle.activity,new Date(start).toISOString(),room.characterGatherings??[],timeZone,to))continue;
    const regulars=circle.regulars.filter(id=>eligible.includes(id)).sort((a,b)=>encounterHash(`${day}:${clock.time}:${circle.id}:${a}`)-encounterHash(`${day}:${clock.time}:${circle.id}:${b}`)).slice(0,4);
    if(regulars.length>=3)addCandidate(area,regulars,start,eligibleAtWindow);
   }
  }
 }
 let nextMemories=memories;const encounters:OfflineResidentEncounter[]=[],usedByDay=new Map<string,Set<TownCharacter>>(),countByDay=new Map<string,number>();
 for(const [day,list] of [...candidates.entries()].sort(([a],[b])=>a.localeCompare(b))){
  list.sort((a,b)=>{
   const aCircle=a.participants.length>=3?1:0,bCircle=b.participants.length>=3?1:0;
   const aArea=offlineEncounterAreas.indexOf(a.area),bArea=offlineEncounterAreas.indexOf(b.area);
   return bCircle-aCircle||aArea-bArea||encounterHash(a.id)-encounterHash(b.id);
  });
  for(const encounter of list){
   if((countByDay.get(day)??0)>=offlineEncounterLimit)break;
   const used=usedByDay.get(day)??new Set<TownCharacter>();if(encounter.participants.some(id=>used.has(id)))continue;
   const place=offlineEncounterPlace[encounter.area],added=rememberSharedActivity(nextMemories,encounter.id,`scheduled ${place} encounter`,`We were both present in ${place} during overlapping scheduled free time. No conversation or specific activity was recorded.`,encounter.participants,new Date(encounter.at));
   if(added===nextMemories)continue;
   nextMemories=added;encounters.push(encounter);countByDay.set(day,(countByDay.get(day)??0)+1);for(const id of encounter.participants)used.add(id);usedByDay.set(day,used);
   const end=Date.parse(encounter.at),entry=offlineTimelineEntry(encounter.id,'encounter','completed',encounter.participants,new Date(end-offlineEncounterLength).toISOString(),encounter.at);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);
   for(let i=0;i<encounter.participants.length;i++)for(let j=i+1;j<encounter.participants.length;j++)recentPairs.add(encounterPairKey(encounter.participants[i]!,encounter.participants[j]!));
  }
 }
 const encounterDates=new Map<string,number>();for(const memory of nextMemories)if(memory.id.startsWith('offline-encounter:')){const eventId=memory.id.split(':').slice(0,-2).join(':'),at=Date.parse(memory.at);encounterDates.set(eventId,Math.max(encounterDates.get(eventId)??0,at));}
 const retainedEncounterIds=new Set([...encounterDates].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,offlineEncounterLimit*7).map(([id])=>id));
 const boundedMemories=nextMemories.filter(memory=>!memory.id.startsWith('offline-encounter:')||retainedEncounterIds.has(memory.id.split(':').slice(0,-2).join(':')));
 return encounters.length||boundedMemories.length!==memories.length?{room:{...room,sharedMemories:boundedMemories,...(timeline!==room.offlineTimeline?{offlineTimeline:timeline}:{})} as T,encounters}:{room,encounters};
}

/** Finish only a saved, paid café serving whose full eating window and supervision can be reconstructed. */
export function advanceOfflineCafeMeals<T extends RoomState>(room:T,timeZone:string,from:number,to:number):{room:T;completedMeals:number}{
 if(!Number.isFinite(from)||!Number.isFinite(to)||to-from<20_000||!room.garden)return {room,completedMeals:0};
 const events:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents))if(event.status!=='missed')events.push({id:`shared:${event.id}`,title:sharedEventDefinitions[event.definition]?.title??'Town event',date:event.date,start:'18:00',end:'20:00'});
 const conflicts=gardenRecordedConflict(room);let next:RoomState=room,completedMeals=0,timeline=room.offlineTimeline??[];const bramWindows:[number,number][]=[],savedMeals=validateCafeKitchen(room.garden.kitchen,room.garden.deliveries).meals;
 for(const meal of savedMeals.slice().sort((a,b)=>Date.parse(a.servedAt)-Date.parse(b.servedAt))){
  const start=Date.parse(meal.servedAt),end=start+20_000;
  if(meal.actor==='aishi'||meal.finishedAt||meal.interruptedAt||start<from-30_000||end<=from||end>to||journalClock(new Date(start),timeZone).date!==meal.day||journalClock(new Date(end),timeZone).date!==meal.day)continue;
  const payer=meal.payer??meal.actor,paymentId=`cafe:${meal.id}`,wallet=roomEconomy(next),payment=wallet.receipts.find(receipt=>receipt.id===paymentId);
  if(!wallet.processed.includes(paymentId)||wallet.processed.includes(`cafe-refund:${meal.id}`)||!payment||payment.from!==payer||payment.to!=='cafe-till'||payment.amount!==CAFE_SERVING_PRICE||Date.parse(payment.at)<start||Date.parse(payment.at)>start+5_000||Date.parse(payment.at)>from)continue;
  const dinerId=meal.actor as TownCharacter,supervisorId=meal.supervisor==='aishi'?undefined:meal.supervisor;
  const needsSupervision=characterAges[dinerId]<INDEPENDENT_MINOR_AGE;
  if(needsSupervision&&(!supervisorId||characterAges[supervisorId]<18))continue;
  const participants:TownCharacter[]=[dinerId,...(needsSupervision&&supervisorId?[supervisorId]:[])],timelineActors:OfflineTimelineActor[]=[...participants,...(meal.payer&&meal.payer!==dinerId?[meal.payer]:[])];
  const savedCafeOverlap=savedMeals.some(other=>{
   if(other.id===meal.id)return false;const otherStart=Date.parse(other.servedAt),otherEnd=other.finishedAt?Date.parse(other.finishedAt):other.interruptedAt?Date.parse(other.interruptedAt):otherStart+20_000;return start<otherEnd&&end>otherStart;
  });
  if(!commitmentWindowAvailable(next,participants,start,end)||offlineTimelineOverlaps(timeline,timelineActors,start,end)||conflicts(dinerId,start,end)||participants.some(id=>id!==dinerId&&conflicts(id,start,end))||bramWindows.some(([a,b])=>start<b&&end>a)||savedCafeOverlap)continue;
  const available=scheduleWindowAvailable(start,end,at=>{
   const date=new Date(at),clock=journalClock(date,timeZone);
   if(clock.date!==meal.day||clock.time<'07:00'||clock.time>='21:00'||needsSupervision&&(clock.time<'09:00'||clock.time>='17:00')||townEventCalendar(date,timeZone,events).active.length)return false;
   const people:Partial<Record<'aishi'|TownCharacter,GatheringPresence>>={};
   for(const id of townCharacterIds){const plan=scheduledPlan(id,date,timeZone,next,clock);if(plan)people[id]={area:plan.area,point:plan.point,walking:false,blocked:false,pose:plan.pose};}
   const diner=scheduledPlan(dinerId,date,timeZone,next,clock),bram=scheduledPlan('bram',date,timeZone,next,clock);
   if(!diner||diner.busy||diner.pose==='sleep'||!cafeDinerPresent(people,dinerId)||!bram||!bramAtKitchen(people))return false;
   if(needsSupervision&&(!supervisorId||!hasMealGuardian(dinerId,people)||findMealGuardian(dinerId,people)!==supervisorId))return false;
   return true;
  });
  if(!available)continue;
  const garden=validateCommunityGarden(next.garden),finishAt=new Date(end).toISOString(),updated=finishCafeMeal(garden,meal.id,(()=>{
   const clock=journalClock(new Date(end),timeZone),people:Partial<Record<'aishi'|TownCharacter,GatheringPresence>>={};
   for(const id of townCharacterIds){const plan=scheduledPlan(id,new Date(end),timeZone,next,clock);if(plan)people[id]={area:plan.area,point:plan.point,walking:false,blocked:false,pose:plan.pose};}
   return people;
  })(),finishAt,meal.day,true);
  if(!updated)continue;
  next={...next,garden:updated,needs:satisfyResidentHunger(next.needs,meal.actor,paymentId)};
  const entry=offlineTimelineEntry(`meal:${meal.id}`,'cafe-meal','completed',timelineActors,meal.servedAt,finishAt);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);
  bramWindows.push([start,end]);completedMeals++;
 }
 return {room:{...next,...(timeline!==room.offlineTimeline?{offlineTimeline:timeline}:{})} as T,completedMeals};
}

/** Complete one scheduled step of an already saved solo project per local day. */
export function advanceOfflinePersonalProjects<T extends RoomState>(room:T,timeZone:string,from:number,to:number):{room:T;completedSessions:number}{
 if(!Number.isFinite(from)||!Number.isFinite(to)||to-from<30*60_000)return {room,completedSessions:0};
 let next:RoomState={...room},completedSessions=0,goals=validateTownPersonalGoals(room.personalGoals),timeline=room.offlineTimeline??[],calendar:CustomTownEvent[]=[...validateTownEvents(room.townEvents)];
 for(const event of validateSharedTownEvents(room.sharedTownEvents)){
  const definition=sharedEventDefinitions[event.definition];if(definition&&event.status!=='missed')calendar.push({id:`shared:${event.id}`,title:definition.title,date:event.date,start:'18:00',end:'20:00'});
 }
 if(!goals.some(goal=>!goal.completedAt&&!townGoalChoice(goal).activity.startsWith('shared-')))return {room,completedSessions};
 const economy=roomEconomy(next),market=validateMarket(next.market,economy),needs=validateResidentNeeds(next.needs,market,economy),townProjects=validateResidentTownProjects(next.residentTownProjects,economy.processed),actionsAt=(owner:TownCharacter,goalId:string,start:number,end:number)=>{
  const during=(at:string)=>Date.parse(at)>=start&&Date.parse(at)<end;
  if(market.purchases.some(p=>p.buyer===owner&&during(p.at))||needs.homeMeals.some(m=>(m.actor===owner||m.chef===owner)&&during(m.at))||needs.snacksEaten.some(s=>s.actor===owner&&during(s.at))||needs.drinksTaken.some(d=>d.actor===owner&&during(d.at))||needs.foodGifts.some(g=>(g.giver===owner||g.recipient===owner)&&during(g.at))||needs.drinkGifts.some(g=>(g.giver===owner||g.recipient===owner)&&during(g.at))||needs.foodGiftDeclines.some(g=>(g.giver===owner||g.recipient===owner)&&during(g.at)))return true;
  for(const plan of room.characterGatherings??[])if(['planned','going','completed'].includes(plan.status)&&[plan.host,...(plan.group?plan.guests??[]:[plan.guest])].includes(owner)&&start<Date.parse(plan.endsAt)&&end>Date.parse(plan.startsAt))return true;
  if(offlineTimelineOverlaps(timeline,[owner],start,end)||goals.some(goal=>goal.owner===owner&&goal.sessions?.some(session=>during(session.at))))return true;
  if((room.offlineRoutineActions??[]).some(action=>action.owner===owner&&start<Date.parse(action.endAt)&&end>Date.parse(action.startAt)))return true;
  const freeChoice=room.freeTimeChoices?.[owner];if(freeChoice&&Date.parse(freeChoice.createdAt)<end&&Date.parse(freeChoice.expiresAt)>start&&(freeChoice.mode!=='project'||freeChoice.projectId!==goalId))return true;
  for(const project of [townProjects.project,townProjects.wayfinding])if(project)for(const session of [...project.sessions,...(project.offlineSessions??[])])if((('actor'in session&&session.actor===owner)||('team'in session&&session.team.includes(owner)))&&start<Date.parse(session.completedAt)&&end>Date.parse(session.startedAt))return true;
  return false;
 };
 const fromBound=Math.max(from,to-MAX_CATCH_UP_MS),slotMs=30*60_000,first=Math.ceil(fromBound/slotMs)*slotMs;
 for(let start=first;start+slotMs<=to;start+=slotMs){
  if(start<from)continue;const end=start+slotMs,at=start+slotMs/2,clock=journalClock(new Date(at),timeZone),day=clock.date;
  for(const original of goals){
   const goal=goals.find(g=>g.id===original.id);if(!goal||goal.completedAt||Date.parse(goal.createdAt)>start)continue;
   const choice=townGoalChoice(goal);if(choice.activity.startsWith('shared-')||goal.sessions?.some(session=>journalClock(new Date(session.at),timeZone).date===day))continue;
   const plan=scheduledPlan(goal.owner,new Date(at),timeZone,next,clock);if(!plan||plan.busy||plan.pose==='sleep'||actionsAt(goal.owner,goal.id,start,end))continue;
   const activity=choice.activity,actionFor=(candidate:StaffPlan)=>activity==='read'&&candidate.pose==='read'?'offline-read':activity==='sketch'&&candidate.pose==='sketch'?'offline-sketch':activity==='tinker'&&candidate.area==='workshop'&&candidate.pose==='play'?'offline-tinker':activity==='bottle'&&candidate.pose==='bottle'&&(candidate.area==='lyra-room'||candidate.area==='library')?'offline-bottle':undefined,action=actionFor(plan);if(!action)continue;
   const slotAvailable=scheduleWindowAvailable(start,end-1,sample=>{const local=journalClock(new Date(sample),timeZone),date=new Date(sample);if(local.time<'10:00'||local.time>='17:00'||townEventCalendar(date,timeZone,calendar).active.length)return false;const scheduled=scheduledPlan(goal.owner,date,timeZone,next,local);if(!scheduled||scheduled.busy||scheduled.pose==='sleep'||actionFor(scheduled)!==action)return false;const outdoor=['community-garden','park','beach','swimming-cove','market','square','street'].includes(scheduled.area);return !outdoor||!weatherNeedsShelter(townWeather(local,next.weather??DEFAULT_TOWN_WEATHER));});
   if(!slotAvailable||!commitmentWindowAvailable(next,[goal.owner],start,end))continue;
   const eventId=`offline-step:${day}`,atIso=new Date(end).toISOString(),outcome=`A scheduled solo ${activity==='tinker'?'workbench':activity} period advanced this project by one session; no separate finished object was recorded.`,advanced=progressTownGoals(goals,eventId,action,outcome,[goal.owner],new Date(end),timeZone);
   if(advanced===goals)continue;
   let wallet=roomEconomy(next);
   if(!goal.evidence.length&&!wallet.processed.includes(projectSupplyKey(goal))){
    const cost=projectSupplyPrice(goal);if(wallet.balances[goal.owner]<cost)continue;
    const receipt=postCoins(wallet,{id:projectSupplyKey(goal),from:goal.owner,to:'supplies',amount:cost,note:'Supplies used for a personal project',at:new Date(start).toISOString()});if(!receipt)continue;wallet=receipt;
   }
   const updated=advanced.find(g=>g.id===goal.id),old=goal;
   if(updated?.completedAt&&!old.completedAt&&!wallet.processed.includes(`project-award:${goal.id}`))wallet=postCoins(wallet,{id:`project-award:${goal.id}`,from:'earnings',to:goal.owner,amount:20,note:'Town award for a finished personal project',at:atIso})??wallet;
   goals=advanced;next={...next,...economyPatch(next,wallet),personalGoals:goals};
   const entry=offlineTimelineEntry(`solo:${goal.id}:${eventId}`,'personal-project','completed',[goal.owner],new Date(start).toISOString(),atIso);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);
   completedSessions++;
  }
 }
 return {room:{...next,...(timeline!==room.offlineTimeline?{offlineTimeline:timeline}:{})} as T,completedSessions};
}

/**
 * Let an already-joined, role-capable volunteer crew make one shared project
 * work block per town day while the app is away. This records crew progress,
 * never dialogue, individual memories, wages or personal-project evidence.
 */
export function advanceOfflineTownProjects<T extends RoomState>(room:T,timeZone:string,from:number,to:number):{room:T;completedSessions:number}{
 if(!Number.isFinite(from)||!Number.isFinite(to)||to-from<60*60_000)return {room,completedSessions:0};
  let next:RoomState={...room},completedSessions=0,workedDays=new Set<string>(),timeline=room.offlineTimeline??[],saved=validateResidentTownProjects(room.residentTownProjects,roomEconomy(room).processed);
  const paid=roomEconomy(room).processed,ready=[saved.project,saved.wayfinding].some(project=>{
   if(!project||project.completedAt)return false;const stage=townProjectDefinitions[project.definition].stages[townProjectStage(project)],members=project.members.filter(member=>!member.leftAt);
   return !!stage&&members.length>=2&&members.some(member=>member.roles.includes(stage.role))&&paid.includes(townProjectMaterialKey(townProjectStage(project),project.definition));
  });
  if(!ready)return {room,completedSessions:0};
 const maxFrom=Math.max(from,to-MAX_CATCH_UP_MS);
  for(let cursor=maxFrom;cursor+60*60_000<=to;cursor+=30*60_000){
  const start=cursor,end=cursor+60*60_000,startClock=journalClock(new Date(start),timeZone),endClock=journalClock(new Date(end),timeZone),day=startClock.date;
  if(startClock.time<'10:00'||startClock.time>='17:00'||endClock.date!==day||endClock.time>'17:00'||workedDays.has(day))continue;
   const alreadyWorked=[saved.project,saved.wayfinding].some(project=>project&&[...project.sessions,...(project.offlineSessions??[])].some(session=>session.day===day));
  if(alreadyWorked)continue;
  let clear=true;for(let at=start+5*60_000;at<end;at+=10*60_000){const weather=townWeather(journalClock(new Date(at),timeZone),next.weather??DEFAULT_TOWN_WEATHER);if(weatherNeedsShelter(weather)){clear=false;break;}}
  if(!clear)continue;
  const startIso=new Date(start).toISOString(),endIso=new Date(end).toISOString(),events=next.townEvents??[];
  let finished=false;
  for(const definition of ['reading-pavilion','park-wayfinding'] as const){
   const project=definition==='reading-pavilion'?saved.project:saved.wayfinding;if(!project||project.completedAt)continue;
   const stageIndex=townProjectStage(project),stage=townProjectDefinitions[definition].stages[stageIndex];if(!stage)continue;
    if(!roomEconomy(next).processed.includes(townProjectMaterialKey(stageIndex,definition)))continue;
   const members=project.members.filter(member=>Date.parse(member.at)<=start&&(!member.leftAt||Date.parse(member.leftAt)>=end));
   if(members.length<2)continue;
   let team:TownProjectOfflineSession['team']|undefined;
   for(const roleMember of members.filter(member=>member.roles.includes(stage.role))){
    for(const partner of members){
     if(partner.actor===roleMember.actor)continue;
     const pair=[roleMember.actor,partner.actor] as const;
     if(pair.some(id=>childResident(id))&&!pair.some(id=>!childResident(id)))continue;
      const canAttend=!offlineTimelineOverlaps(timeline,pair,start,end)&&characterWindowAvailable(pair,startIso,endIso,timeZone,events)&&commitmentWindowAvailable(next,pair,start,end)&&pair.every(id=>{const plan=scheduledPlan(id,new Date(start),timeZone,next,startClock);return !!plan&&plan.pose!=='sleep'&&!plan.busy;});
     if(canAttend){team=[...pair];break;}
    }
    if(team)break;
   }
    if(!team)continue;
    const currentState=saved,currentProject=definition==='reading-pavilion'?currentState.project:currentState.wayfinding;
   if(!currentProject||currentProject.completedAt||townProjectStage(currentProject)!==stageIndex)continue;
   const record:TownProjectOfflineSession={id:`town-project-offline:${definition}:${day}:${stageIndex}`,stage:stageIndex,day,startedAt:startIso,completedAt:endIso,team};
    const updated=finishOfflineTownProjectSession(currentProject,record,timeZone,roomEconomy(next).processed,Date.parse(endIso));if(!updated)continue;
    const field=definition==='reading-pavilion'?'project':'wayfinding';next={...next,residentTownProjects:{...currentState,[field]:updated}};saved=validateResidentTownProjects(next.residentTownProjects,roomEconomy(next).processed);
    const entry=offlineTimelineEntry(record.id,'town-project','completed',team,startIso,endIso);if(entry)timeline=mergeOfflineActivityTimeline(timeline,[entry]);
    next.offlineTimeline=timeline;completedSessions++;workedDays.add(day);finished=true;break;
  }
  if(finished)continue;
 }
  return {room:next as T,completedSessions};
}

/**
 * Advance only deterministic town systems from saved wall-clock time. Schedules
 * supply the residents' locations and poses; no conversation or social-memory
 * callbacks are run while the app is closed.
 */
export function advanceTownContinuity<T extends RoomState>(room:T,timeZone:string,now=new Date(),resumeGap=false):T{
 const nowMs=now.getTime(),nowIso=now.toISOString();
 if(!Number.isFinite(nowMs))return room;
 const savedSimulationAt=Date.parse(room.townSimulationAt??''),savedNeedsAt=Date.parse(room.townNeedsAt??room.townSimulationAt??'');
 const savedTimeZone=room.townSimulationTimeZone;
 // A saved gap belongs to the timezone in which it began. Replaying its
 // schedules in a newly selected zone can invent work, shopping, or meals.
 // Keep recorded outcomes available to conflict checks, then start a fresh
 // simulation baseline in the current zone.
 if(resumeGap&&savedTimeZone&&savedTimeZone!==timeZone){
  const timelineFrom=Number.isFinite(savedSimulationAt)?Math.max(savedSimulationAt,nowMs-MAX_CATCH_UP_MS):nowMs;
  const indexed=synchronizeOfflineActivityTimeline(room,savedTimeZone,timelineFrom,nowMs);
  return {...indexed,townNeedsAt:nowIso,townSimulationAt:nowIso,townSimulationTimeZone:timeZone} as T;
 }
 let next:RoomState={...room};
 const routineCommitments=residentCommitments(next);
 let cachedPlanKey='',cachedPlans:Partial<Record<EconomyActor,StaffPlan|undefined>>={};
 const plansAt=(at:Date,state:RoomState)=>{
  const clock=journalClock(at,timeZone),minute=Number(clock.time.slice(3,5)),key=`${clock.date}:${clock.time.slice(0,2)}:${minute<30?'00':'30'}`;
  if(key!==cachedPlanKey){cachedPlanKey=key;cachedPlans=Object.fromEntries(economyActors.map(id=>[id,scheduledPlan(id,at,timeZone,state,clock)]));}
  return cachedPlans;
 };

 // Pay scheduled shifts only for a genuine saved-time gap. Visible work is
 // measured by useTownEconomy and must not be counted a second time here.
 if(resumeGap&&Number.isFinite(savedSimulationAt)&&savedSimulationAt<nowMs-MAX_OFFLINE_WAGE_GAP_MS){
  let cursor=Math.max(savedSimulationAt,nowMs-MAX_CATCH_UP_MS),ledger:WorkLedger=room.townWorkLedger??{day:'',elapsed:{}};
  while(cursor<nowMs){
   const end=Math.min(cursor+RESIDENT_HUNGER_STEP_MS,nowMs),sampleAt=new Date(cursor+(end-cursor)/2),stamp=new Date(end).toISOString(),day=journalClock(sampleAt,timeZone).date;
   const plans=plansAt(sampleAt,room),working:EconomyActor[]=economyActors.filter(id=>{const plan=plans[id];return !!plan?.busy&&plan.pose!=='sleep';});
   const result=observeTownWork(roomEconomy(next),ledger,day,end-cursor,working,stamp);ledger=result.progress;
   if(result.wallet!==roomEconomy(next))next={...next,...economyPatch(next,result.wallet)};
   cursor=end;
  }
  next.townWorkLedger=ledger;
 }

 // A room from an older build starts its persistent simulation clock at first
 // load. Future catch-up advances in ten-minute steps and keeps the remainder.
 let cursor=Number.isFinite(savedNeedsAt)&&savedNeedsAt<=nowMs?savedNeedsAt:nowMs;
 cursor=Math.max(cursor,nowMs-MAX_CATCH_UP_MS);
 const routineFrom=Math.max(cursor,nowMs-MAX_CATCH_UP_MS),routineNeedStarts:number[]=[],routineNeedsAt=new Map<number,RoomState['needs']>();let routineNeedIndex=0;
 if(resumeGap&&Number.isFinite(savedNeedsAt)&&savedNeedsAt<nowMs&&(!room.townSimulationTimeZone||room.townSimulationTimeZone===timeZone)){
  let routineDay=journalClock(new Date(routineFrom),timeZone).date;const routineLastDay=journalClock(new Date(nowMs),timeZone).date;
  while(routineDay<=routineLastDay){for(let hour=10;hour<=19;hour++){const at=localInstant(routineDay,`${String(hour).padStart(2,'0')}:00`,timeZone);if(at!==undefined&&at>=routineFrom&&at<nowMs)routineNeedStarts.push(at);}if(routineDay===routineLastDay)break;routineDay=nextLocalDay(routineDay);}
 }
 while(cursor+RESIDENT_HUNGER_STEP_MS<=nowMs){
  const start=cursor,end=cursor+RESIDENT_HUNGER_STEP_MS,sampleAt=new Date(start+RESIDENT_HUNGER_STEP_MS/2),stamp=new Date(end).toISOString(),day=journalClock(sampleAt,timeZone).date;
  while(routineNeedIndex<routineNeedStarts.length&&routineNeedStarts[routineNeedIndex]!<end){const at=routineNeedStarts[routineNeedIndex++]!;if(at>=start)routineNeedsAt.set(at,next.needs);}
  const plans=plansAt(sampleAt,next);
  const needsPeople:Partial<Record<EconomyActor,NeedsPresence>>={},marketPeople:Partial<Record<EconomyActor,MarketPresence>>={};
  for(const id of economyActors){
   const plan=plans[id];if(!plan)continue;
   needsPeople[id]={active:true,area:plan.area,walking:false,pose:plan.pose};
   marketPeople[id]={active:true,area:plan.area,point:plan.point,walking:false};
  }
  const routinePeople=Object.fromEntries(economyActors.map(id=>{
   const reserved=routineCommitments.some(record=>record.people.includes(id as TownCharacter)&&start<record.end+15*60_000&&end>record.start-15*60_000);
   return [id,reserved];
  })) as Record<EconomyActor,boolean>;
  const routineNeedsPeople={...needsPeople},routineMarketPeople={...marketPeople};
  for(const id of economyActors)if(routinePeople[id]){
   if(routineNeedsPeople[id])routineNeedsPeople[id]={...routineNeedsPeople[id]!,active:false};
   if(routineMarketPeople[id])routineMarketPeople[id]={...routineMarketPeople[id]!,active:false};
  }
  const needs=advanceResidentNeeds(next.needs,1,needsPeople);
  if(needs!==next.needs)next={...next,needs};
  next=observeWeeklyChildAllowance(next,day,stamp);
  next=restockMarket(next,routineMarketPeople,day,stamp);
  next=residentMarketShopping(next,routineMarketPeople,day,stamp,.5);
  const outfitShoppers={...routineMarketPeople};delete outfitShoppers.mana;
  next=residentClothingShopping(next,outfitShoppers,day,stamp,.5);
  next=residentSnackEating(next,routineMarketPeople,stamp);
  next=residentHomeCooking(next,routineNeedsPeople,stamp);
  next=residentDrinkConsumption(next,routineMarketPeople,stamp);
  cursor=end;
 }
 next.townNeedsAt=new Date(cursor).toISOString();
 const timelineFrom=Number.isFinite(savedSimulationAt)?Math.max(savedSimulationAt,nowMs-MAX_CATCH_UP_MS):nowMs;
 next=synchronizeOfflineActivityTimeline(next,timeZone,timelineFrom,nowMs);
 if(resumeGap&&Number.isFinite(savedSimulationAt)&&savedSimulationAt<nowMs){
  const projects=advanceOfflineTownProjects(next,timeZone,Math.max(savedSimulationAt,nowMs-MAX_CATCH_UP_MS),nowMs);next=projects.room;
  next=synchronizeOfflineActivityTimeline(next,timeZone,timelineFrom,nowMs);
 }
 if(resumeGap&&Number.isFinite(savedNeedsAt)&&savedNeedsAt<nowMs&&(!savedTimeZone||savedTimeZone===timeZone))next=advanceOfflineResidentRoutines(next,timeZone,routineFrom,cursor,routineNeedsAt);
 next=synchronizeOfflineActivityTimeline(next,timeZone,timelineFrom,nowMs);
 next.townSimulationTimeZone=timeZone;
 next.townSimulationAt=nowIso;
 return next as T;
}
