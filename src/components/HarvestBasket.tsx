import {useLayoutEffect,useState,useRef,type RefObject,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import type {ManaverseArea} from './ManaverseMap';
import {gardenCrops} from '../core/communityGarden';
import {harvestDestination,type HarvestLot,type HarvestDelivery} from '../core/gardenHarvest';
import {townActors,townCharacterIds,townCharacterName,type TownCharacter} from '../core/townCharacters';
import {visibleScene} from '../core/sceneCamera';
import type {GatheringPresence} from '../core/workforce';
import type {Gardener} from '../core/communityGarden';
import type {HarvestExchange} from './useHarvestSharing';
const name=(id:Gardener)=>id==='aishi'?'Aishi':townCharacterName(id);
export default function HarvestBasket({root,area,stock,deliveries,people,diving,busy,pending,message,exchange,onGive,lavenderSpot}:{lavenderSpot?:CSSProperties;root:RefObject<HTMLElement|null>;area:ManaverseArea;stock:HarvestLot[];deliveries:HarvestDelivery[];people:Partial<Record<Gardener,GatheringPresence>>;diving:boolean;busy:boolean;pending:boolean;message:string;exchange?:HarvestExchange;onGive:(id:string,to:TownCharacter)=>void}){
 const [stage,setStage]=useState<Element>();
 const stageArea=useRef(area);
 useLayoutEffect(()=>{stageArea.current=area;setStage(visibleScene(root.current));},[root,area]);
 const held=diving?stock.filter(b=>b.owner==='aishi'):stock;
 const bouquet=[...deliveries].reverse().find(d=>d.crop==='lavender'&&townActors[d.to].home===area);
 const cafe=area==='cafe'?deliveries.filter(d=>d.crop!=='lavender'&&d.to==='bram'):[];
 if(!held.length&&!bouquet&&!cafe.length&&!message&&!exchange)return null;
 return <>
  <details className="harvest-basket"><summary>Garden baskets{held.length?` · ${held.length}`:''}</summary>
   {!held.length&&<p>No baskets to carry yet. Gather a mature crop in the Community Garden.</p>}
   {held.map(b=><div key={b.id} className="harvest-basket-row"><strong>{gardenCrops[b.crop].name}</strong><span>Planted by {name(b.grower)} · gathered by {name(b.owner)}</span>
    {diving&&<p>{b.crop==='lavender'?'Visit a friend at home to offer this lavender · wrapping costs 2 coins.':'Bring this basket to Bram at the café · the grower receives 6 coins.'}</p>}
    {diving&&townCharacterIds.filter(to=>to!==b.owner&&people[to]?.area===area&&!people[to]?.walking&&!people[to]?.blocked&&harvestDestination(b.crop,to)===area).map(to=><button className="btn" key={to} disabled={busy||pending} onClick={()=>onGive(b.id,to)}>{pending?'Offering…':`Offer to ${name(to)}`}</button>)}
   </div>)}
   {!!cafe.length&&<p>Café garden deliveries: {cafe.length} recorded baskets. Latest: {gardenCrops[cafe[cafe.length-1].crop].name.toLowerCase()} from {name(cafe[cafe.length-1].owner)}. These are supplies, not proof a meal was made.</p>}
   {bouquet&&<p>Lavender on display at {name(bouquet.to)}’s home, given by {name(bouquet.owner)}. Planted by {name(bouquet.grower)}.</p>}
   {message&&<p role="status">{message}</p>}
  </details>
  {stage&&stageArea.current===area&&bouquet&&(area!=='bedroom'||lavenderSpot)&&createPortal(<div className="garden-lavender-display" style={lavenderSpot??{left:area==='library'?'21%':area==='luna-home'?'54%':'40%',top:area==='library'?'58%':area==='luna-home'?'49%':'44%'}} role="img" aria-label={`Lavender given by ${name(bouquet.owner)} to ${name(bouquet.to)}`} title={`Lavender from ${name(bouquet.owner)} · planted by ${name(bouquet.grower)}`}>
   <svg viewBox="0 0 60 80" aria-hidden="true"><path d="M24 59L13 17M30 58V7M35 59L47 21" stroke="#588152" strokeWidth="3"/><path d="M12 12l4 16M29 2v26M48 17l-4 17" stroke="#a47cbd" strokeWidth="9" strokeLinecap="round"/><path d="M15 53Q30 47 45 53L39 77H21Z" fill="#e3d6e5" stroke="#a78caa" strokeWidth="2"/></svg>
  </div>,stage)}
  {stage&&stageArea.current===area&&exchange?.delivery.area===area&&exchange.lines.map((line,i)=>{
   const speaker=stage.querySelector(`.character-gesture:has(button[aria-label="Interact with ${name(line.actor)}"])`);
   return speaker?createPortal(<p className="manaverse-player-greeting garden-handoff-line" role="status">{line.text}</p>,speaker,`${exchange.delivery.id}-${i}`):null;
  })}
 </>;
}
