import {createContext,useContext,useEffect,useMemo,useState,type ImgHTMLAttributes,type ReactNode} from 'react';
import {manaOriginalTownAsset,slotFromSource} from '../core/manaOutfits';
import {CHARACTER_BUILDER_KEY,MANA_BASE_PROJECT_ID,loadCharacterBuilder,type CharacterProject} from '../core/characterBuilder';
import {readStored,subscribePersistence} from '../core/persistence';
import type {EquippedAppearance} from '../core/characterAppearance';
import {manaModularTownLook,manaTownAction,manaTownActionPose,manaTownActionCharacter,manaTownActionTransform,manaTownActionBlink} from '../core/manaModularTown';
import ModularCharacterSprite from './ModularCharacterSprite';
import {useWalkFrame} from './useWalkFrame';

type TownLook=ReturnType<typeof manaModularTownLook>;
export const ManaTownAppearanceContext=createContext<{project?:CharacterProject;look?:TownLook;mode:'modular'|'original'}>({mode:'original'});
function savedMana(){return loadCharacterBuilder().projects.find(p=>p.id===MANA_BASE_PROJECT_ID);}
export function ManaTownAppearanceProvider({look,mode,children}:{look:EquippedAppearance;mode:'modular'|'original';children:ReactNode}){
 const [saved,setSaved]=useState(()=>({raw:readStored(CHARACTER_BUILDER_KEY),project:savedMana()}));
 useEffect(()=>subscribePersistence(()=>{const raw=readStored(CHARACTER_BUILDER_KEY);setSaved(previous=>raw===previous.raw?previous:{raw,project:savedMana()});}),[]);
 const appearance=useMemo(()=>saved.project&&mode==='modular'?manaModularTownLook(saved.project,look):undefined,[saved.project,mode,look.hairstyle,look.backHairstyle,look.outfit,JSON.stringify(look.accessories)]);
 const value=useMemo(()=>({project:saved.project,look:appearance,mode}),[saved.project,appearance,mode]);
 return <ManaTownAppearanceContext.Provider value={value}>{children}</ManaTownAppearanceContext.Provider>;
}
function FittedMana({project,look,action,blink,style,className,visible=true,...props}:ImgHTMLAttributes<HTMLImageElement>&{project:CharacterProject;look:NonNullable<TownLook>;action:string;blink:boolean;visible?:boolean}){
 const selected=manaTownAction(project,action)!;
 const interval=selected.clip?.frameMs??selected.frameMs??70;
 const frame=useWalkFrame(!!selected.clip||!!selected.builtin,visible,16,interval);
 const character=useMemo(()=>manaTownActionCharacter(look.character,action,frame),[look.character,action,frame]);
 return <span className={className} data-modular-town="mana" data-modular-frame={frame} data-animation-ms={selected.clip||selected.builtin?interval:undefined} data-activity-pose={action} data-walking={action==='walk'||undefined} data-night={(props as Record<string,unknown>)['data-night'] as boolean|undefined} style={{display:'block',width:'100%',aspectRatio:'1',...style}}>
  <ModularCharacterSprite character={character} outfit="appearance-preview" walking={action==='walk'} frame={frame} pose={manaTownActionPose(project,action,frame)} frameTransform={manaTownActionTransform(project,action,frame)} blink={manaTownActionBlink(project,action,frame,blink)} visible={visible}/>
 </span>;
}
/** Keep original image geometry, bed transforms and profile crops on unfinished action poses. */
export default function ManaTownImage({src,style,townVisible=true,...props}:ImgHTMLAttributes<HTMLImageElement>&{townVisible?:boolean}){
 const equipped=useContext(ManaTownAppearanceContext),slot=src?slotFromSource(src):undefined;
 const declared=(props as Record<string,unknown>)['data-activity-pose'];
 const action=typeof declared==='string'?declared:slot?.startsWith('walk-')?'walk':slot?.replace(/-(a|b)$/,'');
 const world=props.alt==='Mini Mana'||typeof declared==='string';
 if(equipped.mode==='modular'&&world&&equipped.project&&equipped.look&&action&&manaTownAction(equipped.project,action))return <FittedMana {...props} style={style} project={equipped.project} look={equipped.look} action={action} blink={slot==='blink'||action==='blink'} visible={townVisible}/>;
 const asset=src?manaOriginalTownAsset(src):undefined,mask=asset?.mask?`url("${asset.mask}")`:undefined;
 return <img {...props} src={asset?.src??src} data-mana-town-outfit="default" data-modular-fallback={equipped.mode==='modular'&&world?true:undefined} style={{...style,...(mask?{maskImage:mask,WebkitMaskImage:mask,maskSize:'100% 100%',WebkitMaskSize:'100% 100%',maskRepeat:'no-repeat',WebkitMaskRepeat:'no-repeat'}:{})}}/>;
}
