import {supportSpaceActive} from '../core/supportFollowthrough';
import {validateGentleCheckins} from '../core/gentleCheckins';
import {supportPreferenceContext} from '../core/supportPreferences';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {useSceneTask} from './useSceneTask';
import {workforcePendingReplies,workforcePhonePrompt,workforceCheckInPrompt,workforceCheckInCandidates,workforceUnreadContacts,validateWorkforcePhoneState,readWorkforceText,validateWorkforcePhone,type WorkforcePhoneState} from '../core/workforcePhone';
import type {MobileResidentId} from '../core/residentProfiles';
type Background={enabled:boolean;ready:boolean;lease:RefObject<AbortController|undefined>;canStart:()=>boolean;free:(id:MobileResidentId)=>boolean};
export function useWorkforcePhone(room:RefObject<RoomState>,write:(speaker:'mana'|MobileResidentId,prompt:string,signal:AbortSignal)=>Promise<string>,context:(id:MobileResidentId,speaker:'mana'|MobileResidentId)=>string,available:(id:MobileResidentId)=>boolean,background?:Background){
 const [messages,setMessages]=useState(()=>room.current.workforcePhone??[]),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const [state,setState]=useState(()=>validateWorkforcePhoneState(room.current.workforcePhoneState,room.current.workforcePhone??[]));
 const request=useRef<AbortController|undefined>(undefined),latest=useRef({write,context,available,background});latest.current={write,context,available,background};
 const entered=useRef(Date.now()),fallbackLease=useRef<AbortController|undefined>(undefined);
 useEffect(()=>()=>request.current?.abort(),[]);
 useEffect(()=>{entered.current=Date.now();if(!background?.enabled)request.current?.abort();},[background?.enabled]);
 const metadata=()=>validateWorkforcePhoneState(room.current.workforcePhoneState,room.current.workforcePhone??[]);
 function changeState(next:WorkforcePhoneState){room.current={...room.current,workforcePhoneState:next};saveRoom(room.current);setState(next);}
 function markRead(id:MobileResidentId){const incoming=[...(room.current.workforcePhone??[])].reverse().find(m=>m.contact===id&&m.from===id);const current=metadata();if(incoming&&current.read[id]!==incoming.id)changeState({...current,read:{...current.read,[id]:incoming.id}});}
 async function exchange(id:MobileResidentId,first:'mana'|MobileResidentId,c:AbortController,automatic=false){
  const allowed=()=>latest.current.available(id)&&(!automatic||!supportSpaceActive(validateGentleCheckins(room.current.gentleCheckins),'mana',id)&&document.visibilityState==='visible'&&!!latest.current.background?.enabled&&latest.current.background.canStart()&&latest.current.background.free(id));
  for(const speaker of [first,first==='mana'?id:'mana'] as const){
   if(!allowed()||c.signal.aborted)return;
   const history=room.current.workforcePhone??[],baseline=history[history.length-1]?.id;
   const prompt=automatic?workforceCheckInPrompt(id,speaker,history,latest.current.context(id,speaker),speaker===first):workforcePhonePrompt(id,speaker,history,latest.current.context(id,speaker));
   const support=supportPreferenceContext(room.current,speaker,speaker==='mana'?id:'mana');
   const text=readWorkforceText(await latest.current.write(speaker,prompt+support,c.signal));
   if(c.signal.aborted||!allowed()||supportPreferenceContext(room.current,speaker,speaker==='mana'?id:'mana')!==support||(room.current.workforcePhone??[])[(room.current.workforcePhone??[]).length-1]?.id!==baseline)return;
   if(automatic&&history.filter(m=>m.contact===id&&m.from===speaker).slice(-4).some(m=>m.text.trim().toLowerCase()===text.toLowerCase()))return;
   if(!text){if(!automatic)setStatus('No message yet. You can try again when the AI is free.');return;}
   const next=validateWorkforcePhone([...history,{id:crypto.randomUUID(),contact:id,from:speaker,at:new Date().toISOString(),text}]);room.current={...room.current,workforcePhone:next};saveRoom(room.current);setMessages(next);
  }
 }
 async function send(id:MobileResidentId){if(request.current||!latest.current.available(id))return;const c=new AbortController();request.current=c;setBusy(true);setStatus('');
  try{await exchange(id,'mana',c);}catch{if(!c.signal.aborted)setStatus('The message could not finish. You can try again.');}finally{if(request.current===c){request.current=undefined;setBusy(false);}}
 }
 useSceneTask(!!background?.enabled,!!background?.ready&&!busy,60_000,background?.lease??fallbackLease,async signal=>{
  const options=latest.current.background;
  if(!options?.enabled||request.current||Date.now()-entered.current<10_000||!options.canStart())return;
  const history=room.current.workforcePhone??[],current=metadata();
  const pending=workforcePendingReplies(history,current).find(m=>latest.current.available(m.contact)&&!supportSpaceActive(validateGentleCheckins(room.current.gentleCheckins),'mana',m.contact));
  if(pending){
   const id=pending.contact,previous=current.replyAttempts?.[id],count=previous?.messageId===pending.id?previous.count+1:1;
   changeState({...current,replyAttempts:{...current.replyAttempts,[id]:{messageId:pending.id,at:new Date().toISOString(),count}}});
   const c=new AbortController(),abort=()=>c.abort();if(signal.aborted)return;signal.addEventListener('abort',abort,{once:true});request.current=c;setBusy(true);
   const allowed=()=>!c.signal.aborted&&document.visibilityState==='visible'&&!!latest.current.background?.enabled&&latest.current.background.canStart()&&latest.current.available(id)&&!supportSpaceActive(validateGentleCheckins(room.current.gentleCheckins),'mana',id)&&(room.current.workforcePhone??[]).filter(m=>m.contact===id).slice(-1)[0]?.id===pending.id;
   try{
    if(!allowed())return;const support=supportPreferenceContext(room.current,'mana',id);
    const text=readWorkforceText(await latest.current.write('mana',workforceCheckInPrompt(id,'mana',room.current.workforcePhone??[],latest.current.context(id,'mana'),false)+support,c.signal));
    if(!text||!allowed()||supportPreferenceContext(room.current,'mana',id)!==support)return;
    const next=validateWorkforcePhone([...(room.current.workforcePhone??[]),{id:crypto.randomUUID(),contact:id,from:'mana',at:new Date().toISOString(),text}]);room.current={...room.current,workforcePhone:next};saveRoom(room.current);setMessages(next);
   }catch{if(!c.signal.aborted)setStatus(count<3?'Mana will try replying when she is free again.':'Mana could not finish this reply. You can continue the conversation from the phone.');}
   finally{signal.removeEventListener('abort',abort);if(request.current===c){request.current=undefined;setBusy(false);}}
   return;
  }
  if(Date.now()-entered.current<90_000)return;
  const id=workforceCheckInCandidates(history,current).find(id=>!supportSpaceActive(validateGentleCheckins(room.current.gentleCheckins),'mana',id)&&latest.current.available(id)&&options.free(id));if(!id)return;
  const at=new Date().toISOString();changeState({...current,attemptAt:at,attempts:{...current.attempts,[id]:at}});
  const c=new AbortController(),abort=()=>c.abort();if(signal.aborted)return;signal.addEventListener('abort',abort,{once:true});request.current=c;setBusy(true);
  try{const first=history.filter(m=>m.contact===id).length%4===0?id:'mana';await exchange(id,first,c,true);}finally{signal.removeEventListener('abort',abort);if(request.current===c){request.current=undefined;setBusy(false);}}
 });
 return {messages,busy,status,send,markRead,unread:workforceUnreadContacts(messages,state)};
}
