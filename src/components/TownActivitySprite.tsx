import {residentActivityArt} from '../core/residentActivityArt';
import {mobileResidentIds,type AllResidentId} from '../core/residentProfiles';
import {townCharacterName,type TownCharacter} from '../core/townCharacters';
import ManaSprite from './ManaSprite';
import ResidentSprite from './ResidentSprite';

export default function TownActivitySprite({id,pose,walking,facing,visible=true}:{id:TownCharacter;pose:string;walking:boolean;facing:number;visible?:boolean}){
 if(id==='mana')return <ManaSprite walking={walking} facing={facing} visible={visible} pose={pose==='read'||pose==='water'||pose==='window'?pose:pose==='sketch'||pose==='write'||pose==='think'?'think':'idle'}/>;
 if(!(mobileResidentIds as readonly string[]).includes(id))return <ResidentSprite resident={id as 'luna'|'lyra'} pose={pose} walking={walking} facing={facing} visible={visible}/>;
 return <img className="visitor-idle" data-walking={walking||undefined} data-activity-pose={walking?'walk':pose} src={residentActivityArt(id as AllResidentId,pose,walking,Math.floor(performance.now()/160))} alt={townCharacterName(id)} style={{scale:`${facing} 1`}} draggable={false}/>;
}
