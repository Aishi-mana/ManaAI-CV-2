import {createContext,useContext,useEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {roomEconomy,type EconomyActor} from '../core/townEconomy';
import {clothingFor,updateClothingVisit,validateWardrobe,type WardrobeState} from '../core/townWardrobe';
import {wearableArt} from '../core/wardrobeCatalog';
import {advanceTownContinuity} from '../core/townContinuity';
import type {ClothingPresence} from '../core/townWardrobe';
const Context=createContext<{room:RefObject<RoomState>;area:string;revision:number;change:(state:WardrobeState)=>void}|undefined>(undefined);
export function WardrobeProvider({room,area,children,presence,active=true,timeZone='Asia/Singapore'}:{room:RefObject<RoomState>;area:string;children:ReactNode;presence?:()=>Partial<Record<EconomyActor,ClothingPresence>>;active?:boolean;timeZone?:string}){
 const [revision,setRevision]=useState(0);
  const continuitySavedAt=useRef(0);
  const runtimeActive=useRef(false);
 useEffect(()=>{const refresh=()=>setRevision(n=>n+1);window.addEventListener('manaverse-wardrobe',refresh);return()=>window.removeEventListener('manaverse-wardrobe',refresh);},[]);
 function change(state:WardrobeState){if(state===room.current.wardrobe)return;room.current={...room.current,wardrobe:state};saveRoom(room.current);setRevision(n=>n+1);}
 const live=useRef({presence,active,timeZone});live.current={presence,active,timeZone};
 useEffect(()=>{const visibility=()=>{if(document.visibilityState==='visible')return;runtimeActive.current=false;const now=new Date(),next=live.current.active?advanceTownContinuity(room.current,live.current.timeZone,now,false):{...room.current,townSimulationAt:now.toISOString()};room.current=next;saveRoom(next);continuitySavedAt.current=performance.now();};document.addEventListener('visibilitychange',visibility);const timer=window.setInterval(()=>{
   if(!live.current.active||document.visibilityState!=='visible'||!live.current.presence){runtimeActive.current=false;return;}
   const resumeGap=!runtimeActive.current;runtimeActive.current=true;
   const now=new Date(),previous=room.current;let next=advanceTownContinuity(previous,live.current.timeZone,now,resumeGap);
   const people=live.current.presence(),before=next.wardrobe??validateWardrobe(undefined,roomEconomy(next));let wardrobe=before;
   for(const [id,p] of Object.entries(people))if(p)wardrobe=updateClothingVisit(wardrobe,id as EconomyActor,p.area,Math.random());
   if(wardrobe!==next.wardrobe)next={...next,wardrobe};
   const changed=next.wardrobe!==previous.wardrobe||next.market!==previous.market||next.garden!==previous.garden||next.needs!==previous.needs||next.economy!==previous.economy||next.townWorkLedger!==previous.townWorkLedger;
   room.current=next;
   if(changed||performance.now()-continuitySavedAt.current>=30_000){saveRoom(next);continuitySavedAt.current=performance.now();}
   if(changed)setRevision(n=>n+1);
  },5000);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visibility);};},[room]);
 return <Context.Provider value={{room,area,revision,change}}>{children}</Context.Provider>;
}
export function wardrobeChanged(){window.dispatchEvent(new Event('manaverse-wardrobe'));}
export function useWardrobeLook(owner:EconomyActor,areaOverride?:string,visible=true,trackVisit=true){
 const context=useContext(Context),area=areaOverride??context?.area;
 const state=context?context.room.current.wardrobe??validateWardrobe(undefined,roomEconomy(context.room.current)):undefined;
 useEffect(()=>{
  if(!context||!state||!area||!visible||!trackVisit)return;
  const latest=context.room.current.wardrobe??state;
  const next=updateClothingVisit(latest,owner,area,Math.random());if(next!==latest)context.change(next);
 },[context?.revision,area,owner,visible,trackVisit]);
 const item=state&&visible?clothingFor(state,owner,area):undefined;
 return {item,art:wearableArt(item),area};
}
