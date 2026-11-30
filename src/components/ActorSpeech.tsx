import {useLayoutEffect,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import type {TownCharacter} from '../core/townCharacters';

/** Follow the visible actor even when the resident and social presence models differ. */
export default function ActorSpeech({stage,speaker,line}:{stage:Element;speaker:TownCharacter;line:string}){
 const [anchor,setAnchor]=useState<CSSProperties>();
 useLayoutEffect(()=>{
  let frame=0;
  function update(){
   const actor=stage.querySelector<HTMLElement>(`.character-gesture[data-character="${speaker}"]`);
   const scene=stage.getBoundingClientRect(),bounds=actor?.getBoundingClientRect();
   if(bounds&&scene.width&&scene.height&&bounds.height){
    const x=(bounds.left+bounds.width/2-scene.left)/scene.width*100;
    const y=(bounds.top-scene.top)/scene.height*100;
    setAnchor(previous=>previous?.['--thought-x' as keyof CSSProperties]===`${x}%`&&previous?.['--thought-y' as keyof CSSProperties]===`${y}%`?previous:{'--thought-x':`${x}%`,'--thought-y':`${y}%`} as CSSProperties);
   }else setAnchor(undefined);
   frame=requestAnimationFrame(update);
  }
  update();return ()=>cancelAnimationFrame(frame);
 },[stage,speaker]);
 return anchor?createPortal(<div className="companion-room-thought scene-conversation-line" role="status" style={anchor}><p>{line}</p></div>,stage):null;
}
