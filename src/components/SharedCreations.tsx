import {collaborativeGoals} from '../core/collaborativeCreations';
import type {CharacterGathering} from '../core/characterGatherings';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {ImageAttachment} from '../core/vision';
import ProjectCreationView from './ProjectCreationView';
export default function SharedCreations({plans,owner,illustrationAvailable=false,beforeGenerate,onSaveIllustration,onRemoveIllustration}:{plans:readonly CharacterGathering[];owner?:TownCharacter;illustrationAvailable?:boolean;beforeGenerate?:(cpu:boolean,signal:AbortSignal)=>Promise<()=>Promise<void>>;onSaveIllustration?:(id:string,image:ImageAttachment)=>void|Promise<void>;onRemoveIllustration?:(id:string)=>void|Promise<void>}){
 const selected=plans.filter(p=>{
  if(!(p.collaboration||p.groupCollaboration))return false;
  if(!owner)return true;
  if(p.collaboration)return [p.host,p.guest].includes(owner);
  return !!p.groupCollaboration?.contributions.some(c=>c.owner===owner)&&(p.status!=='completed'||p.attendees?.includes(owner));
 }).slice(-8).reverse();if(!selected.length)return null;
 return <section aria-label="Shared creative pages"><h3>Made together</h3>{selected.map(p=>{const goals=collaborativeGoals([p]),goal=goals.find(g=>g.owner===(owner??p.host))??goals[0],title=p.collaboration?.title??p.groupCollaboration?.title??'Shared creative page',creators=goal?.creation?.credits??p.groupCollaboration?.contributions.map(c=>c.owner)??[p.host,p.guest];return <article className="town-project-card" key={p.id}><strong>{title}</strong><p>{creators.map(townCharacterName).join(' & ')}</p>{goal?.creation?<ProjectCreationView creation={goal.creation} owner={goal.owner} illustrationAvailable={illustrationAvailable} beforeGenerate={beforeGenerate} onSaveIllustration={onSaveIllustration?(_creation,image)=>onSaveIllustration(goal.creation!.projectId,image):undefined} onRemoveIllustration={onRemoveIllustration?()=>onRemoveIllustration(goal.creation!.projectId):undefined}/>:<p>{p.status==='cancelled'?'The shared page was not completed.':p.status==='pending'?'Waiting for agreement on a new time. No page exists yet.':p.status==='going'?'Working toward one shared page.':p.status==='completed'&&p.groupCollaboration?'No page was saved because fewer than two contributors attended.':'Agreed contributions · waiting for the real work session.'}</p>}</article>;})}</section>;
}
