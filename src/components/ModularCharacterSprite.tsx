import type {PointerEvent} from 'react';
import type {ModularCharacter,CharacterBone,BoneTransform,CharacterLayerSlot} from '../core/modularCharacter';
import {modularLayers,modularOutfit,sampleModularPose} from '../core/modularCharacter';
import {useWalkFrame} from './useWalkFrame';

/** SVG composes real raster art; a garment and its body part share one bone transform. */
export default function ModularCharacterSprite({character,outfit,walking=false,frame:previewFrame,blink=false,facing=1,visible=true,baseOnly=false,hiddenSlots=[],selectedSlot,selectedSlots,onLayerPointerDown,onResizePointerDown,onRotatePointerDown,pose,frameTransform}:{
 character:ModularCharacter;outfit?:string;walking?:boolean;frame?:number;blink?:boolean;facing?:number;visible?:boolean;
 frameTransform?:string;
 baseOnly?:boolean;hiddenSlots?:readonly CharacterLayerSlot[];selectedSlot?:CharacterLayerSlot;selectedSlots?:readonly CharacterLayerSlot[];onLayerPointerDown?:(slot:CharacterLayerSlot,event:PointerEvent<SVGGElement>)=>void;onResizePointerDown?:(slot:CharacterLayerSlot,event:PointerEvent<SVGRectElement>)=>void;onRotatePointerDown?:(slot:CharacterLayerSlot,event:PointerEvent<SVGCircleElement>)=>void;pose?:Partial<Record<CharacterBone,BoneTransform>>;
}){
 const tick=useWalkFrame(walking&&previewFrame===undefined,visible,16,70),frame=previewFrame??tick;
 const bones={...sampleModularPose(character,walking,frame),...pose};
 const selection=selectedSlots??(selectedSlot?[selectedSlot]:[]);
 const selected=modularLayers(character,outfit).filter(l=>selection.includes(l.slot)&&l.image&&!hiddenSlots.includes(l.slot)&&(!baseOnly||character.identity.some(i=>i.slot===l.slot)));
 return <svg className="modular-character" viewBox={`0 0 ${character.canvas} ${character.canvas}`} role="img" aria-label={character.name}
  data-modular-character={character.id} data-outfit={modularOutfit(character,outfit).id} data-walking={walking||undefined} data-activity-pose={walking?'walk':blink?'blink':'idle'}
  style={{display:'block',width:'100%',height:'auto',aspectRatio:'1',scale:`${facing} 1`,pointerEvents:onLayerPointerDown?'auto':'none'}}>
  <g transform={frameTransform}>
  {(baseOnly?[...character.identity].sort((a,b)=>a.order-b.order):modularLayers(character,outfit)).filter(layer=>layer.image&&!hiddenSlots.includes(layer.slot)).map(layer=>{
   const {attachment:a}=layer,b=bones[a.bone];return <g key={layer.slot} data-slot={layer.slot} data-bone={a.bone} transform={`translate(${b.x} ${b.y}) rotate(${b.angle})`} onPointerDown={event=>onLayerPointerDown?.(layer.slot,event)} style={{cursor:onLayerPointerDown?'move':undefined}}>
    <g transform={a.angle?`rotate(${a.angle} ${a.x+a.width/2} ${a.y+a.height/2})`:undefined}>
    <g data-part-flip={layer.slot} transform={a.flipX||a.flipY?`translate(${a.x+a.width/2} ${a.y+a.height/2}) scale(${a.flipX?-1:1} ${a.flipY?-1:1}) translate(${-a.x-a.width/2} ${-a.y-a.height/2})`:undefined}>
     <image href={blink&&layer.blinkImage?layer.blinkImage:layer.image} x={a.x} y={a.y} width={a.width} height={a.height} preserveAspectRatio="none"/>
    </g>
    </g>
   </g>;
  })}
  {selected.map(layer=>{const a=layer.attachment,b=bones[a.bone],cx=a.x+a.width/2,cy=a.y+a.height/2,handles=selection.length===1&&layer.slot===selectedSlot;return <g key={layer.slot} data-part-controls={layer.slot} transform={`translate(${b.x} ${b.y}) rotate(${b.angle})`}><g transform={`rotate(${a.angle??0} ${cx} ${cy})`}>
   <rect x={a.x} y={a.y} width={a.width} height={a.height} fill="none" stroke="#f04f8b" strokeWidth="1.5" strokeDasharray="4 3" pointerEvents="none"/>
   {handles&&onResizePointerDown&&<rect aria-label="Resize selected part" data-resize-part={layer.slot} x={a.x+a.width-4} y={a.y+a.height-4} width="8" height="8" fill="white" stroke="#f04f8b" strokeWidth="1.5" style={{cursor:'nwse-resize'}} onPointerDown={e=>onResizePointerDown(layer.slot,e)}/>}
   {handles&&onRotatePointerDown&&<><line x1={cx} y1={a.y} x2={cx} y2={a.y-16} stroke="#f04f8b" pointerEvents="none"/><circle aria-label="Rotate selected part" data-rotate-part={layer.slot} cx={cx} cy={a.y-20} r="6" fill="white" stroke="#f04f8b" strokeWidth="1.5" style={{cursor:'grab',pointerEvents:'all'}} onPointerDown={e=>onRotatePointerDown(layer.slot,e)}/></>}
  </g></g>;})}
 </g></svg>;
}
