import {useLayoutEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {placeSceneSpeech} from '../core/sceneSpeechLayout';

type Speech={text:string;left:number;top:number;width:number;tail:number};
const selector='.companion-room-thought,.manaverse-player-greeting,.manaverse-street-speech,.room-speech,.cafe-chat';
/** One visible bubble per scene, positioned from rendered actor bounds, outside scroll clipping. */
export default function SceneSpeechLayer({root,area,enabled=true}:{root:RefObject<HTMLElement|null>;area:string;enabled?:boolean}){
 const [speech,setSpeech]=useState<Speech>();
 const bubble=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  let frame=0;const relayed=new Set<HTMLElement>();
  function update(){
   const current=root.current;
   const stage=current?.querySelector<HTMLElement>('.companion-room-body:not([hidden]) :is(.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior)');
   for(const node of relayed)if(!node.isConnected){delete node.dataset.sceneRelayed;relayed.delete(node);}
   let next:Speech|undefined;
   if(enabled&&stage){
    const viewport=stage.closest<HTMLElement>('.scene-viewport,.interior-viewport,.manaverse-park-view')??stage;
    const rect=viewport.getBoundingClientRect();
    const view={left:Math.max(0,rect.left),top:Math.max(0,rect.top),right:Math.min(window.innerWidth,rect.left+viewport.clientWidth),bottom:Math.min(window.innerHeight,rect.top+viewport.clientHeight)};
    const candidates=Array.from(stage.querySelectorAll<HTMLElement>(selector));
    const open=!!document.querySelector('.scene-chat-portal,.scene-interaction-overlay,.room-phone-overlay,[role="dialog"][aria-modal="true"]')||candidates.some(node=>node.classList.contains('scene-open-chat')&&getComputedStyle(node).display!=='none');
    candidates.sort((a,b)=>priority(b)-priority(a));
    for(const source of candidates){
     if(source.classList.contains('scene-open-chat'))continue;
     const speaker=source.dataset.speaker??source.closest<HTMLElement>('[data-character]')?.dataset.character;
     const actor=speaker?Array.from(stage.querySelectorAll<HTMLElement>('[data-character]')).find(node=>node.dataset.character===speaker):undefined;
     if(!actor)continue;
     source.dataset.sceneRelayed='true';relayed.add(source);
     if(next||open||getComputedStyle(source).display==='none')continue;
     const body=source.querySelector<HTMLElement>('.pet-bot-bubble,p')??source;
     if(getComputedStyle(body).display==='none')continue;
     const text=body.textContent?.trim();if(!text)continue;
     const bounds=actor.getBoundingClientRect();
     if(bounds.bottom<=view.top||bounds.top>=view.bottom||bounds.right<=view.left||bounds.left>=view.right)continue;
     const width=Math.min(220,view.right-view.left-24);
     const height=bubble.current?.textContent===text?bubble.current.offsetHeight:Math.max(48,Math.ceil(text.length/27)*20+20);
     const placed=placeSceneSpeech(bounds,view,width,height);if(!placed)continue;
     next={text,width,...placed};
    }
   }
   setSpeech(previous=>JSON.stringify(previous)===JSON.stringify(next)?previous:next);
   frame=requestAnimationFrame(update);
  }
  update();return ()=>{cancelAnimationFrame(frame);for(const node of relayed)delete node.dataset.sceneRelayed;};
 },[root,area,enabled]);
 return speech?createPortal(<div ref={bubble} className="scene-speech-layer" role="status" style={{left:speech.left,top:speech.top,width:speech.width,'--speech-tail':`${speech.tail}px`} as import('react').CSSProperties}>{speech.text}</div>,document.body):null;
}
function priority(node:HTMLElement){return /invitation|birthday|heart|proximity/.test(node.className)?3:/conversation|group|food|activity|project/.test(node.className)?2:1;}
