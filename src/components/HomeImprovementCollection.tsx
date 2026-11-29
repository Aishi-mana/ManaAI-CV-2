import HomeImprovementDisplay from './HomeImprovementDisplay';
import type {HomeImprovementGoal} from '../core/homeImprovements';
import type {TownCharacter} from '../core/townCharacters';
import {sharedRoomFurnitureDepth,type RoomObject} from '../core/companionRoom';
export default function HomeImprovementCollection({owner,goals,timeZone,reflect=false,desk}:{owner:TownCharacter;goals:readonly HomeImprovementGoal[];timeZone:string;reflect?:boolean;desk?:RoomObject}){
 return <>{goals.filter(g=>g.owner===owner).map(goal=>{
  const index=['left','middle','right'].indexOf(goal.spot),points=owner==='lyra'?[[8.5,54],[13.5,53.5],[20,52]]:owner==='luna'?[[34,40],[43,39],[49,37.5]]:[[35,41],[42.5,40],[49,38.5]];
  const point=points[index],width=owner==='lyra'?2.2:3;
  if(owner==='mana'&&!desk)return null;
  return <HomeImprovementDisplay key={goal.id} goal={goal} timeZone={timeZone} reflect={reflect} style={owner==='mana'?{left:`${(desk!.x+desk!.width*(desk!.mirrored?1-[.3,.48,.64][index]:[.3,.48,.64][index]))/799*100}%`,top:`${(desk!.y+desk!.width*.49)/698*100}%`,width:`${desk!.width*.13/799*100}%`,zIndex:sharedRoomFurnitureDepth(desk!)+1}:{left:`${point[0]}%`,top:`${point[1]}%`,width:`${width}%`,zIndex:40}}/>;
 })}</>;
}
