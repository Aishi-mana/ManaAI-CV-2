import {eventAttendees,summerMusicEvening,type SharedTownEvent} from './sharedTownEvents';
import type {GatheringPresence} from './workforce';
import type {TownCharacter} from './townCharacters';

// An app-supplied instrumental score; never attributed to a model or external song.
export const summerChimeNotes=[72,76,79,76,74,77,81,79,76,74,72,67,69,72,74,72] as const;
export function summerPerformanceReady(event:SharedTownEvent,presence:Partial<Record<TownCharacter|'aishi',GatheringPresence>>){
 const people=eventAttendees(event,presence);return event.definition==='summer-music'&&event.status==='gathering'&&summerMusicEvening.tasks.every(task=>event.tasks.some(saved=>saved.id===task.id&&saved.completedAt))&&people.includes('nova')&&people.includes('edda')&&people.filter(id=>id!=='aishi').length>=3;
}
export function createSummerMusic(context:AudioContext){
 const master=context.createGain();master.gain.value=0;master.connect(context.destination);
 const buffers=context.createBuffer(1,context.sampleRate*16,context.sampleRate),samples=buffers.getChannelData(0);
 for(let i=0;i<summerChimeNotes.length;i++){
  const frequency=440*Math.pow(2,(summerChimeNotes[i]-69)/12),offset=Math.floor(i*.8*context.sampleRate);
  for(let j=0;j<context.sampleRate*1.7&&offset+j<samples.length;j++){const t=j/context.sampleRate,envelope=Math.min(1,t/.015)*Math.exp(-t*3.8);samples[offset+j]+=.22*envelope*(Math.sin(2*Math.PI*frequency*t)+.25*Math.sin(2*Math.PI*frequency*2*t));}
 }
 const source=context.createBufferSource();source.buffer=buffers;source.loop=true;source.connect(master);source.start();
 const volume=(value:number)=>{master.gain.cancelScheduledValues(context.currentTime);master.gain.setTargetAtTime(Math.max(0,Math.min(1,Number.isFinite(value)?value:0)),context.currentTime,.06);};
 return {volume,async play(value:number){await context.resume();volume(value);},async stop(){master.gain.cancelScheduledValues(context.currentTime);master.gain.setValueAtTime(0,context.currentTime);await context.suspend();},async dispose(){source.stop();source.disconnect();master.disconnect();await context.close();}};
}
