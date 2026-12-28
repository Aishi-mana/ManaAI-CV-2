import {useEffect,useRef,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {economyActors,economyPatch,observeTownWork,roomEconomy,type EconomyActor,type WorkLedger} from '../core/townEconomy';
import {journalClock} from '../core/clock';

// Pay for work observed on-screen; saved-clock continuity handles offline shifts.
export function useTownEconomy(room:RefObject<RoomState>,enabled:boolean,timeZone:string,working:(id:EconomyActor)=>boolean){
 const live=useRef({enabled,timeZone,working});live.current={enabled,timeZone,working};
 useEffect(()=>{let previous=performance.now(),lastSaved=previous;const timer=window.setInterval(()=>{
  const now=performance.now(),dt=now-previous;previous=now;const s=live.current;
  if(document.visibilityState!=='visible')return;
  const clock=journalClock(new Date(),s.timeZone),wallet=roomEconomy(room.current),progress:WorkLedger=room.current.townWorkLedger??{day:'',elapsed:{}};
  const result=observeTownWork(wallet,progress,clock.date,dt,s.enabled?economyActors.filter(s.working):[],new Date().toISOString());
  const changed=JSON.stringify(result.progress)!==JSON.stringify(progress);
  if(result.wallet!==wallet||changed){room.current={...room.current,...(result.wallet!==wallet?economyPatch(room.current,result.wallet):{}),townWorkLedger:result.progress};}
  if(result.wallet!==wallet||now-lastSaved>=30_000){saveRoom(room.current);lastSaved=now;}
 },1000);return ()=>window.clearInterval(timer);},[room]);
}
