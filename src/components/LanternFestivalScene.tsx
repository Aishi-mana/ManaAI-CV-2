import type {SharedTownEvent} from '../core/sharedTownEvents';
import {festivalPoint,eventAttendees} from '../core/sharedTownEvents';
import type {TownCharacter} from '../core/townCharacters';
import type {GatheringPresence} from '../core/workforce';
import {useSceneLine} from './SceneVoice';
export type LanternSceneProps={event:SharedTownEvent;area:'square'|'cafe';presence:Partial<Record<TownCharacter|'aishi',GatheringPresence>>};
/** Decorative SVG stays separate from walking floors, transfer arrows and depth layers. */
export default function LanternFestivalScene({event,area,presence}:LanternSceneProps){
 const attendees=eventAttendees(event,presence),speaker=attendees.length>=3&&attendees.includes('edda')?'edda':undefined,point=speaker?festivalPoint(speaker,area):undefined;
 const context=speaker?`Winter Lantern Festival ${event.id} in ${area==='cafe'?'the Coffee Shop, sheltered from outdoor weather':'Town Square'}. Speak directly to these actually present friends: ${attendees.filter(id=>id!==speaker).join(', ')}. All four preparations are recorded complete: plan, lantern frames, painted shades, warming refreshments. Give one brief natural line enjoying the lantern evening in your own voice. No assistant framing, narration, unrecorded gifts or absent attendees. ${attendees.includes('aishi')?'Aishi is here.':'Aishi is not a participant in this conversation.'}`:undefined;
 const line=useSceneLine(context,speaker??'edda');
 return <>
  <svg className="lantern-festival-dressing" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
   <defs><radialGradient id={`lantern-glow-${area}`}><stop stopColor="#ffe7a0" stopOpacity=".7"/><stop offset="1" stopColor="#ffc168" stopOpacity="0"/></radialGradient></defs>
   <path d="M40 45 Q500 160 960 45" fill="none" stroke="#674632" strokeWidth="3"/>
   {[120,275,430,585,740,895].map((x,i)=><g key={x} className="festival-lantern" style={{animationDelay:`${i*-.7}s`,transformOrigin:`${x}px 75px`}}>
    <circle cx={x} cy={85+(i===0||i===5?0:25)} r="55" fill={`url(#lantern-glow-${area})`}/>
    <path d={`M${x} ${i===0||i===5?62:88}v18`} stroke="#795232" strokeWidth="2"/>
    <ellipse cx={x} cy={100+(i===0||i===5?0:25)} rx="17" ry="26" fill={i%2?'#f5c567':'#d97555'} stroke="#8b5139" strokeWidth="2"/>
    <ellipse cx={x} cy={100+(i===0||i===5?0:25)} rx="8" ry="25" fill="#ffde88" opacity=".65"/>
    <path d={`M${x-10} ${76+(i===0||i===5?0:25)}h20m-20 48h20m-10 0v12`} stroke="#74513c" strokeWidth="3"/>
   </g>)}
  </svg>
  {line&&point&&<p className="manaverse-street-speech" role="status" style={{left:`${Math.max(20,Math.min(80,point.x))}%`,top:`${point.y-20}%`}}>{line}</p>}
 </>;
}
