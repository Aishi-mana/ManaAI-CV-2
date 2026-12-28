import {gatheringParticipants,type CharacterGathering} from './characterGatherings';
import {sharedEventDefinitions,type SharedTownEvent} from './sharedTownEvents';
import {townCharacterIds,type TownCharacter} from './townCharacters';
import {townProjectDefinitions,type ResidentTownProjects} from './residentTownProjects';
import type {TownPersonalGoal} from './townPersonalGoals';
import type {SharedMemory} from './residentRelationships';

export const TOWN_CHRONICLE_LIMIT=512;
export const TOWN_CHRONICLE_PAGE_SIZE=8;

export type TownChronicleVenue='Manaverse Park'|'Reading Pavilion'|'Coast Lane Apartments lounge'|'Workshop'|'Town Square'|'Town Hall'|'Shellglass Beach'|'Lantern Market'|'Community Garden'|'Coffee Shop';
export type TownChronicleEntry=
 |{kind:'celebration';id:string;at:string;day:string;definition:keyof typeof sharedEventDefinitions;venue:'Manaverse Park'|'Coffee Shop'|'Town Square';attendees:(TownCharacter|'aishi')[];preparations:{owner:TownCharacter;taskId:string}[]}
 |{kind:'resident-group';id:string;at:string;activity:'beach-care'|'park-walk'|'garden-work'|'garden'|'beach'|'market'|'cafe'|'reading'|'sketch';venue:TownChronicleVenue;attendees:(TownCharacter|'aishi')[];tradition?:{sources:[string,string]}}
 |{kind:'resident-project';id:string;at:string;definition:keyof typeof townProjectDefinitions;contributors:TownCharacter[]}
 |{kind:'resident-encounter';id:string;at:string;place:string;participants:TownCharacter[]}
 |{kind:'resident-display';id:string;at:string;title:string;contributors:TownCharacter[];action:'displayed'|'taken-down'};

export function chronicleGroupTitle(entry:Extract<TownChronicleEntry,{kind:'resident-group'}>){
 if(entry.activity==='beach-care')return 'Shellglass Beach clean-up';
 if(entry.activity==='park-walk')return 'Quiet park-path walk';
 if(entry.activity==='garden-work')return 'Community Garden workday';
 if(entry.activity==='garden')return 'Community Garden visit';
 if(entry.activity==='beach')return 'Dry-land beach outing';
 if(entry.activity==='market')return 'Lantern Market outing';
 if(entry.activity==='cafe')return 'Coffee Shop group visit';
 if(entry.activity==='reading')return entry.venue==='Reading Pavilion'?'Reading Pavilion circle':entry.venue==='Town Hall'?'Town Hall reading circle':`${entry.venue} reading circle`;
 return entry.venue==='Workshop'?'Workshop sketch session':`${entry.venue} sketch session`;
}
export function chronicleGroupSummary(entry:Extract<TownChronicleEntry,{kind:'resident-group'}>){
 if(entry.activity==='beach-care')return 'Completed the path-side clean-up of the visible paper scraps.';
 if(entry.activity==='park-walk')return 'Completed a group walk along the familiar park path.';
 if(entry.activity==='garden-work')return 'Completed a supervised group workday in the garden.';
 if(entry.activity==='garden')return 'Spent time together in the garden.';
 if(entry.activity==='beach')return 'Spent time together on dry land at the beach.';
 if(entry.activity==='market')return 'Visited the market together.';
 if(entry.activity==='cafe')return 'Met together at the Coffee Shop.';
 if(entry.activity==='reading')return 'Spent quiet time reading together; no book title or contents are recorded.';
 return 'Shared sketch practice; no finished artwork is implied.';
}

