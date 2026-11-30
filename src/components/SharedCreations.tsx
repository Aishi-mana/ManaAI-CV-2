import {collaborativeGoals} from '../core/collaborativeCreations';
import type {CharacterGathering} from '../core/characterGatherings';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import ProjectCreationView from './ProjectCreationView';
export default function SharedCreations({plans,owner}:{plans:readonly CharacterGathering[];owner?:TownCharacter}){
 const selected=plans.filter(p=>p.collaboration&&(!owner||[p.host,p.guest].includes(owner))).slice(-8).reverse();if(!selected.length)return null;
 return <section aria-label="Shared creative pages"><h3>Made together</h3>{selected.map(p=>{const goal=collaborativeGoals([p]).find(g=>g.owner===(owner??p.host));return <article className="town-project-card" key={p.id}><strong>{p.collaboration!.title}</strong><p>{townCharacterName(p.host)} & {townCharacterName(p.guest)}</p>{goal?.creation?<ProjectCreationView creation={goal.creation} owner={goal.owner}/>:<p>{p.status==='cancelled'?'The shared page was not completed.':p.status==='pending'?'Waiting for agreement on a new time. No page exists yet.':p.status==='going'?'Working toward one shared page.':'Agreed contributions · waiting for the real work session.'}</p>}</article>;})}</section>;
}
