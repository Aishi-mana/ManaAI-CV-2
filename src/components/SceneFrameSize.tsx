import {useLayoutEffect,type RefObject} from 'react';
/** Movement controls may wrap or appear; only resizing the panel may resize its map. */
export default function SceneFrameSize({root}:{root:RefObject<HTMLElement|null>}){
 useLayoutEffect(()=>{
  const panel=root.current;if(!panel)return;
  const update=()=>panel.style.setProperty('--scene-frame-height',`${panel.clientHeight}px`);
  update();const observer=new ResizeObserver(update);observer.observe(panel);
  return ()=>{observer.disconnect();panel.style.removeProperty('--scene-frame-height');};
 },[root]);
 return null;
}
