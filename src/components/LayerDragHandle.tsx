import {useEffect,useRef,type PointerEvent} from 'react';

/** Pointer dragging works in the desktop webview without HTML drag/drop support. */
export default function LayerDragHandle({id,label,onReorder}:{id:string;label:string;onReorder:(source:string,target:string)=>void}){
 const drag=useRef<{x:number;y:number;moved:boolean;target?:HTMLElement;list:HTMLElement}|undefined>(undefined);
 function clear(){drag.current?.target?.removeAttribute('data-drop-target');drag.current=undefined;}
 useEffect(()=>clear,[]);
 function move(e:PointerEvent<HTMLButtonElement>){const d=drag.current;if(!d)return;
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>4)d.moved=true;
  if(!d.moved)return;
  const bounds=d.list.getBoundingClientRect();if(e.clientY<bounds.top+30)d.list.scrollTop-=18;else if(e.clientY>bounds.bottom-30)d.list.scrollTop+=18;
  const row=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-reorder-id]');
  d.target?.removeAttribute('data-drop-target');d.target=row&&d.list.contains(row)&&row.dataset.reorderId!==id?row:undefined;d.target?.setAttribute('data-drop-target','true');
 }
 return <button type="button" className="builder-layer-grip" aria-label={`Drag ${label} layer`} title="Drag to reorder, or focus and use arrow keys" onKeyDown={e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();e.stopPropagation();const row=e.currentTarget.closest<HTMLElement>('[data-reorder-id]'),next=e.key==='ArrowUp'?row?.previousElementSibling:row?.nextElementSibling,target=(next as HTMLElement|undefined)?.dataset.reorderId;if(target)onReorder(id,target);}} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();const list=e.currentTarget.closest<HTMLElement>('[data-layer-list]');if(!list)return;drag.current={x:e.clientX,y:e.clientY,moved:false,list};e.currentTarget.setPointerCapture(e.pointerId);}}
  onPointerMove={move} onPointerUp={e=>{if(!drag.current)return;move(e);const d=drag.current,target=d.target?.dataset.reorderId;clear();if(d.moved&&target)onReorder(id,target);}}
  onPointerCancel={clear} onLostPointerCapture={clear} onClick={e=>{e.preventDefault();e.stopPropagation();}}>⠿</button>;
}
