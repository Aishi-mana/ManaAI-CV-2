import {readStored,writeStored} from './persistence';
import {isRecord} from './validation';
import {validPartImageSource} from './partImageSource';
import {validPartPixelDocument} from './partPixelEditor';
import {modularCharacterPrototypes} from './modularCharacters';
import manaBuilderOutfit from './manaBuilderOutfit.json';
import manaDefaultHairMatch from './manaDefaultHairMatch.json';
import manaHeadsetMatch from './manaHeadsetMatch.json';
import manaGlassesMatch from './manaGlassesMatch.json';
import manaRoseBowMatch from './manaRoseBowMatch.json';
import manaBloomClipMatch from './manaBloomClipMatch.json';
import manaSoftBobMatch from './manaSoftBobMatch.json';
import manaTwinTailsMatch from './manaTwinTailsMatch.json';
import manaSilverWavesMatch from './manaSilverWavesMatch.json';
import manaKimonoHairMatch from './manaKimonoHairMatch.json';
import manaDefaultOutfitMatch from './manaDefaultOutfitMatch.json';
import manaCloudSailorMatch from './manaCloudSailorMatch.json';
import manaCloudSailorOneMatch from './manaCloudSailorOneMatch.json';
import manaSummerOutfitMatch from './manaSummerOutfitMatch.json';
import manaKimonoOutfitMatch from './manaKimonoOutfitMatch.json';
import manaLavenderMistMatch from './manaLavenderMistMatch.json';
import {validAppearanceMatches,type AppearanceMatches} from './characterAppearance';
import {modularLayers,sampleModularPose,validateModularCharacter,type ModularCharacter,type CharacterBone,type CharacterLayerSlot,type CharacterLayer,type BoneTransform} from './modularCharacter';