type ChronicleSource={sharedTownEvents?:readonly SharedTownEvent[];characterGatherings?:readonly CharacterGathering[];residentTownProjects?:ResidentTownProjects;personalGoals?:readonly TownPersonalGoal[];sharedMemories?:readonly SharedMemory[]};
const knownCharacters=new Set<string>(townCharacterIds);
const venues=new Set<TownChronicleVenue>(['Manaverse Park','Reading Pavilion','Coast Lane Apartments lounge','Workshop','Town Square','Town Hall','Shellglass Beach','Lantern Market','Community Garden','Coffee Shop']);
const encounterPlaces:Record<string,string>={park:'the park','community-garden':'the Community Garden',beach:'the beach',market:'Lantern Market',cafe:'the Coffee Shop',library:'Lyra’s Library',square:'Town Square','coast-apartments':'the Coast Lane lobby',workshop:'the Second Street Workshop'};
const groupActivities=new Set<string>(['beach-care','park-walk','garden-work','garden','beach','market','cafe','reading','sketch']);

function isRecord(value:unknown):value is Record<string,unknown>{return typeof value==='object'&&value!==null&&!Array.isArray(value);}
function idValue(value:unknown):value is string{return typeof value==='string'&&value.length>0&&value.length<=240&&/^[\w:.-]+$/.test(value);}
function dateValue(value:unknown):value is string{return typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=Date.now();}
function dayValue(value:unknown):value is string{return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(`${value}T12:00:00Z`));}
function resident(value:unknown):value is TownCharacter{return typeof value==='string'&&knownCharacters.has(value);}
function people(value:unknown,allowAishi:true):(TownCharacter|'aishi')[]|undefined;
function people(value:unknown,allowAishi:false):TownCharacter[]|undefined;
function people(value:unknown,allowAishi:boolean):(TownCharacter|'aishi')[]|undefined{
 if(!Array.isArray(value)||value.length>25)return;
 const result=[...new Set(value.filter((item):item is TownCharacter|'aishi'=>resident(item)||(allowAishi&&item==='aishi')))];
 if(result.length!==value.length)return;
 return result;
}
function groupVenue(plan:CharacterGathering):TownChronicleVenue|undefined{
 if(plan.groupVenue==='lyra-library')return undefined;
 if(plan.groupVenue==='reading-pavilion')return 'Reading Pavilion';
 if(plan.groupVenue==='coast-apartment-lobby')return 'Coast Lane Apartments lounge';
 if(plan.groupVenue==='workshop')return 'Workshop';
 if(plan.groupVenue==='town-square')return 'Town Square';
 if(plan.groupVenue==='town-hall')return 'Town Hall';
 if(plan.groupActivity==='beach'||plan.groupActivity==='beach-care')return 'Shellglass Beach';
 if(plan.groupActivity==='market')return 'Lantern Market';
 if(plan.groupActivity==='garden'||plan.groupActivity==='garden-work')return 'Community Garden';
 if(plan.groupActivity==='lunch'||!plan.groupActivity&&plan.kind==='cafe')return 'Coffee Shop';
 if(plan.groupActivity==='park'||plan.groupActivity==='park-walk'||plan.groupActivity==='creative')return 'Manaverse Park';
 return undefined;
}
function groupActivity(plan:CharacterGathering):'beach-care'|'park-walk'|'garden-work'|'garden'|'beach'|'market'|'cafe'|'reading'|'sketch'|undefined{
 if(plan.groupActivity==='beach-care'||plan.groupActivity==='park-walk'||plan.groupActivity==='garden-work'||plan.groupActivity==='garden'||plan.groupActivity==='beach'||plan.groupActivity==='market')return plan.groupActivity;
 if(plan.groupActivity==='lunch'||!plan.groupActivity&&plan.kind==='cafe')return 'cafe';
 if(plan.kind==='read')return 'reading';
 if(plan.kind==='sketch')return 'sketch';
 return undefined;
}
function validGroup(plan:CharacterGathering){
 if(plan.group!==true||plan.status!=='completed'||!plan.startedAt||!plan.completedAt)return false;
 const started=Date.parse(plan.startedAt),completed=Date.parse(plan.completedAt),ends=Date.parse(plan.endsAt);
 if(!Number.isFinite(started)||!Number.isFinite(completed)||!Number.isFinite(ends)||completed<started||completed>ends||completed>Date.now())return false;
 const attendees=[...new Set(plan.attendees??[])];
 return attendees.includes(plan.host)&&attendees.filter(id=>id!=='aishi').length>=3;
}
function completedTraditionSources(plan:CharacterGathering,history:readonly CharacterGathering[]):[string,string]|undefined{
 const tradition=plan.groupTradition;
 if(!tradition||!plan.groupActivity||plan.groupActivity==='beach-care'||!validGroup(plan)||!gatheringParticipants(plan).every(id=>plan.attendees?.includes(id)))return;
 const [firstId,lastId]=tradition.sources,first=history.find(item=>item.id===firstId),last=history.find(item=>item.id===lastId);
 if(!first||!last||first.id===last.id||!validGroup(first)||!validGroup(last)||first.groupActivity!==plan.groupActivity||last.groupActivity!==plan.groupActivity||
   !gatheringParticipants(first).every(id=>first.attendees?.includes(id))||!gatheringParticipants(last).every(id=>last.attendees?.includes(id)))return;
 const roster=(item:CharacterGathering)=>gatheringParticipants(item).slice().sort().join(':');
 if(roster(first)!==roster(last)||roster(plan)!==roster(last)||last.completedAt!==tradition.lastTogether)return;
 const firstAt=Date.parse(first.startsAt),lastAt=Date.parse(last.startsAt),lastCompleted=Date.parse(last.completedAt!),created=Date.parse(plan.createdAt);
 if(lastAt-firstAt<6*86400000||created-lastCompleted<6*86400000||created-lastCompleted>21*86400000||lastCompleted>=Date.parse(plan.startsAt))return;
 return [first.id,last.id];
}

