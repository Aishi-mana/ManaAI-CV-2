import type {TownCharacter} from './townCharacters';
export const SCENE_SPEECH_DELIVERED='mana:scene-speech-delivered';
export type SceneSpeechReceipt={speaker:string;context:string;text:string};
export type PendingProjectSpeech={kind:'question'|'answer';speaker:TownCharacter;partner:TownCharacter;projectId:string;context:string;line:string;at:number};
/** Model output is only a draft until the matching speech turn finishes. */
export function deliveredProjectSpeech(pending:readonly PendingProjectSpeech[],receipt:unknown,now=Date.now()){
 if(!receipt||typeof receipt!=='object')return;
 const r=receipt as Partial<SceneSpeechReceipt>;
 return [...pending].reverse().find(p=>p.speaker===r.speaker&&p.context===r.context&&p.line===r.text&&p.at<=now&&now-p.at<120_000);
}
