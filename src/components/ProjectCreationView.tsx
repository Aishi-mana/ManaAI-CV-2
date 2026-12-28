import {useState} from 'react';
import {invoke} from '@tauri-apps/api/core';
import {inTauri} from '../core/useLlama';
import {projectCreationIllustrationPrompt,projectCreationSvg,sharedPagePuzzlePairs,type ProjectCreation} from '../core/projectCreations';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {ImageAttachment} from '../core/vision';
import ExportNotice from './ExportNotice';
import SharedPageGame from './SharedPageGame';
import SharedPageOrderGame from './SharedPageOrderGame';
import ResidentPuzzleGame from './ResidentPuzzleGame';
import ImageGenerationDrawer from './ImageGenerationDrawer';

export default function ProjectCreationView({creation,owner,illustrationAvailable=false,beforeGenerate,onSaveIllustration,onRemoveIllustration}:{creation:ProjectCreation;owner:TownCharacter;illustrationAvailable?:boolean;beforeGenerate?:(cpu:boolean,signal:AbortSignal)=>Promise<()=>Promise<void>>;onSaveIllustration?:(creation:ProjectCreation,image:ImageAttachment)=>void|Promise<void>;onRemoveIllustration?:(creation:ProjectCreation)=>void|Promise<void>}){
 const [working,setWorking]=useState(false),[status,setStatus]=useState(''),[path,setPath]=useState(''),[playing,setPlaying]=useState(false),[orderPlaying,setOrderPlaying]=useState(false),[makingIllustration,setMakingIllustration]=useState(false),[removingIllustration,setRemovingIllustration]=useState(false);
 const svg=projectCreationSvg(creation,townCharacterName(owner));
 const puzzlePairs=sharedPagePuzzlePairs(creation);
 async function exportCreation(){
  if(working)return;setWorking(true);setStatus('');setPath('');
  try{
   const exportSvg=projectCreationSvg(creation,townCharacterName(owner),{includeGeneratedImage:true});
   if(inTauri)setPath(await invoke<string>('export_town_creation',{content:exportSvg}));
   else{const url=URL.createObjectURL(new Blob([exportSvg],{type:'image/svg+xml'}));const link=document.createElement('a');link.href=url;link.download=`manaverse-${owner}-${creation.kind}.svg`;link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus('Complete creation downloaded.');}
  }catch(error){setStatus(`Could not export: ${String(error)}`);}finally{setWorking(false);}
 }
 async function removeIllustration(){if(!onRemoveIllustration||removingIllustration)return;setRemovingIllustration(true);try{await onRemoveIllustration(creation);}catch(error){setStatus(`Could not remove artwork: ${String(error)}`);}finally{setRemovingIllustration(false);}}
 return <section className="project-creation" aria-label={`Saved creation: ${creation.title}`}>
  <h4>{creation.title}</h4>{creation.credits&&<p>Created together by {creation.credits.map(townCharacterName).join(' & ')}</p>}
  {creation.illustration?<img src={creation.illustration.dataUrl} alt={`Generated illustration for ${creation.title}`}/>:<img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={`${creation.kind} illustration: ${creation.design}`}/>}
  {creation.illustration?<><p className="hint-soft">Optional generated artwork · saved with this project and included in the complete page export.</p><a className="btn" href={creation.illustration.dataUrl} download={`manaverse-${owner}-${creation.kind}-artwork.jpg`}>Download artwork</a>{onRemoveIllustration&&<button type="button" className="btn" disabled={removingIllustration} onClick={()=>void removeIllustration()}>{removingIllustration?'Removing…':'Remove optional artwork'}</button>}</>:onSaveIllustration&&<><button type="button" className="btn" disabled={!illustrationAvailable||makingIllustration} onClick={()=>setMakingIllustration(true)}>Create an optional illustration</button>{!illustrationAvailable&&<p className="hint-soft">Picture creation is available when the local image model is ready.</p>}{makingIllustration&&<ImageGenerationDrawer inline initialRequest={{prompt:projectCreationIllustrationPrompt(creation)}} available={illustrationAvailable} beforeGenerate={beforeGenerate} saveLabel="Attach to this project" savedLabel="Attached to project" saveHelpText="Review the picture above first. Attaching it leaves the project text and original illustration unchanged." onSave={image=>onSaveIllustration(creation,image)} onClose={()=>setMakingIllustration(false)}/>}</>}
  <div className="project-creation-transcript">{creation.lines.map((line,index)=><p key={index}>{line}</p>)}</div>
  <p className="hint-soft">{creation.game?'A resident-authored digital puzzle with an app-drawn workshop illustration.':creation.format==='story-strip'?'An imagined digital story strip. Each credited resident contributed one fictional scene, shown in order.':'AI-written digital page with a simple illustrated design.'}</p>
  {creation.game&&<ResidentPuzzleGame key={creation.projectId} puzzle={creation.game} title={creation.title} owner={townCharacterName(owner)}/>}
  {puzzlePairs.length>=2&&<><button type="button" className="btn" aria-expanded={playing} onClick={()=>setPlaying(value=>!value)}>{playing?'Close matching game':'Play contributor matching game'}</button>{playing&&<SharedPageGame key={creation.projectId} pairs={puzzlePairs} title={creation.title}/>}</>}
  {puzzlePairs.length>=2&&<><button type="button" className="btn" aria-expanded={orderPlaying} onClick={()=>setOrderPlaying(value=>!value)}>{orderPlaying?'Close order game':'Play page order game'}</button>{orderPlaying&&<SharedPageOrderGame key={`${creation.projectId}-order`} pairs={puzzlePairs} title={creation.title}/>}</>}
  <button type="button" className="btn" disabled={working} onClick={()=>void exportCreation()}>{working?'Saving…':creation.game?'Export illustration':'Export creation'}</button>
  <ExportNotice status={status} path={path}/>
 </section>;
}
