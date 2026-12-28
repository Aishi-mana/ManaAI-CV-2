import type {ManaverseArea} from './ManaverseMap';
import {manaversePlaces} from './ManaverseMap';
import {neighborhoodExits} from '../core/townNeighborhoods';
import MapTransferArrow from './MapTransferArrow';
export default function NeighborhoodTransfers({area,onGo}:{area:ManaverseArea;onGo:(area:ManaverseArea)=>void}){
 return <>{neighborhoodExits(area).filter(({to})=>!(area==='coast-lane'&&to==='coast-apartments')&&!((area==='coast-apartments'&&to==='coast-apartments-upper')||(area==='coast-apartments-upper'&&to==='coast-apartments'))).map(({to})=><MapTransferArrow key={to} from={area} to={to} label={`Go to ${manaversePlaces[to]}`} onClick={()=>onGo(to)}/>)}</>;
}
