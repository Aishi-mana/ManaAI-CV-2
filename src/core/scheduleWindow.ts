/** Check both endpoints and every clock-minute boundary, even for second-offset requests. */
export function scheduleWindowAvailable(start:number,end:number,available:(at:number)=>boolean){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return false;
 if(!available(start))return false;
 for(let at=(Math.floor(start/60_000)+1)*60_000;at<end;at+=60_000)if(!available(at))return false;
 return available(end);
}
