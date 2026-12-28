import {residentProfiles,type AllResidentId} from './residentProfiles';
import type {TownActorId} from './townCharacters';
import metrics from './chibiArtMetrics.json';
import {CHIBI_SPRITE_TEMPLATE} from './spriteTemplate';

/** Visual ages follow profiles; “adult” never invents a numeric age. */
export function avatarProportions(id:TownActorId){
 const age=id==='mana'?'7–8':id==='aishi'?'adult':id==='pet-bot'?'robot':residentProfiles[id as AllResidentId].age;
 const years=Number.parseInt(age,10);
 const stage=id==='pet-bot'?'robot':Number.isFinite(years)?years<9?'young-child':years<13?'older-child':years<18?'teen':'adult':'adult';
 const spec=stage==='robot'?undefined:CHIBI_SPRITE_TEMPLATE.proportions[stage];
 // Measure actual opaque standing art, so new transparent padding cannot change age scale.
 const measured=(metrics as Record<string,{canvasWidth:number;standingHeight:number;sharedCanvasWidth?:number;heads?:number}>)[id];
 const canvas=measured?.canvasWidth??443,standingHeight=measured?.standingHeight??420;
 const heads=measured?.heads??spec?.heads;
 // Reviewed reference templates already contain their relative age height.
 // Render that whole canvas at the common width rather than enlarging its body.
 const width=stage==='robot'?48:measured?.sharedCanvasWidth??(spec?.visibleHeight??0)*canvas/standingHeight;
 const visibleHeight=measured?.sharedCanvasWidth?width*standingHeight/canvas:spec?.visibleHeight??0;
 return {age,stage,style:'chibi',heads,width,canvas,standingHeight,visibleHeight:stage==='robot'?undefined:visibleHeight} as const;
}
