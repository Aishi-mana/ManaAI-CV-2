import {TownWeatherEffects} from './TownWeather';
import type {ManaverseArea} from './ManaverseMap';
import {workforceIds,residentProfiles} from '../core/residentProfiles';
import SceneViewport from './SceneViewport';
import MapTransferArrow from './MapTransferArrow';
import {manaversePassage} from '../core/manaversePassage';
export default function WorkforceHomes({area,onGo}:{area:ManaverseArea;onGo:(to:ManaverseArea)=>void}){
 const id=workforceIds.find(id=>residentProfiles[id].home===area),lane=area==='residential-lane';
 if(!lane&&!id)return null;
 return <div className="companion-room-body workforce-home-body"><SceneViewport><div className={`district-interior workforce-scene ${lane?'workforce-lane':''}`}>
  <img className="workforce-background" src={`./companion-room/workforce/${lane?'residential-lane':id+'-home'}.webp`} alt={lane?'Four separate homes along a cobblestone lane':`${residentProfiles[id!].name}’s home`} draggable={false}/>
  {lane&&<TownWeatherEffects/>}
  {lane?workforceIds.map(id=>{const home=residentProfiles[id].home,point=manaversePassage(area,home)!.exit;return <button key={id} className="workforce-door" aria-label={`Enter ${residentProfiles[id].name}’s home`} style={{left:`${point.x}%`,top:`${point.y-10}%`}} onClick={()=>onGo(home)}/>;}):null}
  <MapTransferArrow point={manaversePassage(area,lane?'street':'residential-lane')!.exit} direction="down-left" label={lane?'Return to Manaverse Street':'Go to Residential Lane'} onClick={()=>onGo(lane?'street':'residential-lane')}/>
 </div></SceneViewport></div>;
}
