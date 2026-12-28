import type {ResidentId} from '../core/residentProfiles';
import TownResidentSprite from './TownResidentSprite';

export default function ResidentSprite({walking,facing,visible,resident='lyra',pose='idle'}:{walking:boolean;facing:number;visible:boolean;resident?:ResidentId;pose?:string}){
 return <TownResidentSprite id={resident} walking={walking} facing={facing} visible={visible} pose={pose}/>;
}
