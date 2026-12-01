import type {TownCharacter} from './townCharacters';
import type {TownWalkActor} from './workforce';

export const townActivityKinds=['afternoon','groups','teaching','project','quiet','visits','improvements','furniture'] as const;
export type TownActivityKind=typeof townActivityKinds[number];
export function townActivityBusy(sessions:Record<TownActivityKind,unknown>,except?:TownActivityKind){
 return townActivityKinds.some(kind=>{const session=sessions[kind];return kind!==except&&!!session&&!(typeof session==='object'&&'phase' in session&&(session.phase==='returning'||session.phase==='settling'));});
}
type ActorGroup={actors?:Partial<Record<TownCharacter,TownWalkActor>>;owns?:(id:TownCharacter)=>boolean};
/** Priority order is explicit; the actor list, visibility and camera use the same winner. */
export function collectManagedTownActors(groups:readonly ActorGroup[]){
 const result:Partial<Record<TownCharacter,TownWalkActor>>={};
 for(const group of groups)for(const actor of Object.values(group.actors??{})){
  if(actor&&!result[actor.id]&&(!group.owns||group.owns(actor.id)))result[actor.id]=actor;
 }
 return result;
}
