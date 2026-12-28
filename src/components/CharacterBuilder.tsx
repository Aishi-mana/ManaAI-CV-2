import {useEffect,useRef,useState,type PointerEvent,type KeyboardEvent,type CSSProperties} from 'react';

import ModularCharacterSprite from './ModularCharacterSprite';

import PartPixelEditor from './PartPixelEditor';
import LayerDragHandle from './LayerDragHandle';

import {croppedPartAttachment,identityPixelFrame,type PartPixelDocument} from '../core/partPixelEditor';

import {MAX_CHARACTER_OUTFITS,builderLocalDelta,characterBones,characterSlots,editProjectLayer,loadCharacterBuilder,moveProjectLayers,newCharacterProject,reorderBuilderLayer,resizeBuilderPart,sampleCharacterAnimation,saveCharacterBuilder,validCharacterProject,type CharacterProject,type CharacterAnimation} from '../core/characterBuilder';

import {modularCharacterPrototypes} from '../core/modularCharacters';

import {modularLayers,sampleModularPose,type CharacterBone,type CharacterLayerSlot,type CharacterLayer,type BoneTransform} from '../core/modularCharacter';

import {townActorIds,townActors} from '../core/townCharacters';

import {flushPersistence} from '../core/persistence';
import {loadAvatarConfig} from '../core/avatar';
import {addGeneratedManaHair,addGeneratedManaHeadset,addGeneratedManaGlasses,addGeneratedManaRoseBow,addGeneratedManaBloomClip,addGeneratedManaSoftBob,addGeneratedManaTwinTails,addGeneratedManaSilverWaves,addGeneratedManaKimonoHair,addGeneratedManaDefaultOutfit,addGeneratedManaCloudSailor,addGeneratedManaCloudSailorOne,addGeneratedManaSummerOutfit,addGeneratedManaKimonoOutfit,addGeneratedManaLavenderMist} from '../core/characterBuilder';
import {appearanceCategories,resolveCharacterAppearance,type AppearanceCategory} from '../core/characterAppearance';
import {linkRemainingManaOutfits} from '../core/characterBuilder';
import {characterTownActions} from '../core/characterBuilder';



const boneNames:Record<CharacterBone,string>={root:'Body',head:'Head',nearArm:'Front arm',farArm:'Back arm',nearLeg:'Front leg',farLeg:'Back leg'};

const slotNames:Record<CharacterLayerSlot,string>={head:'Head and hair',backHair:'Back hair',frontHair:'Front hair',ahoge:'Ahoge',hairClip:'Hair clip / accessory',body:'Covered base body',nearArm:'Front arm',farArm:'Back arm',nearLeg:'Front leg',farLeg:'Back leg',dress:'Dress / one-piece',bottom:'Skirt / shorts',top:'Top / cardigan',nearSleeve:'Front sleeve',farSleeve:'Back sleeve',nearShoe:'Front shoe',farShoe:'Back shoe',headwear:'Hat',facewear:'Glasses',hairBow:'Hair bow',hairFlower:'Flower clip',heldProp:'Held object',waterStream:'Water stream',sketchPencil:'Sketching pencil'};

const identitySlots:CharacterLayerSlot[]=['head','backHair','frontHair','ahoge','body','nearArm','farArm','nearLeg','farLeg'];

const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v));



