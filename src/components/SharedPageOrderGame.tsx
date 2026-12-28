import {useState} from 'react';
import {townCharacterName} from '../core/townCharacters';
import type {SharedPagePuzzlePair} from '../core/projectCreations';

function scrambledOrder(count:number){
 const order=Array.from({length:count},(_,index)=>index);
 for(let index=order.length-1;index>0;index--){const swap=Math.floor(Math.random()*(index+1));[order[index],order[swap]]=[order[swap]!,order[index]!];}
 if(order.every((value,index)=>value===index)&&order.length>1)order.push(order.shift()!);
 return order;
}

export default function SharedPageOrderGame({pairs,title}:{pairs:readonly SharedPagePuzzlePair[];title:string}){
 const [order,setOrder]=useState(()=>scrambledOrder(pairs.length));
 const [status,setStatus]=useState('Use Move up and Move down to restore the saved order.');
 const solved=order.length===pairs.length&&order.every((line,index)=>line===index);
 const move=(index:number,direction:-1|1)=>{
  const target=index+direction;if(target<0||target>=order.length||solved)return;
  const next=[...order];[next[index],next[target]]=[next[target]!,next[index]!];setOrder(next);
  setStatus(next.every((line,position)=>line===position)?'The page is back in its saved order. The original creation and credits are unchanged.':`Moved ${townCharacterName(pairs[order[index]!]!.contributor)}’s line to position ${target+1} of ${next.length}.`);
 };
 function reset(){setOrder(scrambledOrder(pairs.length));setStatus('Use Move up and Move down to restore the saved order.');}
 return <section className="shared-page-game shared-page-order-game" aria-label={`Rebuild the saved order of ${title}`}>
  <h5>Play: put the page back in order</h5>
  <p>Arrange the credited lines in the same order as the saved page. This round does not change the page or its credits.</p>
  <ol className="shared-page-game-list" aria-label="Reorder the saved contributions">
   {order.map((pairIndex,index)=>{const pair=pairs[pairIndex]!;return <li key={pair.contributor} className="shared-page-order-row">
    <span><strong>{townCharacterName(pair.contributor)}:</strong> {pair.line}</span>
    <span className="shared-page-order-controls">
     <button className="btn" type="button" aria-label={`Move ${townCharacterName(pair.contributor)}’s line up`} disabled={index===0||solved} onClick={()=>move(index,-1)}>Move up</button>
     <button className="btn" type="button" aria-label={`Move ${townCharacterName(pair.contributor)}’s line down`} disabled={index===order.length-1||solved} onClick={()=>move(index,1)}>Move down</button>
    </span>
   </li>;})}
  </ol>
  <p role="status" aria-live="polite">{status}</p>
  <button className="btn" type="button" onClick={reset}>Shuffle and play again</button>
 </section>;
}
