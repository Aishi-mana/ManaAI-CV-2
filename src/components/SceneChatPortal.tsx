import {useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {frameScenePoint} from '../core/sceneCamera';
import {placeSceneSpeech} from '../core/sceneSpeechLayout';

/** Interactive chat keeps its React handlers while escaping map scroll clipping. */
export default function SceneChatPortal({open,speaker,children}:{open:boolean;speaker:string;children:ReactNode}){
 const marker=useRef<HTMLSpanElement>(null),panel=useRef<HTMLDivElement>(null);
 const [position,setPosition]=useState<{left:number;top:number;width:number;maxHeight:number;pane:HTMLElement}>();
 useLayoutEffect(()=>{
  if(!open){setPosition(undefined);return;}
  let frame=0,framed=false;
  function update(){
   const stage=marker.current?.closest('.companion-room-scene,.district-interior,.manaverse-street,.manaverse-park-map');
   const actor=stage?.querySelector<HTMLElement>(`[data-character="${speaker}"]`);
   const viewport=stage?.closest<HTMLElement>('.scene-viewport,.interior-viewport,.manaverse-park-view');
   const pane=marker.current?.closest<HTMLElement>('.companion-room');
   if(!stage||!actor||!viewport||!pane||marker.current?.closest('[hidden]')){setPosition(undefined);frame=requestAnimationFrame(update);return;}
   if(!framed){
    framed=true;const scene=stage.getBoundingClientRect(),bounds=actor.getBoundingClientRect();
    frameScenePoint(viewport,stage,{x:(bounds.left+bounds.width/2-scene.left)/scene.width*100,y:(bounds.bottom-scene.top)/scene.height*100});
   }
   const rect=viewport.getBoundingClientRect(),bounds=actor.getBoundingClientRect(),paneRect=pane.getBoundingClientRect();
   const view={left:Math.max(0,rect.left,paneRect.left),top:Math.max(0,rect.top,paneRect.top),right:Math.min(window.innerWidth,rect.left+viewport.clientWidth,paneRect.right),bottom:Math.min(window.innerHeight,rect.top+viewport.clientHeight,paneRect.bottom)};
   const width=Math.min(276,view.right-view.left-24),height=panel.current?.offsetHeight??180;
   const above=placeSceneSpeech(bounds,view,width,height);
   const maxHeight=Math.max(80,view.bottom-view.top-16);
   const placed=above??{left:Math.max(view.left+12,Math.min(view.right-width-12,(bounds.left+bounds.right-width)/2)),top:view.top+8};
   const next={left:placed.left-paneRect.left-pane.clientLeft,top:placed.top-paneRect.top-pane.clientTop,width,maxHeight,pane};
   setPosition(previous=>previous?.pane===pane&&previous.left===next.left&&previous.top===next.top&&previous.width===width&&previous.maxHeight===maxHeight?previous:next);
   frame=requestAnimationFrame(update);
  }
  update();return ()=>cancelAnimationFrame(frame);
 },[open,speaker]);
 if(!open)return <>{children}</>;
 return <><span ref={marker} style={{display:'none'}}/>{position&&createPortal(<div ref={panel} className="scene-chat-portal" data-scene-interaction-overlay onWheel={event=>event.stopPropagation()} style={{left:position.left,top:position.top,width:position.width,maxHeight:position.maxHeight}}>{children}</div>,position.pane)}</>;
}
