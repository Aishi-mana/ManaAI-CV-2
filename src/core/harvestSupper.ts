import {availableCafeIngredients,validateCafeKitchen} from './cafeKitchen';
import {validateHarvestStock,type HarvestDelivery} from './gardenHarvest';
import type {CommunityGardenState} from './communityGarden';
import {isRecord} from './validation';

export type HarvestSupper={sources:HarvestDelivery[];preparedAt:string};
export const HARVEST_SUPPER_BASKETS=4;
export function harvestSupperIngredients(garden:CommunityGardenState,at=new Date().toISOString(),requiredCrop:'carrot'|'strawberry'='carrot'){
 const available=availableCafeIngredients(garden,at),required=available.filter(d=>d.crop===requiredCrop);
 return required.length?[...required,...available.filter(d=>d.crop!==requiredCrop)].slice(0,HARVEST_SUPPER_BASKETS):[];
}
export function prepareHarvestSupper(garden:CommunityGardenState,at:string,requiredCrop:'carrot'|'strawberry'='carrot'){
 const sources=harvestSupperIngredients(garden,at,requiredCrop);if(sources.length!==HARVEST_SUPPER_BASKETS||!Number.isFinite(Date.parse(at)))return;
 const kitchen=validateCafeKitchen(garden.kitchen,garden.deliveries);
 return {garden:{...garden,kitchen:{...kitchen,used:[...new Set([...kitchen.used,...sources.map(d=>d.id)])]}},supper:{sources,preparedAt:at}};
}
export function validateHarvestSupper(raw:unknown,requiredCrop:'carrot'|'strawberry'='carrot'):HarvestSupper|undefined{
 if(!isRecord(raw)||!Array.isArray(raw.sources)||raw.sources.length!==HARVEST_SUPPER_BASKETS||typeof raw.preparedAt!=='string'||!Number.isFinite(Date.parse(raw.preparedAt)))return;
 const sources=validateHarvestStock({deliveries:raw.sources}).deliveries;
 if(sources.length!==HARVEST_SUPPER_BASKETS||!sources.some(d=>d.crop===requiredCrop)||sources.some(d=>d.crop==='lavender'||d.to!=='bram'||d.area!=='cafe'||Date.parse(d.deliveredAt)>Date.parse(raw.preparedAt as string)))return;
 return {sources,preparedAt:raw.preparedAt};
}
export function harvestSupperMenu(supper:HarvestSupper){
 return [...new Set(supper.sources.map(d=>d.crop))].map(crop=>crop==='carrot'?'garden carrot soup':'garden strawberry compote').join(' and ');
}
