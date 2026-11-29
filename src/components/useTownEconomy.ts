import {useEffect,useRef,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {economyActors,economyPatch,observeTownWork,roomEconomy,type EconomyActor,type WorkLedger} from '../core/townEconomy';
import {journalClock} from '../core/clock';

// Pay for observed work, never for merely being scheduled or restoring a save.
export function useTownEconomy(room:RefObject<RoomState>,enabled:boolean,timeZone:string,working:(id:EconomyActor)=>boolean){
 const live=useRef({enabled,timeZone,working});live.current={enabled,timeZone,working};
 const progress=useRef<WorkLedger>({day:'',elapsed:{}});
 useEffect(()=>{let previous=performance.now();const timer=window.setInterval(()=>{
  const now=performance.now(),dt=now-previous;previous=now;const s=live.current,clock=journalClock(new Date(),s.timeZone);
  const wallet=roomEconomy(room.current),result=observeTownWork(wallet,progress.current,clock.date,dt,s.enabled&&document.visibilityState==='visible'?economyActors.filter(s.working):[],new Date().toISOString());
  progress.current=result.progress;
  if(result.wallet!==wallet){room.current={...room.current,...economyPatch(room.current,result.wallet)};saveRoom(room.current);}
 },1000);return ()=>window.clearInterval(timer);},[room]);
}
