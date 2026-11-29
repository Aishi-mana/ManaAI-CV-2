import {useEffect,useRef,useState} from 'react';
import SceneViewport from './SceneViewport';
import MapTransferArrow from './MapTransferArrow';
import ManaSprite from './ManaSprite';
import ResidentSprite from './ResidentSprite';
import CharacterGesture from './CharacterGesture';
import OutdoorPetBot from './OutdoorPetBot';
import type {OutdoorPetPosition} from './useOutdoorPetWalk';
import {useEntranceWalk} from './useEntranceWalk';
import {useSceneLine} from './SceneVoice';
import {TownWeatherEffects} from './TownWeather';
import WinterScenery from './WinterScenery';
import AutumnScenery from './AutumnScenery';
import FlowerScenery from './FlowerScenery';
import {availableGardenTasks,gardenApproach,gardenBeds,gardenCrops,gardenEntry,gardenReady,gardenStage,gardenTaskLabel,type CommunityGardenState,type GardenBed,type GardenBedId,type GardenJob,type GardenTask} from '../core/communityGarden';
import type {GatheringPresence} from '../core/workforce';
type Original='mana'|'luna'|'lyra';
export default function CommunityGarden({shown,state,day,job,original,diving,busy,working,onAction,onExit,onOriginalPresence,onOriginalExit,petBot}:{shown:boolean;state:CommunityGardenState;day:string;job?:GardenJob;original?:Original;diving:boolean;busy:boolean;working?:GardenTask;onAction:(task:GardenTask)=>void;onExit:()=>void;onOriginalPresence:(actor:Original,presence:GatheringPresence)=>void;onOriginalExit:(actor:Original)=>void;petBot?:OutdoorPetPosition}){
 const [selected,setSelected]=useState<GardenBedId>('west');
 const bed=state.beds.find(b=>b.id===selected)!,tasks=availableGardenTasks(state,day,'aishi').filter(t=>t.bed===selected);
 const reserved=job?.phase!=='returning'&&job?.task.bed===selected;
 return <div className="companion-room-body manaverse-outside" hidden={!shown}>
  <section className="garden-controls" aria-label="Community Garden beds">
   <strong>{gardenBeds.find(b=>b.id===selected)!.name} · {bed.crop?gardenCrops[bed.crop].name:'Unplanted'}</strong>
   <p>{gardenStage(bed)}{bed.crop&&!gardenReady(bed)?` · ${bed.wateredOn===day?'Watered today':'Needs water'}`:''} · Garden harvests: {state.harvests}</p>
   {!diving&&<p>Dive in to plant, water, tend, or gather. Friends may help during their park breaks.</p>}
   {reserved&&<p>A friend is caring for this bed.</p>}
   {diving&&tasks.map(t=><button className="btn" key={`${t.action}-${t.crop??''}`} disabled={busy||!!working||reserved} onClick={()=>onAction(t)}>{gardenTaskLabel(t)}</button>)}
   {working&&<p role="status">Walking over and {gardenTaskLabel(working).toLowerCase()}…</p>}
  </section>
  <SceneViewport className="garden-viewport" label="Community Garden. Drag to look around.">
   <div className="district-interior community-garden-scene" role="group" aria-label="Community Garden">
    <img className="manaverse-street-art" src="./companion-room/manaverse-community-garden.webp" alt="Three raised planting beds surrounded by stone paths, with the park gate to the south" draggable={false}/>
    <WinterScenery area="community-garden"/><AutumnScenery area="community-garden"/>
    <FlowerScenery season="spring" area="community-garden"/><FlowerScenery season="summer" area="community-garden"/><TownWeatherEffects/>
    {state.beds.map(b=><button key={b.id} className="garden-bed-button" style={{left:`${gardenBeds.find(p=>p.id===b.id)!.x}%`}} aria-label={`${gardenBeds.find(p=>p.id===b.id)!.name}: ${b.crop?gardenCrops[b.crop].name:'empty'}, ${gardenStage(b)}`} aria-pressed={b.id===selected} onClick={()=>setSelected(b.id)}><GardenPlants bed={b}/></button>)}
    {original&&job&&<OriginalGardener actor={original} job={job} shown={shown} onPresence={onOriginalPresence} onExit={onOriginalExit}/>}
    {petBot&&<OutdoorPetBot point={petBot.point} facing={petBot.facing}/>}
    <MapTransferArrow from="community-garden" to="park" label="Return to the park" onClick={onExit}/>
   </div>
  </SceneViewport>
 </div>;
}
function OriginalGardener({actor,job,shown,onPresence,onExit}:{actor:Original;job:GardenJob;shown:boolean;onPresence:(actor:Original,p:GatheringPresence)=>void;onExit:(actor:Original)=>void}){
 const target=job.phase==='returning'?gardenEntry:gardenApproach(job.task.bed),walk=useEntranceWalk('community-garden',true,gardenEntry,target);
 const exited=useRef(false),latest=useRef({onPresence,onExit});latest.current={onPresence,onExit};
 useEffect(()=>{latest.current.onPresence(actor,{area:'community-garden',point:walk.point,walking:walk.walking});},[actor,walk.point,walk.walking]);
 useEffect(()=>{if(job.phase==='returning'&&!walk.walking&&Math.hypot(walk.point.x-gardenEntry.x,walk.point.y-gardenEntry.y)<.1&&!exited.current){exited.current=true;latest.current.onExit(actor);}},[actor,job.phase,walk.point,walk.walking]);
 const line=useSceneLine(shown&&job.phase==='working'&&!walk.walking?`You are in the Community Garden, ${gardenTaskLabel(job.task).toLowerCase()}. This gardening task is underway, not yet completed. Give one short present-moment thought in your own voice. Do not invent other people's presence or a harvest. Task ${job.id}.`:undefined,actor);
 return <>
  <CharacterGesture character={actor} className="manaverse-street-actor garden-actor" style={{left:`${walk.point.x}%`,top:`${walk.point.y}%`,zIndex:Math.round(walk.point.y)}}>
   <span className={job.phase==='working'?'garden-working':''}>{actor==='mana'?<ManaSprite walking={walk.walking} facing={walk.facing} visible={shown} pose={job.phase==='working'?(job.task.action==='water'?'water':'think'):'idle'}/>:<ResidentSprite resident={actor} walking={walk.walking} facing={walk.facing} visible={shown}/>}</span>
  </CharacterGesture>
  {line&&<p className="manaverse-player-greeting" role="status" style={{left:`${walk.point.x}%`,top:`${walk.point.y-20}%`}}>{line}</p>}
 </>;
}
function GardenPlants({bed}:{bed:GardenBed}){
 if(!bed.crop)return null;
 const ready=gardenReady(bed),scale=bed.growth<.5?.25:bed.growth<1.5?.5:ready?1:.75,color=gardenCrops[bed.crop].color;
 return <svg className="garden-plants" viewBox="0 0 100 70" aria-hidden="true">{[0,1,2].flatMap(row=>[0,1,2].map(col=><g key={`${row}-${col}`} transform={`translate(${18+col*30},${20+row*19}) scale(${scale})`}>
  <ellipse cy="7" rx="12" ry="4" fill="#251d1733"/><path d="M0 7V-17" stroke="#487d35" strokeWidth="2.8"/>
  <path d="M0 0Q-20-20-10-20Q4-16 0 0M0-5Q21-24 14-25Q1-22 0-5" fill="#5f9844" stroke="#376b32"/>
  {ready&&(bed.crop==='lavender'?<path d="M0-18v-12m-3 4h6m-7 4h8m-7 4h6" stroke={color} strokeWidth="4" strokeLinecap="round"/>:bed.crop==='strawberry'?<path d="M-6-4Q0-10 6-4Q6 2 0 6Q-6 2-6-4" fill={color} stroke="#a23a52"/>:<path d="M-5 3L0 15L5 3Z" fill={color} stroke="#bc7137"/>)}
 </g>))}</svg>;
}
