import {useLayoutEffect,type RefObject} from 'react';
import {frameScenePoint,visibleScene} from '../core/sceneCamera';

/** Follow the rendered actor, including actors temporarily owned by visits or projects. */
export default function SceneFollowCamera({root,active}:{root:RefObject<HTMLElement|null>;active:boolean}){
 useLayoutEffect(()=>{
  if(!active)return;
  let pending=0,last='',lastActor:Element|undefined,lastStage:Element|undefined;
  function tick(){
   const panel=root.current,stage=visibleScene(panel),viewport=stage?.parentElement;
   if(panel&&stage&&viewport&&!document.querySelector('.scene-chat-portal')){
    const actor=Array.from(stage.querySelectorAll<HTMLElement>('[data-character="mana"]')).find(node=>{
     const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
     return rect.width>0&&rect.height>0&&style.visibility!=='hidden'&&style.display!=='none'&&!node.querySelector('[data-held="true"]');
    });
    if(actor){
     const scene=stage.getBoundingClientRect(),body=actor.getBoundingClientRect();
     const x=body.left+body.width/2-scene.left,y=body.bottom-scene.top;
     const key=[x,y,scene.width,scene.height,viewport.clientWidth,viewport.clientHeight].map(n=>Math.round(n)).join(':');
     if(scene.width&&scene.height&&(key!==last||actor!==lastActor||stage!==lastStage)){
      frameScenePoint(viewport,stage,{x:x/scene.width*100,y:y/scene.height*100});
      last=key;lastActor=actor;lastStage=stage;
     }
    }else{last='';lastActor=undefined;}
   }
   pending=requestAnimationFrame(tick);
  }
  pending=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(pending);
 },[root,active]);
 return null;
}
