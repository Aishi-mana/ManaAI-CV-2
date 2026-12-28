import {useEffect,useState} from 'react';
import {aishiHangoutKinds,hangoutName,type AishiHangout,type AishiHangoutKind,type CharacterHangoutOffer} from '../core/aishiHangouts';
import type {TownCharacter} from '../core/residentRelationships';
import {SceneInteractionDialog} from './SceneInteraction';
export default function AishiHangoutPanel({offer,onAccept,onDecline,hangout,nearby,pending,message,ready,onInvite,onCancel,embedded=false}:{offer?:CharacterHangoutOffer;onAccept?:()=>void;onDecline?:()=>void;hangout?:AishiHangout;nearby:TownCharacter[];pending?:TownCharacter;message:string;ready:boolean;onInvite:(owner:TownCharacter,kind:AishiHangoutKind)=>void;onCancel:()=>void;embedded?:boolean}){
 const [owner,setOwner]=useState<TownCharacter>(),[kind,setKind]=useState<AishiHangoutKind>('park'),[open,setOpen]=useState(false);
 const available=!!offer||!!hangout||!!nearby.length||!!pending||!!message;
 const title=offer?`${hangoutName(offer.owner)} invites you`:hangout?`Time with ${hangoutName(hangout.owner)}`:pending?`Asking ${hangoutName(pending)}…`:'Invite someone';
 useEffect(()=>{if(!available)setOpen(false);},[available]);
 const content=<section className="hangout-menu-popover" aria-label="Spend time with a friend">
   {offer?<><p role="status">{offer.text}</p><p>{aishiHangoutKinds[offer.kind].label}</p><div className="aishi-hangout-choices"><button type="button" className="btn" onClick={onAccept}>Accept</button><button type="button" className="btn" onClick={onDecline}>Not now</button></div><small>Only accepting starts the walk. You can end the hangout at any time.</small></>:
    hangout?<><strong>{aishiHangoutKinds[hangout.kind].label}</strong><p role="status">{hangout.kind==='shop'?'Lyra will collect Mana and accompany her to the counter. End the visit to send them back together.':hangout.phase==='sharing'?'Spending time together.':`Walking to the meeting place. ${hangoutName(hangout.owner)} will follow their own route.`}</p><button className="btn" type="button" onClick={onCancel}>End hangout</button></>:
     pending?<><p role="status">Asking {hangoutName(pending)}…</p><button className="btn" type="button" onClick={onCancel}>Cancel invitation</button></>:
      nearby.length>0?<><p className="hint-soft">Choose someone nearby.</p><div className="hangout-menu-characters">{nearby.map(person=><button className="btn" type="button" key={person} aria-pressed={owner===person} onClick={()=>setOwner(person)}>{hangoutName(person)}</button>)}</div>
       {owner&&nearby.includes(owner)&&<div className="hangout-menu-details"><label>Spend time together <select aria-label="Hangout activity" value={kind} onChange={event=>setKind(event.target.value as AishiHangoutKind)}>{Object.entries(aishiHangoutKinds).filter(([id])=>id!=='shop'||owner==='mana').map(([id,activity])=><option key={id} value={id}>{activity.label}</option>)}</select></label><button className="btn" type="button" disabled={!ready} onClick={()=>onInvite(owner,kind)}>Ask {hangoutName(owner)}</button><small>They may decline. Shopping also needs Lyra’s agreement and never promises a purchase.</small></div>}</>:<p>No one is nearby to invite yet.</p>}
   {message&&<p role="status">{message}</p>}
  </section>;
 if(embedded)return <section className="hangout-menu hangout-menu-embedded" aria-label="Friend hangout">{content}</section>;
 return <div className="hangout-menu">
  <button type="button" className="btn hangout-menu-trigger" aria-expanded={open&&available} disabled={!available} title={available?title:'No one is nearby to invite yet.'} onClick={()=>setOpen(true)}>
   {title}{!offer&&!hangout&&!pending&&nearby.length>0&&<span className="hangout-menu-count">{nearby.length}</span>}
  </button>
  {open&&available&&<SceneInteractionDialog title={title} onClose={()=>setOpen(false)}>{content}</SceneInteractionDialog>}
 </div>;
}
