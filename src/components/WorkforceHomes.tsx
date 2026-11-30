import HomeImprovementCollection from './HomeImprovementCollection';
import type {HomeImprovementGoal} from '../core/homeImprovements';
import ActivityKeepsake from './ActivityKeepsake';
import type {ActivityKeepsake as Keepsake} from '../core/activityKeepsakes';
import {TownWeatherEffects} from './TownWeather';
import {manaversePlaces,type ManaverseArea} from './ManaverseMap';
import NeighborhoodTransfers from './NeighborhoodTransfers';
import {neighborhoods,residentHomeParent,type Neighborhood} from '../core/townNeighborhoods';
import {mobileResidentIds,residentArtRoot,residentProfiles} from '../core/residentProfiles';
import SceneViewport from './SceneViewport';
import MapTransferArrow from './MapTransferArrow';
import {manaversePassage} from '../core/manaversePassage';
export default function WorkforceHomes({homeImprovements=[],area,onGo,keepsake,timeZone='Asia/Singapore',reflect=false}:{homeImprovements?:HomeImprovementGoal[];keepsake?:Keepsake;timeZone?:string;reflect?:boolean;area:ManaverseArea;onGo:(to:ManaverseArea)=>void}){
 const id=mobileResidentIds.find(id=>residentProfiles[id].home===area),lane=area in neighborhoods,config=lane?neighborhoods[area as Neighborhood]:undefined;
 if(!lane&&!id)return null;
 return <div className="companion-room-body workforce-home-body"><SceneViewport><div className={`district-interior workforce-scene ${lane?'workforce-lane':''}`}>
  <img className="workforce-background" src={config?.art??`${residentArtRoot(id!)}/${id}-home${id==='mira'?'-v2':''}.webp`} alt={lane?'Separate homes along a cobblestone lane':`${residentProfiles[id!].name}’s home`} draggable={false}/>
  {id==='mira'&&<button className="family-interior-door mira-luna-door" aria-label="Open the moon door to Luna’s home" onClick={()=>onGo('luna-home')}/>}
  {id&&keepsake?.owner===id&&<ActivityKeepsake key={keepsake.id} keepsake={keepsake} timeZone={timeZone} reflect={reflect} style={{left:'48%',top:'39%',width:'3%',zIndex:40}}/>}
  {id&&<HomeImprovementCollection owner={id} goals={homeImprovements} timeZone={timeZone} reflect={reflect}/>}
  {lane&&<TownWeatherEffects/>}
  {config?config.residents.map(id=>{const home=residentProfiles[id].home,point=manaversePassage(area,home)!.exit;return <button key={id} className="workforce-door" aria-label={`Enter ${residentProfiles[id].name}’s home`} style={{left:`${point.x}%`,top:`${point.y-(area==='garden-lane'?11:10)}%`,height:area==='garden-lane'?'22%':undefined}} onClick={()=>onGo(home)}/>;}):null}
  {lane?<NeighborhoodTransfers area={area} onGo={onGo}/>:<MapTransferArrow from={area} to={residentHomeParent(id!)} label={`Return to ${manaversePlaces[residentHomeParent(id!)]}`} onClick={()=>onGo(residentHomeParent(id!))}/>}
 </div></SceneViewport></div>;
}
