import {harvestSupperMenu} from '../core/harvestSupper';
import type {SharedTownEvent} from '../core/sharedTownEvents';
import {festivalPoint,eventAttendees,sharedEventDefinitions} from '../core/sharedTownEvents';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import {useSceneLine} from './SceneVoice';
export type LanternSceneProps={event:SharedTownEvent;area:'square'|'cafe';presence:Partial<Record<TownCharacter|'aishi',GatheringPresence>>};
/** Decorative SVG stays separate from walking floors, transfer arrows and depth layers. */
export default function LanternFestivalScene({event,area,presence}:LanternSceneProps){
 const attendees=eventAttendees(event,presence),speaker=attendees.length>=3&&attendees.includes('edda')?'edda':undefined,point=speaker?festivalPoint(speaker,area):undefined;
 const harvest=event.definition==='autumn-harvest';
 const context=speaker?`${sharedEventDefinitions[event.definition].title} ${event.id} in ${area==='cafe'?'the Coffee Shop, sheltered from outdoor weather':'Town Square'}. Speak directly to these actually present friends: ${attendees.filter(id=>id!==speaker).join(', ')}. ${harvest?`Preparations are recorded complete: plan, table, place cards, and cooking. Actual supper menu: ${event.supper?harvestSupperMenu(event.supper):'no verified menu'}. Do not invent ingredients, tastes, harvesters or dishes.`:'All four preparations are recorded complete: plan, lantern frames, painted shades, warming refreshments.'} Give one brief natural line enjoying this shared evening in your own voice. No assistant framing, narration, unrecorded gifts or absent attendees. ${attendees.includes('aishi')?'Aishi is here.':'Aishi is not a participant in this conversation.'}`:undefined;
 const line=useSceneLine(context,speaker??'edda');
 return <>
  {harvest?<svg className="lantern-festival-dressing harvest-supper-dressing" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
   <path d="M100 70Q500 150 900 70" fill="none" stroke="#875c39" strokeWidth="3"/>
   {[180,300,420,540,660,780].map((x,i)=><path key={x} d={`M${x} 95l-20 30 22 12 16-30z`} fill={i%2?'#d8a245':'#b75b3d'}/>)}
   <g transform="translate(350 390)"><path d="M15 25v95m270-95v95" stroke="#69482e" strokeWidth="15"/><rect width="300" height="45" rx="12" fill="#ad7847" stroke="#755131" strokeWidth="4"/><path d="M25 0h250v45H25z" fill="#d7b172"/>{[65,150,235].map(x=><g key={x}><ellipse cx={x} cy="18" rx="28" ry="12" fill="#f4e8ca"/><ellipse cx={x} cy="16" rx="22" ry="8" fill="#de9a45"/></g>)}</g>
  </svg>:<svg className="lantern-festival-dressing" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
   <defs><radialGradient id={`lantern-glow-${area}`}><stop stopColor="#ffe7a0" stopOpacity=".7"/><stop offset="1" stopColor="#ffc168" stopOpacity="0"/></radialGradient></defs>
   <path d="M40 45 Q500 160 960 45" fill="none" stroke="#674632" strokeWidth="3"/>
   {[120,275,430,585,740,895].map((x,i)=><g key={x} className="festival-lantern" style={{animationDelay:`${i*-.7}s`,transformOrigin:`${x}px 75px`}}>
    <circle cx={x} cy={85+(i===0||i===5?0:25)} r="55" fill={`url(#lantern-glow-${area})`}/>
    <path d={`M${x} ${i===0||i===5?62:88}v18`} stroke="#795232" strokeWidth="2"/>
    <ellipse cx={x} cy={100+(i===0||i===5?0:25)} rx="17" ry="26" fill={i%2?'#f5c567':'#d97555'} stroke="#8b5139" strokeWidth="2"/>
    <ellipse cx={x} cy={100+(i===0||i===5?0:25)} rx="8" ry="25" fill="#ffde88" opacity=".65"/>
    <path d={`M${x-10} ${76+(i===0||i===5?0:25)}h20m-20 48h20m-10 0v12`} stroke="#74513c" strokeWidth="3"/>
   </g>)}
  </svg>}
  {line&&point&&<p className="manaverse-street-speech" role="status" style={{left:`${Math.max(20,Math.min(80,point.x))}%`,top:`${point.y-20}%`}}>{line}</p>}
 </>;
}
