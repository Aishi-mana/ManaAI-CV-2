import {imageSession} from '../core/imageSession';
import {chooseReadyImageModel,explainImageFailure,imageProgressStalled} from '../core/imageReliability';

import {useEffect,useRef,useState} from 'react';

import {invoke} from '@tauri-apps/api/core';

import {imageGenerationRequest,isQwenModel,qwenArtworkPrompt,pictureModelDimensions,pictureModelReady,freshPictureSeed,clothingOnlyPrompt,clothingOnlyNegative,outfitQualityDefaults,clothingNegative,initialClothingEdit,isClothingChange,avatarPicturePrompt,pictureDetails,type ImageGenerationRequest,type ChatPictureRequest} from '../core/imageGeneration';

import {prepareImage,type ImageAttachment} from '../core/vision';

interface Model{name:string;kind:string}

interface Discovery{models:Model[];engineReady:boolean;netaReady:boolean;qwenReady?:boolean;qwenReferenceReady?:boolean;folder:string}

interface Props{reviewArt?:(image:ImageAttachment,request:ImageGenerationRequest,signal:AbortSignal)=>Promise<{image:ImageAttachment;note:string;prompt?:string}>;prepareReferences?:(signal:AbortSignal)=>Promise<{reference:string;referenceImages:string[]}>;objectDimensions?:{width:number;height:number};prepareObjectReference?:(signal:AbortSignal)=>Promise<string>;showSave?:boolean;saveLabel?:string;savedLabel?:string;saveHelpText?:string;onStopped?:()=>void;onFailure?:(error:string)=>void;embedded?:boolean;onPrototype?:(image:ImageAttachment)=>void;beforeGenerate?:(cpu:boolean,signal:AbortSignal)=>Promise<()=>Promise<void>>;prepareClothingMask?:(signal:AbortSignal,keepAccessories?:boolean)=>Promise<string>;prepareReference?:(signal:AbortSignal,clothingEdit?:boolean,keepAccessories?:boolean,garmentPrompt?:string)=>Promise<string>;autoGenerate?:boolean;inline?:boolean;initialRequest?:ChatPictureRequest;onGenerated?:(image:ImageAttachment,review?:{note:string;prompt?:string})=>void;available:boolean;onClose:()=>void;onSave:(image:ImageAttachment)=>void|Promise<void>}

