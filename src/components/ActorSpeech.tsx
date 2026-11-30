import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import type {TownCharacter} from '../core/townCharacters';

/** Follow the visible actor even when the resident and social presence models differ. */
export default function ActorSpeech({stage,speaker,line,ambient=false}:{stage:Element;speaker:TownCharacter;line:string;ambient?:boolean}){
 const bubble=useRef<HTMLParagraphElement>(null);
 const [anchor,setAnchor]=useState<CSSProperties>();
 useLayoutEffect(()=>{
  let frame=0;
  function update(){
   const actor=stage.querySelector<HTMLElement>(`.character-gesture[data-character="${speaker}"]`);
   const scene=stage.getBoundingClientRect(),bounds=actor?.getBoundingClientRect();
   const viewport=stage.parentElement??stage;
   const view=viewport.getBoundingClientRect();
   const right=view.left+((viewport as HTMLElement).clientWidth||view.width);
   const bottom=view.top+((viewport as HTMLElement).clientHeight||view.height);
   if(bounds&&scene.width&&scene.height&&bounds.height&&bounds.bottom>view.top&&bounds.top<bottom&&bounds.right>view.left&&bounds.left<right){
    const half=(bubble.current?.getBoundingClientRect().width??200)/2;
    const height=bubble.current?.getBoundingClientRect().height??100;
    const x=(Math.max(view.left+half+8,Math.min(right-half-12,bounds.left+bounds.width/2))-scene.left)/scene.width*100;
    const y=(Math.max(view.top+height+16,Math.min(bottom-12,bounds.top))-scene.top)/scene.height*100;
    setAnchor(previous=>previous?.['--thought-x' as keyof CSSProperties]===`${x}%`&&previous?.['--thought-y' as keyof CSSProperties]===`${y}%`?previous:{'--thought-x':`${x}%`,'--thought-y':`${y}%`} as CSSProperties);
   }else setAnchor(undefined);
   frame=requestAnimationFrame(update);
  }
  update();return ()=>cancelAnimationFrame(frame);
 },[stage,speaker]);
 return anchor?createPortal(<div className={`companion-room-thought ${ambient?'scene-ambient-line':'scene-conversation-line'}`} role="status" data-speaker={speaker} style={anchor}><p ref={bubble}>{line}</p></div>,stage):null;
}
