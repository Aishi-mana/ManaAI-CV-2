import type {ReactNode} from 'react';
import {isSwimmingAt,COVE_SHORE,COVE_SWIM} from '../core/beachSwimming';
import {townArt} from '../core/townArt';
import HomeImprovementCollection from './HomeImprovementCollection';
import {improvementHome,type HomeImprovementGoal} from '../core/homeImprovements';
import ActivityKeepsake from './ActivityKeepsake';
import type {ActivityKeepsake as Keepsake} from '../core/activityKeepsakes';
import {TownWeatherEffects} from './TownWeather';
import {manaversePlaces,type ManaverseArea} from './ManaverseMap';
import NeighborhoodTransfers from './NeighborhoodTransfers';
import {neighborhoods,residentHomeParent,type Neighborhood} from '../core/townNeighborhoods';
import {mobileResidentIds,newWorkforceIds,residentArtRoot,residentProfiles,type MobileResidentId} from '../core/residentProfiles';
import SceneViewport from './SceneViewport';
import MapTransferArrow from './MapTransferArrow';
import {coffeeBedrooms,coffeeBedroomOwner,coffeeLiving} from '../core/coffeeHome';
import ApartmentHouseBoard from './ApartmentHouseBoard';
import type {CoastApartmentLife} from '../core/coastApartmentLife';
import ManaverseDoor from './ManaverseDoor';
import {SceneInteractionHotspot} from './SceneInteraction';
import {coastApartmentFloorCount,coastResidentIds} from '../core/coastResidents';
export default function WorkforceHomes({beach,beachDecor,market,homeImprovements=[],apartmentLife,onJoinApartmentCare,onFinishApartmentCare,onCancelApartmentCare,onOfferApartmentRouteCard,apartmentPlanLeaderPresent=false,area,onGo,keepsake,timeZone='Asia/Singapore',reflect=false,diving=false,playerPoint,playerWalking=false,onMove}:{beach?:ReactNode;beachDecor?:ReactNode;market?:ReactNode;diving?:boolean;playerPoint?:{x:number;y:number};playerWalking?:boolean;onMove?:(point:{x:number;y:number})=>void;homeImprovements?:HomeImprovementGoal[];apartmentLife:CoastApartmentLife;onJoinApartmentCare:(planId:string)=>void;onFinishApartmentCare:(planId:string)=>void;onCancelApartmentCare:(planId:string)=>void;onOfferApartmentRouteCard:(resident:import('../core/coastResidents').CoastResidentId)=>void;apartmentPlanLeaderPresent?:boolean;keepsake?:Keepsake;timeZone?:string;reflect?:boolean;area:ManaverseArea;onGo:(to:ManaverseArea)=>void}){
 const bedroomOwner=coffeeBedroomOwner(area),owners:MobileResidentId[]=bedroomOwner?[bedroomOwner]:mobileResidentIds.filter(id=>residentProfiles[id].home===area),id=owners[0],cove=area==='swimming-cove',apartmentLobby=area==='coast-apartments'||area==='coast-apartments-upper',inNeighborhood=area in neighborhoods,lane=inNeighborhood&&!apartmentLobby,config=inNeighborhood?neighborhoods[area as Neighborhood]:undefined;
 const coastBedroom=!!bedroomOwner&&(coastResidentIds as readonly string[]).includes(bedroomOwner),background=cove?'./companion-room/coast-market-v1/swimming-cove.webp':bedroomOwner?`${residentArtRoot(bedroomOwner)}/${coastBedroom?`${bedroomOwner}-home.webp`:`${area}-v3.webp`}`:area===coffeeLiving?'./companion-room/workforce/coffee-living-v3.webp':config?.art??`${residentArtRoot(id!)}/${id}-home${id==='mira'?'-v4':''}.webp`;
 if(!lane&&!id&&!cove&&!apartmentLobby)return null;
 return <div className="companion-room-body workforce-home-body"><SceneViewport><div className={`district-interior workforce-scene ${lane||cove||apartmentLobby?'workforce-lane':''}`}>
  <img className="workforce-background" style={id&&(newWorkforceIds as readonly string[]).includes(id)?{clipPath:'polygon(.6% 22.5%,50% 0%,99.4% 22.5%,99.4% 66%,50% 99.5%,.6% 67%)'}:undefined} src={townArt(background)} alt={apartmentLobby?`Coast Lane shared apartment lobby, floor ${area==='coast-apartments-upper'?'two':'one'}, with eight private resident doors and a staircase` :bedroomOwner?`${residentProfiles[bedroomOwner].name}’s own bedroom`:area===coffeeLiving?'The Coffee twins’ shared living room with two bedroom doors':cove?'A calm swimming cove with a dry sandy shore':area==='beach'?'Shellglass Beach and Neri’s shore cottage':area==='market'?'Lantern Market, a covered arcade of small shops':lane?'Coast Lane Apartments and its shared main entrance':`${owners.map(owner=>residentProfiles[owner].name).join(' and ')}’s home`} draggable={false}/>
  {area==='beach'&&beachDecor}
  {area==='beach'&&beach}
  {area==='market'&&market}
  {cove&&<span className="scene-interaction-announcement" role="status">{isSwimmingAt(area,playerPoint)?'You’re swimming. Choose the shore to return to dry sand.':'A calm cove for swimming. Enter from the sandy shore.'}</span>}
  {cove&&diving&&onMove&&<><SceneInteractionHotspot label="Swim in the cove" x={55} y={66} width={18} height={16} onClick={()=>onMove(COVE_SWIM)}/><SceneInteractionHotspot label="Return to the shore" x={65} y={91} width={15} height={9} onClick={()=>onMove(COVE_SHORE)}/></>}
  {id&&keepsake&&owners.includes(keepsake.owner as typeof id)&&<ActivityKeepsake key={keepsake.id} keepsake={keepsake} timeZone={timeZone} reflect={reflect} style={{left:'48%',top:'39%',width:'3%',zIndex:40}}/>}
  {owners.filter(owner=>improvementHome(owner)===area).map(owner=><HomeImprovementCollection key={owner} owner={owner} goals={homeImprovements} timeZone={timeZone} reflect={reflect}/>)}
  {area===coffeeLiving&&Object.entries(coffeeBedrooms).map(([owner,room])=><ManaverseDoor key={owner} from={area} to={room.area} className="workforce-door" label={`Enter ${room.name}`} onClick={()=>onGo(room.area)}/>)}
  {area==='coast-lane'&&<ManaverseDoor from={area} to="coast-apartments" className="workforce-door" label="Enter Coast Lane Apartments" onClick={()=>onGo('coast-apartments')}/>}
  {area==='coast-apartments'&&coastApartmentFloorCount()>1&&<ManaverseDoor from={area} to="coast-apartments-upper" className="workforce-door" label="Go upstairs to the second apartment floor" onClick={()=>onGo('coast-apartments-upper')}/>}
  {area==='coast-apartments'&&<ApartmentHouseBoard life={apartmentLife} timeZone={timeZone} playerPresent={!!playerPoint} playerPoint={playerPoint} playerWalking={playerWalking} planLeaderPresent={apartmentPlanLeaderPresent} onJoinPlan={onJoinApartmentCare} onFinishPlan={onFinishApartmentCare} onCancelPlan={onCancelApartmentCare} onOfferRouteCard={onOfferApartmentRouteCard}/>}
  {area==='coast-apartments-upper'&&<ManaverseDoor from={area} to="coast-apartments" className="workforce-door" label="Return downstairs to the apartment lobby" onClick={()=>onGo('coast-apartments')}/>}
  {(lane||cove)&&area!=='market'&&<TownWeatherEffects/>}
  {config?config.residents.map(id=>{const home=residentProfiles[id].home;return <ManaverseDoor key={id} from={area} to={home} className="workforce-door" label={`Enter ${id==='git-coffee'?'the Coffee twins':residentProfiles[id].name}’s home`} onClick={()=>onGo(home)}/>;}):null}
  {lane||cove||apartmentLobby?<NeighborhoodTransfers area={area} onGo={onGo}/>:<MapTransferArrow from={area} to={bedroomOwner?coffeeLiving:residentHomeParent(id!)} label={`Return to ${bedroomOwner?'the living room':manaversePlaces[residentHomeParent(id!)]}`} onClick={()=>onGo(bedroomOwner?coffeeLiving:residentHomeParent(id!))}/>}
 </div></SceneViewport></div>;
}