export default function ImageGenerationDrawer({reviewArt,prepareReferences,objectDimensions,prepareObjectReference,showSave=true,saveLabel='Save to image library',savedLabel='Saved to image library',saveHelpText,onStopped,onFailure,available,onClose,onSave,initialRequest,onGenerated,inline=false,embedded=false,prepareReference,prepareClothingMask,beforeGenerate,onPrototype,autoGenerate=true}:Props){

 const [discovery,setDiscovery]=useState<Discovery>(),[request,setRequest]=useState<ImageGenerationRequest>({model:'',prompt:initialRequest?.prompt??'',negative:initialRequest?.negative??'blurry, low quality, watermark',width:512,height:512,steps:20,cfg:7,seed:42,cpu:false,referenceStrength:initialClothingEdit(initialRequest)?.8:.45}),[running,setRunning]=useState(false),[status,setStatus]=useState('Finding local checkpoints…'),[error,setError]=useState(''),[result,setResult]=useState<ImageAttachment>(),[path,setPath]=useState(''),[saved,setSaved]=useState(false);

 const [qwenReferenceSource,setQwenReferenceSource]=useState<'sheet'|'avatar'>(initialRequest?.qwenReferenceSource??(prepareReference?'avatar':'sheet'));
 const [keepSeed,setKeepSeed]=useState(false);

 const [clothingOnly,setClothingOnly]=useState(initialRequest?.clothingOnly??false);

 const [keepAccessories,setKeepAccessories]=useState(false);

 const [clothingEdit,setClothingEdit]=useState(initialClothingEdit(initialRequest));

 const [referenceEnabled,setReferenceEnabled]=useState(initialRequest?.referenceAvatar??false);

 const referenceController=useRef<AbortController|null>(null);

 const session=useRef<ReturnType<typeof imageSession>|undefined>(undefined);

 const autoStarted=useRef(false);

 const alive=useRef(true),job=useRef(''),token=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);

 useEffect(()=>{alive.current=true;void invoke<Discovery>('image_generation_discover').then(d=>{if(!alive.current)return;setDiscovery(d);const chosen=chooseReadyImageModel(d,initialRequest);
 setRequest(r=>({...r,model:chosen?.name??'',...(objectDimensions??pictureModelDimensions(chosen?.kind??'',referenceEnabled)),...outfitQualityDefaults(chosen?.name??'',referenceEnabled&&clothingEdit,request.prompt),...(reviewArt?{width:768,height:1024,steps:28}:{})}));if((initialRequest?.backend||autoGenerate&&initialRequest)&&(!chosen||!pictureModelReady(chosen.kind,d)))setError('The requested image model is not available. Use More → Create picture to choose an installed supported model.');setStatus('Ready. Models load only when you generate.');}).catch(e=>{if(alive.current)setError(explainImageFailure(e,false));});return ()=>{alive.current=false;token.current++;referenceController.current?.abort();clearTimeout(timer.current);void session.current?.stop().catch(()=>{});};},[]);

 async function stop(){token.current++;referenceController.current?.abort();clearTimeout(timer.current);try{await session.current?.stop();if(alive.current)setStatus('Stopped. Chat model is being restored if it was paused.');}catch(e){if(alive.current)setError(explainImageFailure(e,request.cpu));}finally{if(alive.current){setRunning(false);onStopped?.();}}}

 async function generate(cpu=request.cpu){let clean:ImageGenerationRequest;try{clean=imageGenerationRequest({...request,cpu,seed:keepSeed?request.seed:freshPictureSeed(request.seed)});setRequest(r=>({...r,seed:clean.seed}));}catch(e){setError(String(e));return;}const run=++token.current;setError('');setResult(undefined);setSaved(false);setPath('');setRunning(true);setStatus('Starting local image job…');

  try{

    if(prepareObjectReference){
      const controller=new AbortController();referenceController.current=controller;
      const reference=await prepareObjectReference(controller.signal);
      if(!alive.current||run!==token.current||controller.signal.aborted)return;
      clean=imageGenerationRequest({...clean,reference});
    }
    else if(isQwenModel(clean.model)){
      const referenced=referenceEnabled&&!clothingOnly;let reference:string|undefined;let referenceImages:string[]|undefined;
      if(referenced&&qwenReferenceSource==='sheet'&&!discovery?.qwenReferenceReady)throw Error('Mana’s turnaround sheet is missing. Choose her current avatar or restore the sheet.');
      if(referenced&&qwenReferenceSource==='avatar'){
        if(!prepareReference&&!prepareReferences)throw Error('Mana’s current avatar is unavailable. Open her avatar first or choose the turnaround sheet.');
        const controller=new AbortController();referenceController.current=controller;
        if(prepareReferences){const pack=await prepareReferences(controller.signal);reference=pack.reference;referenceImages=pack.referenceImages;}else reference=await prepareReference!(controller.signal,false,true);
        if(!alive.current||run!==token.current||controller.signal.aborted)return;
      }
      clean=imageGenerationRequest({...clean,characterReference:referenced&&qwenReferenceSource==='sheet',...(reference?{reference}:{}),...(referenceImages?.length?{referenceImages}:{}),prompt:clothingOnly?clothingOnlyPrompt(clean.prompt,clean.model):qwenArtworkPrompt(clean.prompt,referenced,qwenReferenceSource,initialRequest?.referenceCast,initialRequest?.referenceMode==='separate-cast'&&!!referenceImages?.length),negative:clothingOnly?clothingOnlyNegative(clean.negative):clean.negative});
    }

    else if(clothingOnly){clean=imageGenerationRequest({...clean,prompt:clothingOnlyPrompt(clean.prompt,clean.model),negative:clothingOnlyNegative(clean.negative)});}

    else if(referenceEnabled){if(!prepareReference)throw Error('Mana’s avatar reference is unavailable. Open her avatar first or turn off the reference option.');const controller=new AbortController();referenceController.current=controller;const reference=await prepareReference(controller.signal,clothingEdit,!clothingEdit||keepAccessories,clean.prompt);if(!alive.current||run!==token.current||controller.signal.aborted)return;const referenceMask=clothingEdit?await prepareClothingMask?.(controller.signal,keepAccessories):undefined;if(clothingEdit&&!referenceMask)throw Error('A separate clothing layer is needed for clothing-only edits. Turn off clothing-only editing to use general reference variation.');if(!alive.current||run!==token.current||controller.signal.aborted)return;clean=imageGenerationRequest({...clean,reference,...(referenceMask?{referenceMask}:{}),prompt:avatarPicturePrompt(clean.prompt,clothingEdit,clean.model,initialRequest?.scenePrompt),negative:clothingEdit?clothingNegative(clean.prompt,clean.negative,clean.model):clean.negative});}

    const owned=imageSession(()=>invoke<string>('image_generation_start',{request:clean}),id=>invoke('image_generation_stop',{jobId:id}),async signal=>{setStatus(clean.cpu?'Starting CPU image job…':'Making room on the GPU for your picture…');return beforeGenerate?beforeGenerate(clean.cpu,signal):async()=>{};});session.current=owned;const id=await owned.start();if(!id||!alive.current||run!==token.current){await owned.stop();return;}job.current=id;

   let lastProgressAt=Date.now(),lastPollAt=lastProgressAt,progressKey='';
   const poll=async()=>{try{const p=await invoke<{stage:string;step?:number;total?:number;error?:string;path?:string}>('image_generation_poll',{jobId:id});if(!alive.current||run!==token.current)return;
   const now=Date.now(),key=p.stage+':'+(p.step??'');
   // Sleeping or backgrounded laptops suspend browser timers; don't mistake
   // that gap for a stalled GPU. Measure only continuous active polling.
   if(key!==progressKey||now-lastPollAt>60_000){progressKey=key;lastProgressAt=now;}
   lastPollAt=now;
   if(p.stage==='stopped')throw Error('Image generation was stopped.');
   if(p.stage==='error')throw Error(p.error||'Image generation failed.');
   if(imageProgressStalled(lastProgressAt,now,clean.cpu))
     throw Error('The local image job has made no progress for too long and was stopped to free its resources.');
   if(p.stage==='ready'){const bytes=await invoke<ArrayBuffer>('image_generation_result',{jobId:id});const file=new File([new Uint8Array(bytes)],'Mana-'+clean.model.replace('.safetensors','').slice(0,120)+'-'+clean.seed+'.jpg',{type:'image/jpeg'}),dataUrl=await prepareImage(file);if(!alive.current||run!==token.current)return;const image:ImageAttachment={filename:file.name,dataUrl,origin:{jobId:id,model:clean.model,seed:clean.seed,reference:clean.reference?'avatar':clean.characterReference?'turnaround':'none'}};const review=await reviewArt?.(image,clean,owned.signal);
   if(!alive.current||run!==token.current)return;
   const selectedArt=review?.image??image;
   setResult(selectedArt);await owned.complete();if(!alive.current||run!==token.current)return;onGenerated?.(selectedArt,review);setPath(p.path??'');setRunning(false);setStatus(showSave?'Image ready. Save it to your image library if you like it.':'Image ready. Preparing room artwork...');return;}setStatus((p.stage==='encoding'||p.stage==='encoding_reference')?'Reading description and reference...':p.stage==='sampling'?`Drawing · ${p.step}/${p.total} steps`:(p.stage==='decoding'||p.stage==='finishing')?'Finishing image…':'Loading model / drawing…');timer.current=setTimeout(()=>void poll(),1000);}catch(e){await owned.stop().catch(()=>{});if(alive.current&&run===token.current){setError(explainImageFailure(e,clean.cpu));setRunning(false);}}};void poll();

  }catch(e){await session.current?.stop().catch(()=>{});if(alive.current&&run===token.current){setError(explainImageFailure(e,clean.cpu));setRunning(false);}}

 }

 // A diary GPU handoff can be retried without discarding the selected entry.
 const blockedDiary=inline&&initialRequest?.scenePrompt===true&&/started outside Mana|external chat server/i.test(error);
 useEffect(()=>{if(error&&!blockedDiary)onFailure?.(error);},[error,blockedDiary]);
 const selected=discovery?.models.find(m=>m.name===request.model),supported=selected&&pictureModelReady(selected.kind,discovery!),qwen=isQwenModel(request.model);

 useEffect(()=>{if(autoGenerate&&initialRequest&&discovery&&available&&supported&&!autoStarted.current){autoStarted.current=true;void generate();}},[autoGenerate,initialRequest,discovery,available,supported]);

 if(inline)return <section className="chat-picture-job" aria-label="Picture generation"><strong>Creating your picture</strong>{!clothingOnly&&referenceEnabled&&<p className="hint-soft">{qwen?(qwenReferenceSource==='avatar'?(initialRequest?.referenceCast?`Using references for ${initialRequest.referenceCast.join(', ')}`:'Using current avatar - new artwork'):'Using turnaround sheet - new artwork'):<>Using Mana’s current avatar {clothingEdit?' - clothing-only edit ':''} - variation {request.referenceStrength??.45}</>}</p>}{request.model&&<p className="hint-soft">Model: {request.model.replace(/\.safetensors$/,'')} · Seed: {request.seed}</p>}{blockedDiary?<div role="alert">
  <p>Illustration paused. Another chat server is using the GPU. Mana cannot pause it from this session.</p>
  <p>{qwen?'This Qwen illustration needs the GPU. ':''}Retry after the other server closes, or dismiss to keep the diary unchanged.</p>
  <button className="btn primary" disabled={!available||running} onClick={()=>void generate(false)}>Retry GPU</button>
  {selected?.kind==='sdxl'&&<button className="btn" disabled={!available||running} onClick={()=>void generate(true)}>Use CPU instead (slow)</button>}
 </div>:<p role="status">{status}</p>}{error&&!blockedDiary&&<p role="alert" className="msg-error">{error}</p>}{running?<button className="btn" onClick={()=>void stop()}>Stop generation</button>:<button className="btn" onClick={onClose}>Dismiss</button>}{result&&<><img src={result.dataUrl} alt="Generated picture preview" style={{display:'block',width:'100%',maxWidth:480,borderRadius:12}}/>{showSave&&<><button className="btn" disabled={saved} onClick={async()=>{try{await onSave(result);setSaved(true);}catch(e){setError(String(e));}}}>{saved?savedLabel:saveLabel}</button>{saveHelpText&&<p className="hint-soft">{saveHelpText}</p>}</>}</>}</section>;

 return <>{!embedded&&<div className="scrim" onClick={onClose}/>}<section className={embedded?"atelier-design":"drawer image-generation"} role={embedded?undefined:"dialog"} aria-label={embedded?"Design an outfit":"Create a picture"}><header className="drawer-head"><h2>{embedded?"Design an outfit":"Create a picture"}</h2>{!embedded&&<button className="btn" onClick={onClose}>Close</button>}</header><div className="drawer-body"><p className="hint-soft">Local Stable Diffusion, NetaYume and Qwen artwork. No ComfyUI window/server or downloads needed. Each job releases its model when finished.</p><fieldset disabled={running} style={{border:0,padding:0,minWidth:0}}><label className="field">Image model<select value={request.model} onChange={e=>{const m=discovery?.models.find(m=>m.name===e.target.value);setRequest(r=>({...r,model:e.target.value,...pictureModelDimensions(m?.kind??'',referenceEnabled),cpu:m?.kind==='qwen'?false:r.cpu,...outfitQualityDefaults(m?.name??'',referenceEnabled&&clothingEdit,request.prompt)}));}}><option value="">Choose a checkpoint…</option>{(['qwen','neta','sdxl','sd1','unsupported'] as const).map(kind=><optgroup key={kind} label={({qwen:'Qwen · reference artwork',neta:'NetaYume',sdxl:'SDXL · Animagine / Illustrious',sd1:'Stable Diffusion · Photon',unsupported:'Other checkpoints'})[kind]}>{discovery?.models.filter(m=>m.kind===kind).map(m=><option key={m.name} value={m.name} disabled={!pictureModelReady(m.kind,discovery!)}>{m.name}{pictureModelReady(m.kind,discovery!)?'':' · unavailable'}</option>)}</optgroup>)}</select></label><label className="field">Describe your picture<textarea rows={4} maxLength={1500} value={request.prompt} onChange={e=>{const prompt=e.target.value;setRequest(r=>({...r,prompt}));if(!initialRequest?.scenePrompt&&isClothingChange(prompt)&&!clothingEdit){setClothingEdit(true);setRequest(r=>({...r,...outfitQualityDefaults(r.model,true,prompt)}));}}}/></label><label className="check"><input type="checkbox" checked={clothingOnly} onChange={e=>setClothingOnly(e.target.checked)}/>Generate clothing only (no person)</label>{clothingOnly&&<p className="hint-soft">Generates a garment on a plain background. Use the Atelier to remove the background and align it on her body.</p>}{!clothingOnly&&(qwen||prepareReference)&&<label className="check"><input type="checkbox" checked={referenceEnabled} onChange={e=>setReferenceEnabled(e.target.checked)}/>{qwen?'Use a character reference':'Use Mana’s current avatar as a starting image'}</label>}{qwen&&!clothingOnly&&referenceEnabled&&<label className="field">Character reference<select value={qwenReferenceSource} onChange={e=>setQwenReferenceSource(e.target.value as 'sheet'|'avatar')}><option value="sheet">Mana turnaround sheet</option><option value="avatar" disabled={!prepareReference}>Current avatar (selected outfit and accessories)</option></select></label>}{!clothingOnly&&referenceEnabled&&<p className="hint-soft">{qwen?'Qwen draws a fresh artwork using the selected reference. Current avatar is recommended: it follows her equipped hair, clothing and accessories. Her appearance stays the same unless you request a change; poses and scenery can vary. Four steps and guidance 1 match the tested workflow.':'Uses a detailed portrait reference and preserves her features where possible. Results may still change her features. Outfit designs are concept pictures; they are not wearable avatar layers.'}</p>}{!qwen&&!clothingOnly&&referenceEnabled&&prepareClothingMask&&<label className="check"><input type="checkbox" checked={clothingEdit} onChange={e=>{setClothingEdit(e.target.checked);setRequest(r=>({...r,...outfitQualityDefaults(r.model,e.target.checked,r.prompt)}));}}/>Edit clothing region only (protect face and hair)</label>}{!qwen&&!clothingOnly&&referenceEnabled&&clothingEdit&&<label className="check"><input type="checkbox" checked={keepAccessories} onChange={e=>setKeepAccessories(e.target.checked)}/>Keep current accessories in the outfit design</label>}{!qwen&&!clothingOnly&&referenceEnabled&&clothingEdit&&<p className="hint-soft">Clothing can change more strongly inside its edit area. Face and hair outside that area stay close to the original. This mode keeps the original pose.</p>}{!qwen&&!clothingOnly&&referenceEnabled&&<label className="field">Reference variation · {request.referenceStrength??.45}<input type="range" min={.2} max={.8} step={.01} value={request.referenceStrength??.45} onChange={e=>setRequest(r=>({...r,referenceStrength:Number(e.target.value)}))}/><span className="hint-soft">Lower keeps more resemblance; higher allows larger outfit and pose changes.</span></label>}<details><summary>Image settings</summary><label className="field">Avoid<textarea rows={2} maxLength={1500} value={request.negative} onChange={e=>setRequest(r=>({...r,negative:e.target.value}))}/></label><div className="grid2">{(['width','height','steps','cfg','seed'] as const).map(key=><label className="field" key={key}>{({width:'Width',height:'Height',steps:'Steps',cfg:'Guidance',seed:'Seed'})[key]}<input type="number" value={request[key]} min={key==='seed'?0:key==='width'||key==='height'?128:1} max={key==='seed'?4294967295:key==='steps'?50:key==='cfg'?15:qwen?1280:1024} step={key==='width'||key==='height'?(qwen?16:64):key==='cfg'?.5:1} onChange={e=>{if(key==='seed')setKeepSeed(true);setRequest(r=>({...r,[key]:Number(e.target.value)}));}}/></label>)}</div><label className="check"><input type="checkbox" checked={keepSeed} onChange={e=>setKeepSeed(e.target.checked)}/>Keep seed to repeat this result</label><label className="check"><input type="checkbox" disabled={qwen} checked={request.cpu} onChange={e=>setRequest(r=>({...r,cpu:e.target.checked}))}/>Use CPU instead of GPU (slower, leaves GPU memory for chat)</label></details></fieldset><div className="builder-actions"><button className="btn primary" disabled={!available||running||!supported||!request.prompt.trim()} onClick={()=>void generate()}>Generate picture</button>{running&&<button className="btn" onClick={()=>void stop()}>Stop</button>}</div><p role="status" className="hint-soft">{status}</p>{error&&<pre role="alert" className="msg-error" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{error}</pre>}{result&&<section>{onPrototype&&<button className="btn" onClick={()=>onPrototype(result)}>{embedded?"Use picture in Make":"Open in Atelier"}</button>}<p className="hint-soft">{pictureDetails(result.filename)}</p><img src={result.dataUrl} alt="Generated picture" style={{width:'100%',borderRadius:12}}/><button className="btn" disabled={saved||!available} onClick={async()=>{try{await onSave(result);setSaved(true);}catch(e){setError(String(e));}}}>{saved?'Saved to image library':'Save to image library'}</button>{path&&<label className="field">Original image on disk<input readOnly value={path} onFocus={e=>e.target.select()}/></label>}<p className="hint-soft">The original and generation settings are saved together on disk. Saving to the library keeps a smaller copy in backups.</p></section>}</div></section></>;

}



