import {gatheringConversationRhythm,gatheringStyles} from '../core/gatheringPreferences';
import {useEffect,useState} from 'react';
import {useSceneLine} from './SceneVoice';
import {cafeGroupConversationPrompt,cafeGroupPoint} from '../core/cafeGatherings';
import {gatheringParticipants,type CharacterGathering} from '../core/characterGatherings';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
export default function CafeGatheringScene({plan,arrived,together,canJoin,joined,pending,message,onJoin,onLeave}:{plan:CharacterGathering;arrived:TownCharacter[];together:boolean;canJoin:boolean;joined:boolean;pending:boolean;message:string;onJoin:()=>void;onLeave:()=>void}){
 const [turn,setTurn]=useState(0),rhythm=gatheringConversationRhythm(plan);
 useEffect(()=>{setTurn(0);if(!together)return;const timer=window.setInterval(()=>setTurn(n=>Math.min(rhythm.turns,n+1)),rhythm.interval);return ()=>window.clearInterval(timer);},[plan.id,plan.style,together]);
 const speakers=[plan.host,...arrived.filter(id=>id!==plan.host)],speaker=speakers[turn%speakers.length];
 const line=useSceneLine(together&&turn<rhythm.turns&&arrived.includes(speaker)?cafeGroupConversationPrompt(plan,speaker,arrived,turn,joined):undefined,speaker);
 const point=cafeGroupPoint(plan,speaker);
 const waiting=gatheringParticipants(plan).filter(id=>!arrived.includes(id));
 return <>
  <aside className="cafe-gathering-panel" aria-label="Café gathering">
   <strong>{plan.title}</strong><p>Hosted by {townCharacterName(plan.host)}</p>{plan.style&&<p>{gatheringStyles[plan.style]}</p>}
   <p>{arrived.length?`Here: ${arrived.map(townCharacterName).join(', ')}`:'Friends are walking to the café.'}</p>
   {waiting.length>0&&<p>Expected: {waiting.map(townCharacterName).join(', ')}</p>}
   {canJoin&&together&&(joined?<button className="btn" onClick={onLeave}>Leave the gathering</button>:<button className="btn" disabled={pending} onClick={onJoin}>{pending?'Asking…':'Ask to join'}</button>)}
   {message&&<p role="status">{message}</p>}
  </aside>
  {line&&point&&<p className="manaverse-player-greeting cafe-group-line" role="status" data-speaker={speaker} style={{left:`${point.x}%`,top:`${point.y-21}%`}}>{line}</p>}
 </>;
}
