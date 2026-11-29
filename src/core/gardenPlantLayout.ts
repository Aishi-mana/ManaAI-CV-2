import type {GardenBedId} from './communityGarden';
// Measured against the 1536 × 1024 garden illustration. Soil and wood have different outlines.
export const gardenPlotGeometry={
 west:{left:161,top:394,width:362,height:202,wood:[[237,394],[523,394],[497,596],[161,596]],soil:[[246,405],[510,405],[489,549],[187,549]]},
 middle:{left:598,top:394,width:338,height:202,wood:[[621,394],[914,394],[936,596],[598,596]],soil:[[632,405],[902,405],[918,550],[617,550]]},
 east:{left:1015,top:394,width:362,height:202,wood:[[1015,394],[1305,394],[1377,596],[1041,596]],soil:[[1030,405],[1295,405],[1347,550],[1057,550]]},
} as const;
export function gardenPlotStyle(id:GardenBedId){
 const g=gardenPlotGeometry[id];return {left:g.left/1536*100+'%',top:g.top/1024*100+'%',width:g.width/1536*100+'%',height:g.height/1024*100+'%'};
}
export function gardenPlotOutline(id:GardenBedId){const g=gardenPlotGeometry[id];return g.wood.map(([x,y])=>[x-g.left,y-g.top].join(',')).join(' ');}
export function gardenPlantSpots(id:GardenBedId){
 const g=gardenPlotGeometry[id],[tl,tr,br,bl]=g.soil;
 return [.26,.55,.84].flatMap((v,row)=>[.2,.5,.8].map((u,col)=>{
  const left={x:tl[0]+(bl[0]-tl[0])*v,y:tl[1]+(bl[1]-tl[1])*v},right={x:tr[0]+(br[0]-tr[0])*v,y:tr[1]+(br[1]-tr[1])*v};
  return {row,col,x:left.x+(right.x-left.x)*u-g.left,y:left.y+(right.y-left.y)*u-g.top,perspective:.85+v*.15};
 }));
}
