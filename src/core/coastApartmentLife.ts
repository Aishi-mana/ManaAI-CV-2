import {coastResidents,coastApartmentTenantIds,type CoastApartmentTenantId,type CoastResidentId} from './coastResidents';
import type {StreetPoint} from './manaverseStreet';

type Weekday='Sun'|'Mon'|'Tue'|'Wed'|'Thu'|'Fri'|'Sat';

/** A few low-key shared-space moments each week; unused nights remain ordinary free time. */
const eveningPairs:Partial<Record<Weekday,{pair:readonly [CoastResidentId,CoastResidentId];status:string}>>={
 Mon:{pair:['tavi','mallow'],status:'Tavi and Mallow are checking whether the lobby plant needs water before deciding what it needs.'},
 Wed:{pair:['tavi','ellis'],status:'Tavi and Ellis are reviewing the shared-space route cards together.'},
 Sat:{pair:['solene','rhea'],status:'Solene and Rhea are straightening the lobby cushions and clearing the shared table.'},
};

export type CoastMoveIn={resident:CoastApartmentTenantId;phase:'pending'|'arrived';detectedAt:string;arrivedAt?:string;routeCardOfferedAt?:string};
export type ApartmentCareKind='plant-check'|'route-card-review'|'lobby-seating';
export type ApartmentCarePlan={id:string;day:string;kind:ApartmentCareKind;leader:CoastResidentId;partner:CoastResidentId;title:string;description:string;outcome:string};
export type ApartmentCareRecord={id:string;day:string;kind:ApartmentCareKind;leader:CoastResidentId;partner:CoastResidentId;completedAt:string};
export type ApartmentCareSession={planId:string;startedAt:string};
export type CoastApartmentLife={knownResidentIds:string[];moveIns:CoastMoveIn[];careRecords:ApartmentCareRecord[];careSession?:ApartmentCareSession};
export const APARTMENT_CARE_MEETING_POINT:StreetPoint={x:50,y:79};
const validDate=(value:unknown):value is string=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const carePlans:Partial<Record<Weekday,Omit<ApartmentCarePlan,'id'|'day'>>>={
 Mon:{kind:'plant-check',leader:'tavi',partner:'mallow',title:'Check the lobby plant',description:'Tavi suggests feeling the topsoil before deciding whether the shared plant needs water.',outcome:'checked the lobby plant’s topsoil together; no watering or repair was recorded'},
 Wed:{kind:'route-card-review',leader:'ellis',partner:'tavi',title:'Review the shared route cards',description:'Ellis brought his wayfinding eye to Tavi’s hand-drawn directions for shared spaces.',outcome:'reviewed Tavi’s shared-space route cards; no new route or accessibility claim was added'},
 Sat:{kind:'lobby-seating',leader:'solene',partner:'rhea',title:'Reset the lobby seating',description:'Solene suggests straightening the cushions and leaving the shared table clear for whoever needs it.',outcome:'straightened the lobby cushions and cleared the shared table together'},
};
export function coastApartmentCarePlan(day:string):ApartmentCarePlan|undefined{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return;
 const date=new Date(`${day}T12:00:00Z`);if(!Number.isFinite(date.getTime()))return;
 const weekday=(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] as const)[date.getUTCDay()],plan=carePlans[weekday];
 return plan?{...plan,day,id:`${day}:${plan.kind}`}:undefined;
}
export function recordApartmentCare(life:CoastApartmentLife,plan:ApartmentCarePlan,completedAt:string):CoastApartmentLife{
 if(!validDate(completedAt)||!life.careSession||life.careSession.planId!==plan.id||Date.parse(completedAt)<Date.parse(life.careSession.startedAt)||life.careRecords.some(record=>record.id===plan.id))return life;
 const {careSession:_,...rest}=life;
 return {...rest,careRecords:[...life.careRecords,{id:plan.id,day:plan.day,kind:plan.kind,leader:plan.leader,partner:plan.partner,completedAt}].slice(-64)};
}
export function startApartmentCare(life:CoastApartmentLife,plan:ApartmentCarePlan,startedAt:string):CoastApartmentLife{
 if(!validDate(startedAt)||life.careRecords.some(record=>record.id===plan.id))return life;
 if(life.careSession)return life;
 return {...life,careSession:{planId:plan.id,startedAt}};
}
export function cancelApartmentCare(life:CoastApartmentLife,planId:string):CoastApartmentLife{
 if(life.careSession?.planId!==planId)return life;
 const {careSession:_,...rest}=life;return rest;
}
export function markRouteCardOffered(life:CoastApartmentLife,resident:CoastResidentId,offeredAt:string):CoastApartmentLife{
 if(!validDate(offeredAt))return life;
 const move=life.moveIns.find(entry=>entry.resident===resident&&entry.phase==='arrived'&&!entry.routeCardOfferedAt);
 return move?{...life,moveIns:life.moveIns.map(entry=>entry===move?{...entry,routeCardOfferedAt:offeredAt}:entry)}:life;
}
// Keep this as the pre-growth roster so even a save that skips this release can
// recognize later additions without replaying arrivals for the existing neighbors.
const preGrowthRoster=['soren','mallow','fenn','rhea','corin','solene'] as const;

