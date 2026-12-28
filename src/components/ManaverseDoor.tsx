import {manaverseDoorHighlight} from '../core/manaverseDoors';
import type {ManaverseArea} from './ManaverseMap';

/** Shared bottom anchoring keeps hover/focus bounds on the painted door. */
export default function ManaverseDoor({from,to,label,onClick,disabled,className=''}:{from:ManaverseArea;to:ManaverseArea;label:string;onClick?:()=>void;disabled?:boolean;className?:string}){
 const bounds=manaverseDoorHighlight(from,to);if(!bounds)return null;
 return <button type="button" className={`map-door-highlight ${className}`} aria-label={label} title={label} data-from={from} data-to={to}
  style={{position:'absolute',left:`${bounds.x}%`,top:`${bounds.y}%`,width:`${bounds.width}%`,height:`${bounds.height}%`,translate:'-50% -100%',transform:'none',...(bounds.perspective?{background:'transparent',border:0,outline:'none',boxShadow:'none',borderRadius:0}:{})}}
  disabled={disabled} onClick={onClick}>{bounds.perspective&&<svg className="door-perspective-outline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={bounds.perspective==='rise'?'1,18 99,1 99,83 1,99':'1,1 99,18 99,99 1,83'} vectorEffect="non-scaling-stroke"/></svg>}</button>;
}
