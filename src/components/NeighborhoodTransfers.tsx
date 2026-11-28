import type {ManaverseArea} from './ManaverseMap';
import {manaversePlaces} from './ManaverseMap';
import {neighborhoodExits} from '../core/townNeighborhoods';
import MapTransferArrow from './MapTransferArrow';
export default function NeighborhoodTransfers({area,onGo}:{area:ManaverseArea;onGo:(area:ManaverseArea)=>void}){
 return <>{neighborhoodExits(area).map(({to,point})=><MapTransferArrow key={to} point={point} direction={area==='square'?'up-left':point.x<50?'left':'right'} label={`Go to ${manaversePlaces[to]}`} onClick={()=>onGo(to)}/>)}</>;
}
