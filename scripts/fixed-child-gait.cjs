/** Permanent anatomical identities; never pick a leg by its current screen side. */
const TAU=Math.PI*2;
function sampleFixedChildGait(frame){
 const i=((frame%8)+8)%8,p=i/8*TAU;
 return {right:{id:'right',angle:-18*Math.cos(p),lift:5*Math.max(0,-Math.sin(p)),bent:i===6},
         left:{id:'left',angle:18*Math.cos(p),lift:5*Math.max(0,Math.sin(p)),bent:i===2}};
}
module.exports={sampleFixedChildGait};
