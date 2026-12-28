import {useEffect,useLayoutEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import type {StreetPoint} from '../core/manaverseStreet';
import type {ManaverseArea} from './ManaverseMap';
import type {HarvestDelivery} from '../core/gardenHarvest';
import {cafeRecipes,type CafeKitchenState,type CafeRecipe} from '../core/cafeKitchen';
import type {Gardener} from '../core/communityGarden';
import {townCharacterName} from '../core/townCharacters';
import {visibleScene} from '../core/sceneCamera';
import {SceneInteractionDialog,SceneInteractionHotspot} from './SceneInteraction';
const name=(id:Gardener)=>id==='aishi'?'Aishi':townCharacterName(id);
export default function CafeSpecials({root,area,day,diving,ready,aiReady=true,busy,pending,working,state,ingredients,message,drinkMessage='',thirst=0,line,onCook,onOrder,onOrderDrink,dinerPoint}:{dinerPoint?:StreetPoint;root:RefObject<HTMLElement|null>;area:ManaverseArea;day:string;diving:boolean;ready:boolean;aiReady?:boolean;busy:boolean;pending:boolean;working?:{kind:'cook'|'eat';recipe:CafeRecipe;actor?:Gardener};state:CafeKitchenState;ingredients:HarvestDelivery[];message:string;drinkMessage?:string;thirst?:number;line?:{actor:Gardener;text:string};onCook:(id:string)=>void;onOrder:(id:string)=>void;onOrderDrink:()=>void}){
 const [stage,setStage]=useState<Element>(),[open,setOpen]=useState(false);const stageArea=useRef(area);
 useLayoutEffect(()=>{stageArea.current=area;setStage(visibleScene(root.current));},[root,area]);
 useEffect(()=>{if(area!=='cafe')setOpen(false);},[area]);
 if(area!=='cafe')return null;
 const menu=state.batches.filter(b=>b.day===day&&b.remaining>0),speaker=stageArea.current===area&&line?.actor!=='aishi'&&line?stage?.querySelector(`.character-gesture:has(button[aria-label="Interact with ${name(line.actor)}"])`):undefined;
 return <>
  {stage&&stageArea.current===area&&createPortal(<SceneInteractionHotspot label={`Garden café specials${menu.length?` · ${menu.reduce((sum,b)=>sum+b.remaining,0)} servings`:''}`} x={30} y={40} width={18} height={11} onClick={()=>setOpen(true)}/>,stage)}
  {open&&<SceneInteractionDialog title="Garden café specials" onClose={()=>setOpen(false)}><section className="cafe-specials" aria-label="Garden café specials">
   {!aiReady&&<p>Character responses are not ready yet.</p>}
   {!ready&&<p>Bram is away from his café station. Specials resume when he returns.</p>}
   {!menu.length&&<p>No fresh servings are ready. Delivered garden baskets can become today’s specials.</p>}
   {ingredients.map(d=><div key={d.id} className="cafe-special-row"><strong>{cafeRecipes[d.crop as CafeRecipe].name}</strong><p>One basket · three servings · planted by {name(d.grower)}, delivered by {name(d.owner)}.</p>
    {diving&&<button className="btn" disabled={!ready||!aiReady||busy||pending||!!working} onClick={()=>onCook(d.id)}>Ask Bram to prepare</button>}
   </div>)}
   {menu.map(b=><div key={b.id} className="cafe-special-row"><strong>{cafeRecipes[b.recipe].name}</strong><p>{cafeRecipes[b.recipe].description} {b.remaining} serving{b.remaining===1?'':'s'} left.</p><p>Garden crop from {name(b.source.grower)}, delivered by {name(b.source.owner)}.</p>
    {diving?<button className="btn" disabled={!ready||!aiReady||busy||pending||!!working} onClick={()=>onOrder(b.id)}>Take a seat and order · 4 coins</button>:<p>Dive in to order a serving. Friends can choose one during their café breaks.</p>}
   </div>)}
   {thirst>=40&&<div className="cafe-special-row"><strong>House herbal fruit tea</strong><p>A warm, caffeine-free fruit infusion · 2 coins.</p>{diving?<button className="btn" disabled={!ready||!aiReady||busy||pending||!!working} onClick={onOrderDrink}>Take a seat and order · 2 coins</button>:<p>Dive in as Aishi to order a drink.</p>}{drinkMessage&&<p role="status">{drinkMessage}</p>}</div>}
   {!ingredients.length&&!menu.length&&<p>Bring strawberries or carrots to Bram using Garden baskets.</p>}
   {working&&<p role="status">{working.kind==='cook'?`Bram is preparing ${cafeRecipes[working.recipe].name.toLowerCase()}…`:`${name(working.actor!)} is enjoying ${cafeRecipes[working.recipe].name.toLowerCase()}. Stay seated to finish.`}</p>}
   {pending&&<p role="status">Deciding on the special…</p>}{message&&<p role="status">{message}</p>}
  </section></SceneInteractionDialog>}
  {stage&&stageArea.current===area&&(working?.kind==='eat'&&dinerPoint||menu.length>0)&&createPortal(<div className="cafe-food-dish" role="img" aria-label={working?.kind==='eat'?'A served garden special':'Prepared garden specials at the counter'} style={working?.kind==='eat'&&dinerPoint?{left:`${dinerPoint.x-4}%`,top:`${dinerPoint.y-11}%`,zIndex:Math.round(dinerPoint.y)+1}:{left:'36.5%',top:'33.5%',zIndex:42}}>
   <svg viewBox="0 0 80 55" aria-hidden="true"><ellipse cx="40" cy="44" rx="35" ry="8" fill="#a47f6033"/><path d="M9 24Q12 52 40 50Q68 52 71 24Z" fill="#fff4dd" stroke="#b89b84" strokeWidth="2"/><ellipse cx="40" cy="24" rx="31" ry="10" fill={working?.recipe==='strawberry'||!working&&menu[0]?.recipe==='strawberry'?'#ba5570':'#e8a74d'} stroke="#e6d5ba" strokeWidth="3"/><path d="M27 15q-6-6 0-12M42 13q-6-6 0-12M56 16q-6-6 0-12" stroke="#eee3d6" strokeWidth="2" fill="none"/></svg>
  </div>,stage)}
  {speaker&&line&&createPortal(<p className="manaverse-player-greeting cafe-food-line" role="status">{line.text}</p>,speaker)}
 </>;
}