export default function CharacterBuilder({onClose}:{onClose:()=>void}){

 const [library,setLibrary]=useState(loadCharacterBuilder),latest=useRef(library);latest.current=library;
 const [appearancePreview,setAppearancePreview]=useState(false),[equipped,setEquipped]=useState(loadAvatarConfig);

 const project=library.projects.find(p=>p.id===library.selected)??library.projects[0],rig=project.character;

 const [slot,setSlot]=useState<CharacterLayerSlot>('head'),[bone,setBone]=useState<CharacterBone>('head'),[mode,setMode]=useState<'fit'|'animate'>('fit');
 const [selectedSlots,setSelectedSlots]=useState<CharacterLayerSlot[]>(['head']);

 const [clipId,setClipId]=useState('walk'),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false),[still,setStill]=useState(true),[baseOnly,setBaseOnly]=useState(false),[guides,setGuides]=useState(true),[blink,setBlink]=useState(false);

 const [hidden,setHidden]=useState<CharacterLayerSlot[]>([]),[draftPose,setDraftPose]=useState<Partial<Record<CharacterBone,BoneTransform>>>({}),[status,setStatus]=useState('Builder projects stay separate from the town until the template is approved.'),[dirty,setDirty]=useState(false);

 const [newResident,setNewResident]=useState('mana'),[addSlot,setAddSlot]=useState<CharacterLayerSlot>('headwear'),[lockedRatio,setLockedRatio]=useState(true);

 const [pixelPart,setPixelPart]=useState<{project:string;slot:CharacterLayerSlot}>();

 const [previewZoom,setPreviewZoom]=useState(1),[leftWidth,setLeftWidth]=useState(250),[rightWidth,setRightWidth]=useState(270);
 const panelDrag=useRef<{side:'left'|'right';x:number;width:number}|undefined>(undefined),previewViewport=useRef<HTMLDivElement>(null);
 const [fitSize,setFitSize]=useState(400);
 useEffect(()=>{const el=previewViewport.current;if(!el)return;const resize=()=>setFitSize(Math.max(100,Math.min(el.clientWidth-24,el.clientHeight-24)));resize();const observer=new ResizeObserver(resize);observer.observe(el);return()=>observer.disconnect();},[]);
 const history=useRef<CharacterProject[]>([]),redo=useRef<CharacterProject[]>([]),[,refreshHistory]=useState(0);

 const partFile=useRef<HTMLInputElement>(null),blinkFile=useRef<HTMLInputElement>(null),projectFile=useRef<HTMLInputElement>(null),stage=useRef<HTMLDivElement>(null);

 const drag=useRef<{rotation?:{cx:number;cy:number;start:number;angle:number};resize?:boolean;slot?:CharacterLayerSlot;slots?:CharacterLayerSlot[];bone?:CharacterBone;x:number;y:number;startX:number;startY:number;scale:number;angle:number;project:CharacterProject;pose:Record<CharacterBone,BoneTransform>}|undefined>(undefined);

 const clip=project.animations.find(c=>c.id===clipId)??project.animations[0],sample=still?sampleModularPose(rig,false):sampleCharacterAnimation(rig,clip,frame),pose={...sample,...draftPose};

 const layers=modularLayers(rig,project.outfit),layer=layers.find(l=>l.slot===slot);
 const matched=appearancePreview?resolveCharacterAppearance(rig,project.appearanceMatches??{},equipped):undefined;
 function matchAppearance(category:AppearanceCategory,id:string|undefined,target:string){
  const previous=project.appearanceMatches?.[category]??{items:{}};
  const next={...previous,items:{...previous.items}};
  if(id===undefined){if(target)next.default=target;else delete next.default;}
  else if(target)next.items[id]=target;else delete next.items[id];
  replaceProject({...project,appearanceMatches:{...project.appearanceMatches,[category]:next}});
 }
 useEffect(()=>{setSelectedSlots(['head']);setSlot('head');drag.current=undefined;},[project.id,project.outfit]);
 function chooseLayer(part:CharacterLayerSlot,extend=false){
  const next=extend?(selectedSlots.includes(part)?selectedSlots.filter(s=>s!==part):[...selectedSlots,part]):[part];
  setSelectedSlots(next);setSlot(next.includes(part)?part:next[next.length-1]??part);
 }

 useEffect(()=>{if(!playing||document.visibilityState==='hidden'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;

  const timer=window.setInterval(()=>{if(document.visibilityState==='visible')setFrame(f=>(f+1)%16)},clip.frameMs);return()=>clearInterval(timer);

 },[playing,clip.frameMs]);

 useEffect(()=>{setDraftPose({});},[frame,clip.id]);

 function replaceProject(next:CharacterProject,record=true){

  const current=latest.current.projects.find(p=>p.id===next.id);if(record&&current){history.current=[...history.current.slice(-29),current];redo.current=[];}

  setLibrary(v=>({...v,projects:v.projects.map(p=>p.id===next.id?next:p)}));setDirty(true);setStatus('Unsaved changes');refreshHistory(n=>n+1);

 }

 function resetView(){setPlaying(false);setStill(true);setFrame(0);setDraftPose({});setHidden([]);history.current=[];redo.current=[];refreshHistory(n=>n+1);}

 function changeLayer(update:(l:CharacterLayer)=>CharacterLayer){replaceProject(editProjectLayer(project,slot,update));}
 function nudgeLayers(dx:number,dy:number,record=true){
  if(mode!=='fit'||appearancePreview||pixelPart||!selectedSlots.length)return;
  setPlaying(false);
  replaceProject(moveProjectLayers(project,selectedSlots,dx,dy,pose),record);
 }
 function arrowMove(event:KeyboardEvent<HTMLElement>){
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||mode!=='fit'||appearancePreview||pixelPart)return;
  const target=event.target as HTMLElement;
  if(target.closest('input,textarea,select,[contenteditable="true"],[role="separator"],[role="slider"]'))return;
  const direction:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const delta=direction[event.key];if(!delta||!selectedSlots.length)return;
  event.preventDefault();event.stopPropagation();const step=event.shiftKey?10:1;
  nudgeLayers(delta[0]*step,delta[1]*step,!event.repeat);
 }

 function changeClip(update:(c:CharacterAnimation)=>CharacterAnimation){replaceProject({...project,animations:project.animations.map(c=>c.id===clip.id?update(c):c)});}

 async function save(close=false){try{saveCharacterBuilder(latest.current);await flushPersistence();setDirty(false);setStatus('Builder projects saved.');if(close)onClose();}catch(e){setStatus('Could not save: '+String(e));}}

 function undoEdit(forward=false){const from=forward?redo:history,to=forward?history:redo,next=from.current.pop();if(!next)return;to.current.push(project);replaceProject(next,false);}

 function createProject(){if(library.projects.length>=32){setStatus('Export a project before adding more.');return;}const p=newCharacterProject(newResident,townActors[newResident as keyof typeof townActors].name,true);p.id=newResident+'-'+uid();setLibrary(v=>({...v,projects:[...v.projects,p],selected:p.id}));setDirty(true);resetView();setStatus('New blank character. Add transparent parts to build their covered base and clothing.');}

 function addPart(){const existing=layers.find(l=>l.slot===addSlot);chooseLayer(addSlot);if(existing)return;

  const template=modularLayers(modularCharacterPrototypes.luna).find(l=>l.slot===addSlot),part:CharacterLayer=template?{...clone(template),image:'',blinkImage:undefined}:{slot:addSlot,image:'',order:6,attachment:{bone:['head','backHair','frontHair','ahoge','hairClip','headwear','facewear','hairBow','hairFlower'].includes(addSlot)?'head':'root',x:0,y:0,width:60,height:100}};

  const next=identitySlots.includes(addSlot)?{...rig,identity:[...rig.identity,part]}:{...rig,outfits:rig.outfits.map(o=>o.id===project.outfit?{...o,layers:[...o.layers,part]}:o)};

  replaceProject({...project,character:next});

 }

 async function importPart(file:File,asBlink=false){try{

  if(!['image/png','image/webp'].includes(file.type)||file.size>8_000_000)throw Error('Choose a PNG or WebP under 8 MB.');

  const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();if(im.naturalWidth>8192||im.naturalHeight>8192)throw Error('Image is too large.');const s=Math.min(1,1024/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*s));canvas.height=Math.max(1,Math.round(im.naturalHeight*s));canvas.getContext('2d')!.drawImage(im,0,0,canvas.width,canvas.height);const image=canvas.toDataURL('image/webp',.98);if(image.length>3_000_000)throw Error('This part is too large to save.');changeLayer(l=>asBlink?{...l,blinkImage:image}:{...l,image,originalImage:image,originalAttachment:undefined,pixelDocument:undefined,...(l.slot==='head'?{blinkImage:undefined}:{}),attachment:{...l.attachment,width:Math.max(1,Math.min(1000,l.attachment.height*canvas.width/canvas.height))}});setStatus('Part added. Drag it into place or use the position controls.');}finally{URL.revokeObjectURL(url);}

 }catch(e){setStatus(String(e));}}

 function exportProject(){const blob=new Blob([JSON.stringify({format:'mana-character-project',version:1,project},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=rig.name.replace(/[^\w -]/g,'')+'-character.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

 async function importProject(file:File){try{if(file.size>32_000_000)throw Error('Project exceeds 32 MB.');const raw=JSON.parse(await file.text()),p=raw.project??raw;if(!validCharacterProject(p))throw Error('This is not a valid covered-base character project.');if(library.projects.length>=32)throw Error('Project library is full.');const next=clone(p);next.id=p.character.id+'-'+uid();setLibrary(v=>({...v,projects:[...v.projects,next],selected:next.id}));setDirty(true);resetView();setStatus('Project imported as a separate copy.');}catch(e){setStatus('Import failed: '+String(e));}}

 function startDrag(event:PointerEvent<Element>,part?:CharacterLayerSlot,joint?:CharacterBone,resize=false,rotate=false){

  event.preventDefault();event.stopPropagation();setPlaying(false);
  if(part&&!resize&&!rotate&&(event.shiftKey||event.ctrlKey||event.metaKey)){chooseLayer(part,true);return;}
  const moving=part&&!resize&&!rotate?(selectedSlots.includes(part)?selectedSlots:[part]).filter(s=>layers.some(l=>l.slot===s)):undefined;
  if(part){if(resize||rotate||!selectedSlots.includes(part))chooseLayer(part);else setSlot(part);}if(joint)setBone(joint);

  const item=part?layers.find(l=>l.slot===part):undefined,b=joint??item?.attachment.bone??'root',at=item?.attachment??(mode==='animate'?pose[b]:rig.bones[b]);

  const rect=stage.current!.querySelector('svg.modular-character')!.getBoundingClientRect();drag.current={resize,slot:part,slots:moving,bone:joint,x:event.clientX,y:event.clientY,startX:at.x,startY:at.y,scale:443/rect.width,angle:item?pose[b].angle:0,project,pose};

  if(rotate&&item){const a=item.attachment,p=pose[b],r=p.angle*Math.PI/180,lx=a.x+a.width/2,ly=a.y+a.height/2,cx=rect.left+(p.x+lx*Math.cos(r)-ly*Math.sin(r))*rect.width/rig.canvas,cy=rect.top+(p.y+lx*Math.sin(r)+ly*Math.cos(r))*rect.width/rig.canvas;drag.current.rotation={cx,cy,start:Math.atan2(event.clientY-cy,event.clientX-cx),angle:a.angle??0};}
  history.current=[...history.current.slice(-29),project];redo.current=[];event.currentTarget.setPointerCapture(event.pointerId);

 }

 function moveDrag(event:PointerEvent<HTMLDivElement>){const d=drag.current;if(!d)return;const delta=builderLocalDelta((event.clientX-d.x)*d.scale,(event.clientY-d.y)*d.scale,d.angle),x=Math.max(-1000,Math.min(1000,d.startX+delta.x)),y=Math.max(-1000,Math.min(1000,d.startY+delta.y));

  if(d.rotation&&d.slot){const r=d.rotation,degrees=(Math.atan2(event.clientY-r.cy,event.clientX-r.cx)-r.start)*180/Math.PI;let angle=((r.angle+degrees+540)%360)-180;if(event.shiftKey)angle=Math.round(angle/15)*15;replaceProject(editProjectLayer(d.project,d.slot,l=>({...l,attachment:{...l.attachment,angle}})),false);return;}
  if(d.resize&&d.slot){replaceProject(editProjectLayer(d.project,d.slot,l=>{const a=l.attachment,local=builderLocalDelta(delta.x,delta.y,a.angle??0),axis=Math.abs(local.x/a.width)>=Math.abs(local.y/a.height)?'width':'height',resized=lockedRatio?resizeBuilderPart(l,axis,Math.max(1,Math.min(1000,a[axis]+(axis==='width'?local.x:local.y))),true):{...l,attachment:{...a,width:Math.max(1,Math.min(1000,a.width+local.x)),height:Math.max(1,Math.min(1000,a.height+local.y))}};const dw=(resized.attachment.width-a.width)/2,dh=(resized.attachment.height-a.height)/2,r=(a.angle??0)*Math.PI/180;return {...resized,attachment:{...resized.attachment,x:a.x+dw*Math.cos(r)-dh*Math.sin(r)-dw,y:a.y+dw*Math.sin(r)+dh*Math.cos(r)-dh}};}),false);return;}
  if(d.slots?.length){replaceProject(moveProjectLayers(d.project,d.slots,(event.clientX-d.x)*d.scale,(event.clientY-d.y)*d.scale,d.pose),false);return;}
  if(d.slot)replaceProject(editProjectLayer(d.project,d.slot,l=>({...l,attachment:{...l.attachment,x,y}})),false);

  else if(d.bone){if(mode==='animate')setDraftPose({...d.pose,[d.bone]:{...d.pose[d.bone],x,y}});else replaceProject({...d.project,character:{...d.project.character,bones:{...d.project.character.bones,[d.bone]:{...d.project.character.bones[d.bone],x,y}}}},false);}

 }

 function jointValue(key:'x'|'y'|'angle',value:number){setPlaying(false);if(mode==='animate')setDraftPose(v=>({...v,[bone]:{...pose[bone],[key]:value}}));else replaceProject({...project,character:{...rig,bones:{...rig.bones,[bone]:{...rig.bones[bone],[key]:value}}}});}

 function panelSeparator(side:'left'|'right'){const width=side==='left'?leftWidth:rightWidth,setWidth=side==='left'?setLeftWidth:setRightWidth;return <div className="builder-panel-separator" role="separator" aria-label={`Resize ${side==='left'?'parts':'inspector'} panel`} aria-orientation="vertical" aria-valuemin={170} aria-valuemax={480} aria-valuenow={width} tabIndex={0} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setWidth(v=>Math.max(170,Math.min(480,v+(e.key==='ArrowRight'?1:-1)*(side==='left'?1:-1)*20)));}}} onPointerDown={e=>{e.preventDefault();panelDrag.current={side,x:e.clientX,width};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const d=panelDrag.current;if(d?.side===side)setWidth(Math.max(170,Math.min(480,d.width+(e.clientX-d.x)*(side==='left'?1:-1))));}} onPointerUp={()=>{panelDrag.current=undefined;}} onPointerCancel={()=>{panelDrag.current=undefined;}}/>;}
 const number=(label:string,value:number,onChange:(n:number)=>void,min=-1000,max=1000)=><label className="character-builder-number">{label}<input type="number" aria-label={label} value={Math.round(value*100)/100} min={min} max={max} step="1" onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n))onChange(Math.max(min,Math.min(max,n)));}}/></label>;

 return <section className="character-builder" role="dialog" aria-label="Character builder" tabIndex={-1} onKeyDown={arrowMove} onPointerDownCapture={e=>{if(!pixelPart&&(e.target as Element).closest('svg'))e.currentTarget.focus({preventScroll:true});}}>

  {pixelPart&&(()=>{const p=library.projects.find(p=>p.id===pixelPart.project)!,part=modularLayers(p.character,p.outfit).find(l=>l.slot===pixelPart.slot)!;

   const cleaned=(image:string,document:PartPixelDocument,initialSize:{width:number;height:number})=>editProjectLayer(p,pixelPart.slot,l=>({...l,image,originalImage:l.originalImage??l.image,originalAttachment:l.originalAttachment??clone(l.attachment),pixelDocument:{...document,frame:identityPixelFrame()},attachment:{...l.attachment,...croppedPartAttachment(l.attachment,document.frame,initialSize.width,initialSize.height,document.width,document.height)}}));

   return <PartPixelEditor key={p.id+'-'+part.slot} name={slotNames[part.slot]} source={part.image} original={part.originalImage??part.image} initial={part.pixelDocument} draftKey={p.id+':'+part.slot} onClose={()=>setPixelPart(undefined)}

    onApply={async(image,document,initialSize)=>{const next=cleaned(image,document,initialSize);if(!validCharacterProject(next)||JSON.stringify(next).length>32_000_000)throw Error('This project is too large or has invalid values. Export the cleanup layers first.');const saved={...latest.current,projects:latest.current.projects.map(v=>v.id===next.id?next:v)};saveCharacterBuilder(saved);await flushPersistence();replaceProject(next);setDirty(false);setStatus('Cleanup applied and projects saved.');}}

    onRestoreOriginal={()=>{replaceProject(editProjectLayer(p,part.slot,l=>({...l,image:l.originalImage??l.image,attachment:l.originalAttachment??l.attachment,pixelDocument:undefined})));setStatus('Original part restored. You can undo this change.');}}

    renderPreview={(image,document,initialSize)=><ModularCharacterSprite character={cleaned(image,document,initialSize).character} outfit={p.outfit} frame={frame} walking={!still&&clip.base==='walk'} pose={pose}/>}/>;

  })()}

  <header className="drawer-head"><h2>Character builder</h2><div><button className="btn" onClick={()=>void save()}>Save projects{dirty?' *':''}</button><button className="btn" onClick={()=>void save(true)}>Save &amp; back to chat</button></div></header>

  <div className="character-builder-toolbar"><label>Project <select aria-label="Project" value={project.id} onChange={e=>{setLibrary(v=>({...v,selected:e.target.value}));resetView();}}>{library.projects.map(p=><option key={p.id} value={p.id}>{p.character.name}</option>)}</select></label>

   <label>New character <select aria-label="New character" value={newResident} onChange={e=>setNewResident(e.target.value)}>{townActorIds.filter(id=>id!=='pet-bot').map(id=><option key={id} value={id}>{townActors[id].name}</option>)}</select></label><button className="btn" onClick={createProject}>Create blank</button><button className="btn" onClick={exportProject}>Export project</button><button className="btn" onClick={()=>projectFile.current?.click()}>Import project</button>

   <input hidden ref={projectFile} type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void importProject(f);e.target.value='';}}/>

  </div>

  <div className="character-builder-content" style={{'--builder-left':leftWidth+'px','--builder-right':rightWidth+'px'} as CSSProperties}><aside className="character-builder-parts"><h3>Parts and outfits</h3><label>Name <input aria-label="Character name" value={rig.name} maxLength={80} onChange={e=>replaceProject({...project,character:{...rig,name:e.target.value||'Character'}})}/></label>

   <label>Outfit <select aria-label="Outfit" value={project.outfit} onChange={e=>{replaceProject({...project,outfit:e.target.value});setHidden([]);}}>{rig.outfits.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label><button className="btn" onClick={()=>{if(rig.outfits.length>=MAX_CHARACTER_OUTFITS)return;const current=rig.outfits.find(o=>o.id===project.outfit)!,id='outfit-'+uid();replaceProject({...project,outfit:id,character:{...rig,outfits:[...rig.outfits,{...clone(current),id,name:'New outfit'}]}});}}>Copy outfit</button>

   <label>Outfit name <input aria-label="Outfit name" value={rig.outfits.find(o=>o.id===project.outfit)!.name} maxLength={80} onChange={e=>replaceProject({...project,character:{...rig,outfits:rig.outfits.map(o=>o.id===project.outfit?{...o,name:e.target.value||'Outfit'}:o)}})}/></label>

   <label className="check"><input type="checkbox" checked={baseOnly} onChange={e=>setBaseOnly(e.target.checked)}/>Base body only</label><p className="character-builder-help">Keep base underlayers opaque. Clothing and beach outfits can use the same clothing slots later.</p>
   {rig.id==='mana'&&<fieldset><legend>Manaverse appearance matches</legend><p>Each category uses only its own layers from the chosen set. Missing matches use that category’s default. Accessories not equipped stay hidden.</p>
    <button className="btn" onClick={()=>{try{replaceProject(linkRemainingManaOutfits(project));setStatus('Existing fitted cardigan and original kimono linked. Save projects to keep the links.');}catch(e){setStatus(String(e));}}}>Link remaining fitted outfits</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaHair(project));setAppearancePreview(false);setHidden([]);setStatus('Generated default hair opened in a separate set. Your fitted clothing and base are preserved.');}catch(e){setStatus(String(e));}}}>Add generated default hair</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaHeadset(project));setAppearancePreview(false);setHidden([]);chooseLayer('headwear');setStatus('Separate cat-ear headset added. Fit it, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated cat-ear headset</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaGlasses(project));setAppearancePreview(false);setHidden([]);chooseLayer('facewear');setStatus('Separate glasses layer added. Fit it, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated glasses</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaRoseBow(project));setAppearancePreview(false);setHidden([]);chooseLayer('hairBow');setStatus('Separate rose-pink bow added. Fit it, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated rose-pink bow</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaBloomClip(project));setAppearancePreview(false);setHidden([]);chooseLayer('hairFlower');setStatus('Separate Crimson Bloom Clip added. Fit it, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated Crimson Bloom Clip</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaSoftBob(project));setAppearancePreview(false);setHidden([]);setStatus('Silver soft bob opened in a separate set. Existing fittings remain unchanged.');}catch(e){setStatus(String(e));}}}>Add generated Silver soft bob</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaTwinTails(project));setAppearancePreview(false);setHidden([]);setStatus('Twin tails opened in a separate set. Existing fittings remain unchanged.');}catch(e){setStatus(String(e));}}}>Add generated Twin tails</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaSilverWaves(project));setAppearancePreview(false);setHidden([]);setStatus('Soft silver waves opened in a separate set. Existing fittings remain unchanged.');}catch(e){setStatus(String(e));}}}>Add generated Soft silver waves</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaKimonoHair(project));setAppearancePreview(false);setHidden([]);setStatus('Kimono hairstyle opened in a separate set. Existing fittings remain unchanged.');}catch(e){setStatus(String(e));}}}>Add generated Kimono hairstyle</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaDefaultOutfit(project));setAppearancePreview(false);setHidden([]);setStatus('Default hoodie outfit opened in a separate set. Fit the garments, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated Default hoodie outfit</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaCloudSailor(project));setAppearancePreview(false);setHidden([]);setStatus('Cloud sailor 2 opened in a separate set. Fit the garments, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated Cloud sailor 2 outfit</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaCloudSailorOne(project));setAppearancePreview(false);setHidden([]);setStatus('Original Cloud sailor opened in a separate set. Existing fittings remain unchanged.');}catch(e){setStatus(String(e));}}}>Add generated Cloud sailor (original) outfit</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaSummerOutfit(project));setAppearancePreview(false);setHidden([]);setStatus('Summer floral dress opened in a separate set. Fit the garments, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated Summer floral dress outfit</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaKimonoOutfit(project));setAppearancePreview(false);setHidden([]);setStatus('Kimono outfit opened in a separate set. Fit the garments, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated Kimono outfit</button>
    <button className="btn" onClick={()=>{try{replaceProject(addGeneratedManaLavenderMist(project));setAppearancePreview(false);setHidden([]);setStatus('Lavender Mist Ensemble opened in a separate set. Fit the garments, then save projects.');}catch(e){setStatus(String(e));}}}>Add generated Lavender Mist Ensemble outfit</button>
    <button className="btn" onClick={()=>setEquipped(loadAvatarConfig())}>Refresh equipped items</button>
    {appearanceCategories.map(category=>{
     const label={hair:'Front hair + ahoge',backHair:'Back hair',outfit:'Clothing + shoes',accessory:'Accessories'}[category];
     const ids=category==='accessory'?equipped.accessories:[category==='hair'?equipped.hairstyle:category==='backHair'?(equipped.backHairstyle??equipped.hairstyle):equipped.outfit];
     const options=<><option value="">None</option>{rig.outfits.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</>;
     return <div key={category}><strong>{label}</strong><label>Default set <select aria-label={`${label} default set`} value={project.appearanceMatches?.[category]?.default??''} onChange={e=>matchAppearance(category,undefined,e.target.value)}>{options}</select></label>
      {ids.map(id=><label key={id}>Equipped: {id}<select aria-label={`${label} match ${id}`} value={project.appearanceMatches?.[category]?.items[id]??''} onChange={e=>matchAppearance(category,id,e.target.value)}>{options}</select></label>)}
      {category==='accessory'&&!ids.length&&<p>No accessories equipped.</p>}
     </div>;
    })}
    <label className="check"><input type="checkbox" checked={appearancePreview} onChange={e=>{setAppearancePreview(e.target.checked);setEquipped(loadAvatarConfig());}}/>Preview equipped combination</label><p>Turn the preview off to fit layers. Save projects to keep these links. Town appearance remains unchanged until approved.</p>
   </fieldset>}

   <p className="character-builder-help">Shift/Ctrl-click layers or parts to select several, then drag any selected part to move them together. Drag the grip to reorder layers.</p><div className="builder-actions"><button className="btn" onClick={()=>{const next=layers.filter(l=>l.image&&!hidden.includes(l.slot)).map(l=>l.slot);setSelectedSlots(next);if(next.length)setSlot(next[next.length-1]);}}>Select all layers</button><button className="btn" onClick={()=>setSelectedSlots([])}>Clear selection</button></div><p role="status" aria-label="Layer selection">{selectedSlots.length} layer{selectedSlots.length===1?'':'s'} selected</p><div className="character-builder-layer-list" data-layer-list>{layers.map(l=><div key={l.slot} data-reorder-id={l.slot}><LayerDragHandle id={l.slot} label={slotNames[l.slot]} onReorder={(source,target)=>{replaceProject(reorderBuilderLayer(project,source as CharacterLayerSlot,target as CharacterLayerSlot));chooseLayer(source as CharacterLayerSlot);}}/><button className={selectedSlots.includes(l.slot)?'btn primary':'btn'} aria-pressed={selectedSlots.includes(l.slot)} onClick={e=>chooseLayer(l.slot,e.shiftKey||e.ctrlKey||e.metaKey)}>{slotNames[l.slot]}{l.image?'':' · empty'}</button><input type="checkbox" aria-label={`Show ${slotNames[l.slot]}`} checked={!hidden.includes(l.slot)} onChange={e=>setHidden(v=>e.target.checked?v.filter(s=>s!==l.slot):[...v,l.slot])}/></div>)}</div>
   <fieldset disabled={mode!=='fit'||appearancePreview||!selectedSlots.length}><legend>Move selected layers</legend><p>Arrow keys move 1 pixel. Shift + arrow moves 10. Select covered parts in the layer list first.</p><div className="builder-actions"><button className="btn" aria-label="Move selected layers left" onClick={e=>nudgeLayers(e.shiftKey?-10:-1,0)}>←</button><button className="btn" aria-label="Move selected layers up" onClick={e=>nudgeLayers(0,e.shiftKey?-10:-1)}>↑</button><button className="btn" aria-label="Move selected layers down" onClick={e=>nudgeLayers(0,e.shiftKey?10:1)}>↓</button><button className="btn" aria-label="Move selected layers right" onClick={e=>nudgeLayers(e.shiftKey?10:1,0)}>→</button></div></fieldset>
   <label>Add part <select aria-label="Part to add" value={addSlot} onChange={e=>setAddSlot(e.target.value as CharacterLayerSlot)}>{characterSlots.map(s=><option key={s} value={s}>{slotNames[s]}</option>)}</select></label><button className="btn" onClick={addPart}>Add slot</button>

  </aside>{panelSeparator('left')}<main className="character-builder-preview"><div className="builder-actions"><button className={mode==='fit'?'btn primary':'btn'} aria-pressed={mode==='fit'} onClick={()=>{setMode('fit');setPlaying(false);setStill(true);setDraftPose({});}}>Fit parts</button><button className={mode==='animate'?'btn primary':'btn'} aria-pressed={mode==='animate'} onClick={()=>{setMode('animate');setStill(false);}}>Animate</button><button className="btn" disabled={!history.current.length} onClick={()=>undoEdit()}>Undo</button><button className="btn" disabled={!redo.current.length} onClick={()=>undoEdit(true)}>Redo</button><label className="check"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/>Joints and floor</label></div>

   <div className="builder-view-controls"><button className="btn" onClick={()=>setPreviewZoom(1)}>Fit preview</button><label>Preview size <input aria-label="Preview zoom" type="range" min="0.4" max="2" step="0.05" value={previewZoom} onChange={e=>setPreviewZoom(+e.target.value)}/>{Math.round(previewZoom*100)}%</label></div>
   <div ref={previewViewport} className="builder-stage-viewport"><div ref={stage} style={{width:fitSize*previewZoom,maxWidth:'none'}} className="character-builder-stage" onPointerMove={moveDrag} onPointerUp={()=>{drag.current=undefined;}} onPointerCancel={()=>{drag.current=undefined;}}>

    <ModularCharacterSprite character={matched?.character??rig} outfit={matched?'appearance-preview':project.outfit} frame={frame} walking={!still&&clip.base==='walk'} pose={pose} blink={blink} baseOnly={baseOnly} hiddenSlots={appearancePreview?[]:hidden} selectedSlot={!appearancePreview&&mode==='fit'&&selectedSlots.includes(slot)?slot:undefined} selectedSlots={!appearancePreview&&mode==='fit'?selectedSlots:undefined} onLayerPointerDown={!appearancePreview&&mode==='fit'?(s,e)=>startDrag(e,s):undefined} onResizePointerDown={!appearancePreview&&mode==='fit'?(s,e)=>startDrag(e,s,undefined,true):undefined} onRotatePointerDown={!appearancePreview&&mode==='fit'?(s,e)=>startDrag(e,s,undefined,false,true):undefined}/>

    {guides&&<svg className="character-builder-guides" viewBox="0 0 443 443"><line x1="0" x2="443" y1={rig.floor} y2={rig.floor}/>{characterBones.map(b=><circle key={b} data-joint={b} aria-label={boneNames[b]} cx={pose[b].x} cy={pose[b].y} r={bone===b?5:3.5} onPointerDown={e=>startDrag(e,undefined,b)}/>)}</svg>}

    {!rig.identity.length&&<p className="character-builder-empty">Add transparent body and clothing parts to start.</p>}

   </div></div><div className="character-builder-playback"><button className="btn" onClick={()=>{setStill(false);setPlaying(v=>!v);}}>{playing?'Pause':'Play'}</button><button className="btn" onClick={()=>{setStill(true);setPlaying(false);setDraftPose({});}}>Stand still</button><button className="btn" onClick={()=>{setStill(false);setPlaying(false);setFrame(f=>(f+1)%16);}}>Next frame</button><label className="check"><input type="checkbox" checked={blink} onChange={e=>setBlink(e.target.checked)}/>Blink</label><input aria-label="Animation frame" type="range" min="0" max="15" value={frame} onChange={e=>{setStill(false);setPlaying(false);setFrame(+e.target.value);}}/><span>Frame {frame+1}/16</span></div>

   <div className="character-builder-timeline">{Array.from({length:16},(_,i)=><button key={i} className={frame===i?'btn primary':'btn'} aria-label={`Frame ${i+1}${clip.keys[i]?' saved pose':''}`} onClick={()=>{setStill(false);setPlaying(false);setFrame(i);}}>{i+1}{clip.keys[i]?' •':''}</button>)}</div>

   <p role="status">{status}</p>

  </main>{panelSeparator('right')}<aside className="character-builder-inspector"><h3>{mode==='fit'?'Fit the selected part':'Animate the joints'}</h3>

   {mode==='fit'&&layer&&selectedSlots.includes(slot)&&<><strong>{slotNames[layer.slot]}</strong><button className="btn primary" disabled={!layer.image} onClick={()=>{setPlaying(false);setPixelPart({project:project.id,slot:layer.slot});}}>Edit pixels / cleanup</button><button className="btn" onClick={()=>partFile.current?.click()}>Import / replace picture</button><input hidden ref={partFile} type="file" accept="image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void importPart(f);e.target.value='';}}/>

    {slot==='head'&&<><button className="btn" onClick={()=>blinkFile.current?.click()}>Import blink picture</button><input hidden ref={blinkFile} type="file" accept="image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void importPart(f,true);e.target.value='';}}/></>}

    <label>Move with <select aria-label="Part joint" value={layer.attachment.bone} onChange={e=>changeLayer(l=>({...l,attachment:{...l.attachment,bone:e.target.value as CharacterBone}}))}>{characterBones.map(b=><option key={b} value={b}>{boneNames[b]}</option>)}</select></label>

    {number('Part X',layer.attachment.x,n=>changeLayer(l=>({...l,attachment:{...l.attachment,x:n}})))}{number('Part Y',layer.attachment.y,n=>changeLayer(l=>({...l,attachment:{...l.attachment,y:n}})))}

    <label className="check"><input type="checkbox" checked={lockedRatio} onChange={e=>setLockedRatio(e.target.checked)}/>Keep picture proportions</label>

    {number('Width',layer.attachment.width,n=>changeLayer(l=>resizeBuilderPart(l,'width',n,lockedRatio)),1,1000)}

    {number('Height',layer.attachment.height,n=>changeLayer(l=>resizeBuilderPart(l,'height',n,lockedRatio)),1,1000)}

    <div className="builder-actions"><button className="btn" aria-pressed={!!layer.attachment.flipX} onClick={()=>changeLayer(l=>({...l,attachment:{...l.attachment,flipX:!l.attachment.flipX}}))}>Flip horizontally</button><button className="btn" aria-pressed={!!layer.attachment.flipY} onClick={()=>changeLayer(l=>({...l,attachment:{...l.attachment,flipY:!l.attachment.flipY}}))}>Flip vertically</button></div>
    {number('Part angle',layer.attachment.angle??0,n=>changeLayer(l=>({...l,attachment:{...l.attachment,angle:n}})),-180,180)}{number('Layer order',layer.order,n=>changeLayer(l=>({...l,order:n})),-100,100)}

   </>}

   <h3>Joint position</h3><label>Joint <select aria-label="Joint" value={bone} onChange={e=>setBone(e.target.value as CharacterBone)}>{characterBones.map(b=><option key={b} value={b}>{boneNames[b]}</option>)}</select></label>

   {(['x','y','angle'] as const).map(k=>number(`Joint ${k}`,mode==='animate'?pose[bone][k]:rig.bones[bone][k]??0,n=>jointValue(k,n),k==='angle'?-180:-1000,k==='angle'?180:1000))}

   {mode==='animate'&&<><h3>Animation</h3><p className="character-builder-help">Set the joints, then save the pose at this frame.</p><label>Clip <select aria-label="Animation" value={clip.id} onChange={e=>{setClipId(e.target.value);setPlaying(false);}}>{project.animations.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="btn" onClick={()=>{if(project.animations.length>=12)return;const id='clip-'+uid();replaceProject({...project,animations:[...project.animations,{id,name:'New animation',base:'idle',frames:16,frameMs:100,keys:{}}]});setClipId(id);setFrame(0);setPlaying(false);}}>New animation</button>

    <label>Clip name <input aria-label="Clip name" value={clip.name} maxLength={80} onChange={e=>changeClip(c=>({...c,name:e.target.value||'Animation'}))}/></label><label>Starting movement <select aria-label="Starting movement" value={clip.base} onChange={e=>changeClip(c=>({...c,base:e.target.value as 'idle'|'walk',townAction:undefined}))}><option value="idle">Still</option><option value="walk">Shared walk</option></select></label>
    {clip.base==='idle'&&<label>Manaverse action <select aria-label="Manaverse action" value={clip.townAction??''} onChange={e=>{const action=e.target.value as typeof characterTownActions[number]|'';if(action&&project.animations.some(c=>c.id!==clip.id&&c.townAction===action)){setStatus('Another clip already uses that action. Remove its action link first.');return;}changeClip(c=>({...c,townAction:action||undefined}));}}><option value="">Preview only</option>{characterTownActions.map(action=><option key={action} value={action}>{action}</option>)}</select><small>Save keyed poses to use this clip in town. The shared walk remains separate.</small></label>}

    {number('Milliseconds per frame',clip.frameMs,n=>changeClip(c=>({...c,frameMs:n})),40,500)}

    <button className="btn primary" onClick={()=>{changeClip(c=>({...c,keys:{...c.keys,[frame]:clone(pose)}}));setDraftPose({});}}>Save pose at this frame</button><button className="btn" disabled={!clip.keys[frame]} onClick={()=>{changeClip(c=>{const keys={...c.keys};delete keys[frame];return {...c,keys};});setDraftPose({});}}>Clear pose at this frame</button>

   </>}

  </aside></div>

 </section>;

}