export const CHARACTER_BUILDER_KEY='mana.character_builder.v1';
export const MAX_CHARACTER_OUTFITS=32;
export const characterBones:CharacterBone[]=['root','head','nearArm','farArm','nearLeg','farLeg'];
export const characterSlots:CharacterLayerSlot[]=['head','backHair','frontHair','ahoge','hairClip','body','nearArm','farArm','nearLeg','farLeg','dress','bottom','top','nearSleeve','farSleeve','nearShoe','farShoe','headwear','facewear','hairBow','hairFlower'];
export const characterTownActions=['think','read','window','water','sketch','work','sleep','play','rest','nap','wave','drag'] as const;
export type CharacterAnimation={id:string;name:string;base:'idle'|'walk';frames:16;frameMs:number;townAction?:typeof characterTownActions[number];keys:Record<string,Partial<Record<CharacterBone,BoneTransform>>>};
export type CharacterProject={id:string;character:ModularCharacter;outfit:string;animations:CharacterAnimation[];baseCoverage:'opaque-underlayers';appearanceMatches?:AppearanceMatches};
export type CharacterBuilderLibrary={version:1;projects:CharacterProject[];selected:string};
const clone=<T,>(value:T):T=>JSON.parse(JSON.stringify(value));
export function newCharacterProject(id='luna',name='Luna',blank=false):CharacterProject{
 const character=clone(modularCharacterPrototypes[id]??modularCharacterPrototypes.luna);character.id=id;character.name=name;character.release='review';
 if(blank){character.identity=[];character.outfits=[{id:'usual',name:'First outfit',layers:[]}];character.defaultOutfit='usual';}
 return {id,character,outfit:character.defaultOutfit,baseCoverage:'opaque-underlayers',animations:[{id:'walk',name:'Walking',base:'walk',frames:16,frameMs:70,keys:{}}]};
}
export const MANA_BASE_PROJECT_ID='mana-base-cleanup-v1';
export const MANA_CASUAL_OUTFIT_ID='atelier_mana_qwen_rapid_aio_sfw_v23_1730308124_jpg-1792769593938703700';
export const MANA_ORIGINAL_KIMONO_ID='atelier_kimono-1792708072923964400';
/** Reuse the user's fitted artwork for wardrobe entries that need no new drawing. */
export function linkRemainingManaOutfits(project:CharacterProject):CharacterProject{
 if(project.character.id!=='mana')throw Error('These outfit links are for Mana.');
 const matches=project.appearanceMatches??{},outfit=matches.outfit??{items:{}};
 const items={...outfit.items},itemSlots={...outfit.itemSlots};
 if(!items[MANA_CASUAL_OUTFIT_ID]&&project.character.outfits.some(o=>o.id==='mana-layered-cardigan-v1'))items[MANA_CASUAL_OUTFIT_ID]='mana-layered-cardigan-v1';
 if(!items[MANA_ORIGINAL_KIMONO_ID]&&project.character.outfits.some(o=>o.id==='mana-kimono-outfit-match-v1')){
  items[MANA_ORIGINAL_KIMONO_ID]='mana-kimono-outfit-match-v1';
  // This older wardrobe version contains only the kimono, without footwear.
  itemSlots[MANA_ORIGINAL_KIMONO_ID]=['dress','nearSleeve','farSleeve'];
 }
 return {...project,appearanceMatches:{...matches,outfit:{...outfit,items,itemSlots}}};
}
export function addGeneratedManaDefaultOutfit(project:CharacterProject):CharacterProject{return addManaOutfitSet(project,manaDefaultOutfitMatch,'default');}
export const MANA_CLOUD_SAILOR_ID='atelier_generated_image-1792995271093435300';
export function addGeneratedManaCloudSailor(project:CharacterProject):CharacterProject{return addManaOutfitSet(project,manaCloudSailorMatch,MANA_CLOUD_SAILOR_ID);}
export const MANA_CLOUD_SAILOR_ONE_ID='atelier_generated_image-1792972899187697700';
export function addGeneratedManaCloudSailorOne(project:CharacterProject):CharacterProject{return addManaOutfitSet(project,manaCloudSailorOneMatch,MANA_CLOUD_SAILOR_ONE_ID);}
export const MANA_SUMMER_OUTFIT_ID='atelier_mana_qwen_rapid_aio_sfw_v23_3200143388_jpg-1792771278327404100';
export function addGeneratedManaSummerOutfit(project:CharacterProject):CharacterProject{return addManaOutfitSet(project,manaSummerOutfitMatch,MANA_SUMMER_OUTFIT_ID);}
export const MANA_KIMONO_OUTFIT_ID='atelier_kimono_png-1792842034587803500';
export function addGeneratedManaKimonoOutfit(project:CharacterProject):CharacterProject{return addManaOutfitSet(project,manaKimonoOutfitMatch,MANA_KIMONO_OUTFIT_ID);}
export const MANA_LAVENDER_MIST_ID='atelier_generated_image-1793451253828153700';
export function addGeneratedManaLavenderMist(project:CharacterProject):CharacterProject{return addManaOutfitSet(project,manaLavenderMistMatch,MANA_LAVENDER_MIST_ID);}
function addManaOutfitSet(project:CharacterProject,definition:unknown,wardrobeId:string):CharacterProject{
 if(project.character.id!=='mana')throw Error('This outfit match is for Mana.');
 const outfit=clone(definition) as {id:string;name:string;layers:CharacterLayer[]};
 if(!outfit.layers.length)throw Error('This outfit is still being prepared. Try again once the artwork is ready.');
 const existing=project.character.outfits.find(o=>o.id===outfit.id);
 if(existing&&outfit.layers.every(l=>existing.layers.some(saved=>saved.slot===l.slot)))return {...project,outfit:outfit.id};
 if(!existing&&project.character.outfits.length>=MAX_CHARACTER_OUTFITS)throw Error('Export a set before adding more.');
 const clothing:CharacterLayerSlot[]=['dress','top','bottom','nearSleeve','farSleeve','nearShoe','farShoe'];
 if(project.character.identity.some(l=>clothing.includes(l.slot)))throw Error('Clothing already exists in shared body layers. Move those layers to a separate set first.');
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 const fitted=outfit.layers.map(layer=>{
  const old=current.layers.find(l=>l.slot===layer.slot);if(!old)return layer;
  const ratio=layer.attachment.height/layer.attachment.width;
  const attachment={...old.attachment,height:old.attachment.width*ratio};
  if(layer.slot==='nearShoe'||layer.slot==='farShoe')attachment.y=old.attachment.y+old.attachment.height-attachment.height;
  return {...layer,order:old.order,attachment};
 });
 const layers=existing?[...existing.layers,...fitted.filter(l=>!existing.layers.some(saved=>saved.slot===l.slot))]:[...clone(current.layers.filter(l=>!clothing.includes(l.slot))),...fitted];
 const next={...(existing??outfit),layers},matches=project.appearanceMatches??{};
 return {...project,outfit:outfit.id,character:{...project.character,outfits:existing?project.character.outfits.map(o=>o.id===outfit.id?next:o):[...project.character.outfits,next]},appearanceMatches:{...matches,outfit:{...matches.outfit,items:{...matches.outfit?.items,[wardrobeId]:outfit.id}}}};
}

