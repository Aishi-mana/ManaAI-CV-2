import {supportSpaceActive} from '../core/supportFollowthrough';
import {validateGentleCheckins} from '../core/gentleCheckins';
import {characterWindowAvailable} from '../core/characterGatherings';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {townCharacterIds,townCharacterName,type TownCharacter} from '../core/townCharacters';
import {validateResidentTownProjects,townProjectDefinitions,townProjectStage,canTownProjectWork,proposeTownProject,townProjectFundingNeed,donateTownProject,buyTownProjectMaterials,finishTownProjectSession,townProjectDecisionPrompt,readTownProjectDecision,childResident,type ResidentTownProjects} from '../core/residentTownProjects';
import {roomEconomy,spendableCoins} from '../core/townEconomy';
import {journalClock} from '../core/clock';
import {readQuietChoice} from '../core/quietCompany';
import {stepStaff,type TownWalkActor,type GatheringPresence} from '../core/workforce';
import {manaverseWalkRoute} from '../core/manaverseNavigation';
import {setParkPavilionSite} from '../core/manaversePark';
import type {ManaverseArea} from './ManaverseMap';
import type {OfficeLayout} from '../core/manaverseStreet';
import type {CustomTownEvent} from '../core/townEvents';
import {useSceneTask} from './useSceneTask';
export type TownProjectJourney={id:string;kind:'work'|'read'|'quiet';stage:number;actors:Partial<Record<TownCharacter,TownWalkActor>>;origins:Partial<Record<TownCharacter,GatheringPresence>>;phase:'walking'|'working'|'returning';elapsed:number;startedAt?:string;deadline:number;day:string;modes:Partial<Record<TownCharacter,string|undefined>>;completed:boolean};
type Runtime={enabled:boolean;ready:boolean;busy:boolean;speechBusy:boolean;sheltering:boolean;area:ManaverseArea;layout?:OfficeLayout;events:readonly CustomTownEvent[];presence:()=>Partial<Record<TownCharacter|'aishi',GatheringPresence>>;free:(id:TownCharacter)=>boolean;mode:(id:TownCharacter)=>string|undefined;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>;done:(id:string,title:string,fact:string,people:TownCharacter[])=>void};
export function useResidentTownProjects(room:RefObject<RoomState>,zone:string,lease:RefObject<AbortController|undefined>,runtime:()=>Runtime){
 const latest=useRef({zone,runtime});latest.current={zone,runtime};const active=useRef<TownProjectJourney|undefined>(undefined),epoch=useRef(0),[session,setSession]=useState<TownProjectJourney>(),[,refresh]=useState(0);
 const state=()=>validateResidentTownProjects(room.current.residentTownProjects,roomEconomy(room.current).processed);
 function save(next:ResidentTownProjects){room.current={...room.current,residentTownProjects:next};saveRoom(room.current);refresh(v=>v+1);}
 function move(next:TownProjectJourney|undefined){active.current=next;setSession(next);}
 function returning(j:TownProjectJourney):TownProjectJourney{return {...j,phase:'returning',elapsed:0,actors:Object.fromEntries(Object.entries(j.actors).map(([id,a])=>[id,a?{...a,route:undefined,from:undefined,transfer:undefined,elapsed:0,walking:false}:a]))};}
 function available(){const s=latest.current.runtime(),clock=journalClock(new Date(),latest.current.zone);return s.enabled&&!s.busy&&!s.speechBusy&&!active.current&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&clock.time>='09:00'&&clock.time<'18:00';}
 function guardedChild(id:TownCharacter){if(!childResident(id))return true;const people=latest.current.runtime().presence(),point=townProjectDefinitions['reading-pavilion'].point;return townCharacterIds.some(adult=>!childResident(adult)&&latest.current.runtime().free(adult)&&windowOkay(adult)&&(id!=='mira'||adult==='luna')&&people[adult]?.area==='park'&&!people[adult]?.walking&&Math.hypot(people[adult]!.point.x-point.x,people[adult]!.point.y-point.y)<20);}
 const windows=useRef(new Map<string,boolean>());
 function windowOkay(id:TownCharacter){const s=latest.current.runtime(),key=JSON.stringify([id,Math.floor(Date.now()/15000),latest.current.zone,s.events]);if(!windows.current.has(key)){if(windows.current.size>40)windows.current.clear();windows.current.set(key,characterWindowAvailable(id==='mira'?['mira','luna']:[id],new Date().toISOString(),new Date(Date.now()+120000).toISOString(),latest.current.zone,s.events));}return windows.current.get(key)!;}
 function reachable(id:TownCharacter){const s=latest.current.runtime(),p=s.presence()[id];return s.area==='park'&&!s.sheltering&&p&&!p.walking&&!p.blocked&&s.free(id)&&windowOkay(id)&&(!childResident(id)||p.area==='park'&&guardedChild(id))&&(p.area!=='park'||manaverseWalkRoute('park',p.point,townProjectDefinitions['reading-pavilion'].point).length>0);}
 function start(kind:TownProjectJourney['kind'],ids:TownCharacter[],stage=-1){const s=latest.current.runtime(),people=s.presence(),actors:TownProjectJourney['actors']={},origins:TownProjectJourney['origins']={},modes:TownProjectJourney['modes']={};for(const id of ids){const p=people[id];if(!p)return;origins[id]={...p,point:{...p.point}};modes[id]=s.mode(id);actors[id]={id,area:p.area,point:{...p.point},walking:false,facing:1,pose:'idle',status:'Walking to the reading pavilion site.',elapsed:0,hold:0,session:0};}move({id:`pavilion-${kind}-${ids.join('-')}-${Date.now()}`,kind,stage,actors,origins,modes,phase:'walking',elapsed:0,day:journalClock(new Date(),latest.current.zone).date,deadline:Date.now()+180000,completed:false});}
 useEffect(()=>{setParkPavilionSite(!!state().project);return ()=>setParkPavilionSite(false);},[room,room.current.residentTownProjects?.project?.proposedAt]);
 useSceneTask(true,true,90_000,lease,async signal=>{
  if(!available())return;const s=latest.current.runtime(),before=epoch.current,old=state(),p=old.project,day=journalClock(new Date(),latest.current.zone).date;
  const eligible=townCharacterIds.filter(id=>s.free(id)&&(p||!childResident(id))&&Date.now()-Date.parse(old.checked[id]??'1970-01-01')>=30*60000).sort((a,b)=>(old.checked[a]??'').localeCompare(old.checked[b]??''));const id=eligible[0];if(!id||!s.ready)return;
  const funded=!p||townProjectStage(p)<0||roomEconomy(room.current).processed.includes(`town-project:reading-pavilion:materials:${townProjectStage(p)}`)||roomEconomy(room.current).balances['town-projects']>=townProjectDefinitions[p.definition].stages[townProjectStage(p)].cost;
  const member=p?.members.find(m=>m.actor===id&&!m.leftAt),work=funded&&p&&canTownProjectWork(p,id,latest.current.zone)&&reachable(id),donationKey=`pavilion-donation:${id}:${day}`;
  const partner=p?.completedAt?townCharacterIds.find(other=>other!==id&&!supportSpaceActive(validateGentleCheckins(room.current.gentleCheckins),id,other)&&reachable(other)&&s.presence()[other]?.area==='park'&&s.presence()[id]?.area==='park'):undefined;
  const actions=!p?['propose','wait']:p.completedAt?[...(reachable(id)?['read']:[]),...(partner&&reachable(id)?['quiet']:[]),'wait']:[...(!member?['join']:['join','leave']),...(member?.roles.includes('fund')&&townProjectFundingNeed(room.current)>0&&!roomEconomy(room.current).processed.includes(donationKey)&&spendableCoins(roomEconomy(room.current),room.current.personalGoals??[],id,room.current.homeImprovements?.goals)>=4?['donate']:[]),...(work?['work']:[]),'wait'];
  save({...old,checked:{...old.checked,[id]:new Date().toISOString()}});
  const signature=JSON.stringify(p);try{const prompt=p?.completedAt?`You are ${townCharacterName(id)}. The town's little reading pavilion is genuinely finished. Choose read for a quiet reading pause, quiet to ask the supplied friend for company, or wait. Only supplied actions are reachable now. No book completion, project work, wages, gifts, plans or assumed agreement. Return ONLY JSON {"action":"supplied action","reason":"your own short comment, max 180 characters"}. Actions: ${JSON.stringify(actions)}. Possible companion: ${partner?townCharacterName(partner):'none'}.`:townProjectDecisionPrompt(id,p,actions,roomEconomy(room.current).balances['town-projects']);
   const decision=readTownProjectDecision(await s.decide(id,prompt,signal),id,actions);if(!decision||signal.aborted||before!==epoch.current||!available()||!latest.current.runtime().free(id)||signature!==JSON.stringify(state().project))return;const current=state(),project=current.project;
   if(decision.action==='propose'&&!project){const proposed=proposeTownProject(id,decision.reason);if(proposed){save({...current,project:proposed});latest.current.runtime().done(`pavilion-proposal-${proposed.proposedAt}`,'A resident’s town idea',`${townCharacterName(id)} proposed a little reading pavilion in the park: ${decision.reason}`,[id]);}return;}
   if(!project)return;
   if(decision.action==='join'){const prior=project.members.find(m=>m.actor===id);save({...current,project:{...project,members:[...project.members.filter(m=>m.actor!==id),{actor:id,roles:decision.roles,at:prior?.at??new Date().toISOString(),reason:decision.reason}]}});return;}
   if(decision.action==='leave'){save({...current,project:{...project,members:project.members.map(m=>m.actor===id?{...m,leftAt:new Date().toISOString()}:m)}});return;}
   if(decision.action==='donate'){const patch=donateTownProject(room.current,id,donationKey);if(patch){room.current={...room.current,...patch};save(current);}return;}
   if(decision.action==='work'&&canTownProjectWork(project,id,latest.current.zone)&&reachable(id))start('work',[id],townProjectStage(project));
   if(decision.action==='read'&&project.completedAt&&reachable(id))start('read',[id]);
   if(decision.action==='quiet'&&project.completedAt&&partner&&reachable(id)&&reachable(partner)){
    const reply=readQuietChoice(await latest.current.runtime().decide(partner,`You are ${townCharacterName(partner)}. ${townCharacterName(id)} is considering quiet company at the finished park reading pavilion now. You choose welcome or space for your OWN immediate preference. No spoken promise, plan, purchase, project work or obligation. Return ONLY JSON {"choice":"welcome or space"}.`,signal),true);
    if(reply==='welcome'&&!signal.aborted&&before===epoch.current&&available()&&signature===JSON.stringify(state().project)&&reachable(id)&&reachable(partner)&&!supportSpaceActive(validateGentleCheckins(room.current.gentleCheckins),id,partner))start('quiet',[id,partner]);
   }
  }catch{/* Failed or stale decisions do not recruit, charge or build. */}
 });
 useEffect(()=>{let previous=performance.now();const hidden=()=>{epoch.current++;if(active.current)move(returning(active.current));};document.addEventListener('visibilitychange',hidden);const timer=window.setInterval(()=>{
  const now=performance.now(),dt=now-previous;previous=now;let j=active.current;if(!j)return;const s=latest.current.runtime(),current=state(),p=current.project,ids=Object.keys(j.actors) as TownCharacter[];
  const valid=!!p&&s.enabled&&!s.busy&&!s.sheltering&&document.visibilityState==='visible'&&!document.querySelector('.scene-chat-portal,.room-phone-overlay')&&s.area==='park'&&Date.now()<j.deadline&&dt>0&&dt<=2500&&ids.every(id=>s.mode(id)===j!.modes[id]&&guardedChild(id)&&windowOkay(id))&&j.day===journalClock(new Date(),latest.current.zone).date&&(j.kind!=='work'||j.completed||canTownProjectWork(p,ids[0],latest.current.zone)&&townProjectStage(p)===j.stage);
  if(j.phase!=='returning'&&!valid)j=returning(j);if(!s.enabled||document.visibilityState!=='visible'){move(j);return;}
  let arrived=true;const actors={...j.actors};for(const [i,id] of ids.entries()){
   const origin=j.origins[id]!,point=j.phase==='returning'?origin.point:j.kind==='quiet'?townProjectDefinitions['reading-pavilion'].seats[i]:townProjectDefinitions['reading-pavilion'].point,area=j.phase==='returning'?origin.area:'park';
   const status=j.phase==='returning'?'Returning to the usual routine.':j.phase==='working'?j.kind==='work'?townProjectDefinitions['reading-pavilion'].stages[j.stage].title:j.kind==='read'?'Reading at the pavilion.':'Quiet company at the pavilion.':'Walking to the reading pavilion.';
   const a=stepStaff(actors[id]!,{area,point,pose:j.phase==='working'?(j.kind==='read'&&id!=='luna'?'read':j.kind==='work'?'think':'idle'):'idle',status,busy:false},Math.max(0,Math.min(250,Number.isFinite(dt)?dt:0)),s.layout).actor;actors[id]=a;if(a.area!==area||a.walking||a.blocked||Math.hypot(a.point.x-point.x,a.point.y-point.y)>.1)arrived=false;
  }
  j={...j,actors};if(!arrived){move({...j,elapsed:0});return;}if(j.phase==='returning'){move(undefined);return;}
  if(j.phase==='walking'){
   if(j.kind==='work'){const patch=buyTownProjectMaterials(room.current,j.stage);if(!patch){move(returning(j));return;}room.current={...room.current,...patch};save(current);}
   move({...j,phase:'working',elapsed:0,startedAt:new Date().toISOString()});return;
  }
  j={...j,elapsed:j.elapsed+Math.max(0,Math.min(250,dt))};if(j.elapsed<45000){move(j);return;}
  if(j.kind==='work'&&p){const completed=finishTownProjectSession(p,{id:j.id,actor:ids[0],stage:j.stage,day:j.day,startedAt:j.startedAt!,completedAt:new Date().toISOString()},latest.current.zone);if(completed){save({...state(),project:completed});s.done(j.id,completed.completedAt?'The reading pavilion is ready':'A pavilion work session',completed.completedAt?'Residents finished the funded design, construction and book-card sessions. The little reading pavilion is now open in the park.':`${townCharacterName(ids[0])} completed a real session: ${townProjectDefinitions['reading-pavilion'].stages[j.stage].title}.`,ids);}}
  else if(p?.completedAt){save({...current,uses:[...current.uses,{id:j.id,actors:ids,kind:j.kind as 'read'|'quiet',at:new Date().toISOString()}].slice(-120)});s.done(j.id,j.kind==='read'?'Reading at the pavilion':'Quiet pavilion company',`${ids.map(townCharacterName).join(' and ')} spent a quiet ${j.kind==='read'?'reading pause':'pause together'} at the finished reading pavilion. No book or project was completed.`,ids);}
  move({...j,phase:'returning',elapsed:0,completed:true});
 },150);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[room]);
 return {session,state:state(),managed:(id:TownCharacter)=>!!session?.actors[id]};
}
