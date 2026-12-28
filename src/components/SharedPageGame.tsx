import {useState} from 'react';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import type {SharedPagePuzzlePair} from '../core/projectCreations';

function shuffled<T,>(items:readonly T[]):T[]{
 const result=[...items];
 for(let index=result.length-1;index>0;index--){const swap=Math.floor(Math.random()*(index+1));[result[index],result[swap]]=[result[swap],result[index]];}
 return result;
}

export default function SharedPageGame({pairs,title}:{pairs:readonly SharedPagePuzzlePair[];title:string}){
 const [people,setPeople]=useState<TownCharacter[]>(()=>shuffled(pairs.map(pair=>pair.contributor)));
 const [lines,setLines]=useState<number[]>(()=>shuffled(pairs.map((_,index)=>index)));
 const [selected,setSelected]=useState<TownCharacter>();
 const [matched,setMatched]=useState<TownCharacter[]>([]);
 const [status,setStatus]=useState('Choose a contributor, then choose the line they wrote.');
 function reset(){setPeople(shuffled(pairs.map(pair=>pair.contributor)));setLines(shuffled(pairs.map((_,index)=>index)));setSelected(undefined);setMatched([]);setStatus('Choose a contributor, then choose the line they wrote.');}
 function chooseLine(index:number){
  if(!selected)return;
  const correct=pairs[index]?.contributor===selected;
  if(!correct){setSelected(undefined);setStatus('That line belongs to a different contributor. Try another match.');return;}
  const next=[...matched,selected];setMatched(next);setSelected(undefined);
  setStatus(next.length===pairs.length?'You matched everyone. The saved page and its credits are unchanged.':`Good match. ${next.length} of ${pairs.length} contributions matched.`);
 }
 return <section className="shared-page-game" aria-label={`Play the shared page ${title}`}>
  <h5>Play: who wrote which line?</h5>
  <p>Match each contributor to their original line from this page.</p>
  <div className="shared-page-game-columns">
   <div className="shared-page-game-list" role="group" aria-label="Contributors">
    {people.map(person=><button key={person} className="btn" type="button" aria-pressed={selected===person} disabled={matched.includes(person)} onClick={()=>{setSelected(person);setStatus(`Now choose ${townCharacterName(person)}’s line.`);}}>{townCharacterName(person)}{matched.includes(person)?' · matched':''}</button>)}
   </div>
   <div className="shared-page-game-list" role="group" aria-label="Original contributions">
    {lines.map(index=><button key={index} className="btn" type="button" disabled={!selected||matched.includes(pairs[index]!.contributor)} onClick={()=>chooseLine(index)}>{pairs[index]!.line}</button>)}
   </div>
  </div>
  <p role="status" aria-live="polite">{status}</p>
  <button className="btn" type="button" onClick={reset}>Shuffle and play again</button>
 </section>;
}
