import type {MobileResidentId} from '../core/residentProfiles';
import {residentProfiles} from '../core/residentProfiles';
import type {WorkforceMessage} from '../core/workforcePhone';
export default function WorkforcePhoneThread({id,messages,busy,status,ready,onSend}:{id:MobileResidentId;messages:WorkforceMessage[];busy:boolean;status:string;ready:boolean;onSend:(id:MobileResidentId)=>void}){
 return <div className="room-phone-list"><div className="room-phone-thread">{messages.filter(m=>m.contact===id).map(m=><article key={m.id} className={`room-phone-message ${m.from==='mana'?'room-phone-message-mana':''}`}><small>{m.from==='mana'?'Mana':residentProfiles[id].name}</small><p>{m.text}</p></article>)}</div><button type="button" className="btn" disabled={!ready||busy} onClick={()=>onSend(id)}>{busy?'Writing…':'Let Mana send a message'}</button>{status&&<p role="status">{status}</p>}</div>;
}
