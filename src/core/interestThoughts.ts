import type {RoomState} from './companionRoom';
import {validateResidentAfternoons} from './residentAfternoons';
import {interestReflections,type InterestTopic} from './residentInterests';
import {townCharacterIds,type TownCharacter} from './townCharacters';

export type InterestThought={id:string;owner:TownCharacter;topic:InterestTopic;thought:string;at:string};
/** Only actual completed return sessions with the owner's saved words can be offered for disclosure. */
export function interestThoughts(room:Pick<RoomState,'residentAfternoons'>,now=Date.now()):InterestThought[]{
 const state=validateResidentAfternoons(room.residentAfternoons),out:InterestThought[]=[];
 for(const owner of townCharacterIds){
  const own=interestReflections(state,owner,now),latest=own.filter(r=>r.note&&now-Date.parse(r.at)>=30*60000&&now-Date.parse(r.at)<=7*86400000).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  const r=latest.find(r=>own.filter(v=>v.topic===r.topic).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0]?.decision!=='not-now');
  if(r)out.push({id:`interest:${r.planId}`,owner,topic:r.topic,thought:r.note!,at:r.at});
 }
 return out;
}
/** The owner selects an exact part of their own note; only this part must appear in the spoken line. */
export function disclosedThought(thought:unknown,excerpt:unknown,text:unknown):string|undefined{
 if(typeof thought!=='string'||typeof excerpt!=='string'||typeof text!=='string')return;
 const chosen=excerpt.trim();return chosen.length>=8&&chosen.length<=140&&thought.includes(chosen)&&text.includes(chosen)?chosen:undefined;
}
