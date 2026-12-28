import {isTownCharacter,type TownCharacter} from './townCharacters';
import {residentProfiles} from './residentProfiles';
import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';
import {isRecord} from './validation';
import type {ManaverseArea} from '../components/ManaverseMap';

export type OfflineRoutineBasis='routine'|'interest'|'quiet'|'rest';
export type OfflineRoutineAction={id:string;owner:TownCharacter;day:string;startAt:string;endAt:string;at:string;area:ManaverseArea;pose:string;basis:OfflineRoutineBasis};
export const OFFLINE_ROUTINE_ACTION_LIMIT=512;
export const offlinePublicRoutineAreas=['community-garden','beach','market','cafe','library','square','street','coast-apartments','workshop','town-hall'] as const;
export type OfflinePublicRoutineArea=typeof offlinePublicRoutineAreas[number];
export const offlinePublicRoutinePoses:Record<OfflinePublicRoutineArea,readonly string[]>={
 'community-garden':['read','sketch','think'],'beach':['read','sketch','think'],'market':['think'],
 cafe:['read','think'],library:['read','sketch','think'],square:['think'],street:['think'],
 'coast-apartments':['read','think'],workshop:['read','sketch','think'],'town-hall':['read','sketch','think'],
};
const offlinePublicRoutinePlaces:Record<OfflinePublicRoutineArea,string>={
 'community-garden':'the Community Garden',beach:'the beach',market:'Lantern Market',cafe:'the Coffee Shop',
 street:'Manaverse Street','town-hall':'Town Hall',
 library:'Lyra’s Library',square:'Town Square','coast-apartments':'the Coast Lane lobby',workshop:'the Second Street Workshop',
};
export const offlineRoutineOutdoorAreas:readonly string[]=['park','community-garden','beach','market','square','street'];
const routinePoses=new Set(['read','sketch','write','think','window','bottle','play']);
const isOfflinePublicRoutineArea=(area:string):area is OfflinePublicRoutineArea=>(offlinePublicRoutineAreas as readonly string[]).includes(area);
/** Under-thirteen residents may use familiar daytime public places without an errand or transaction. */
export function offlineRoutinePublicAreaAllowed(owner:TownCharacter,area:string){
 return characterAges[owner]>=INDEPENDENT_MINOR_AGE||area==='square'||area==='street';
}
function dayStamp(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(`${value}T12:00:00Z`));}
export function validateOfflineRoutineActions(raw:unknown):OfflineRoutineAction[]{
 if(!Array.isArray(raw))return [];
 const result:OfflineRoutineAction[]=[],seen=new Set<string>();
 for(const item of raw.slice(-OFFLINE_ROUTINE_ACTION_LIMIT)){
  if(!isRecord(item)||!isTownCharacter(item.owner)||typeof item.day!=='string'||!dayStamp(item.day)||item.id!==`offline-routine:${item.owner}:${item.day}`||seen.has(item.id)||typeof item.startAt!=='string'||typeof item.endAt!=='string'||typeof item.at!=='string'||![item.startAt,item.endAt,item.at].every(value=>Number.isFinite(Date.parse(value)))||Date.parse(item.endAt)-Date.parse(item.startAt)!==30*60_000||item.at!==item.endAt||typeof item.area!=='string'||item.area.length>48||!['routine','interest','quiet','rest'].includes(String(item.basis))||typeof item.pose!=='string'||!routinePoses.has(item.pose))continue;
  const home=item.owner==='mana'?'bedroom':residentProfiles[item.owner].home,publicArea=isOfflinePublicRoutineArea(item.area)?item.area:undefined,publicRoutinePoses=publicArea?offlinePublicRoutinePoses[publicArea]:undefined,areas=item.owner==='mana'?['bedroom','living','park',...(characterAges[item.owner]>=INDEPENDENT_MINOR_AGE?offlinePublicRoutineAreas:[])]:[home,'park',...(characterAges[item.owner]>=INDEPENDENT_MINOR_AGE?offlinePublicRoutineAreas:[])],areaAllowed=publicArea?offlineRoutinePublicAreaAllowed(item.owner,publicArea):areas.includes(item.area);
  const supported=item.owner==='mana'?['read','sketch','think','window','play']:residentProfiles[item.owner].activities.map(activity=>activity.pose);
  if(!areaAllowed||!supported.includes(item.pose)||publicRoutinePoses&&!publicRoutinePoses.includes(item.pose))continue;
  const start=Date.parse(item.startAt),end=Date.parse(item.endAt);if(!dayStamp(item.day)||start>=end)continue;
  seen.add(item.id);result.push({id:item.id,owner:item.owner,day:item.day,startAt:item.startAt,endAt:item.endAt,at:item.at,area:item.area as ManaverseArea,pose:item.pose,basis:item.basis as OfflineRoutineBasis});
 }
 return result.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
}

const poseText:Record<string,string>={read:'read quietly',sketch:'spent a little time sketching, with no finished artwork recorded',write:'spent time with a notebook, with no finished writing recorded',think:'took a quiet thinking break',window:'took a short window break',bottle:'spent some quiet time with the bottle collection',play:'spent some time in make-believe play'};
export function offlineRoutineActivityText(action:OfflineRoutineAction){
 const name=action.owner==='mana'?'Mana':residentProfiles[action.owner].name,place=isOfflinePublicRoutineArea(action.area)?`at ${offlinePublicRoutinePlaces[action.area]}`:action.area==='park'?'at the park':'at home';
 return `${name} ${poseText[action.pose]??'took a quiet personal break'} ${place}. No conversation, shared activity, skill gain or finished creation was recorded.`;
}
