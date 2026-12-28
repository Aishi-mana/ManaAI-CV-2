import type {TownCharacter} from '../core/townCharacters';
import ManaSprite from './ManaSprite';
import TownResidentSprite from './TownResidentSprite';

export default function TownActivitySprite({id,pose,walking,facing,visible=true,area,swimming=false}:{id:TownCharacter;pose:string;walking:boolean;facing:number;visible?:boolean;area?:string;swimming?:boolean}){
 if(id==='mana')return <ManaSprite area={area} swimming={swimming} walking={walking} facing={facing} visible={visible} pose={pose==='read'||pose==='water'||pose==='window'||pose==='think'||pose==='sketch'||pose==='work'||pose==='sleep'||pose==='play'||pose==='rest'||pose==='nap'||pose==='wave'||pose==='drag'||pose==='blink'?pose:pose==='write'?'sketch':'idle'}/>;
 return <TownResidentSprite area={area} swimming={swimming} id={id} pose={pose} walking={walking} facing={facing} visible={visible}/>;
}
