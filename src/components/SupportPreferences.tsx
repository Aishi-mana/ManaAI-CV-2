import {knownSupportPreferences,supportLabels,type SupportInput} from '../core/supportPreferences';
import {townCharacterName} from '../core/townCharacters';
export default function SupportPreferences({room,timeZone}:{room:SupportInput;timeZone:string}){
 const preferences=knownSupportPreferences(room);if(!preferences.length)return null;
 return <details className="town-friendship-habits"><summary>Support preferences friends have heard</summary><p>Earlier words can guide a gentle offer. Friends still ask each time.</p>{preferences.map(p=><article key={`${p.owner}:${p.knownBy}`}><strong>{townCharacterName(p.owner)} · {supportLabels[p.kind]}</strong><p>Heard by {townCharacterName(p.knownBy)} · {p.temporary?'For that day':'Earlier preference'}</p><blockquote>{p.quote}</blockquote><time dateTime={p.at}>{new Intl.DateTimeFormat(undefined,{timeZone,dateStyle:'medium'}).format(new Date(p.at))}</time></article>)}</details>;
}
