/** Approved complete-body swimming drawings; land walk assets remain independent. */
export const AISHI_SWIMWEAR='./companion-room/aishi-swimming-v3/aishi-swimwear.png';
export const AISHI_SWIM_FRAMES=Array.from({length:8},(_,i)=>`./companion-room/aishi-swimming-v3/swim-${i+1}.png`);
// Swimming previews have a larger transparent canvas; preserve the reviewed figure size.
export const AISHI_SWIM_CANVAS_SCALE=512/443;
export const AISHI_SWIM_DURATIONS=[220,160,160,160,180,160,180,220] as const;
export function aishiSwimFrame(elapsed:number){
 let time=Math.max(0,Number.isFinite(elapsed)?elapsed:0)%1440;
 for(let i=0;i<AISHI_SWIM_DURATIONS.length;i++){if(time<AISHI_SWIM_DURATIONS[i])return i;time-=AISHI_SWIM_DURATIONS[i];}
 return 0;
}
