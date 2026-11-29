import type {GardenCrop,CommunityGardenState,Gardener} from './communityGarden';
import {isTownCharacter,townActors,type TownCharacter} from './townCharacters';
import {isRecord} from './validation';
import {sceneTravelMs} from './manaverseMovement';
import type {GatheringPresence} from './workforce';
export type HarvestLot={id:string;crop:GardenCrop;grower:Gardener;owner:Gardener;at:string};
export type HarvestDelivery=HarvestLot&{to:TownCharacter;deliveredAt:string;area:GatheringPresence['area']};
const actor=(id:unknown):id is Gardener=>id==='aishi'||isTownCharacter(id);
const date=(v:unknown):v is string=>typeof v==='string'&&Number.isFinite(Date.parse(v));
function lot(v:unknown):v is HarvestLot{return isRecord(v)&&typeof v.id==='string'&&v.id.length>0&&v.id.length<=180&&typeof v.crop==='string'&&['strawberry','carrot','lavender'].includes(v.crop)&&actor(v.owner)&&actor(v.grower)&&date(v.at);}
export function harvestDestination(crop:GardenCrop,to:TownCharacter){if(!isTownCharacter(to))return;return crop==='lavender'?townActors[to].home:to==='bram'?'cafe':undefined;}
export function validateHarvestStock(raw:unknown){
 const v=isRecord(raw)?raw:{},seen=new Set<string>();const deliveries:HarvestDelivery[]=[],stock:HarvestLot[]=[];
 if(Array.isArray(v.deliveries))for(const raw of v.deliveries.slice(-64)){if(!isRecord(raw))continue;const {to,deliveredAt,area}=raw;if(lot(raw)&&isTownCharacter(to)&&raw.owner!==to&&date(deliveredAt)&&Date.parse(deliveredAt)>=Date.parse(raw.at)&&area===harvestDestination(raw.crop,to)&&!seen.has(raw.id)){deliveries.push({...raw,to,deliveredAt,area} as HarvestDelivery);seen.add(raw.id);}}
 if(Array.isArray(v.stock))for(const b of v.stock.slice(-64))if(lot(b)&&!seen.has(b.id)){stock.push({id:b.id,crop:b.crop,grower:b.grower,owner:b.owner,at:b.at});seen.add(b.id);}
 return {stock,deliveries};
}
export function canShareHarvest(b:HarvestLot,to:TownCharacter,people:Partial<Record<Gardener,GatheringPresence>>,now=Date.now()){
 const a=people[b.owner],r=people[to],area=harvestDestination(b.crop,to);
 return b.owner!==to&&Date.parse(b.at)<=now&&!!area&&a?.area===area&&r?.area===area&&!a.walking&&!r.walking&&!a.blocked&&!r.blocked&&sceneTravelMs(area,a.point,r.point)<=1500;
}
export function deliverHarvest(state:CommunityGardenState,id:string,to:TownCharacter,people:Partial<Record<Gardener,GatheringPresence>>,at:string){
 const b=state.stock?.find(b=>b.id===id);if(!b||!date(at)||!isTownCharacter(to)||!canShareHarvest(b,to,people,Date.parse(at)))return;
 const delivery:HarvestDelivery={...b,to,deliveredAt:at,area:people[to]!.area};
 return {state:{...state,stock:state.stock!.filter(b=>b.id!==id),deliveries:[...(state.deliveries??[]),delivery].slice(-64)},delivery};
}
