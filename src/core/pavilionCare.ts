import {isRecord} from './validation';
import {isTownCharacter,type TownCharacter} from './townCharacters';
import {chargeActor,economyPatch,type EconomyRoom} from './townEconomy';

export const pavilionCareTasks={tidy:{title:'Put the scattered books away',visits:3,cost:0},books:{title:'Refill the shared book basket',visits:5,cost:4},cushions:{title:'Mend the reading cushions',visits:8,cost:6}} as const;
export type PavilionCareKind=keyof typeof pavilionCareTasks;
type Use={id:string;at:string};
export type PavilionCareRecord={id:string;paymentKey?:string;kind:PavilionCareKind;actors:TownCharacter[];sources:string[];reason:string;startedAt:string;completedAt:string};
export type PavilionCareNeed={kind:PavilionCareKind;sources:string[];key:string};
export const pavilionCareKey=(kind:PavilionCareKind,sources:string[])=>`pavilion-care:${kind}:${sources[sources.length-1]}`;
export function pavilionCareNeeds(uses:readonly Use[],care:readonly PavilionCareRecord[]=[]):PavilionCareNeed[]{
 return (Object.keys(pavilionCareTasks) as PavilionCareKind[]).flatMap(kind=>{
  const last=care.filter(c=>c.kind===kind).reduce((at,c)=>Math.max(at,Date.parse(c.completedAt)),0);
  const visits=uses.filter(u=>Date.parse(u.at)>last);
  // Only the latest required visits form proof, so older journal pruning cannot undo recent care.
  const sources=visits.slice(-pavilionCareTasks[kind].visits).map(u=>u.id);
  return visits.length>=pavilionCareTasks[kind].visits?[{kind,sources,key:pavilionCareKey(kind,sources)}]:[];
 });
}
export function validatePavilionCare(raw:unknown,uses:readonly Use[],paid:readonly string[],now=Date.now()):PavilionCareRecord[]{
 const result:PavilionCareRecord[]=[];
 if(!Array.isArray(raw))return result;
 for(const c of raw.slice(-60)){
  if(!isRecord(c)||typeof c.id!=='string'||typeof c.kind!=='string'||!Object.prototype.hasOwnProperty.call(pavilionCareTasks,c.kind)||!Array.isArray(c.actors)||c.actors.length<1||c.actors.length>2||!c.actors.every(isTownCharacter)||new Set(c.actors).size!==c.actors.length||typeof c.reason!=='string'||!c.reason.trim()||c.reason.length>180||typeof c.startedAt!=='string'||typeof c.completedAt!=='string'||!Number.isFinite(Date.parse(c.startedAt))||!Number.isFinite(Date.parse(c.completedAt))||Date.parse(c.completedAt)>now||Date.parse(c.completedAt)-Date.parse(c.startedAt)<45000||!Array.isArray(c.sources)||!c.sources.every(s=>typeof s==='string'))continue;
  const kind=c.kind as PavilionCareKind,actors=c.actors as TownCharacter[];
  if(kind==='cushions'&&actors.some(a=>a==='mana'||a==='mira'))continue;
  const need=pavilionCareNeeds(uses.filter(u=>Date.parse(u.at)<=Date.parse(c.startedAt as string)),result).find(n=>n.kind===kind);
  if(!need||c.id!==need.key||JSON.stringify(c.sources)!==JSON.stringify(need.sources)||result.some(r=>r.id===c.id)||pavilionCareTasks[kind].cost>0&&(!(typeof c.paymentKey==='string'?c.paymentKey:c.id).startsWith(`pavilion-care:${kind}:`)||!paid.includes(typeof c.paymentKey==='string'?c.paymentKey:c.id)||result.some(r=>(r.paymentKey??r.id)===(c.paymentKey??c.id))))continue;
  result.push({id:c.id,...(typeof c.paymentKey==='string'?{paymentKey:c.paymentKey}:{}),kind,actors,sources:need.sources,reason:c.reason.trim(),startedAt:c.startedAt,completedAt:c.completedAt});
 }
 return result;
}
export function pavilionCareSupplyCredit(kind:PavilionCareKind,paid:readonly string[],care:readonly PavilionCareRecord[]=[]){
 return paid.find(key=>key.startsWith(`pavilion-care:${kind}:`)&&!paid.includes(`pavilion-care-used:${key}`)&&!care.some(c=>(c.paymentKey??c.id)===key));
}
export function payPavilionCare(room:EconomyRoom,actor:TownCharacter,need:PavilionCareNeed,at=new Date().toISOString()){
 const task=pavilionCareTasks[need.kind];if(!task.cost)return {};
 const wallet=chargeActor(room,actor,'supplies',task.cost,need.key,`Reading pavilion · ${task.title}`,at);
 return wallet?economyPatch(room,wallet):undefined;
}