export function validateTownChronicle(value:unknown):TownChronicleEntry[]{
 if(!Array.isArray(value))return [];
 const out:TownChronicleEntry[]=[];
 for(const raw of value.slice(-TOWN_CHRONICLE_LIMIT*2)){
  if(!isRecord(raw)||!idValue(raw.id)||!dateValue(raw.at))continue;
  if(raw.kind==='celebration'){
   const definition=typeof raw.definition==='string'&&raw.definition in sharedEventDefinitions?raw.definition as keyof typeof sharedEventDefinitions:undefined;
   const venue=raw.venue==='Manaverse Park'||raw.venue==='Coffee Shop'||raw.venue==='Town Square'?raw.venue:undefined;
   const attendees=people(raw.attendees,true);
   const preparations=Array.isArray(raw.preparations)?raw.preparations.slice(0,12).flatMap(item=>isRecord(item)&&resident(item.owner)&&typeof item.taskId==='string'&&item.taskId.length<=80&&sharedEventDefinitions[definition!]?.tasks.some(task=>task.id===item.taskId)?[{owner:item.owner,taskId:item.taskId}]:[]):[];
   if(definition&&venue&&attendees&&dayValue(raw.day))out.push({kind:'celebration',id:raw.id,at:raw.at,day:raw.day,definition,venue,attendees,preparations});
  }else if(raw.kind==='resident-group'){
   const activity=typeof raw.activity==='string'&&groupActivities.has(raw.activity)?raw.activity as Extract<TownChronicleEntry,{kind:'resident-group'}>['activity']:undefined;
   const venue=typeof raw.venue==='string'&&venues.has(raw.venue as TownChronicleVenue)?raw.venue as TownChronicleVenue:undefined;
   const attendees=people(raw.attendees,true);
   const savedTradition=isRecord(raw.tradition)&&Array.isArray(raw.tradition.sources)&&raw.tradition.sources.length===2&&raw.tradition.sources.every(id=>idValue(id)&&id!==raw.id)&&new Set(raw.tradition.sources).size===2?{sources:raw.tradition.sources as [string,string]}:undefined;
   if(activity&&venue&&attendees&&attendees.filter(id=>id!=='aishi').length>=3)out.push({kind:'resident-group',id:raw.id,at:raw.at,activity,venue,attendees,...(savedTradition?{tradition:savedTradition}:{})});
  }else if(raw.kind==='resident-project'){
   const definition=typeof raw.definition==='string'&&raw.definition in townProjectDefinitions?raw.definition as keyof typeof townProjectDefinitions:undefined;
   const contributors=people(raw.contributors,false);
   if(definition&&contributors&&contributors.length>=2)out.push({kind:'resident-project',id:raw.id,at:raw.at,definition,contributors});
  }else if(raw.kind==='resident-encounter'){
   const participants=people(raw.participants,false);
   if(participants&&participants.length>=2&&participants.length<=4&&typeof raw.place==='string'&&Object.values(encounterPlaces).includes(raw.place))out.push({kind:'resident-encounter',id:raw.id,at:raw.at,place:raw.place,participants});
  }else if(raw.kind==='resident-display'){
   const contributors=people(raw.contributors,false);
   const action=raw.action==='displayed'||raw.action==='taken-down'?raw.action:undefined;
   if(contributors&&action&&typeof raw.title==='string'&&raw.title.trim().length>0&&raw.title.length<=64)out.push({kind:'resident-display',id:raw.id,at:raw.at,title:raw.title.trim(),contributors,action});
  }
 }
 const unique=new Map<string,TownChronicleEntry>();
 for(const entry of out)unique.set(entry.id,entry);
 return [...unique.values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id)).slice(0,TOWN_CHRONICLE_LIMIT);
}

