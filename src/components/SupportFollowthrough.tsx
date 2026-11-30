import {validateGentleCheckins} from '../core/gentleCheckins';
import type {RoomState} from '../core/companionRoom';
import {townCharacterName} from '../core/townCharacters';
export default function SupportFollowthrough({room}:{room:Pick<RoomState,'gentleCheckins'>}){
 const records=validateGentleCheckins(room.gentleCheckins).filter(r=>r.acceptedSupport).slice(-8).reverse();if(!records.length)return null;
 return <section aria-label="Accepted support"><h3>Following through on care</h3>{records.map(r=><article key={r.sourceId}><strong>{townCharacterName(r.friend)} &amp; {townCharacterName(r.owner)}</strong><p>{r.acceptedSupport==='space'?'A request for space was heard; further automated approaches pause.':r.supportState==='accepted'?'Freshly accepted · waiting to begin':r.supportState==='doing'?r.acceptedSupport==='listen'?'Making time to listen':'Walking over / sharing quiet company':r.supportState==='completed'?r.acceptedSupport==='listen'?'Listening conversation completed':'Quiet support completed':'Interrupted · support was not completed'}</p><details><summary>What they agreed</summary><p>{r.openingText}</p><p>{r.replyText}</p></details></article>)}</section>;
}
