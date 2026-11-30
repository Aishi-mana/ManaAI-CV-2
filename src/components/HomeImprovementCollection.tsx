import HomeImprovementDisplay from './HomeImprovementDisplay';
import {homeImprovementAnchor,type HomeImprovementGoal} from '../core/homeImprovements';
import type {TownCharacter} from '../core/townCharacters';
import {sharedRoomFurnitureDepth,type RoomObject} from '../core/companionRoom';
export default function HomeImprovementCollection({owner,goals,timeZone,reflect=false,desk}:{owner:TownCharacter;goals:readonly HomeImprovementGoal[];timeZone:string;reflect?:boolean;desk?:RoomObject}){
 return <>{goals.filter(g=>g.owner===owner).map(goal=>{
  const anchor=homeImprovementAnchor(owner,goal.spot,desk);if(!anchor)return null;
  return <HomeImprovementDisplay key={goal.id} goal={goal} timeZone={timeZone} reflect={reflect} style={{left:`${anchor.x}%`,top:`${anchor.y}%`,width:`${anchor.width}%`,zIndex:owner==='mana'?sharedRoomFurnitureDepth(desk!)+1:40}}/>;
 })}</>;
}
