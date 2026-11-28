import {TownWeatherEffects} from './TownWeather';
import type {ManaverseArea} from './ManaverseMap';
import NeighborhoodTransfers from './NeighborhoodTransfers';
import {neighborhoods,homeNeighborhood,type Neighborhood} from '../core/townNeighborhoods';
import {mobileResidentIds,residentArtRoot,residentProfiles} from '../core/residentProfiles';
import SceneViewport from './SceneViewport';
import MapTransferArrow from './MapTransferArrow';
import {manaversePassage} from '../core/manaversePassage';
export default function WorkforceHomes({area,onGo}:{area:ManaverseArea;onGo:(to:ManaverseArea)=>void}){
 const id=mobileResidentIds.find(id=>residentProfiles[id].home===area),lane=area in neighborhoods,config=lane?neighborhoods[area as Neighborhood]:undefined;
 if(!lane&&!id)return null;
 return <div className="companion-room-body workforce-home-body"><SceneViewport><div className={`district-interior workforce-scene ${lane?'workforce-lane':''}`}>
  <img className="workforce-background" src={config?.art??`${residentArtRoot(id!)}/${id}-home.webp`} alt={lane?'Separate homes along a cobblestone lane':`${residentProfiles[id!].name}’s home`} draggable={false}/>
  {lane&&<TownWeatherEffects/>}
  {config?config.residents.map(id=>{const home=residentProfiles[id].home,point=manaversePassage(area,home)!.exit;return <button key={id} className="workforce-door" aria-label={`Enter ${residentProfiles[id].name}’s home`} style={{left:`${point.x}%`,top:`${point.y-(area==='garden-lane'?11:10)}%`,height:area==='garden-lane'?'22%':undefined}} onClick={()=>onGo(home)}/>;}):null}
  {lane?<NeighborhoodTransfers area={area} onGo={onGo}/>:<MapTransferArrow point={manaversePassage(area,homeNeighborhood(id!))!.exit} direction="down-left" label={`Go to ${neighborhoods[homeNeighborhood(id!)].name}`} onClick={()=>onGo(homeNeighborhood(id!))}/>}
 </div></SceneViewport></div>;
}
