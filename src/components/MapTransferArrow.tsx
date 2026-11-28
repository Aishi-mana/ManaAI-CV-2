import type {ManaverseArea} from './ManaverseMap';
import {manaverseTransferArrow} from '../core/manaverseArrows';

export default function MapTransferArrow({from,to,label,onClick,disabled}:{
 from:ManaverseArea;to:ManaverseArea;label:string;onClick?:()=>void;disabled?:boolean;
}){
 const arrow=manaverseTransferArrow(from,to);if(!arrow)return null;
 return <button className="btn map-transfer-arrow" type="button" aria-label={label} title={label}
  data-from={from} data-to={to} data-direction={arrow.direction} style={{left:`${arrow.point.x}%`,top:`${arrow.point.y}%`}} onClick={onClick} disabled={disabled}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
   <path d="M4 12h15m-6-6 6 6-6 6"/>
  </svg>
 </button>;
}
