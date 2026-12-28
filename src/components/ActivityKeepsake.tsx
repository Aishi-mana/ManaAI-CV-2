import ProjectCreationView from './ProjectCreationView';
import {useState,type CSSProperties} from 'react';
import {activityKeepsakeNames,projectKeepsakeReflection,type ActivityKeepsake as Keepsake} from '../core/activityKeepsakes';
import {useSceneLine} from './SceneVoice';
import {residentProfiles} from '../core/residentProfiles';
import {SceneInteractionDialog} from './SceneInteraction';

export default function ActivityKeepsake({keepsake,timeZone,style,reflect=false}:{keepsake:Keepsake;timeZone:string;style?:CSSProperties;reflect?:boolean}){
 const [open,setOpen]=useState(false);
 const close=()=>setOpen(false);
 const title=keepsake.event?`${activityKeepsakeNames[keepsake.kind]} · ${keepsake.event.title}`:keepsake.birthday?.title??keepsake.project?.title??activityKeepsakeNames[keepsake.kind];
 const thought=useSceneLine(open&&reflect?projectKeepsakeReflection(keepsake):undefined,keepsake.owner);
 const participants=keepsake.participants.filter(person=>!keepsake.birthday&&!keepsake.event||person!==keepsake.owner).map(person=>person==='aishi'?'Aishi':person==='mana'?'Mana':residentProfiles[person].name).join(', ');
 return <>
  <button type="button" className="activity-keepsake" data-kind={keepsake.kind}
   style={style} aria-label={`View ${title.toLowerCase()}`} aria-expanded={open} title={title}
   onClick={event=>{event.stopPropagation();setOpen(value=>!value);}}>
   <span className="activity-keepsake-art" aria-hidden="true"><span/></span>
  </button>
  {open&&<SceneInteractionDialog title={title} onClose={close} size="compact">
   <p>{keepsake.moment}</p>
   {keepsake.project?.creation&&<ProjectCreationView creation={keepsake.project.creation} owner={keepsake.owner}/>}
   {thought&&<p className="activity-keepsake-reflection" role="status">{thought}</p>}
   {keepsake.kind==='trinket'&&<p className="activity-keepsake-location">Displayed on Mana’s bedroom desk.</p>}
   <p>{keepsake.event?'Attended with':keepsake.birthday?'Celebrated with':keepsake.project?'By':'With'} {participants}</p>
   {keepsake.event&&<p>Chosen by {keepsake.owner==='mana'?'Mana':residentProfiles[keepsake.owner].name} · Displayed since {new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium'}).format(new Date(keepsake.event.chosenAt))}</p>}
   {keepsake.project&&<p>Project completed</p>}
   {keepsake.birthday?<time dateTime={keepsake.birthday.date}>{new Intl.DateTimeFormat(undefined,{timeZone:'UTC',dateStyle:'long'}).format(new Date(keepsake.birthday.date+'T12:00:00Z'))}</time>:
    <time dateTime={keepsake.at}>{new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium',timeStyle:'short'}).format(new Date(keepsake.at))}</time>}
  </SceneInteractionDialog>}
 </>;
}
