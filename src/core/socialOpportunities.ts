import {isRecord} from './validation';
import {isTownCharacter,townCharacterIds,type TownCharacter} from './townCharacters';
import {supervisedPair} from './townFamilies';
import {chooseFriendshipPair,type FriendshipPair} from './friendshipHabits';
import type {SharedMemory} from './residentRelationships';

export type SocialOpportunities=Partial<Record<TownCharacter,string>>;
export function validateSocialOpportunities(raw:unknown,now=Date.now()):SocialOpportunities{
 if(!isRecord(raw))return {};
 return Object.fromEntries(townCharacterIds.flatMap(id=>typeof raw[id]==='string'&&Number.isFinite(Date.parse(raw[id]))&&Date.parse(raw[id])<=now?[[id,raw[id]]]:[]));
}
/** Balance consideration, not acceptance or friendship. The caller supplies only genuinely feasible pairs. */
export function chooseSocialOpportunity(memories:readonly SharedMemory[],pairs:readonly FriendshipPair[],raw:SocialOpportunities|undefined,roll=Math.random(),now=Date.now()){
 const seen=new Set<string>(),eligible=pairs.filter(p=>{if(!isTownCharacter(p.first)||!isTownCharacter(p.second)||p.first===p.second||!supervisedPair(p.first,p.second))return false;const key=[p.first,p.second].sort().join(':');if(seen.has(key))return false;seen.add(key);return true;});
 const people=townCharacterIds.filter(id=>eligible.some(p=>p.first===id||p.second===id)),history=validateSocialOpportunities(raw,now);
 const owner=people.sort((a,b)=>(Date.parse(history[a]??'')||0)-(Date.parse(history[b]??'')||0))[0];
 return owner?chooseFriendshipPair(memories,eligible.filter(p=>p.first===owner||p.second===owner),roll,now):undefined;
}
export function recordSocialOpportunity(raw:SocialOpportunities|undefined,pair:FriendshipPair,now=Date.now()):SocialOpportunities{
 return {...validateSocialOpportunities(raw,now),[pair.first]:new Date(now).toISOString(),[pair.second]:new Date(now).toISOString()};
}