/** Old saves establish a baseline; later roster additions become one-time move-ins. */
export function validateCoastApartmentLife(value:unknown,moveInDetectedAt='1970-01-01T00:00:00.000Z'):CoastApartmentLife{
 const raw=value&&typeof value==='object'?value as Record<string,unknown>:undefined;
 const storedIds=raw&&Array.isArray(raw.knownResidentIds)?raw.knownResidentIds.filter((id):id is string=>typeof id==='string'&&/^[a-z0-9-]{1,48}$/.test(id)):[];
 const known=new Set(storedIds.length?storedIds:preGrowthRoster);
 const moves:CoastMoveIn[]=[];
 if(raw&&Array.isArray(raw.moveIns))for(const candidate of raw.moveIns){
  if(!candidate||typeof candidate!=='object')continue;
  const entry=candidate as Record<string,unknown>;
  if(!coastApartmentTenantIds.includes(entry.resident as CoastApartmentTenantId)||!validDate(entry.detectedAt)||entry.phase!=='pending'&&entry.phase!=='arrived')continue;
  moves.push({resident:entry.resident as CoastApartmentTenantId,phase:entry.phase,detectedAt:entry.detectedAt,...(validDate(entry.arrivedAt)?{arrivedAt:entry.arrivedAt}:{}),...(validDate(entry.routeCardOfferedAt)?{routeCardOfferedAt:entry.routeCardOfferedAt}:{})});
 }
 const queued=new Set(moves.map(move=>move.resident));
 const detectedAt=validDate(moveInDetectedAt)?moveInDetectedAt:'1970-01-01T00:00:00.000Z';
 for(const resident of coastApartmentTenantIds)if(!known.has(resident)){
  if(!queued.has(resident))moves.push({resident,phase:'pending',detectedAt});
  known.add(resident);
 }
 const careRecords:ApartmentCareRecord[]=[];
 if(raw&&Array.isArray(raw.careRecords))for(const candidate of raw.careRecords){
  if(!candidate||typeof candidate!=='object')continue;
  const entry=candidate as Record<string,unknown>,plan=typeof entry.day==='string'?coastApartmentCarePlan(entry.day):undefined;
  if(!plan||entry.id!==plan.id||entry.kind!==plan.kind||entry.leader!==plan.leader||(entry.partner!==undefined&&entry.partner!==plan.partner)||!validDate(entry.completedAt))continue;
  if(!careRecords.some(record=>record.id===entry.id))careRecords.push({id:plan.id,day:plan.day,kind:plan.kind,leader:plan.leader,partner:plan.partner,completedAt:entry.completedAt});
 }
 let careSession:ApartmentCareSession|undefined;
 if(raw?.careSession&&typeof raw.careSession==='object'){
  const session=raw.careSession as Record<string,unknown>,plan=typeof session.planId==='string'?coastApartmentCarePlan(session.planId.slice(0,10)):undefined;
  if(plan&&plan.id===session.planId&&!careRecords.some(record=>record.id===plan.id)&&validDate(session.startedAt))careSession={planId:plan.id,startedAt:session.startedAt};
 }
 return {knownResidentIds:[...known],moveIns:moves.slice(-32),careRecords:careRecords.slice(-64),...(careSession?{careSession}:{})};
}

export type CoastApartmentMoment={
 area:'coast-apartments';
 point:StreetPoint;
 pose:'idle';
 status:string;
 busy:false;
 companion:CoastResidentId;
 ambient:true;
};

/** Returns a shared lobby pause only for its two residents during the 19:00 hour. */
export function coastApartmentEveningMoment(id:CoastResidentId,weekday:string,hour:number):CoastApartmentMoment|undefined{
 if(hour!==19)return;
 const moment=eveningPairs[weekday as Weekday];
 if(!moment)return;
 const side=moment.pair.indexOf(id);
 if(side<0)return;
 const companion=moment.pair[side===0?1:0];
 const point:StreetPoint=side===0?{x:36,y:79}:{x:64,y:79};
 return {
  area:'coast-apartments',point,pose:'idle',busy:false,companion,
  status:moment.status,
  ambient:true,
 };
}
