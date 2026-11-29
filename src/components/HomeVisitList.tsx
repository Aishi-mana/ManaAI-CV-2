import {homeVisitActivityLabels,type HomeVisit} from '../core/homeVisits';
import {townCharacterName} from '../core/townCharacters';
export type HomeVisitControls={waitingForWeather?:string;visits:readonly HomeVisit[];cancel:(id:string)=>void;join?:(id:string)=>void;suggestion:{request:()=>void;busy:boolean;message:string}};
export default function HomeVisitList({waitingForWeather,visits,cancel,join,suggestion}:HomeVisitControls){
 return <section aria-label="Home visits"><h4>Visits with friends</h4><p>Friends ask before coming over, share a short activity, then walk home.</p>
  <button className="btn" disabled={suggestion.busy} onClick={suggestion.request}>{suggestion.busy?'Considering a visit…':'Let friends consider a home visit'}</button>{suggestion.message&&<p role="status">{suggestion.message}</p>}
  {visits.slice(-5).reverse().map(v=><article className="town-project-card" key={v.id}><strong>{townCharacterName(v.guest)} visiting {townCharacterName(v.host)}</strong><p>{homeVisitActivityLabels[v.activity]} · {townCharacterName(v.host)}’s home</p>
   <p>{waitingForWeather===v.id?'Sheltering inside · walking home when weather clears or the return window begins':v.status==='declined'?'Another time':v.status==='agreed'?'Agreed · getting ready':v.status==='travelling'?'Walking over / welcoming the guest':v.status==='sharing'?'Spending time together':v.status==='returning'?v.sharedAt?'Shared time finished · walking home':'Saying goodbye / returning home':v.status==='completed'?'Shared time finished · everyone returned home':v.sharedAt?'Shared time finished; return was interrupted':'Visit ended before a shared activity finished'}{v.reason?` · ${v.reason}`:''}</p>
   <details><summary>Invitation and reply</summary><p>{townCharacterName(v.guest)}: {v.invitation}</p><p>{townCharacterName(v.host)}: {v.reply}</p></details>
   {v.aishi&&<aside><p>{townCharacterName(v.host)} to Aishi: {v.aishi.text}</p><small>{v.aishi.joinedAt?'Aishi joined the shared activity':v.aishi.acceptedAt?'Aishi accepted; attendance needs actual arrival':'An optional invitation for Aishi'}</small>{join&&['travelling','sharing'].includes(v.status)&&<button className="btn" onClick={()=>join(v.id)}>Walk over and join</button>}</aside>}
   {['agreed','travelling','sharing'].includes(v.status)&&<button className="btn" onClick={()=>cancel(v.id)}>End visit and walk home</button>}
  </article>)}
 </section>;
}
