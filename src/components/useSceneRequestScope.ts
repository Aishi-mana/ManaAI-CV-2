import {useEffect,type RefObject} from 'react';

/** Nearby requests belong to the current scene, rather than a later visit to it. */
export function useSceneRequestScope(lease:RefObject<AbortController|undefined>,context:string,enabled:boolean){
 useEffect(()=>{
  const cancel=()=>lease.current?.abort();
  const hidden=()=>{if(document.visibilityState!=='visible')cancel();};
  if(!enabled)cancel();
  document.addEventListener('visibilitychange',hidden);
  return ()=>{document.removeEventListener('visibilitychange',hidden);cancel();};
 },[lease,context,enabled]);
}
