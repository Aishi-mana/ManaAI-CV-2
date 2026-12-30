import {journalClock,validTimeZone} from './clock';
import {generatedAudioPath} from './musicStudio';

export type WeeklyCoverKind='local'|'web';
export type CoverMusicPreference='any'|'english-anime'|'japanese-anime';
export const COVER_MUSIC_PREFERENCES:readonly CoverMusicPreference[]=['any','english-anime','japanese-anime'];
export const validCoverMusicPreference=(x:unknown):x is CoverMusicPreference=>x==='any'||x==='english-anime'||x==='japanese-anime';
export interface WeeklyCoverRecord{
 id:string;kind:WeeklyCoverKind;week:string;at:string;title:string;
 sourceLabel:string;projectId:string;mix:string;vocal:string;seconds:number;
 sourceUrl?:string;
}
export interface OpeningAttempt{
 song:string;show:string;why:string;result:'unconfirmed'|'checking'|'eligible'|'miss';vote?:'more'|'less';
}
export interface WeeklyCovers{
 timeZone:string;
 musicPreference:CoverMusicPreference;
 local:{enabled:boolean;enabledAt:string|null;folder:string;used:string[];lastSlot?:{week:string;at:string}};
 web:{hunt?:{round:number;next:string};explored?:OpeningAttempt[];openingPicks?:boolean;retryAt?:string;enabled:boolean;enabledAt:string|null;lastSlot?:{week:string;at:string}};
 records:WeeklyCoverRecord[];
 lastOutcome?:{at:string;message:string};
}
export const COVER_WEEKDAYS:Record<WeeklyCoverKind,readonly number[]>={local:[2,4,6],web:[1,3,5,0]}; // sing Tue/Thu/Sat; download Mon/Wed/Fri/Sun
export const COVER_TIME='12:00';
export const COVER_RECORD_LIMIT=40;
const stamp=(x:unknown):x is string=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const weekId=(s:unknown):s is string=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&
 Number.isFinite(Date.parse(s+'T12:00:00Z'))&&
 new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s&&
 new Date(s+'T12:00:00Z').getUTCDay()===0;
const folderName=(s:unknown):s is string=>typeof s==='string'&&s.length>=3&&s.length<=1200&&
 /^[a-zA-Z]:[\\/]/.test(s)&&!s.includes('\0')&&!s.split(/[\\/]/).some(part=>part==='..');
const lastSlot=(v:unknown):{week:string;at:string}|undefined=>{
 const p=v&&typeof v==='object'?v as Record<string,unknown>:{};
 return weekId(p.week)&&stamp(p.at)?{week:p.week,at:p.at}:undefined;
};
const stringSet=(value:unknown,max:number)=>Array.isArray(value)?[...new Set(
 value.filter(x=>typeof x==='string'&&x.length<1200).slice(0,max) as string[])]:[];
