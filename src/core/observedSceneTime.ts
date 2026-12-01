/** Suspended or invalid ticks are interruptions, never a slice of observed work. */
export function observedSceneDelta(gap:number,cap:number){
 return Number.isFinite(gap)&&gap>0&&gap<=2500?Math.min(cap,gap):undefined;
}
