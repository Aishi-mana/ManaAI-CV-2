import {createPortal} from 'react-dom';
import {useEffect,useState,type ReactNode} from 'react';
import {SceneInteractionDialog,useManaverseSceneViewport} from './SceneInteraction';

/** Keep player actions on the map surface; the launcher never changes scene layout. */
export default function ManaverseActivityControls({active,needsAttention,children}:{active:boolean;needsAttention:boolean;children:ReactNode}){
 const [open,setOpen]=useState(false),{marker,pane,sceneOverlayStyle,overlayRoot}=useManaverseSceneViewport();
 const sceneReady=!!pane&&!!sceneOverlayStyle&&sceneOverlayStyle.width>0&&sceneOverlayStyle.height>0;
 useEffect(()=>{if(!active)setOpen(false);},[active]);
 return <>
  <span ref={marker} hidden/>
  {active&&sceneReady&&pane&&sceneOverlayStyle&&overlayRoot&&createPortal(<div className="manaverse-activity-trigger-layer" style={sceneOverlayStyle} data-scene-interaction-overlay>
   <button type="button" className="btn manaverse-activity-trigger" aria-haspopup="dialog" aria-expanded={open} aria-label={needsAttention?'Open activities and invitations. Something needs your attention.':'Open activities and invitations'} onClick={()=>setOpen(true)}>
    Activities{needsAttention&&<span className="manaverse-activity-dot" aria-hidden="true"/>}
   </button>
  </div>,overlayRoot)}
  {active&&open&&<SceneInteractionDialog title="Activities and invitations" onClose={()=>setOpen(false)}>
   <div className="manaverse-player-activity-controls">{children}</div>
  </SceneInteractionDialog>}
 </>;
}
