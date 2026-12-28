import {townArt} from '../core/townArt';
import {gardenPlotGeometry,gardenPlotStyle,gardenPlotOutline,gardenPlantSpots} from '../core/gardenPlantLayout';
import {useEffect,useRef,useState} from 'react';
import SceneViewport from './SceneViewport';
import MapTransferArrow from './MapTransferArrow';
import CharacterGesture from './CharacterGesture';
import TownActivitySprite from './TownActivitySprite';
import OutdoorPetBot from './OutdoorPetBot';
import type {OutdoorPetPosition} from './useOutdoorPetWalk';
import {useEntranceWalk} from './useEntranceWalk';
import {useSceneLine} from './SceneVoice';
import {TownWeatherEffects} from './TownWeather';
import WinterScenery from './WinterScenery';
import AutumnScenery from './AutumnScenery';
import FlowerScenery from './FlowerScenery';
import {SceneInteractionDialog} from './SceneInteraction';
import {availableGardenTasks,gardenApproach,gardenBeds,gardenCrops,gardenEntry,gardenReady,gardenStage,gardenTaskLabel,type CommunityGardenState,type GardenBed,type GardenBedId,type GardenJob,type GardenTask} from '../core/communityGarden';
import type {GatheringPresence} from '../core/workforce';
type Original='mana'|'luna'|'lyra';
export default function CommunityGarden({shown,state,day,job,original,diving,busy,working,onAction,onExit,onOriginalPresence,onOriginalExit,petBot}:{shown:boolean;state:CommunityGardenState;day:string;job?:GardenJob;original?:Original;diving:boolean;busy:boolean;working?:GardenTask;onAction:(task:GardenTask)=>void;onExit:()=>void;onOriginalPresence:(actor:Original,presence:GatheringPresence)=>void;onOriginalExit:(actor:Original)=>void;petBot?:OutdoorPetPosition}){
 const [selected,setSelected]=useState<GardenBedId>('west'),[open,setOpen]=useState(false);
 const bed=state.beds.find(b=>b.id===selected)!,tasks=availableGardenTasks(state,day,'aishi').filter(t=>t.bed===selected);
 const reserved=job?.phase!=='returning'&&job?.task.bed===selected;
 useEffect(()=>{if(!shown)setOpen(false);},[shown]);
 return <div className="companion-room-body manaverse-outside" hidden={!shown}>
  <SceneViewport className="garden-viewport" label="Community Garden. Drag to look around.">
   <div className="district-interior community-garden-scene" role="group" aria-label="Community Garden">
    <img className="manaverse-street-art" src={townArt("./companion-room/manaverse-community-garden.webp")} alt="Three raised planting beds surrounded by stone paths, with the park gate to the south" draggable={false}/>
    <WinterScenery area="community-garden"/><AutumnScenery area="community-garden"/>
    <FlowerScenery season="spring" area="community-garden"/><FlowerScenery season="summer" area="community-garden"/><TownWeatherEffects/>
    {state.beds.map(b=><button key={b.id} className="garden-bed-button" style={gardenPlotStyle(b.id)} aria-label={`${gardenBeds.find(p=>p.id===b.id)!.name}: ${b.crop?gardenCrops[b.crop].name:'empty'}, ${gardenStage(b)}. Open bed details`} aria-pressed={b.id===selected&&open} onClick={()=>{setSelected(b.id);setOpen(true);}}><GardenPlants bed={b}/><svg className="garden-bed-outline" viewBox={`0 0 ${gardenPlotGeometry[b.id].width} ${gardenPlotGeometry[b.id].height}`} aria-hidden="true"><polygon points={gardenPlotOutline(b.id)}/></svg></button>)}
    {original&&job&&<OriginalGardener actor={original} job={job} shown={shown} onPresence={onOriginalPresence} onExit={onOriginalExit}/>}
    {petBot&&<OutdoorPetBot point={petBot.point} facing={petBot.facing}/>}
    <MapTransferArrow from="community-garden" to="park" label="Return to the park" onClick={onExit}/>
   </div>
  </SceneViewport>
  {shown&&open&&<SceneInteractionDialog title={`${gardenBeds.find(p=>p.id===selected)!.name} · ${bed.crop?gardenCrops[bed.crop].name:'Unplanted'}`} onClose={()=>setOpen(false)}><section className="garden-controls" aria-label="Community Garden bed details">
   <p>{gardenStage(bed)}{bed.crop&&!gardenReady(bed)?` · ${bed.wateredOn===day?'Watered today':'Needs water'}`:''} · Garden harvests: {state.harvests}</p>
   {!diving&&<p>Dive in to plant, water, tend, or gather. Friends may help during their park breaks.</p>}
   {reserved&&<p>A friend is caring for this bed.</p>}
   {diving&&tasks.map(t=><button className="btn" key={`${t.action}-${t.crop??''}`} disabled={busy||!!working||reserved} onClick={()=>{onAction(t);setOpen(false);}}>{gardenTaskLabel(t)}</button>)}
   {(state.stock?.length??0)>=64&&<p>The basket shelf is full. Share a harvest before gathering more.</p>}
   {working&&<p role="status">Walking over and {gardenTaskLabel(working).toLowerCase()}…</p>}
  </section></SceneInteractionDialog>}
 </div>;
}
function OriginalGardener({actor,job,shown,onPresence,onExit}:{actor:Original;job:GardenJob;shown:boolean;onPresence:(actor:Original,p:GatheringPresence)=>void;onExit:(actor:Original)=>void}){
 const target=job.phase==='returning'?gardenEntry:gardenApproach(job.task.bed,job.task.action),walk=useEntranceWalk('community-garden',true,gardenEntry,target);
 const working=job.phase==='working'&&!walk.walking&&Math.hypot(walk.point.x-target.x,walk.point.y-target.y)<.4;
 const exited=useRef(false),latest=useRef({onPresence,onExit});latest.current={onPresence,onExit};
 useEffect(()=>{latest.current.onPresence(actor,{area:'community-garden',point:walk.point,walking:walk.walking});},[actor,walk.point,walk.walking]);
 useEffect(()=>{if(job.phase==='returning'&&!walk.walking&&Math.hypot(walk.point.x-gardenEntry.x,walk.point.y-gardenEntry.y)<.1&&!exited.current){exited.current=true;latest.current.onExit(actor);}},[actor,job.phase,walk.point,walk.walking]);
 const line=useSceneLine(shown&&working?`You are in the Community Garden, ${gardenTaskLabel(job.task).toLowerCase()}. This gardening task is underway, not yet completed. Give one short present-moment thought in your own voice. Do not invent other people's presence or a harvest. Task ${job.id}.`:undefined,actor);
 return <>
  <CharacterGesture character={actor} className="manaverse-street-actor garden-actor" style={{left:`${walk.point.x}%`,top:`${walk.point.y}%`,zIndex:Math.round(walk.point.y)}}>
   <span className={working?'garden-working':''}><TownActivitySprite id={actor} walking={walk.walking} facing={working?1:walk.facing} visible={shown} pose={working?(actor==='mana'&&job.task.action==='water'?'water':'think'):'idle'}/></span>
  </CharacterGesture>
  {line&&<p className="manaverse-player-greeting" role="status" data-speaker={actor} style={{left:`${walk.point.x}%`,top:`${walk.point.y-20}%`}}>{line}</p>}
 </>;
}
export function GardenPlants({bed}:{bed:GardenBed}){
 if(!bed.crop)return null;
 const ready=gardenReady(bed),scale=(bed.growth<.5?.25:bed.growth<1.5?.5:ready?1:.75)*1.3,color=gardenCrops[bed.crop].color;
 const geometry=gardenPlotGeometry[bed.id];
 return <svg className="garden-plants" viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true">{gardenPlantSpots(bed.id).map(p=><g key={`${p.row}-${p.col}`} transform={`translate(${p.x},${p.y}) scale(${scale*p.perspective})`}>
  <ellipse cy="0" rx="12" ry="4" fill="#251d1733"/><path d="M0 0V-24" stroke="#487d35" strokeWidth="2.8"/>
  <path d="M0-7Q-20-27-10-27Q4-23 0-7M0-12Q21-31 14-32Q1-29 0-12" fill="#5f9844" stroke="#376b32"/>
  {ready&&(bed.crop==='lavender'?<path d="M0-25v-12m-3 4h6m-7 4h8m-7 4h6" stroke={color} strokeWidth="4" strokeLinecap="round"/>:bed.crop==='strawberry'?<path d="M-6-11Q0-17 6-11Q6-5 0-1Q-6-5-6-11" fill={color} stroke="#a23a52"/>:<path d="M-5-8L0 0L5-8Z" fill={color} stroke="#bc7137"/>)}
 </g>)}</svg>;
}
