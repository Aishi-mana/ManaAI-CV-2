import {collaborationContext} from './collaborativeCreations';
import {favorSessionContext} from './townFavors';
import {readPromiseDeclaration} from './gatheringPromises';
import {isRecord} from './validation';
import {isTownCharacter,type TownCharacter} from './townCharacters';
import type {CharacterGathering,GatheringSlot} from './characterGatherings';

export const gatheringStyles={quiet:'Quiet company',relaxed:'Relaxed company',lively:'More conversation'} as const;
export type GatheringStyle=keyof typeof gatheringStyles;
export type OwnGatheringPreference={activity:'cafe'|'read'|'sketch'|'any';pace:'quiet'|'social'|'either';reason:string};
export type GatheringPreference=OwnGatheringPreference&{owner:TownCharacter;at:string};
export const isGatheringStyle=(v:unknown):v is GatheringStyle=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(gatheringStyles,v);
export const GATHERING_PREFERENCE_FIELDS='Include your preference for THIS occasion: "preference":{"activity":"cafe, read, sketch, or any","pace":"quiet, social, or either","reason":"your own brief reason, max 140 characters"}. Report only your own wish, never another person’s. This is not a permanent trait, fact about a friend, obligation, or consent.';
export const GATHERING_PROPOSAL_PREFERENCES=`Choose a shared "style":"quiet, relaxed, or lively" for this invitation. Quiet allows peaceful company and sparse remarks; relaxed makes room for both quiet company and optional chat; lively offers more conversation without forcing anyone to speak. ${GATHERING_PREFERENCE_FIELDS}`;
export function readOwnGatheringPreference(raw:unknown):OwnGatheringPreference|undefined{
 if(!isRecord(raw)||!['cafe','read','sketch','any'].includes(String(raw.activity))||!['quiet','social','either'].includes(String(raw.pace))||typeof raw.reason!=='string'||!raw.reason.trim()||raw.reason.length>140)return;
 return {activity:raw.activity as OwnGatheringPreference['activity'],pace:raw.pace as OwnGatheringPreference['pace'],reason:raw.reason.trim()};
}
export function readGatheringDeclaration(raw:Record<string,unknown>){
 const promise=readPromiseDeclaration(raw);if(!promise)return;
 const preference=raw.preference===undefined?undefined:readOwnGatheringPreference(raw.preference);
 if(raw.preference!==undefined&&!preference||raw.style!==undefined&&!isGatheringStyle(raw.style))return;
 return {...promise,...(preference?{preference}:{}),...(isGatheringStyle(raw.style)?{style:raw.style}:{})};
}
export function validateGatheringPreferences(raw:unknown,plan:Record<string,unknown>):GatheringPreference[]|undefined{
 if(raw===undefined)return [];if(!Array.isArray(raw)||raw.length>5)return;
 const invited=[plan.host,plan.guest,...(Array.isArray(plan.invitations)?plan.invitations.filter(isRecord).map(i=>i.guest):[])],result:GatheringPreference[]=[];
 for(const r of raw){const p=readOwnGatheringPreference(r);
  if(!isRecord(r)||!p||!isTownCharacter(r.owner)||!invited.includes(r.owner)||result.some(p=>p.owner===r.owner)||typeof r.at!=='string'||!Number.isFinite(Date.parse(r.at))||Date.parse(r.at)<Date.parse(String(plan.createdAt))||Date.parse(r.at)>Date.parse(String(plan.createdAt))+72*3600000)return;
  result.push({...p,owner:r.owner,at:r.at});
 }return result;
}
export function withGatheringPreference(plan:CharacterGathering,owner:TownCharacter,preference:OwnGatheringPreference|undefined,at=new Date().toISOString()):CharacterGathering{
 if(!preference)return plan;
 // Ownership is assigned by the caller's actual model speaker, never by model JSON.
 return {...plan,preferences:[...(plan.preferences??[]).filter(p=>p.owner!==owner),{...preference,owner,at}]};
}
export function sharedGatheringPreferences(plan:CharacterGathering){const people=[plan.host,...(plan.group?plan.guests??[]:[plan.guest])];return (plan.preferences??[]).filter(p=>people.includes(p.owner));}
export function differentGatheringPreferences(plan:CharacterGathering){const p=sharedGatheringPreferences(plan);return new Set(p.filter(v=>v.pace!=='either').map(v=>v.pace)).size>1||new Set(p.filter(v=>v.activity!=='any').map(v=>v.activity)).size>1;}
export function gatheringPreferenceAlternatives(plan:CharacterGathering,slots:readonly GatheringSlot[]):GatheringSlot[]{
 if(!plan.style&&!plan.preferences?.length)return [...slots];
 const result:GatheringSlot[]=[],seen=new Set<string>(),add=(slot:GatheringSlot)=>{if(!seen.has(slot.id)){seen.add(slot.id);result.push(slot);}};
 // Always offer a same-time change of pace before later times or a different activity.
 const current=plan.change?.candidate??plan;
 const bases=slots.filter((s,i)=>slots.findIndex(v=>v.kind===s.kind&&v.startsAt===s.startsAt&&v.endsAt===s.endsAt)===i).sort((a,b)=>Number(!(a.kind===current.kind&&a.startsAt===current.startsAt))-Number(!(b.kind===current.kind&&b.startsAt===current.startsAt)));
 const firstDay=bases[0]?.startsAt.slice(0,10),later=bases.find(s=>s.startsAt.slice(0,10)!==firstDay)??bases[bases.length-1];
 for(const slot of [...bases.slice(0,3),...(later?[later]:[])])for(const style of Object.keys(gatheringStyles) as GatheringStyle[])add({...slot,style,id:`${slot.kind}:${slot.startsAt}:${style}`});
 return result.slice(0,12);
}
export function gatheringStylePrompt(plan:Pick<CharacterGathering,'style'|'favor'|'collaboration'>){
 const favor=favorSessionContext(plan.favor)+collaborationContext(plan);
 if(!plan.style)return favor;
 return favor+` Agreed conversational pace: ${gatheringStyles[plan.style]}. ${plan.style==='quiet'?'Peaceful shared company with sparse, short remarks; silence is welcome.':plan.style==='relaxed'?'A gentle middle ground: optional conversation with room for quiet company.':'Warm, more conversational company; invite optional remarks without requiring anyone to perform.'} This describes the group’s own interaction, not how noisy or empty the venue is. It proves no favorite, feeling, forgiveness, or permanent preference. Do not rehash their negotiation or pressure anyone.`;
}
export function gatheringConversationRhythm(plan:Pick<CharacterGathering,'style'>){return plan.style==='quiet'?{interval:20_000,turns:2}:plan.style==='lively'?{interval:9000,turns:4}:{interval:12_000,turns:3};}
