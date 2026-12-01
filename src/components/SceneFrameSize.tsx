import {useLayoutEffect,type RefObject} from 'react';
/** Movement controls may wrap or appear; only resizing the panel may resize its map. */
export default function SceneFrameSize({root}:{root:RefObject<HTMLElement|null>}){
 useLayoutEffect(()=>{
  let panel:HTMLElement|null=null,observer:ResizeObserver|undefined,pending=0;
  function attach(){
   panel=root.current;
   // A child layout effect can run before its parent's DOM ref is attached.
   if(!panel){pending=requestAnimationFrame(attach);return;}
   pending=0;
   const target=panel;
   const update=()=>{
    target.style.setProperty('--scene-frame-height',`${target.clientHeight}px`);
    // Width is independent of invitation menus, status text and actor movement.
    target.style.setProperty('--scene-fit-scale',String(Math.min(1,Math.max(1,target.clientWidth-40)/900)));
   };
   update();observer=new ResizeObserver(update);observer.observe(target);
  }
  attach();
  return ()=>{if(pending)cancelAnimationFrame(pending);observer?.disconnect();panel?.style.removeProperty('--scene-frame-height');panel?.style.removeProperty('--scene-fit-scale');};
 },[root]);
 return null;
}
