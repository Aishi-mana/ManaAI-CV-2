import {useId,useRef,useState} from 'react';
import {aishiHangoutKinds,hangoutName,type AishiHangout,type AishiHangoutKind,type CharacterHangoutOffer} from '../core/aishiHangouts';
import type {TownCharacter} from '../core/residentRelationships';
export default function AishiHangoutPanel({offer,onAccept,onDecline,hangout,nearby,pending,message,ready,onInvite,onCancel}:{offer?:CharacterHangoutOffer;onAccept?:()=>void;onDecline?:()=>void;hangout?:AishiHangout;nearby:TownCharacter[];pending?:TownCharacter;message:string;ready:boolean;onInvite:(owner:TownCharacter,kind:AishiHangoutKind)=>void;onCancel:()=>void}){
 const [owner,setOwner]=useState<TownCharacter>(),[kind,setKind]=useState<AishiHangoutKind>('park');
 const id=useId(),trigger=useRef<HTMLButtonElement>(null);
 const available=!!offer||!!hangout||!!nearby.length||!!pending||!!message;
 const title=offer?`${hangoutName(offer.owner)} invites you`:hangout?`Time with ${hangoutName(hangout.owner)}`:pending?`Asking ${hangoutName(pending)}…`:'Invite someone';
 return <div className="hangout-menu">
  <button ref={trigger} type="button" className="btn hangout-menu-trigger" popoverTarget={id} disabled={!available} title={available?title:'No one is nearby to invite yet.'}>
   {title}{!offer&&!hangout&&!pending&&nearby.length>0&&<span className="hangout-menu-count">{nearby.length}</span>}
  </button>
  <section id={id} popover="auto" role="dialog" className="hangout-menu-popover" aria-label={title} onToggle={event=>{
   if(event.newState!=='open')return;
   const panel=event.currentTarget,bounds=trigger.current?.getBoundingClientRect();if(!bounds)return;
   panel.style.left=`${Math.max(12,Math.min(window.innerWidth-panel.offsetWidth-12,bounds.left))}px`;
   panel.style.top=`${Math.max(12,Math.min(window.innerHeight-panel.offsetHeight-12,bounds.bottom+8))}px`;
  }}>
   <header><strong>{title}</strong><button type="button" className="btn" popoverTarget={id} popoverTargetAction="hide" aria-label="Close invitations">×</button></header>
   {offer?<><p role="status">{offer.text}</p><p>{aishiHangoutKinds[offer.kind].label}</p><div className="aishi-hangout-choices"><button type="button" className="btn" onClick={onAccept}>Accept</button><button type="button" className="btn" onClick={onDecline}>Not now</button></div><small>Only accepting starts the walk. You can end the hangout at any time.</small></>:
    hangout?<><strong>{aishiHangoutKinds[hangout.kind].label}</strong><p role="status">{hangout.phase==='sharing'?'Spending time together.':`Walking to the meeting place. ${hangoutName(hangout.owner)} will follow their own route.`}</p><button className="btn" type="button" onClick={onCancel}>End hangout</button></>:
     pending?<><p role="status">Asking {hangoutName(pending)}…</p><button className="btn" type="button" onClick={onCancel}>Cancel invitation</button></>:
      nearby.length>0?<><p className="hint-soft">Choose someone nearby.</p><div className="hangout-menu-characters">{nearby.map(person=><button className="btn" type="button" key={person} aria-pressed={owner===person} onClick={()=>setOwner(person)}>{hangoutName(person)}</button>)}</div>
       {owner&&nearby.includes(owner)&&<div className="hangout-menu-details"><label>Spend time together <select aria-label="Hangout activity" value={kind} onChange={event=>setKind(event.target.value as AishiHangoutKind)}>{Object.entries(aishiHangoutKinds).map(([id,activity])=><option key={id} value={id}>{activity.label}</option>)}</select></label><button className="btn" type="button" disabled={!ready} onClick={()=>onInvite(owner,kind)}>Ask {hangoutName(owner)}</button><small>They may decline. Plans become memories only after you meet and finish.</small></div>}</>:<p>No one is nearby to invite yet.</p>}
   {message&&<p role="status">{message}</p>}
  </section>
 </div>;
}
