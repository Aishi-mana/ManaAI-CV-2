import {useCallback,useEffect,useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {keepDialogFocus} from '../core/dialogFocus';

let pendingSceneOpener:HTMLElement|null=null;
let pendingSceneOpenerLabel:string|null=null;

export function SceneInteractionHotspot({label,x,y,width,height,onClick}:{label:string;x:number;y:number;width:number;height:number;onClick:()=>void}){
 return <button type="button" className="scene-interaction-hotspot" aria-label={label} title={label} style={{left:`${x}%`,top:`${y}%`,width:`${width}%`,height:`${height}%`}} onClick={event=>{pendingSceneOpener=event.currentTarget;pendingSceneOpenerLabel=label;onClick();}}><span>{label}</span></button>;
}

/** Find the owning Companion Room for editor portals. */
export function useManaversePane(){
 const marker=useRef<HTMLSpanElement>(null),[pane,setPane]=useState<HTMLElement>();
 useLayoutEffect(()=>{setPane(marker.current?.closest<HTMLElement>('.companion-room')??undefined);},[]);
 return {marker,pane};
}

/** Keep map interactions inside the active scene viewport, away from chat and app chrome. */
export function useManaverseSceneViewport(refreshKey?:unknown){
 const marker=useRef<HTMLSpanElement>(null),[pane,setPane]=useState<HTMLElement>(),[sceneBounds,setSceneBounds]=useState<{left:number;top:number;width:number;height:number}>();
 useLayoutEffect(()=>{
  const markerElement=marker.current;
  const room=markerElement?.closest<HTMLElement>('.companion-room');
  // A nested map editor may live inside a dialog that has already been
  // portaled out of the room DOM. In that case, inherit the owning scene
  // overlay's bounds instead of losing its viewport target.
  const inheritedOverlay=markerElement?.closest<HTMLElement>('.scene-interaction-overlay');
  if(!room){setPane(inheritedOverlay??undefined);return;}
  const syncPane=()=>{
   const scene=marker.current?.closest<HTMLElement>('.scene-viewport,.interior-viewport,.manaverse-park-view');
   const activeBody=Array.from(room.querySelectorAll<HTMLElement>('.companion-room-body:not([hidden])'))
    .find(candidate=>candidate.getClientRects().length>0&&candidate.clientWidth>0&&candidate.clientHeight>0);
   const active=activeBody&&Array.from(activeBody.querySelectorAll<HTMLElement>('.scene-viewport,.interior-viewport,.manaverse-park-view'))
    .find(candidate=>candidate.getClientRects().length>0&&candidate.clientWidth>0&&candidate.clientHeight>0);
   const localVisible=!!scene&&scene.getClientRects().length>0&&scene.clientWidth>0&&scene.clientHeight>0;
   // Never fall back to the whole Companion Room body: in split layouts it
   // also contains the avatar and chat panes. If this scene has not mounted a
   // visible viewport yet, withhold the overlay until the real map viewport is
   // available instead of opening a dialog across the app.
   const next=(localVisible?scene:undefined)??active;
   setPane(previous=>previous===next?previous:next);
  };
  const observedBodies=new WeakSet<HTMLElement>();
  const bodyObserver=new MutationObserver(syncPane);
  const observeBodies=()=>{
   for(const body of room.querySelectorAll<HTMLElement>('.companion-room-body')){
    if(observedBodies.has(body))continue;
    observedBodies.add(body);
    bodyObserver.observe(body,{attributes:true,attributeFilter:['hidden'],childList:true});
   }
  };
  const roomObserver=new MutationObserver(()=>{observeBodies();syncPane();});
  observeBodies();
  roomObserver.observe(room,{childList:true});
  syncPane();
  window.addEventListener('resize',syncPane);
  return()=>{roomObserver.disconnect();bodyObserver.disconnect();window.removeEventListener('resize',syncPane);};
 },[refreshKey]);
 useLayoutEffect(()=>{
  if(!pane){setSceneBounds(undefined);return;}
  const measure=()=>{
   // Scene menus render in a body-level portal so app-wide stacking contexts
   // cannot lift a map dialog over chat. Measure the visible part of the scene
   // viewport, including clips from split panes and scrolling parents.
   const bounds=pane.getBoundingClientRect();
   let left=bounds.left+pane.clientLeft,top=bounds.top+pane.clientTop;
   let right=left+pane.clientWidth,bottom=top+pane.clientHeight;
   for(let ancestor=pane.parentElement;ancestor&&ancestor!==document.documentElement;ancestor=ancestor.parentElement){
    const style=getComputedStyle(ancestor),clipX=style.overflowX!=='visible',clipY=style.overflowY!=='visible';
    if(!clipX&&!clipY&&!style.contain.includes('paint'))continue;
    const clip=ancestor.getBoundingClientRect(),clipLeft=clip.left+ancestor.clientLeft,clipTop=clip.top+ancestor.clientTop;
    if(clipX||style.contain.includes('paint')){left=Math.max(left,clipLeft);right=Math.min(right,clipLeft+ancestor.clientWidth);}
    if(clipY||style.contain.includes('paint')){top=Math.max(top,clipTop);bottom=Math.min(bottom,clipTop+ancestor.clientHeight);}
   }
   left=Math.max(0,left);top=Math.max(0,top);right=Math.min(window.innerWidth,right);bottom=Math.min(window.innerHeight,bottom);
   const next={left,top,width:Math.max(0,right-left),height:Math.max(0,bottom-top)};
   setSceneBounds(previous=>previous&&Math.abs(previous.left-next.left)<.5&&Math.abs(previous.top-next.top)<.5&&Math.abs(previous.width-next.width)<.5&&Math.abs(previous.height-next.height)<.5?previous:next);
  };
  measure();
  const observer=new ResizeObserver(measure);observer.observe(pane);
  const scroll=()=>measure();document.addEventListener('scroll',scroll,true);document.addEventListener('transitionend',measure,true);window.addEventListener('resize',measure);
  return()=>{observer.disconnect();document.removeEventListener('scroll',scroll,true);document.removeEventListener('transitionend',measure,true);window.removeEventListener('resize',measure);};
 },[pane]);
 const sceneOverlayStyle=sceneBounds?{position:'fixed' as const,inset:'auto' as const,left:sceneBounds.left,top:sceneBounds.top,width:sceneBounds.width,height:sceneBounds.height}:undefined;
 return {marker,pane,sceneOverlayStyle,overlayRoot:typeof document==='undefined'?undefined:document.body};
}

/** Visible-scene overlay: it neither resizes the map nor covers/inerts the chat. */
export function SceneInteractionDialog({title,onClose,children,size='default'}:{title:string;onClose:()=>void;children:ReactNode;size?:'default'|'compact'}){
 const {marker,pane,sceneOverlayStyle,overlayRoot}=useManaverseSceneViewport(),ref=useRef<HTMLDivElement>(null),id=useId(),opener=useRef<HTMLElement|null>(pendingSceneOpener??(document.activeElement as HTMLElement|null)),restoreOpener=useRef(false);
 const closing=useRef(false),close=useCallback(()=>{closing.current=true;onClose();},[onClose]);
 const sceneReady=!!pane&&!!sceneOverlayStyle&&sceneOverlayStyle.width>0&&sceneOverlayStyle.height>0;
 useLayoutEffect(()=>()=>{
   const active=document.activeElement as HTMLElement|null;
   if(!(restoreOpener.current||active===document.body||active?.closest('.scene-interaction-dialog')))return;
   const label=pendingSceneOpenerLabel,original=opener.current,clearPending=closing.current||restoreOpener.current;
   requestAnimationFrame(()=>{
    const replacement=label?Array.from(document.querySelectorAll<HTMLElement>('.scene-interaction-hotspot')).find(control=>control.getAttribute('aria-label')===label):null;
    const target=replacement??(original?.isConnected?original:null);
    target?.focus({preventScroll:true});
    if(clearPending&&pendingSceneOpenerLabel===label){pendingSceneOpener=null;pendingSceneOpenerLabel=null;}
   });
 },[]);
 useEffect(()=>{
  if(!sceneReady)return;const panel=ref.current;
  const firstControl=panel?.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]');
  (firstControl??panel)?.focus({preventScroll:true});
 },[sceneReady,pane]);
 useEffect(()=>{
  if(!sceneReady)return;
  // The map overlay intentionally leaves app chrome and chat outside its
  // bounds. If the user moves focus to those controls (for example, to change
  // the three-panel layout), Escape must still close this open scene menu.
  const closeOnEscape=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||event.defaultPrevented)return;
   restoreOpener.current=true;
   event.preventDefault();event.stopPropagation();close();
  };
  document.addEventListener('keydown',closeOnEscape);
  return()=>document.removeEventListener('keydown',closeOnEscape);
 },[sceneReady,close]);
 return <><span ref={marker} hidden/>{sceneReady&&pane&&sceneOverlayStyle&&overlayRoot&&createPortal(<div className="scene-interaction-overlay" style={sceneOverlayStyle} onClick={event=>{if(event.target===event.currentTarget)close();}} onWheel={event=>event.stopPropagation()}><div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} onKeyDown={event=>{
  if(event.key==='Escape'){restoreOpener.current=true;event.preventDefault();event.stopPropagation();close();return;}
  keepDialogFocus(event);
 }} className={`scene-interaction-dialog${size==='compact'?' scene-interaction-dialog-compact':''}`}>
  <header><h2 id={id}>{title}</h2><button type="button" className="btn" aria-label={`Close ${title}`} onClick={close}>Close</button></header>
  <div className="scene-interaction-content">{children}</div>
 </div></div>,overlayRoot)}</>;
}
