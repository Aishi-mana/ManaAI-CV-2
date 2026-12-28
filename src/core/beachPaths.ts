import type {StreetPoint} from './manaverseStreet';

// The headland boardwalk is above the beach foreground. Keep its walkable
// corridor on the timber, rather than opening the sea or rocks to walkers.
const boardwalk=[
 [65,72],[66,69],[72,64],[78,60],[81,56],[81,53.5],[90,51],[97,49.5],
 [97,51.5],[90,53.5],[86,55.5],[84.5,59],[80,64.5],[77.5,69],[76.5,72],
] as const;
export function isBeachFloor({x,y}:StreetPoint){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<3||x>97||y>96)return false;
 if(y>=70)return true;
 let inside=false;
 for(let i=0,j=boardwalk.length-1;i<boardwalk.length;j=i++){
  const[a,b]=boardwalk[i],[c,d]=boardwalk[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
