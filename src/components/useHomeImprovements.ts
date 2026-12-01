import {commitmentWindowAvailable} from '../core/residentCommitments';
import {observedSceneDelta} from '../core/observedSceneTime';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState,type RoomObject} from '../core/companionRoom';
import {atImprovementHome,homeImprovementCatalog,homePurchaseKey,improvementChoiceDue,improvementChoicePrompt,improvementJourneyPlan,improvementWindow,readImprovementChoice,startImprovementJourney,validateHomeImprovements,type HomeImprovementGoal,type ImprovementJourney} from '../core/homeImprovements';
import {economyPatch,homeImprovementSavings,purchaseHomeImprovement,roomEconomy,townEconomyContext} from '../core/townEconomy';
import {townCharacterIds,type TownCharacter} from '../core/townCharacters';
import {stepStaff,type GatheringPresence} from '../core/workforce';
import {journalClock} from '../core/clock';
import type {CustomTownEvent} from '../core/townEvents';
import type {OfficeLayout} from '../core/manaverseStreet';
import {useSceneTask} from './useSceneTask';
import {returnActivitySpot} from '../core/returnActivitySpot';

type Runtime={enabled:boolean;ready:boolean;busy:boolean;sheltering:boolean;events:readonly CustomTownEvent[];layout?:OfficeLayout;objects:readonly RoomObject[];presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done?:(goal:HomeImprovementGoal)=>void};
export function useHomeImprovements(room:RefObject<RoomState>,timeZone:string,lease:RefObject<AbortController|undefined>,runtime:()=>Runtime){
 const live=useRef({runtime,timeZone});live.current={runtime,timeZone};const travel=useRef<ImprovementJourney|undefined>(undefined);
 const [journey,setJourney]=useState<ImprovementJourney>(),[,refresh]=useState(0);
 const moving=(j:ImprovementJourney|undefined)=>{travel.current=j;setJourney(j);};
 const save=(goal:HomeImprovementGoal)=>{room.current={...room.current,homeImprovements:{...validateHomeImprovements(room.current.homeImprovements),goals:[...(room.current.homeImprovements?.goals??[]).filter(g=>g.id!==goal.id),goal]}};saveRoom(room.current);refresh(n=>n+1);};
 useSceneTask(true,true,180_000,lease,async signal=>{
  const s=live.current.runtime(),clock=journalClock(new Date(),live.current.timeZone);if(!s.enabled||!s.ready||s.busy||travel.current||clock.time<'09:00'||clock.time>='19:00'||document.visibilityState!=='visible')return;
  const state=validateHomeImprovements(room.current.homeImprovements),owner=townCharacterIds.filter(id=>s.free(id)&&atImprovementHome(id,s.presence()[id])&&improvementChoiceDue(state,id)).sort((a,b)=>(state.checked[a]??'').localeCompare(state.checked[b]??''))[0];if(!owner)return;
  room.current={...room.current,homeImprovements:{...state,checked:{...state.checked,[owner]:new Date().toISOString()}}};saveRoom(room.current);
  const raw=await s.decide(owner,improvementChoicePrompt(owner,state,townEconomyContext(room.current,owner)),signal),current=live.current.runtime();
  if(signal.aborted||!current.enabled||current.busy||document.visibilityState!=='visible'||!current.free(owner)||!atImprovementHome(owner,current.presence()[owner]))return;
  const goal=readImprovementChoice(raw,validateHomeImprovements(room.current.homeImprovements),owner);if(goal)save(goal);
 });
 const schedule=useRef({key:'',okay:false});
 useEffect(()=>{let previous=performance.now();const timer=window.setInterval(()=>{
  const stamp=performance.now(),delta=observedSceneDelta(stamp-previous,250),dt=delta??0;previous=stamp;
  const s=live.current.runtime(),now=Date.now();let j=travel.current;
  if(!s.enabled||document.visibilityState!=='visible'){if(j&&!j.ending)moving({...j,phase:'settling',elapsed:0,ending:true});return;}
  if(j&&delta===undefined&&!j.ending)j={...j,phase:'settling',elapsed:0,ending:true};
  const windowOkay=(owner:TownCharacter)=>{if(!commitmentWindowAvailable(room.current,[owner],now,j?.deadline??now+20*60000))return false;const key=JSON.stringify([owner,Math.floor(now/60000),live.current.timeZone,s.events]);if(schedule.current.key!==key)schedule.current={key,okay:improvementWindow(owner,new Date(),live.current.timeZone,s.events)};return schedule.current.okay;};
  if(!j){
   if(s.busy||s.sheltering||delta===undefined)return;
   const state=validateHomeImprovements(room.current.homeImprovements),wallet=roomEconomy(room.current);
   const goal=state.goals.find(g=>!g.cancelledAt&&!g.installedAt&&s.free(g.owner)&&atImprovementHome(g.owner,s.presence()[g.owner])&&(g.purchasedAt&&wallet.processed.includes(homePurchaseKey(g))||homeImprovementSavings(wallet,room.current.personalGoals??[],state.goals,g.owner)?.saved===homeImprovementCatalog[g.item].price)&&windowOkay(g.owner));
   if(goal){const owned=wallet.processed.includes(homePurchaseKey(goal)),next=startImprovementJourney(owned?goal:{...goal,purchasedAt:undefined},s.presence()[goal.owner]!);if(next)moving(next);}return;
  }
  const goal=room.current.homeImprovements?.goals.find(g=>g.id===j!.id);if(!goal){moving(undefined);return;}
  const allowed=!s.busy&&!s.sheltering&&windowOkay(goal.owner)&&now<j.deadline-5*60000;
  if(!allowed&&!j.ending)j={...j,phase:'settling',elapsed:0,ending:true};
  if(s.sheltering&&j.actor.area==='workshop'&&now<j.deadline-5*60000){moving({...j,actor:{...j.actor,status:'Sheltering at the workshop before walking home.'}});return;}
  if(j.phase==='returning'||j.phase==='settling')j={...j,origin:{...j.origin,point:returnActivitySpot(j.actor,j.origin,s.layout,j.actor.area==='bedroom'?s.objects:undefined)}};
  const actor=stepStaff(j.actor,improvementJourneyPlan(j),dt,s.layout,j.actor.area==='bedroom'?s.objects:undefined).actor;j={...j,actor};
  const target=improvementJourneyPlan(j),arrived=actor.area===target.area&&!actor.walking&&!actor.blocked&&Math.hypot(actor.point.x-target.point.x,actor.point.y-target.point.y)<.4;
  if(!arrived){j.elapsed=0;moving(j);return;}
  j.elapsed+=dt;
  if(j.phase==='outbound')j={...j,phase:'buying',elapsed:0};
  else if(j.phase==='buying'&&j.elapsed>=5000){
   const paid=purchaseHomeImprovement(room.current,goal);
   if(paid){room.current={...room.current,...economyPatch(room.current,paid.economy)};save(paid.goal);j={...j,phase:'returning',elapsed:0};}
   else j={...j,phase:'settling',elapsed:0,ending:true};
  }else if(j.phase==='returning')j={...j,phase:'placing',elapsed:0};
  else if(j.phase==='placing'&&j.elapsed>=15_000&&goal.purchasedAt&&roomEconomy(room.current).processed.includes(homePurchaseKey(goal))){const completed={...goal,installedAt:new Date().toISOString()};save(completed);moving(undefined);s.done?.(completed);return;}
  else if(j.phase==='settling'){moving(undefined);return;}
  moving(j);
 },150);return ()=>window.clearInterval(timer);},[room]);
 return {journey,managed:(id:TownCharacter)=>journey?.actor.id===id};
}