function validHunt(raw:unknown):raw is {round:number;next:string}{
 const value=raw as {round:number;next:string}|null;
 return !!value&&stamp(value.next)&&Number.isSafeInteger(value.round)&&value.round>=0;
}
export function advanceOpeningSearch(state:WeeklyCovers,now=Date.now()):WeeklyCovers{
 const round=(state.web.hunt?.round??0)+1;
 const delay=Math.min(60,5*2**Math.min(round-1,4));
 return {...state,web:{...state.web,hunt:{round,next:new Date(now+delay*60000).toISOString()}}};
}
export function defaultWeeklyCovers(timeZone='Asia/Singapore'):WeeklyCovers{
 return {timeZone,musicPreference:'any',local:{enabled:false,enabledAt:null,folder:'',used:[]},
  web:{enabled:false,enabledAt:null},records:[]};
}
export function validateWeeklyCovers(value:unknown,timeZone='Asia/Singapore'):WeeklyCovers{
 const raw=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const zone=validTimeZone(raw.timeZone)?raw.timeZone:timeZone;
 const local=raw.local&&typeof raw.local==='object'?raw.local as Record<string,unknown>:{};
 const web=raw.web&&typeof raw.web==='object'?raw.web as Record<string,unknown>:{};
 const explored:OpeningAttempt[]=Array.isArray(web.explored)?web.explored.slice(0,36).flatMap(x=>
  x&&(x.song===''?x.result==='unconfirmed':true)&&[x.song===''?x.show:x.song,x.show].every(n=>typeof n==='string'&&/^[\p{L}\p{N} !&.,?'-]{2,70}$/u.test(n))&&
  typeof x.why==='string'&&['unconfirmed','eligible','miss'].includes(x.result)?
   [{song:x.song,show:x.show,why:x.why.slice(0,140),result:x.result,...(x.vote==='more'||x.vote==='less'?{vote:x.vote}:{})}]:[]):[];
 const folder=folderName(local.folder)?local.folder:'';
 const atLocal=stamp(local.enabledAt)?local.enabledAt:null;
 const atWeb=stamp(web.enabledAt)?web.enabledAt:null;
 const state:WeeklyCovers={
  timeZone:zone,musicPreference:validCoverMusicPreference(raw.musicPreference)?raw.musicPreference:'any',
  local:{enabled:local.enabled===true&&!!folder&&!!atLocal,enabledAt:atLocal,
   folder,used:stringSet(local.used,100),...(lastSlot(local.lastSlot)?{lastSlot:lastSlot(local.lastSlot)}:{})},
  web:{...(web.openingPicks===true&&validHunt(web.hunt)?{hunt:web.hunt}:{}),...(explored.length?{explored}:{}),...(web.openingPicks===true?{openingPicks:true}:{}),...(stamp(web.retryAt)&&lastSlot(web.lastSlot)?{retryAt:web.retryAt}:{}),
   enabled:web.enabled===true&&!!atWeb,enabledAt:atWeb,...(lastSlot(web.lastSlot)?{lastSlot:lastSlot(web.lastSlot)}:{})},
  records:[],
 };
 const ids=new Set<string>(),slots=new Set<string>();
 if(Array.isArray(raw.records))for(const item of raw.records.slice(0,COVER_RECORD_LIMIT)){
  if(!item||typeof item!=='object'||Array.isArray(item))continue;
  const r=item as Record<string,unknown>;
  if(typeof r.id!=='string'||!/^cover-record-[a-zA-Z0-9_-]{1,80}$/.test(r.id)||ids.has(r.id)||
   (r.kind!=='local'&&r.kind!=='web')||!weekId(r.week)||slots.has(r.kind+':'+r.week+':'+r.at.slice(0,10))||
   !stamp(r.at)||typeof r.title!=='string'||!r.title.trim()||r.title.length>120||
   typeof r.sourceLabel!=='string'||r.sourceLabel.length>180||
   typeof r.projectId!=='string'||!/^studio-[a-z0-9-]{1,80}$/.test(r.projectId)||
   typeof r.seconds!=='number'||!Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>3600)continue;
  const mix=generatedAudioPath(r.mix),vocal=generatedAudioPath(r.vocal);
  if(!mix||!vocal)continue;
  ids.add(r.id);slots.add(r.kind+':'+r.week+':'+r.at.slice(0,10));
  state.records.push({id:r.id,kind:r.kind,week:r.week,at:r.at,title:r.title,sourceLabel:r.sourceLabel,
   projectId:r.projectId,mix,vocal,seconds:r.seconds,
   ...(typeof r.sourceUrl==='string'&&r.sourceUrl.startsWith('https://')&&r.sourceUrl.length<=2048?
    {sourceUrl:r.sourceUrl}:{})});
 }
 if(raw.lastOutcome&&typeof raw.lastOutcome==='object'){
  const outcome=raw.lastOutcome as Record<string,unknown>;
  if(stamp(outcome.at)&&typeof outcome.message==='string'&&outcome.message.length<=360)
   state.lastOutcome={at:outcome.at,message:outcome.message};
 }
 return state;
}
export function setCoverMusicPreference(state:WeeklyCovers,preference:CoverMusicPreference):WeeklyCovers{
 if(!validCoverMusicPreference(preference))throw Error('Choose a supported cover music preference.');
 return {...state,musicPreference:preference};
}
export function configureWeeklyCover(state:WeeklyCovers,kind:WeeklyCoverKind,enabled:boolean,now=new Date()):WeeklyCovers{
 if(!Number.isFinite(now.getTime()))throw Error('Invalid cover schedule time.');
 if(kind==='local'&&enabled&&!state.local.folder)
  throw Error('Choose a local music folder before scheduling covers.');
 if(state[kind].enabled===enabled)return state;
 return {...state,[kind]:{...state[kind],enabled,enabledAt:enabled?now.toISOString():null}};
}
export function setLocalCoverFolder(state:WeeklyCovers,folder:string):WeeklyCovers{
 if(!folderName(folder))throw Error('Choose a valid Windows music folder.');
 return {...state,local:{...state.local,folder,enabled:false,enabledAt:null,used:[]}};
}
export function dueWeeklyCover(state:WeeklyCovers,kind:WeeklyCoverKind,now=new Date()):string|null{
 const cfg=state[kind];
 if(!cfg.enabled||!cfg.enabledAt||!Number.isFinite(now.getTime())||
   (kind==='local'&&!state.local.folder))return null;
 const local=journalClock(now,state.timeZone);
 const today=new Date(local.date+'T12:00:00Z');
 const week=new Date(today);week.setUTCDate(week.getUTCDate()-week.getUTCDay());
 const slot=week.toISOString().slice(0,10);
 const enabledAt=journalClock(new Date(cfg.enabledAt),state.timeZone);
 const dueDates=COVER_WEEKDAYS[kind].map(day=>{
  const due=new Date(week);due.setUTCDate(due.getUTCDate()+day);
  return due.toISOString().slice(0,10);
 }).filter(date=>local.date+'T'+local.time>=date+'T'+COVER_TIME&&
  enabledAt.date+'T'+enabledAt.time<=date+'T'+COVER_TIME);
 const date=dueDates.filter(candidate=>{
  const alreadyDone=state.records.some(record=>record.kind===kind&&
   journalClock(new Date(record.at),state.timeZone).date===candidate);
  const reserved=cfg.lastSlot?.week===slot&&
   journalClock(new Date(cfg.lastSlot.at),state.timeZone).date===candidate;
  return !alreadyDone&&!reserved;
 }).at(-1);
 if(!date)return null;
 return slot;
}
export function reserveWeeklyCover(state:WeeklyCovers,kind:WeeklyCoverKind,week:string,now=new Date()):WeeklyCovers{
 if(dueWeeklyCover(state,kind,now)!==week)throw Error('Weekly cover slot is not due.');
 if(kind==='web'){
  const {retryAt,...web}=state.web;
  return {...state,web:{...web,lastSlot:{week,at:now.toISOString()}}};
 }
 return {...state,[kind]:{...state[kind],lastSlot:{week,at:now.toISOString()}}};
}
// Only discovery may retry. A reservation for rendering is always final.
export function retryWebDiscovery(state:WeeklyCovers,week:string,now=new Date()):WeeklyCovers{
 if(!state.web.enabled||state.web.lastSlot?.week!==week)return state;
 const next=new Date(now.getTime()+30*60_000);
 const candidate={...state,web:{...state.web,retryAt:next.toISOString()}};
 return dueWeeklyCover(candidate,'web',next)===week?candidate:state;
}
export function recordWeeklyCover(state:WeeklyCovers,record:WeeklyCoverRecord,usedSource?:string):WeeklyCovers{
 const validated=validateWeeklyCovers({...state,records:[record,...state.records]},state.timeZone);
 if(validated.records[0]?.id!==record.id)throw Error('Invalid completed weekly cover.');
 if(record.kind==='local'&&usedSource)
  return {...validated,local:{...validated.local,used:[usedSource,...validated.local.used.filter(x=>x!==usedSource)].slice(0,100)}};
 return validated;
}
export function recordCoverOutcome(state:WeeklyCovers,message:string,now=new Date()):WeeklyCovers{
 return {...state,lastOutcome:{at:now.toISOString(),message:message.slice(0,360)}};
}
export function nextCoverDay(state:WeeklyCovers,kind:WeeklyCoverKind,now=new Date()):string{
 const local=journalClock(now,state.timeZone),base=new Date(local.date+'T12:00:00Z');
 const candidates:Array<{date:string;day:number}>=[];
 for(let offset=0;offset<8;offset++){
  const day=(base.getUTCDay()+offset)%7;
  if(!COVER_WEEKDAYS[kind].includes(day))continue;
  const candidate=new Date(base);candidate.setUTCDate(candidate.getUTCDate()+offset);
  const date=candidate.toISOString().slice(0,10);
  if(offset===0&&local.time>=COVER_TIME)continue;
  candidates.push({date,day});
 }
 return candidates[0]?.date??local.date;
}
