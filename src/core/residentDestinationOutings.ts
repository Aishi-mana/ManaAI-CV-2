import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';
import {residentProfiles} from './residentProfiles';
import {townCharacterIds,type TownCharacter} from './townCharacters';
import {isRecord} from './validation';
import type {AfternoonOption} from './residentAfternoons';
import {squareSpots} from './manaverseStreet';

export const destinationOutingAreas=['beach','market','square','community-garden','town-hall','workshop'] as const;
type OutingArea=(typeof destinationOutingAreas)[number];
const outdoorDestinationOutingAreas=['beach','square','community-garden'] as const satisfies readonly OutingArea[];
const publicPoints:Partial<Record<OutingArea,readonly {x:number;y:number}[]>>={
 square:squareSpots,
 'community-garden':[{x:10,y:67},{x:90,y:67},{x:50,y:85}],
 'town-hall':[{x:43,y:76},{x:50,y:79},{x:57,y:76}],
 workshop:[{x:43,y:75},{x:50,y:81},{x:57,y:75}],
};

const labels={
 read:{beach:'Read quietly by the sea',market:'Browse the market book stall',square:'Read quietly in Town Square','community-garden':'Read beside the Community Garden','town-hall':'Read quietly at Town Hall',workshop:'Browse the Workshop shelves'},
 sketch:{beach:'Sketch the shoreline',market:'Sketch colors and shapes at the market',square:'Sketch a little scene in Town Square','community-garden':'Sketch the garden beds','town-hall':'Sketch a small detail at Town Hall',workshop:'Practice a small sketch at the Workshop'},
 think:{beach:'Take a quiet break by the sea',market:'Look around the market displays',square:'Take a quiet break in Town Square','community-garden':'Take a quiet garden break','town-hall':'Take a quiet break at Town Hall',workshop:'Look over the Workshop displays'},
 write:{beach:'Write a few notes by the sea',market:'Note little details around the market',square:'Write a few notes in Town Square','community-garden':'Write a few notes by the garden','town-hall':'Write a few personal notes at Town Hall',workshop:'Write a few notes at the Workshop'},
 window:{beach:'Take a quiet pause by the sea',market:'Take a quiet pause near the market stalls',square:'Take a quiet pause in Town Square','community-garden':'Take a quiet pause beside the garden','town-hall':'Take a quiet pause at Town Hall',workshop:'Take a quiet pause at the Workshop'},
} as const;
/** Solo trips use supported poses and authored ages; younger residents get only a familiar square visit. */
export function destinationOutingOptions(owner:TownCharacter):AfternoonOption[]{
 if(characterAges[owner]<INDEPENDENT_MINOR_AGE){
  // Younger residents may choose a short, familiar, no-cost Town Square visit
  // in daylight. The park already has its own supported afternoon options.
  // Keep beaches, shops and other destinations reserved for independent teens/adults.
  if(characterAges[owner]<7)return [];
  const activities=owner==='mana'?['read','think']:residentProfiles[owner].activities.map(a=>a.pose);
  const poses=[...new Set(activities)].filter((pose):pose is 'read'|'sketch'|'think'=>pose==='read'||pose==='sketch'||pose==='think');
  const children=townCharacterIds.filter(id=>characterAges[id]>=7&&characterAges[id]<INDEPENDENT_MINOR_AGE),index=Math.max(0,children.indexOf(owner));
  return poses.map<AfternoonOption>(pose=>({id:`square-${pose}`,activity:pose,pose,area:'square',point:{...squareSpots[index%squareSpots.length]!},title:labels[pose].square,cost:0}));
 }
 const activities=owner==='mana'?[]:residentProfiles[owner].activities;
 const poses=[...new Set(activities.map(a=>a.pose))].filter((p):p is keyof typeof labels=>Object.prototype.hasOwnProperty.call(labels,p));
 const adults=townCharacterIds.filter(id=>characterAges[id]>=18),independentTeens=townCharacterIds.filter(id=>characterAges[id]>=INDEPENDENT_MINOR_AGE&&characterAges[id]<18),index=adults.indexOf(owner)>=0?adults.indexOf(owner):adults.length+independentTeens.indexOf(owner);
 return poses.flatMap(pose=>destinationOutingAreas.map(area=>{
  const points=publicPoints[area];
  const point=area==='market'&&pose==='read'?{x:60+(index%3)*5,y:78+Math.floor(index/3)*2}:points?points[index%points.length]!:{x:34+(index%7)*7,y:80+Math.floor(index/7)*6};
  return {id:area+'-'+pose,activity:pose,pose,area,point:{...point},title:labels[pose][area],cost:0};
 }));
}
/** Save validation never accepts an invented outing, location or claimed interest. */
export function validDestinationOuting(owner:TownCharacter,choice:Record<string,unknown>){
 if(!isRecord(choice.point)||choice.interest!==undefined||choice.step!==undefined||choice.directionId!==undefined)return false;
 const point=choice.point;
 return destinationOutingOptions(owner).some(o=>o.area===choice.area&&o.activity===choice.activity&&o.pose===choice.pose&&o.title===choice.title&&o.point.x===point.x&&o.point.y===point.y);
}
export const isDestinationOuting=(area:string):area is OutingArea=>(destinationOutingAreas as readonly string[]).includes(area);
export const isOutdoorDestinationOuting=(area:string)=>(outdoorDestinationOutingAreas as readonly string[]).includes(area);
