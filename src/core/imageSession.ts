/** Owns one native job and one GPU lease, including cancellation during startup. */
export function imageSession(
 start:()=>Promise<string>,
 stop:(id:string)=>Promise<unknown>,
 acquire:(signal:AbortSignal)=>Promise<()=>Promise<void>>,
){
 let id:string|undefined,cancelled=false,begin:Promise<string|undefined>|undefined,ending:Promise<void>|undefined;
 let release:(()=>Promise<void>)|undefined,released:Promise<void>|undefined;
 const controller=new AbortController();
 const free=()=>released??(released=release?release():Promise.resolve());
 return {
  signal:controller.signal,
  start(){return begin??(begin=(async()=>{
   release=await acquire(controller.signal);
   if(cancelled||controller.signal.aborted)return;
   id=await start();
   return cancelled?undefined:id;
  })());},
  stop(){cancelled=true;controller.abort();
   return ending??(ending=(async()=>{
    try{await begin;}catch{/* Failed startup still releases its lease. */}
    try{if(id)await stop(id);}finally{await free();}
   })());
  },
  complete:free,
 };
}
