import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {workforcePhonePrompt,readWorkforceText,validateWorkforcePhone} from '../core/workforcePhone';
import type {MobileResidentId} from '../core/residentProfiles';
export function useWorkforcePhone(room:RefObject<RoomState>,write:(speaker:'mana'|MobileResidentId,prompt:string,signal:AbortSignal)=>Promise<string>,context:(id:MobileResidentId)=>string,available:(id:MobileResidentId)=>boolean){
 const [messages,setMessages]=useState(()=>room.current.workforcePhone??[]),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const request=useRef<AbortController|undefined>(undefined),latest=useRef({write,context,available});latest.current={write,context,available};
 useEffect(()=>()=>request.current?.abort(),[]);
 async function send(id:MobileResidentId){if(request.current||!latest.current.available(id))return;const c=new AbortController();request.current=c;setBusy(true);setStatus('');
  try{for(const speaker of ['mana',id] as const){if(!latest.current.available(id))break;const history=room.current.workforcePhone??[];
   const text=readWorkforceText(await latest.current.write(speaker,workforcePhonePrompt(id,speaker,history,latest.current.context(id)),c.signal));c.signal.throwIfAborted();
   if(!text){setStatus('No message yet. You can try again when the AI is free.');break;}
   const next=validateWorkforcePhone([...history,{id:crypto.randomUUID(),contact:id,from:speaker,at:new Date().toISOString(),text}]);room.current={...room.current,workforcePhone:next};saveRoom(room.current);setMessages(next);
  }}catch{if(!c.signal.aborted)setStatus('The message could not finish. You can try again.');}finally{if(request.current===c){request.current=undefined;setBusy(false);}}
 }
 return {messages,busy,status,send};
}
