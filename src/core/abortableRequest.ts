/** Settle the caller on cancellation even if a model backend ignores AbortSignal. */
export function abortableRequest<T>(signal:AbortSignal,work:()=>PromiseLike<T>|T):Promise<T>{
 return new Promise<T>((resolve,reject)=>{
  let settled=false;
  const finish=(action:()=>void)=>{if(settled)return;settled=true;signal.removeEventListener('abort',abort);action();};
  const abort=()=>finish(()=>reject(new DOMException('The request was cancelled.','AbortError')));
  if(signal.aborted){abort();return;}
  signal.addEventListener('abort',abort,{once:true});
  try{
   Promise.resolve(work()).then(value=>finish(()=>resolve(value)),error=>finish(()=>reject(error)));
  }catch(error){finish(()=>reject(error));}
 });
}
