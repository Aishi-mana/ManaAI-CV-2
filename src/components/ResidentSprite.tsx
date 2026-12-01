import {useEffect,useState} from 'react';
import {residentProfiles,type ResidentId} from '../core/residentProfiles';
import {residentActivityArt} from '../core/residentActivityArt';

export default function ResidentSprite({walking,facing,visible,resident='lyra',pose='idle'}:{walking:boolean;facing:number;visible:boolean;resident?:ResidentId;pose?:string}){
 const {name,avatar,blink,step}=residentProfiles[resident];
 const idle=walking?avatar:residentActivityArt(resident,pose);
 const [frame,setFrame]=useState<string>(idle);
 useEffect(()=>{
  if(visible)for(const src of [idle,step,blink])new Image().src=src;
 },[visible,idle,step,blink]);
 useEffect(()=>{
  setFrame(idle);
  if(!visible)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer=0,blinkEnd=0;
  let index=0;
  const walk=[idle,step];
  const schedule=()=>{
   clearInterval(timer);
   clearTimeout(blinkEnd);
   setFrame(idle);
   if(motion.matches)return;
   timer=walking?window.setInterval(()=>setFrame(walk[++index%walk.length]),180):pose!=='idle'?0:
    window.setInterval(()=>{
     setFrame(blink);
     blinkEnd=window.setTimeout(()=>setFrame(idle),145);
    },3200);
  };
  schedule();
  motion.addEventListener('change',schedule);
  return ()=>{clearInterval(timer);clearTimeout(blinkEnd);motion.removeEventListener('change',schedule);};
 },[walking,visible,idle,step,blink,pose]);
 return <img data-walking={walking||undefined} src={walking?(frame===step?step:avatar):pose==='idle'?(frame===blink?blink:avatar):idle} style={{scale:`${facing} 1`}} alt={name}/>;
}