export const MANA_SOFT_BOB_ID='atelier_review_1794464540718199100';
export const MANA_TWIN_TAILS_ID='atelier_review_1794466414577490100';
export const MANA_SILVER_WAVES_ID='atelier_review_1793225306897460100';
export const MANA_KIMONO_HAIR_ID='atelier_kimono_hair-1792834016299357500';
export function addGeneratedManaSoftBob(project:CharacterProject):CharacterProject{return addManaHairSet(project,manaSoftBobMatch,MANA_SOFT_BOB_ID);}
export function addGeneratedManaTwinTails(project:CharacterProject):CharacterProject{return addManaHairSet(project,manaTwinTailsMatch,MANA_TWIN_TAILS_ID);}
export function addGeneratedManaSilverWaves(project:CharacterProject):CharacterProject{return addManaHairSet(project,manaSilverWavesMatch,MANA_SILVER_WAVES_ID);}
export function addGeneratedManaKimonoHair(project:CharacterProject):CharacterProject{return addManaHairSet(project,manaKimonoHairMatch,MANA_KIMONO_HAIR_ID);}
function addManaHairSet(project:CharacterProject,definition:unknown,wardrobeId:string):CharacterProject{
 const hair=clone(definition) as {id:string;name:string;layers:CharacterLayer[]};
 if(project.character.id!=='mana')throw Error('This hairstyle match is for Mana.');
 if(!hair.layers.length)throw Error('This hairstyle is still being prepared. Try again once the artwork is ready.');
 const existing=project.character.outfits.find(o=>o.id===hair.id);
 if(existing&&hair.layers.every(l=>existing.layers.some(saved=>saved.slot===l.slot)))return {...project,outfit:hair.id};
 if(!existing&&project.character.outfits.length>=MAX_CHARACTER_OUTFITS)throw Error('Export a set before adding more.');
 const hairSlots:CharacterLayerSlot[]=['frontHair','backHair','ahoge'];
 if(project.character.identity.some(l=>hairSlots.includes(l.slot)))throw Error('Hair already exists in shared body layers. Move those hair layers to a separate set first.');
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 const fitted=hair.layers.map(layer=>{
  const old=current.layers.find(l=>l.slot===layer.slot)??(existing?[...project.character.outfits].reverse().filter(o=>o.id!==hair.id).flatMap(o=>o.layers).find(l=>l.slot===layer.slot):undefined);if(!old)return layer;
  const ratio=layer.attachment.height/layer.attachment.width;
  return {...layer,order:old.order,attachment:{...old.attachment,height:old.attachment.width*ratio}};
 });
 const layers=existing?[...existing.layers,...fitted.filter(l=>!existing.layers.some(saved=>saved.slot===l.slot))]:[...clone(current.layers.filter(l=>!hairSlots.includes(l.slot))),...fitted];
 const outfit={...(existing??hair),layers};
 const matches=project.appearanceMatches??{};
 return {...project,outfit:hair.id,character:{...project.character,outfits:existing?project.character.outfits.map(o=>o.id===hair.id?outfit:o):[...project.character.outfits,outfit]},appearanceMatches:{...matches,
  hair:{...matches.hair,items:{...matches.hair?.items,[wardrobeId]:hair.id}},backHair:{...matches.backHair,items:{...matches.backHair?.items,[wardrobeId]:hair.id}}}};
}
export const MANA_BLOOM_CLIP_ID='atelier_review_1793027929489403600';
export function addGeneratedManaBloomClip(project:CharacterProject):CharacterProject{
 if(project.character.id!=='mana')throw Error('This flower clip match is for Mana.');
 const matches=project.appearanceMatches??{},accessory=matches.accessory??{items:{}};
 const linked=accessory.items[MANA_BLOOM_CLIP_ID];
 if(linked&&project.character.outfits.some(o=>o.id===linked))return {...project,outfit:linked};
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 const layers=[...project.character.identity,...current.layers];
 if(layers.some(l=>l.slot==='hairFlower'))throw Error('This set already has a flower clip. Copy the set and remove that clip before adding another.');
 if(current.layers.length>=15)throw Error('This set has reached its layer limit.');
 const hair=layers.find(l=>l.slot==='frontHair');
 const width=(hair?.attachment.width??143)*.22;
 const flower:CharacterLayer={slot:'hairFlower',image:'./companion-room/modular-v1/mana-bloom-clip-match-v1/flower.webp',order:Math.min(100,Math.max(10,...layers.map(l=>l.order))+1),attachment:{bone:'head',x:(hair?.attachment.x??-69)+(hair?.attachment.width??143)*.8,y:(hair?.attachment.y??-130)+35,width,height:width*manaBloomClipMatch.aspectRatio}};
 return {...project,character:{...project.character,outfits:project.character.outfits.map(o=>o.id===current.id?{...o,layers:[...o.layers,flower]}:o)},appearanceMatches:{...matches,accessory:{...accessory,items:{...accessory.items,[MANA_BLOOM_CLIP_ID]:current.id},itemSlots:{...accessory.itemSlots,[MANA_BLOOM_CLIP_ID]:['hairFlower']}}}};
}
export const MANA_ROSE_BOW_ID='atelier_review_1793025066187817400';
export function addGeneratedManaRoseBow(project:CharacterProject):CharacterProject{
 if(project.character.id!=='mana')throw Error('This bow match is for Mana.');
 const matches=project.appearanceMatches??{},accessory=matches.accessory??{items:{}};
 const linked=accessory.items[MANA_ROSE_BOW_ID];
 if(linked&&project.character.outfits.some(o=>o.id===linked))return {...project,outfit:linked};
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 const layers=[...project.character.identity,...current.layers];
 if(layers.some(l=>l.slot==='hairBow'))throw Error('This set already has a hair bow. Copy the set and remove that bow before adding another.');
 if(current.layers.length>=15)throw Error('This set has reached its layer limit.');
 const hair=layers.find(l=>l.slot==='frontHair');
 const width=(hair?.attachment.width??143)*.24;
 const bow:CharacterLayer={slot:'hairBow',image:'./companion-room/modular-v1/mana-rose-bow-match-v1/bow.webp',order:Math.min(100,Math.max(10,...layers.map(l=>l.order))+1),attachment:{bone:'head',x:(hair?.attachment.x??-69)+(hair?.attachment.width??143)*.78,y:(hair?.attachment.y??-130)+35,width,height:width*manaRoseBowMatch.aspectRatio}};
 return {...project,character:{...project.character,outfits:project.character.outfits.map(o=>o.id===current.id?{...o,layers:[...o.layers,bow]}:o)},appearanceMatches:{...matches,accessory:{...accessory,items:{...accessory.items,[MANA_ROSE_BOW_ID]:current.id},itemSlots:{...accessory.itemSlots,[MANA_ROSE_BOW_ID]:['hairBow']}}}};
}
export function addGeneratedManaGlasses(project:CharacterProject):CharacterProject{
 if(project.character.id!=='mana')throw Error('This glasses match is for Mana.');
 const matches=project.appearanceMatches??{},accessory=matches.accessory??{items:{}};
 const linked=accessory.items.glasses;
 if(linked&&project.character.outfits.some(o=>o.id===linked))return {...project,outfit:linked};
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 const layers=[...project.character.identity,...current.layers];
 if(layers.some(l=>l.slot==='facewear'))throw Error('This set already has glasses. Copy the set and remove those glasses before adding another pair.');
 if(current.layers.length>=15)throw Error('This set has reached its layer limit.');
 const head=layers.find(l=>l.slot==='head'),front=layers.find(l=>l.slot==='frontHair');
 const width=(head?.attachment.width??112)*.8;
 const glasses:CharacterLayer={slot:'facewear',image:'./companion-room/modular-v1/mana-glasses-match-v1/glasses.webp',order:Math.min(100,Math.max(10,...layers.map(l=>l.order))+1),attachment:{bone:'head',x:(head?.attachment.x??front?.attachment.x??-58)+25,y:(head?.attachment.y??-121)+75,width,height:width*manaGlassesMatch.aspectRatio}};
 return {...project,character:{...project.character,outfits:project.character.outfits.map(o=>o.id===current.id?{...o,layers:[...o.layers,glasses]}:o)},appearanceMatches:{...matches,accessory:{...accessory,items:{...accessory.items,glasses:current.id},itemSlots:{...accessory.itemSlots,cross_hairclip:['hairClip'],cat_ear_headset:['headwear'],glasses:['facewear']}}}};
}
export function addGeneratedManaHeadset(project:CharacterProject):CharacterProject{
 if(project.character.id!=='mana')throw Error('This headset match is for Mana.');
 const matches=project.appearanceMatches??{},accessory=matches.accessory??{items:{}};
 const linked=accessory.items.cat_ear_headset;
 if(linked&&project.character.outfits.some(o=>o.id===linked))return {...project,outfit:linked};
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 if([...project.character.identity,...current.layers].some(l=>l.slot==='headwear'))throw Error('This set already has a hat layer. Copy the set and remove that hat before adding the headset.');
 if(current.layers.length>=15)throw Error('This set has reached its layer limit.');
 const front=[...project.character.identity,...current.layers].find(l=>l.slot==='frontHair');
 const width=(front?.attachment.width??143)*1.16;
 const headset:CharacterLayer={slot:'headwear',image:'./companion-room/modular-v1/mana-headset-match-v1/headset.webp',order:Math.min(100,Math.max(10,...[...project.character.identity,...current.layers].map(l=>l.order))+1),attachment:{bone:'head',x:(front?.attachment.x??-69)-width*.08,y:(front?.attachment.y??-130)-15,width,height:width*manaHeadsetMatch.aspectRatio}};
 return {...project,character:{...project.character,outfits:project.character.outfits.map(o=>o.id===project.outfit?{...o,layers:[...o.layers,headset]}:o)},appearanceMatches:{...matches,accessory:{...accessory,items:{...accessory.items,cat_ear_headset:current.id},itemSlots:{...accessory.itemSlots,cross_hairclip:['hairClip'],cat_ear_headset:['headwear']}}}};
}
/** Make a new editable hair set while retaining the user's current clothing and base. */
export function addGeneratedManaHair(project:CharacterProject):CharacterProject{
 if(project.character.id!=='mana')throw Error('This hair match is for Mana.');
 if(project.character.outfits.some(o=>o.id===manaDefaultHairMatch.id))return {...project,outfit:manaDefaultHairMatch.id};
 if(project.character.outfits.length>=MAX_CHARACTER_OUTFITS)throw Error('Export a set before adding more.');
 const hair=clone(manaDefaultHairMatch) as {id:string;name:string;layers:CharacterLayer[]};
 if(project.character.identity.some(l=>hair.layers.some(h=>h.slot===l.slot)))throw Error('Hair already exists in the shared body layers. Move those hair layers to a separate set first.');
 const current=project.character.outfits.find(o=>o.id===project.outfit)!;
 const fitted=hair.layers.map(layer=>{
  const old=current.layers.find(l=>l.slot===layer.slot);
  // Keep the fitted crown placement and width; preserve the new artwork's aspect ratio.
  if(!old)return layer;
  const ratio=layer.attachment.height/layer.attachment.width;
  return {...layer,order:old.order,attachment:{...old.attachment,height:old.attachment.width*ratio}};
 });
 const layers=[...clone(current.layers.filter(l=>!hair.layers.some(h=>h.slot===l.slot))),...fitted];
 const matches=project.appearanceMatches??{};
 return {...project,outfit:hair.id,character:{...project.character,outfits:[...project.character.outfits,{...hair,layers}]},appearanceMatches:{...matches,
  hair:{...matches.hair,items:{...matches.hair?.items,default:hair.id}},backHair:{...matches.backHair,items:{...matches.backHair?.items,default:hair.id}}}};
}
function addManaBuilderOutfit(project:CharacterProject){
 if(project.character.outfits.some(o=>o.id===manaBuilderOutfit.id)||project.character.outfits.length>=MAX_CHARACTER_OUTFITS)return;
 const occupied=new Set(project.character.identity.map(l=>l.slot));
 const outfit=clone(manaBuilderOutfit) as {id:string;name:string;layers:CharacterLayer[]};
 outfit.layers=outfit.layers.filter(l=>!occupied.has(l.slot));
 project.character.outfits=[...project.character.outfits,outfit];
 project.outfit=outfit.id;
}
function manaBaseProject(){const p=newCharacterProject('mana','Mana — base cleanup');p.id=MANA_BASE_PROJECT_ID;addManaBuilderOutfit(p);return p;}
export function defaultCharacterLibrary():CharacterBuilderLibrary{return {version:1,projects:[newCharacterProject(),manaBaseProject()],selected:'luna'};}
const finite=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const word=(v:unknown,max=80)=>typeof v==='string'&&v.length>0&&v.length<=max;
export const builderImageSource=validPartImageSource;
function validLayer(v:unknown):v is CharacterLayer{
 if(!isRecord(v)||!characterSlots.includes(v.slot as CharacterLayerSlot)||!builderImageSource(v.image)||!finite(v.order,-100,100)||!isRecord(v.attachment))return false;
 const shape=(a:Record<string,unknown>)=>characterBones.includes(a.bone as CharacterBone)&&finite(a.x,-1000,1000)&&finite(a.y,-1000,1000)&&finite(a.width,1,1000)&&finite(a.height,1,1000)&&(a.angle===undefined||finite(a.angle,-180,180))&&(a.flipX===undefined||typeof a.flipX==='boolean')&&(a.flipY===undefined||typeof a.flipY==='boolean');
 return shape(v.attachment)&&(v.blinkImage===undefined||builderImageSource(v.blinkImage))&&(v.originalImage===undefined||builderImageSource(v.originalImage))&&(v.originalAttachment===undefined||isRecord(v.originalAttachment)&&shape(v.originalAttachment))&&(v.pixelDocument===undefined||validPartPixelDocument(v.pixelDocument));
}
export function validCharacterProject(v:unknown):v is CharacterProject{
 if(!isRecord(v)||!word(v.id)||!isRecord(v.character)||v.baseCoverage!=='opaque-underlayers'||!word(v.outfit))return false;
 const c=v.character;if(!word(c.id)||!word(c.name)||c.version!==1||c.release!=='review'||c.canvas!==443||!finite(c.floor,1,443)||!finite(c.standingHeight,1,443)||!isRecord(c.bones))return false;
 for(const bone of characterBones){const b=c.bones[bone];if(!isRecord(b)||!finite(b.x,-1000,1000)||!finite(b.y,-1000,1000)||(b.angle!==undefined&&!finite(b.angle,-180,180)))return false;}
 if(!Array.isArray(c.identity)||c.identity.length>15||!c.identity.every(validLayer)||!Array.isArray(c.outfits)||!c.outfits.length||c.outfits.length>MAX_CHARACTER_OUTFITS)return false;
 if(!c.outfits.every(o=>isRecord(o)&&word(o.id)&&word(o.name)&&Array.isArray(o.layers)&&o.layers.length<=15&&o.layers.every(validLayer)))return false;
 if(v.appearanceMatches!==undefined&&!validAppearanceMatches(v.appearanceMatches,c.outfits as {id:string}[]))return false;
 if(!word(c.defaultOutfit)||!Array.isArray(c.supportedPoses)||c.supportedPoses.length>20||!c.supportedPoses.every(p=>word(p,30)))return false;
 if(validateModularCharacter(c as unknown as ModularCharacter).length||!(c.outfits as {id:string}[]).some(o=>o.id===v.outfit))return false;
 if(!Array.isArray(v.animations)||!v.animations.length||v.animations.length>12)return false;
 return v.animations.every(a=>{
  if(!isRecord(a)||!word(a.id)||!word(a.name)||!['idle','walk'].includes(a.base as string)||a.frames!==16||!finite(a.frameMs,40,500)||!isRecord(a.keys)||Object.keys(a.keys).length>16)return false;
  if(a.townAction!==undefined&&(!characterTownActions.includes(a.townAction as typeof characterTownActions[number])||a.base!=='idle'))return false;
  return Object.entries(a.keys).every(([frame,pose])=>/^([0-9]|1[0-5])$/.test(frame)&&isRecord(pose)&&Object.entries(pose).every(([bone,b])=>characterBones.includes(bone as CharacterBone)&&isRecord(b)&&finite(b.x,-1000,1000)&&finite(b.y,-1000,1000)&&finite(b.angle,-180,180)));
 });
}
export function validateCharacterBuilder(value:unknown):CharacterBuilderLibrary{
 if(!isRecord(value)||value.version!==1||!Array.isArray(value.projects))return defaultCharacterLibrary();
 const seen=new Set<string>(),projects=value.projects.slice(0,32).filter(validCharacterProject).filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;});
 if(!projects.length)return defaultCharacterLibrary();return {version:1,projects,selected:projects.some(p=>p.id===value.selected)?value.selected as string:projects[0].id};
}
export function loadCharacterBuilder(){try{
 const raw=readStored(CHARACTER_BUILDER_KEY);if(raw&&raw.length>64_000_000)throw Error('Builder projects exceed 64 MB.');
 const library=validateCharacterBuilder(raw?JSON.parse(raw):null);
 if(library.projects.length<32&&!library.projects.some(p=>p.id===MANA_BASE_PROJECT_ID))library.projects.push(manaBaseProject());
 const approved=modularCharacterPrototypes.mana.identity.find(l=>l.slot==='farArm')!;
 for(const project of library.projects){
  if(project.id!==MANA_BASE_PROJECT_ID)continue;
  project.character.identity=project.character.identity.map(layer=>{
   if(layer.slot==='nearArm'&&['./companion-room/modular-v1/mana-base-v1/arm-right.webp','./companion-room/modular-v1/mana-base-v1/arm-right-original-v2.webp'].includes(layer.image)){
    const matched=modularCharacterPrototypes.mana.identity.find(l=>l.slot==='nearArm')!;
    const attachment=layer.attachment.width===30&&layer.attachment.height===80?{...layer.attachment,width:matched.attachment.width,x:layer.attachment.x===-14?matched.attachment.x:layer.attachment.x}:layer.attachment;
    return {...layer,image:matched.image,attachment};
   }
   if(layer.slot!=='farArm'||layer.image!=='./companion-room/modular-v1/mana-base-v1/arm-left.webp')return layer;
   // Refresh only the bundled picture. User-cleaned images and custom placement stay intact.
   const attachment=layer.attachment.width===28&&layer.attachment.height===80?{...layer.attachment,width:approved.attachment.width}:layer.attachment;
   return {...layer,image:approved.image,attachment};
  });
 }
 for(const project of library.projects){
  if(project.id!==MANA_BASE_PROJECT_ID)continue;
  // Add clothes beside the user's latest base; never replace cleaned artwork or rig data.
  addManaBuilderOutfit(project);
 }
 return library;
}catch{return defaultCharacterLibrary();}}
export function saveCharacterBuilder(value:CharacterBuilderLibrary){if(!value.projects.every(validCharacterProject))throw Error('A project has invalid positions or artwork. Check the part values before saving.');const serialized=JSON.stringify(value);if(serialized.length>64_000_000)throw Error('Builder projects exceed 64 MB. Export large projects before adding more artwork.');writeStored(CHARACTER_BUILDER_KEY,serialized);if(readStored(CHARACTER_BUILDER_KEY)!==serialized)throw Error('Storage could not retain the project. Export it before closing.');}
/** Interpolate each keyed bone independently; unkeyed bones keep the shared base animation. */
export function sampleCharacterAnimation(character:ModularCharacter,animation:CharacterAnimation,frame:number){
 const f=((frame%16)+16)%16,result=sampleModularPose(character,animation.base==='walk',f);
 for(const bone of characterBones){
  const keys=Object.entries(animation.keys).filter(([,pose])=>pose[bone]).map(([at,pose])=>({at:+at,pose:pose[bone]!})).sort((a,b)=>a.at-b.at);
  if(!keys.length)continue;if(keys.length===1){result[bone]={...keys[0].pose};continue;}
  const prev=[...keys].reverse().find(k=>k.at<=f)??keys[keys.length-1],next=keys.find(k=>k.at>f)??keys[0];
  const span=(next.at-prev.at+16)%16,t=((f-prev.at+16)%16)/span,angle=((next.pose.angle-prev.pose.angle+540)%360)-180;
  result[bone]={x:prev.pose.x+(next.pose.x-prev.pose.x)*t,y:prev.pose.y+(next.pose.y-prev.pose.y)*t,angle:((prev.pose.angle+angle*t+540)%360)-180};
 }
 return result;
}
export function editProjectLayer(project:CharacterProject,slot:CharacterLayerSlot,update:(layer:CharacterLayer)=>CharacterLayer):CharacterProject{
 return {...project,character:{...project.character,identity:project.character.identity.map(l=>l.slot===slot?update(l):l),outfits:project.character.outfits.map(o=>o.id===project.outfit?{...o,layers:o.layers.map(l=>l.slot===slot?update(l):l)}:o)}};
}
export function builderLocalDelta(dx:number,dy:number,angle:number){const r=angle*Math.PI/180;return {x:dx*Math.cos(r)+dy*Math.sin(r),y:-dx*Math.sin(r)+dy*Math.cos(r)};}
/** One world-space translation, even when selected parts follow differently rotated joints. */
export function moveProjectLayers(project:CharacterProject,slots:readonly CharacterLayerSlot[],dx:number,dy:number,pose:Record<CharacterBone,BoneTransform>){
 const moves=modularLayers(project.character,project.outfit).filter(l=>slots.includes(l.slot)).map(layer=>({layer,delta:builderLocalDelta(dx,dy,pose[layer.attachment.bone].angle)}));
 if(!moves.length||(!dx&&!dy))return project;
 let amount=1;
 for(const {layer,delta} of moves)for(const axis of ['x','y'] as const){const d=delta[axis],value=layer.attachment[axis];if(d)amount=Math.min(amount,Math.max(0,((d>0?1000:-1000)-value)/d));}
 return moves.reduce((p,{layer,delta})=>editProjectLayer(p,layer.slot,l=>({...l,attachment:{...l.attachment,x:l.attachment.x+delta.x*amount,y:l.attachment.y+delta.y*amount}})),project);
}
/** Move a displayed layer without changing parts in other outfits. */
export function reorderBuilderLayer(project:CharacterProject,source:CharacterLayerSlot,target:CharacterLayerSlot){
 const layers=modularLayers(project.character,project.outfit),from=layers.findIndex(l=>l.slot===source),to=layers.findIndex(l=>l.slot===target);
 if(from<0||to<0||from===to)return project;
 const ordered=[...layers],item=ordered.splice(from,1)[0];ordered.splice(to,0,item);
 return ordered.reduce((p,l,index)=>editProjectLayer(p,l.slot,v=>({...v,order:index})),project);
}
export function resizeBuilderPart(layer:CharacterLayer,axis:'width'|'height',value:number,locked:boolean){const a=layer.attachment,ratio=value/a[axis];let width=axis==='width'?value:locked?a.width*ratio:a.width,height=axis==='height'?value:locked?a.height*ratio:a.height;const shrink=Math.min(1,1000/Math.max(width,height));width=Math.max(1,width*shrink);height=Math.max(1,height*shrink);return {...layer,attachment:{...a,width,height}};}