export function buildTownChronicle(source:ChronicleSource):TownChronicleEntry[]{
 const entries:TownChronicleEntry[]=[];
 const gatheringHistory=source.characterGatherings??[];
 for(const event of source.sharedTownEvents??[]){
  if(event.status!=='completed'||!event.completedAt||Date.parse(event.completedAt)>Date.now())continue;
  const definition=sharedEventDefinitions[event.definition],definitionId=event.definition as keyof typeof sharedEventDefinitions;if(!definition)continue;
  const attendees=people(event.attendees??[],true);if(!attendees)continue;
  const venue=event.venue==='park'?'Manaverse Park':event.venue==='cafe'?'Coffee Shop':event.venue==='square'?'Town Square':undefined;
  if(!venue||!dayValue(event.date))continue;
  const preparations=definition.tasks.filter(task=>event.tasks.some(saved=>saved.id===task.id&&!!saved.completedAt)).map(task=>({owner:task.owner,taskId:task.id}));
  entries.push({kind:'celebration',id:event.id,at:event.completedAt,day:event.date,definition:definitionId,venue,attendees,preparations});
 }
 for(const plan of gatheringHistory){
  if(!validGroup(plan))continue;
  const venue=groupVenue(plan),activity=groupActivity(plan);if(!venue||!activity||!groupActivities.has(activity))continue;
  const attendees=[...new Set(plan.attendees??[])].filter((id):id is TownCharacter|'aishi'=>id==='aishi'||resident(id));
  const tradition=completedTraditionSources(plan,gatheringHistory);
  entries.push({kind:'resident-group',id:plan.id,at:plan.completedAt!,activity,venue,attendees,...(tradition?{tradition:{sources:tradition}}:{})});
 }
 for(const project of [source.residentTownProjects?.project,source.residentTownProjects?.wayfinding]){
  if(!project?.completedAt||!(project.definition in townProjectDefinitions)||Date.parse(project.completedAt)>Date.now())continue;
  const definition=project.definition as keyof typeof townProjectDefinitions;
  const contributors=[...new Set([...project.sessions.map(session=>session.actor),...(project.offlineSessions??[]).flatMap(session=>session.team)])].filter(resident);
  if(contributors.length>=2)entries.push({kind:'resident-project',id:`town-project:${definition}`,at:project.completedAt,definition,contributors});
 }
 const encounterGroups=new Map<string,SharedMemory[]>();
 for(const memory of source.sharedMemories??[]){
  if(!memory.id.startsWith('offline-encounter:'))continue;
  const parts=memory.id.split(':'),eventId=parts.slice(0,-2).join(':'),eventParts=eventId.split(':'),signature=eventParts[4],area=eventParts[3];
  if(eventParts.length!==5||!signature||!area||!encounterPlaces[area])continue;
  const participants=signature.split('+');
  if(participants.length<2||participants.length>4||new Set(participants).size!==participants.length||participants.some(id=>!knownCharacters.has(id)))continue;
  const at=Date.parse(memory.at),place=encounterPlaces[area];
  if(!Number.isFinite(at)||at>Date.now()||memory.activity!==`scheduled ${place} encounter`||!memory.fact.includes(`We were both present in ${place} during overlapping scheduled free time. No conversation or specific activity was recorded.`))continue;
  const group=encounterGroups.get(eventId)??[];group.push(memory);encounterGroups.set(eventId,group);
 }
 for(const [id,memories] of encounterGroups){
  const parts=id.split(':'),area=parts[3],place=area?encounterPlaces[area]:undefined;
  const parsedParticipants=parts[4]?.split('+');
  if(!parsedParticipants||!place||parsedParticipants.length<2||parsedParticipants.length>4)continue;
  const at=memories[0]?.at;if(!at||memories.some(memory=>memory.at!==at))continue;
  const complete=parsedParticipants.every(owner=>parsedParticipants.every(partner=>owner===partner||memories.some(memory=>memory.id===`${id}:${owner}:${partner}`)));
  if(!complete)continue;
  entries.push({kind:'resident-encounter',id,at,place,participants:parsedParticipants.filter(resident)});
 }
 for(const goal of source.personalGoals??[]){
  const creation=goal.creation,history=goal.publicDisplayHistory??(goal.publicDisplayAt?[{at:goal.publicDisplayAt,action:'displayed' as const}]:[]);
  if(!goal.completedAt||!creation)continue;
  const contributors=people(creation.credits??[goal.owner],false);if(!contributors)continue;
  history.forEach((event,index)=>{
   if(!dateValue(event.at)||Date.parse(event.at)<Date.parse(goal.completedAt!))return;
   const action=event.action==='displayed'?'displayed':event.action==='removed'?'taken-down':undefined;
   if(!action||typeof creation.title!=='string'||!creation.title.trim()||creation.title.length>64)return;
   entries.push({kind:'resident-display',id:`${goal.id}:public-display:${event.at}:${action}:${index}`,at:event.at,title:creation.title.trim(),contributors,action});
  });
 }
 return validateTownChronicle(entries);
}

export function mergeTownChronicle(archive:unknown,fresh:readonly TownChronicleEntry[]):TownChronicleEntry[]{
 const previous=validateTownChronicle(archive),current=validateTownChronicle(fresh),merged=new Map<string,TownChronicleEntry>();
 for(const entry of current)merged.set(entry.id,entry);
 // Once captured, a public Chronicle fact remains stable if its source list later rotates.
 for(const entry of previous){
  const newer=merged.get(entry.id);
  // A still-verifiable group pattern may enrich an older archived gathering without changing its original facts.
  if(entry.kind==='resident-group'&&!entry.tradition&&newer?.kind==='resident-group'&&newer.tradition)merged.set(entry.id,{...entry,tradition:newer.tradition});
  else merged.set(entry.id,entry);
 }
 return [...merged.values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id)).slice(0,TOWN_CHRONICLE_LIMIT);
}
