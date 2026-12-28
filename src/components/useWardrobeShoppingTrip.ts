import {useEffect,useRef,useState} from 'react';
import {startWardrobeShoppingTrip,stepWardrobeShoppingTrip,returnWardrobeShoppingTrip,type WardrobeShoppingTrip,type ShoppingPair} from '../core/wardrobeShoppingTrip';
import type {AishiHangout} from '../core/aishiHangouts';
import type {GatheringPresence} from '../core/workforce';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {RoomObject} from '../core/companionRoom';
type Options={plan?:AishiHangout;enabled:boolean;sheltering:boolean;night:boolean;scheduledFree:boolean;presence:()=>Partial<Record<ShoppingPair,GatheringPresence>>;free:(id:ShoppingPair)=>boolean;layout?:OfficeLayout;objects:readonly RoomObject[];cancel:()=>void};
export function useWardrobeShoppingTrip(runtime:()=>Options){
 const latest=useRef(runtime);latest.current=runtime;
 const active=useRef<WardrobeShoppingTrip|undefined>(undefined),[session,setSession]=useState<WardrobeShoppingTrip>();
 const handled=useRef<string|undefined>(undefined);
 useEffect(()=>{let previous=performance.now();const timer=window.setInterval(()=>{
  const now=performance.now(),dt=now-previous;previous=now;const s=latest.current();let trip=active.current;
  const wanted=s.plan?.kind==='shop'&&s.plan.owner==='mana'&&!!s.plan.guardianConsent;
  if(!trip&&wanted&&s.plan!.id!==handled.current){
   handled.current=s.plan!.id;
   if(s.enabled&&!s.sheltering&&!s.night&&s.scheduledFree&&s.free('mana')&&s.free('lyra'))trip=startWardrobeShoppingTrip(s.plan!.id,s.presence(),{mana:true,lyra:true});
   if(!trip){s.cancel();return;}
  }
  if(!trip)return;
  if(trip.phase!=='returning'&&trip.phase!=='settling'&&(!wanted||s.plan!.id!==trip.id||!s.enabled||s.sheltering||s.night||!s.scheduledFree||Date.now()>=s.plan!.expires!||document.visibilityState!=='visible')){trip=returnWardrobeShoppingTrip(trip);if(wanted)s.cancel();}
  if(s.enabled&&document.visibilityState==='visible')trip=stepWardrobeShoppingTrip(trip,dt,s.layout,s.objects);
  active.current=trip;setSession(trip);
 },150);return()=>window.clearInterval(timer);},[]);
 return {session};
}
