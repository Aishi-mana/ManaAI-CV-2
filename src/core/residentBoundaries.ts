import {isTownCharacter,type TownCharacter} from './townCharacters';
import {isRecord} from './validation';
import type {GentleCheckin} from './gentleCheckins';

export type ResidentBoundary={source:string;first:TownCharacter;second:TownCharacter;at:string;until:string};
type State={residentBoundaries?:ResidentBoundary[];gentleCheckins?:GentleCheckin[]};
const day=24*3600000;
/** A declined offer pauses this pair across invitation types, without changing friendship. */
export function validateResidentBoundaries(raw:unknown):ResidentBoundary[]{
 if(!Array.isArray(raw))return [];const seen=new Set<string>();
 return raw.slice(-120).flatMap(v=>{
  if(!isRecord(v)||typeof v.source!=='string'||!v.source||v.source.length>320||seen.has(v.source)||!isTownCharacter(v.first)||!isTownCharacter(v.second)||v.first===v.second||typeof v.at!=='string'||typeof v.until!=='string'||!Number.isFinite(Date.parse(v.at))||Date.parse(v.until)-Date.parse(v.at)!==day)return [];
  seen.add(v.source);return [{source:v.source,first:v.first,second:v.second,at:v.at,until:v.until}];
 });
}
export function residentBoundaryAllows(state:State,first:TownCharacter,second:TownCharacter,now=Date.now()){
 const pair=(a:TownCharacter,b:TownCharacter)=>[a,b].includes(first)&&[a,b].includes(second);
 return !(state.residentBoundaries??[]).some(b=>pair(b.first,b.second)&&now<Date.parse(b.until))&&!(state.gentleCheckins??[]).some(r=>pair(r.owner,r.friend)&&r.completedAt&&(r.reply==='space'||r.acceptedSupport==='space')&&now<Date.parse(r.completedAt)+day);
}
export function withResidentBoundary<T extends State>(state:T,first:TownCharacter,second:TownCharacter,source:string,now=Date.now()):T{
 const old=validateResidentBoundaries(state.residentBoundaries);if(first===second||old.some(b=>b.source===source))return state;
 return {...state,residentBoundaries:validateResidentBoundaries([...old.filter(b=>Date.parse(b.until)>now),{source,first,second,at:new Date(now).toISOString(),until:new Date(now+day).toISOString()}])};
}
