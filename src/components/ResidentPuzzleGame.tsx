import {useState} from 'react';
import type {ResidentPuzzle} from '../core/projectCreations';

export default function ResidentPuzzleGame({puzzle,title,owner}:{puzzle:ResidentPuzzle;title:string;owner:string}){
 const [answer,setAnswer]=useState<number>();
 const correct=answer===puzzle.answerIndex;
 return <section className="shared-page-game resident-puzzle-game" aria-label={`${owner}’s puzzle: ${title}`}>
  <h5>{owner}’s puzzle</h5>
  <p>{puzzle.question}</p>
  <div className="shared-page-game-list" role="group" aria-label="Puzzle answers">
   {puzzle.choices.map((choice,index)=><button key={index} className="btn" type="button" aria-pressed={answer===index} disabled={answer!==undefined} onClick={()=>setAnswer(index)}>{choice}</button>)}
  </div>
  {answer!==undefined&&<p role="status" aria-live="polite">{correct?'That’s right.':'Not quite.'} {puzzle.explanation}</p>}
  {answer!==undefined&&<button className="btn" type="button" onClick={()=>setAnswer(undefined)}>Play again</button>}
 </section>;
}
