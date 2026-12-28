import {useEffect,useState} from 'react';

/** Local movement clock: no frame jumps from global time, hidden scenes or idle breathing. */
export function useWalkFrame(walking:boolean,visible=true,count=4,interval=100){
 const [frame,setFrame]=useState(0);
 useEffect(()=>{
  setFrame(0);
  if(!walking||!visible)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer:number|undefined;
  const start=()=>{clearInterval(timer);setFrame(0);if(!reduced.matches)timer=window.setInterval(()=>{if(document.visibilityState==='visible')setFrame(value=>(value+1)%count);},interval);};
  start();reduced.addEventListener('change',start);
  return ()=>{clearInterval(timer);reduced.removeEventListener('change',start);};
 },[walking,visible,count,interval]);
 return frame;
}
