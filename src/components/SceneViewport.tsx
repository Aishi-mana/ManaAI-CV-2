import {frameScenePoint} from '../core/sceneCamera';
import {createContext,useContext,useLayoutEffect,useRef,type PointerEvent,type ReactNode} from 'react';
import type {StreetPoint} from '../core/manaverseStreet';

export const ScenePanContext=createContext<()=>void>(()=>{});
export const minSceneZoom=.5;
export const maxSceneZoom=2;

export function SceneZoomControls({zoom,onZoom}:{zoom:number;onZoom:(zoom:number)=>void}){
 return <div className="scene-zoom-controls" role="group" aria-label="Map zoom">
  <button type="button" className="btn" aria-label="Zoom out" disabled={zoom<=minSceneZoom}
   onClick={()=>onZoom(Math.max(minSceneZoom,zoom-.25))}>−</button>
  <button type="button" className="btn" aria-label="Reset zoom" title="Reset zoom"
   onClick={()=>onZoom(1)}>{Math.round(zoom*100)}%</button>
  <button type="button" className="btn" aria-label="Zoom in" disabled={zoom>=maxSceneZoom}
   onClick={()=>onZoom(Math.min(maxSceneZoom,zoom+.25))}>+</button>
 </div>;
}

export default function SceneViewport({children,focus,disabled=false,className='',label}:{
 children:ReactNode;focus?:StreetPoint;disabled?:boolean;className?:string;label?:string;
}){
 const view=useRef<HTMLDivElement>(null);
 const drag=useRef<{id:number;x:number;y:number;left:number;top:number;moved:boolean}|undefined>(undefined);
 const suppressClick=useRef(false);
 const onPan=useContext(ScenePanContext);
 useLayoutEffect(()=>{
  const viewport=view.current,stage=viewport?.firstElementChild as HTMLElement|undefined;
  if(!focus||!viewport||!stage)return;
  frameScenePoint(viewport,stage,focus);
 },[focus?.x,focus?.y,disabled]);
 function pan(event:PointerEvent<HTMLDivElement>){
  const start=drag.current;
  if(!start||start.id!==event.pointerId)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(!start.moved){
   if(Math.hypot(dx,dy)<6)return;
   start.moved=true;suppressClick.current=true;
   event.currentTarget.setPointerCapture(event.pointerId);
   onPan();
  }
  event.preventDefault();
  event.currentTarget.scrollLeft=start.left-dx;
  event.currentTarget.scrollTop=start.top-dy;
 }
 if(disabled)return <>{children}</>;
 return <div ref={view} onWheel={onPan} role={label?'region':undefined} aria-label={label} tabIndex={label?0:undefined}
  onKeyDown={event=>{
   if(!label||event.target!==event.currentTarget)return;
   const direction={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[event.key];
   if(!direction)return;onPan();event.preventDefault();event.stopPropagation();
   event.currentTarget.scrollLeft+=direction[0];event.currentTarget.scrollTop+=direction[1];
  }} className={`scene-viewport ${className}`} onPointerDown={event=>{
  suppressClick.current=false;
  if((event.target as Element).closest('.scene-interaction-overlay,[data-scene-interaction-overlay]'))return;
  if(event.button!==0)return;
  const control=(event.target as Element).closest('button,summary,a,input,select,textarea,[contenteditable="true"]');
  // Doors and map pins accept both clicks and drags; character/furniture gestures keep their own controls.
  if(control&&!control.matches('.scene-interaction-hotspot,.map-door-highlight,.manaverse-street-door,.map-transfer-arrow,.manaverse-map-pin,.manaverse-map-portrait,.garden-bed-button'))return;
  const {scrollLeft,scrollTop,scrollWidth,scrollHeight,clientWidth,clientHeight}=event.currentTarget;
  if(scrollWidth<=clientWidth&&scrollHeight<=clientHeight)return;
  drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,left:scrollLeft,top:scrollTop,moved:false};
  if(!control){event.currentTarget.setPointerCapture(event.pointerId);event.preventDefault();}
 }} onPointerMove={pan} onPointerUp={()=>{drag.current=undefined;}} onPointerCancel={()=>{drag.current=undefined;suppressClick.current=false;}}
  onLostPointerCapture={()=>{drag.current=undefined;}}
  onClickCapture={event=>{
   if(!suppressClick.current||event.detail===0)return;
   suppressClick.current=false;event.preventDefault();event.stopPropagation();
  }} onDragStartCapture={event=>{if(drag.current)event.preventDefault();}}
  onPointerLeave={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId))drag.current=undefined;}}>
  {children}
 </div>;
}
