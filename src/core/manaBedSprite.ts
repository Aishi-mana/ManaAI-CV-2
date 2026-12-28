/** Display-only registration on Mana's movable mattress; never changes her route. */
export function manaBedSpritePlacement(bed:{x:number;y:number;width:number;mirrored?:boolean}){
 const mirrored=!!bed.mirrored;
 return {point:{x:bed.x+bed.width*(mirrored?.48:.52),y:bed.y+bed.width*.34},facing:mirrored?-1:1,
  transform:`translate(-50%, -50%) rotate(${mirrored?-24:24}deg)`};
}

/** Match the reviewed beanbag seat, including moved, resized and mirrored chairs. */
export function manaChairSpritePlacement(chair:{x:number;y:number;width:number;mirrored?:boolean},pose:'rest'|'nap'='nap'){
 // Seat contact, not the floor in front of the chair. The two complete drawings
 // have different hip positions in their shared transparent canvas.
 return {point:{x:chair.x+chair.width*.5,y:chair.y+chair.width*.56},facing:chair.mirrored?-1:1,transform:`translate(-50%, -${pose==='rest'?88:80}%)`};
}
