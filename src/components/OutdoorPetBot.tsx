import {townArt} from '../core/townArt';
import {ROOM_ART} from '../core/companionRoom';
import {worldCharacterWidth} from '../core/worldCharacterSizing';
import {type StreetPoint} from '../core/manaverseStreet';

export default function OutdoorPetBot({point,facing}:{point:StreetPoint;facing:number}) {
 return <div className="manaverse-street-actor manaverse-pet-bot" data-character="pet-bot" style={{width:`calc(${worldCharacterWidth('pet-bot')} * var(--scene-design-unit))`,left:`${point.x}%`,top:`${point.y}%`,zIndex:Math.round(point.y)}}>
  <img src={townArt(ROOM_ART+'pet_bot.webp')} style={{scale:`${facing} 1`}} alt="Pet Bot following Mana" draggable={false}/>
 </div>;
}
