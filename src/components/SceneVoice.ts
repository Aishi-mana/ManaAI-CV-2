import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {abortableRequest} from '../core/abortableRequest';
import {SCENE_SPEECH_DELIVERED} from '../core/sceneSpeechReceipt';

import type {AllResidentId} from '../core/residentProfiles';

export type SceneSpeaker='mana'|AllResidentId;
export const SCENE_BUBBLE_MS=6000;
export const SceneVoice=createContext<{
 ready:boolean;
 speak:(context:string,signal:AbortSignal,speaker:SceneSpeaker)=>Promise<string>;
} | null>(null);

// A busy shared room gets one ambient voice at a time, including the AI request.
let exclusiveSpeech:AbortController|undefined;

export function useSceneLine(context:string|undefined,speaker:SceneSpeaker='mana',exclusive=false){
 const voice=useContext(SceneVoice);
 const latest=useRef(voice);
 useEffect(()=>{latest.current=voice;},[voice]);
 const [result,setResult]=useState<{context:string;text:string}>();
 useEffect(()=>{
  setResult(undefined);
  if(!context||document.visibilityState!=='visible')return;
  const controller=new AbortController();
  const deadline=Date.now()+1800;
  let timer:number|undefined;
  let dismiss:number|undefined;
  let requestTimeout:number|undefined;
  const release=()=>{if(exclusiveSpeech===controller)exclusiveSpeech=undefined;};
  const start=()=>{
   const current=latest.current;
   if(document.visibilityState!=='visible')return;
   if(!current?.ready){
    if(Date.now()<deadline)timer=window.setTimeout(start,120);
    return;
   }
   if(exclusive){
    if(exclusiveSpeech)return;
    exclusiveSpeech=controller;
   }
   requestTimeout=window.setTimeout(()=>controller.abort(),90_000);
   void abortableRequest(controller.signal,()=>current.speak(context,controller.signal,speaker)).then(text=>{
    if(!text||controller.signal.aborted){release();return;}
    setResult({context,text});
    dismiss=window.setTimeout(()=>{
     if(!controller.signal.aborted&&document.visibilityState==='visible'&&typeof CustomEvent!=='undefined')window.dispatchEvent?.(new CustomEvent(SCENE_SPEECH_DELIVERED,{detail:{speaker,context,text}}));
     setResult(undefined);release();
    },SCENE_BUBBLE_MS);
   }).catch(release).finally(()=>window.clearTimeout(requestTimeout));
  };
  start();
  const hidden=()=>{if(document.visibilityState!=='visible'){controller.abort();window.clearTimeout(dismiss);setResult(undefined);release();}};
  document.addEventListener?.('visibilitychange',hidden);
  return ()=>{document.removeEventListener?.('visibilitychange',hidden);window.clearTimeout(timer);window.clearTimeout(dismiss);window.clearTimeout(requestTimeout);controller.abort();release();};
 },[context,speaker,exclusive]);
 return result?.context===context?result?.text:undefined;
}
