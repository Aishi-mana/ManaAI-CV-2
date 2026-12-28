import {isTownCharacter,type TownCharacter} from './townCharacters';
import {isRecord} from './validation';

export type OfflineTimelineActor=TownCharacter|'aishi';
export type OfflineTimelineKind='routine'|'personal-project'|'town-project'|'garden'|'cafe-meal'|'gathering'|'encounter'|'town-event'|'home-meal'|'snack'|'drink'|'purchase'|'gift'|'work'|'allowance'|'interruption';
export type OfflineTimelineStatus='completed'|'interrupted'|'missed';
export type OfflineTimelineEntry={id:string;sourceId:string;kind:OfflineTimelineKind;status:OfflineTimelineStatus;actors:OfflineTimelineActor[];startsAt:string;endsAt:string};
export const OFFLINE_TIMELINE_LIMIT=8192;
const kinds:OfflineTimelineKind[]=['routine','personal-project','town-project','garden','cafe-meal','gathering','encounter','town-event','home-meal','snack','drink','purchase','gift','work','allowance','interruption'];
const statuses:OfflineTimelineStatus[]=['completed','interrupted','missed'];
const actor=(value:unknown):value is OfflineTimelineActor=>value==='aishi'||isTownCharacter(value);
const instant=(value:unknown):value is string=>typeof value==='string'&&Number.isFinite(Date.parse(value));

export function offlineTimelineEntry(sourceId:string,kind:OfflineTimelineKind,status:OfflineTimelineStatus,actors:readonly OfflineTimelineActor[],startsAt:string,endsAt:string):OfflineTimelineEntry|undefined{
 const unique=[...new Set(actors)];if(!sourceId||sourceId.length>260||!kinds.includes(kind)||!statuses.includes(status)||!unique.length||unique.length>8||!unique.every(actor)||!instant(startsAt)||!instant(endsAt)||Date.parse(endsAt)<Date.parse(startsAt))return;
 return {id:`offline:${kind}:${sourceId}`,sourceId,kind,status,actors:unique,startsAt,endsAt};
}

export function validateOfflineActivityTimeline(raw:unknown):OfflineTimelineEntry[]{
 if(!Array.isArray(raw))return [];
 const entries:OfflineTimelineEntry[]=[],seen=new Set<string>();
 for(const value of raw.slice(-OFFLINE_TIMELINE_LIMIT)){
  if(!isRecord(value)||typeof value.sourceId!=='string'||!value.sourceId.trim()||value.sourceId.length>260||typeof value.kind!=='string'||!kinds.includes(value.kind as OfflineTimelineKind)||typeof value.id!=='string'||value.id!==`offline:${value.kind}:${value.sourceId}`||seen.has(value.id)||typeof value.status!=='string'||!statuses.includes(value.status as OfflineTimelineStatus)||!Array.isArray(value.actors)||!value.actors.length||value.actors.length>8||!value.actors.every(actor)||new Set(value.actors).size!==value.actors.length||!instant(value.startsAt)||!instant(value.endsAt)||Date.parse(value.endsAt)<Date.parse(value.startsAt))continue;
  seen.add(value.id);entries.push({id:value.id,sourceId:value.sourceId,kind:value.kind as OfflineTimelineKind,status:value.status as OfflineTimelineStatus,actors:[...value.actors] as OfflineTimelineActor[],startsAt:value.startsAt,endsAt:value.endsAt});
 }
 return entries.sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)||a.id.localeCompare(b.id));
}

export function mergeOfflineActivityTimeline(current:unknown,additions:readonly OfflineTimelineEntry[]):OfflineTimelineEntry[]{
 const entries=validateOfflineActivityTimeline(current),byId=new Map(entries.map(entry=>[entry.id,entry]));
 for(const addition of additions){const [valid]=validateOfflineActivityTimeline([addition]);if(valid)byId.set(valid.id,valid);}
 return [...byId.values()].sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)||a.id.localeCompare(b.id)).slice(-OFFLINE_TIMELINE_LIMIT);
}

/** True only when the same resident has confirmed activity occupying this half-open window. */
export function offlineTimelineOverlaps(raw:unknown,actors:readonly OfflineTimelineActor[],start:number,end:number){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return true;
 return validateOfflineActivityTimeline(raw).some(entry=>entry.status!=='missed'&&entry.actors.some(id=>actors.includes(id))&&start<Date.parse(entry.endsAt)&&end>Date.parse(entry.startsAt));
}
