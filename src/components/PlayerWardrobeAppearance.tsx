import {cloneElement,type CSSProperties,type ReactElement} from 'react';
import {worldCharacterWidth} from '../core/worldCharacterSizing';
import {useWardrobeLook} from './WardrobeContext';
import WardrobeSprite from './WardrobeSprite';
export default function PlayerWardrobeAppearance({area,walking,swimming,facing,pose,children}:{area:string;walking:boolean;swimming:boolean;facing:number;pose:string;children:ReactElement<{style:CSSProperties;children:unknown}>}){
 const look=useWardrobeLook('aishi',area);
 if(!look.art)return children;
 const anchor=look.art.swimAnchor??[440,220],canvas=look.art.swimCanvas??640;
 const size=worldCharacterWidth('aishi')*(swimming?(look.art.swimCanvas??640)/443:(look.art.canvas??512)/443);
 return cloneElement(children,{...{'data-wardrobe-item':look.item?.id,'data-wardrobe-land':!swimming||undefined,'data-wardrobe-swim':swimming||undefined},style:{...children.props.style,'--town-character-width':`${size}px`,'--town-character-size':size,'--wardrobe-x':`${100*anchor[0]/canvas}%`,'--wardrobe-y':`${100*anchor[1]/canvas}%`} as CSSProperties},<><WardrobeSprite className="manaverse-player-sprite" art={look.art} name="Aishi" walking={walking} swimming={swimming} facing={facing} pose={pose}/>{swimming&&<span className="swim-ripples" aria-hidden="true"/>}</>);
}
