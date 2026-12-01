import {isRecord} from './validation';
import {townCharacterIds,type TownCharacter} from './townCharacters';

export type TownDecisionKind='freeTime'|'goals';
export type TownDecisionAttempts=Partial<Record<TownDecisionKind,Partial<Record<TownCharacter,string>>>>;
export function validateTownDecisionAttempts(raw:unknown,now=Date.now()):TownDecisionAttempts{
 if(!isRecord(raw))return {};
 const result:TownDecisionAttempts={};
 for(const kind of ['freeTime','goals'] as const){
  const saved=raw[kind];if(!isRecord(saved))continue;
  const entries=townCharacterIds.flatMap(id=>typeof saved[id]==='string'&&Number.isFinite(Date.parse(saved[id]))&&Date.parse(saved[id])<=now?[[id,saved[id]]]:[]);
  if(entries.length)result[kind]=Object.fromEntries(entries);
 }
 return result;
}
/** Give scarce AI opportunities to the eligible resident least recently asked, including across reloads. */
export function nextTownDecisionOwner(raw:TownDecisionAttempts|undefined,kind:TownDecisionKind,eligible:readonly TownCharacter[],now=Date.now()){
 const attempts=validateTownDecisionAttempts(raw,now)[kind]??{};
 return [...eligible].filter(id=>!attempts[id]||now-Date.parse(attempts[id]!)>=30*60_000)
  .sort((a,b)=>(Date.parse(attempts[a]??'')||0)-(Date.parse(attempts[b]??'')||0))[0];
}
export function recordTownDecisionAttempt(raw:TownDecisionAttempts|undefined,kind:TownDecisionKind,owner:TownCharacter,now=Date.now()):TownDecisionAttempts{
 const state=validateTownDecisionAttempts(raw,now);
 return {...state,[kind]:{...state[kind],[owner]:new Date(now).toISOString()}};
}
