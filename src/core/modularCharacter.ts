import type {PartPixelDocument} from './partPixelEditor';
/** Clothing assets attach to the same bones as the body underneath them. */
export type CharacterBone='root'|'head'|'nearArm'|'farArm'|'nearLeg'|'farLeg';
export type CharacterLayerSlot='backHair'|'frontHair'|'ahoge'|'hairClip'|'body'|'head'|'nearArm'|'farArm'|'nearLeg'|'farLeg'|'dress'|'bottom'|'top'|'nearSleeve'|'farSleeve'|'nearShoe'|'farShoe'|'headwear'|'facewear'|'hairBow'|'hairFlower'|'heldProp'|'waterStream'|'sketchPencil';
export type RigAttachment={bone:CharacterBone;x:number;y:number;width:number;height:number;angle?:number;flipX?:boolean;flipY?:boolean};
export type CharacterLayer={slot:CharacterLayerSlot;image:string;blinkImage?:string;attachment:RigAttachment;order:number;originalImage?:string;originalAttachment?:RigAttachment;pixelDocument?:PartPixelDocument};
export type ModularOutfit={id:string;name:string;layers:readonly CharacterLayer[]};
export type ModularCharacter={
 id:string;name:string;version:1;release:'review'|'world';canvas:number;floor:number;
 standingHeight:number;bones:Record<CharacterBone,{x:number;y:number;angle?:number}>;
 identity:readonly CharacterLayer[];outfits:readonly ModularOutfit[];defaultOutfit:string;
 supportedPoses:readonly string[];
};
export type BoneTransform={x:number;y:number;angle:number};

export function modularOutfit(character:ModularCharacter,id?:string){
 return character.outfits.find(outfit=>outfit.id===(id??character.defaultOutfit))??character.outfits.find(outfit=>outfit.id===character.defaultOutfit)!;
}
export function modularLayers(character:ModularCharacter,outfit?:string){
 return [...character.identity,...modularOutfit(character,outfit).layers].sort((a,b)=>a.order-b.order);
}
/** One repeatable gait; no generated head frames, global clock or outfit-specific animation. */
export function sampleModularPose(character:ModularCharacter,walking:boolean,frame=0){
 // Models face right: planted feet sweep left; lifted feet return right.
 // Reverse time, not the limb lead, so the lift stays on the forward recovery stroke.
 const phase=-(((frame%16)+16)%16)/16*Math.PI*2;
 const transforms=Object.fromEntries(Object.entries(character.bones).map(([bone,point])=>[bone,{...point,angle:point.angle??0}])) as Record<CharacterBone,BoneTransform>;
 if(!walking)return transforms;
 const swing=Math.cos(phase),lift=(p:number)=>4*Math.max(0,-Math.sin(p));
 transforms.nearArm.angle-=swing*9;transforms.farArm.angle+=swing*9;
 transforms.nearLeg.angle+=swing*14;transforms.farLeg.angle-=swing*14;
 transforms.nearLeg.y-=lift(phase);transforms.farLeg.y-=lift(phase+Math.PI);
 // Head and torso deliberately remain identical in every walk frame.
 return transforms;
}
export function validateModularCharacter(character:ModularCharacter){
 const errors:string[]=[];
 if(character.canvas<=0||character.floor>character.canvas||character.standingHeight<=0)errors.push('Invalid frame geometry.');
 if(!character.outfits.some(outfit=>outfit.id===character.defaultOutfit))errors.push('Missing default outfit.');
 for(const outfit of character.outfits){
  const slots=new Set<string>();for(const layer of [...character.identity,...outfit.layers]){
   if(slots.has(layer.slot))errors.push(`${outfit.id}: duplicate ${layer.slot}.`);slots.add(layer.slot);
   if(!character.bones[layer.attachment.bone]||layer.attachment.width<=0||layer.attachment.height<=0)errors.push(`${outfit.id}: invalid ${layer.slot} attachment.`);
  }
 }
 return errors;
}
