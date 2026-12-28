import {invoke} from '@tauri-apps/api/core';
import {inspectForChat} from './visionChat';
import {loadVisionSettings,prepareImage,type ImageAttachment} from './vision';
import {imageGenerationRequest,freshPictureSeed,type ImageGenerationRequest} from './imageGeneration';
import {artNegative,artQuestion,reviewCharacter} from './characterArt';
import type {CharacterProfile} from './validation';

// The drawer retains the GPU lease until both inspections and any retry finish.
export function inspectCharacter(c:CharacterProfile,first:ImageAttachment,request:ImageGenerationRequest,
 exe:string,port:number,signal:AbortSignal,status:(s:string)=>void){
 const check=async(image:ImageAttachment)=>{
  status('Checking hands, accessories and character details…');
  const result=await inspectForChat(loadVisionSettings(),exe,port,image,artQuestion(c),
   AbortSignal.any([signal,AbortSignal.timeout(180000)]),status);
  return result.description;
 };
 const draw=async(prompt:string):Promise<ImageAttachment>=>{
  status('Redrawing character details with Illustrious…');
  const retry=imageGenerationRequest({...request,prompt,negative:artNegative,steps:28,width:768,height:1024,seed:freshPictureSeed(request.seed)});
  signal.throwIfAborted();
  const jobId=await invoke<string>('image_generation_start',{request:retry});
  let done=false;
  try{
   for(let i=0;i<900;i++){
    signal.throwIfAborted();
    await new Promise(resolve=>setTimeout(resolve,1000));
    const p=await invoke<{stage:string;error?:string}>('image_generation_poll',{jobId});
    if(p.stage==='error'||p.stage==='stopped')throw Error(p.error||'Redraw stopped');
    if(p.stage!=='ready')continue;
    const bytes=await invoke<ArrayBuffer>('image_generation_result',{jobId});
    done=true;
    const filename='Mana-character-'+retry.seed+'.jpg';
    const dataUrl=await prepareImage(new File([bytes],filename,{type:'image/jpeg'}));
    return {filename,dataUrl,origin:{jobId,model:retry.model,seed:retry.seed,reference:'none'}};
   }
   throw Error('Redraw timed out');
  }finally{
   if(!done)await invoke('image_generation_stop',{jobId}).catch(()=>{});
  }
 };
 return reviewCharacter(c,first,check,draw,signal);
}
