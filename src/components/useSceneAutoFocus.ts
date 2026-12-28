import {useEffect,useRef} from 'react';

/** Return to Mana after idle observation, while allowing open menus to be read. */
export function useSceneAutoFocus(enabled:boolean,area:string,onFocus:()=>void){
 const latest=useRef(onFocus);latest.current=onFocus;
 useEffect(()=>{
  if(!enabled)return;
  let timer:ReturnType<typeof window.setTimeout>;
  const reset=()=>{
   window.clearTimeout(timer);
   timer=window.setTimeout(()=>{
    if(document.querySelector('.scene-interaction-overlay,.room-phone-overlay')){reset();return;}
    latest.current();
   },30_000);
  };
  const inputs=['pointermove','pointerdown','keydown','wheel'] as const;
  for(const input of inputs)window.addEventListener(input,reset,{passive:true});
  reset();
  return()=>{window.clearTimeout(timer);for(const input of inputs)window.removeEventListener(input,reset);};
 },[enabled,area]);
}
