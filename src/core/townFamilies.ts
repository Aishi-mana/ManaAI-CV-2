import {journalClock} from './clock';
import {manaverseWalkRoute} from './manaverseNavigation';
import type {TownCharacter} from './townCharacters';
import type {GatheringPresence,StaffActor,StaffPlan} from './workforce';

export const townFamilies={mira:{guardian:'luna',age:'7–8',home:'luna-home',bedroom:'mira-home',peer:'mana'}} as const;
export const isChildResident=(id:string)=>id==='mira';
export function supervisedPair(first:TownCharacter,second:TownCharacter){return first!=='mira'&&second!=='mira'||first==='luna'||second==='luna';}
export type ChildEscort={active:boolean;homeSince?:number;returning?:boolean;skipSession?:number};
/** A separate walker follows actual guardian presence, never a predicted schedule or glued offset. */
export function childEscortPlan(actor:StaffActor,home:StaffPlan,guardian:GatheringPresence|undefined,state:ChildEscort,now:Date,timeZone:string,shelter:boolean){
 const time=journalClock(now,timeZone).time,indoors=actor.area==='mira-home'||actor.area==='luna-home';
 if(home.pose==='sleep')return {plan:home,state:{active:false}};
 if(state.returning){if(actor.area!=='mira-home'||actor.walking)return {plan:home,state};state={active:false,skipSession:actor.session};}
 if(state.skipSession===actor.session&&actor.area==='mira-home')return {plan:home,state};
 if(!guardian||guardian.blocked){return {plan:indoors?home:{area:actor.area,point:actor.point,pose:'idle',busy:false,status:'Mira is waiting for Luna.'},state};}
 const guardianHome=guardian.area==='luna-home'||guardian.area==='mira-home';
 const homeSince=guardianHome&&actor.area==='luna-home'?(state.homeSince??now.getTime()):undefined;
 if(homeSince!==undefined&&now.getTime()-homeSince>=120000)return {plan:home,state:{active:false,returning:true}};
 let active=state.active;
 if(actor.area===guardian.area&&Math.hypot(actor.point.x-guardian.point.x,actor.point.y-guardian.point.y)<16)active=true;
 // No new late outing or solo journey to catch up with an absent adult.
 if(!active&&!guardianHome)return {plan:home,state:{active:false}};
 if(!active&&(shelter||time<'09:00'||time>='17:00'))return {plan:home,state:{active:false}};
 const visitDownstairs=actor.session%4===2||active||actor.area==='luna-home';
 if(guardianHome&&!visitDownstairs)return {plan:home,state:{active:false}};
 if(guardianHome&&actor.area==='mira-home'&&active&&time>='17:00')return {plan:home,state:{active:false}};
 if(guardianHome&&actor.area==='luna-home'&&time>='17:00')return {plan:home,state:{active:false}};
 const point=[{x:guardian.point.x+6,y:guardian.point.y+3},{x:guardian.point.x-6,y:guardian.point.y+3},guardian.point].find(p=>manaverseWalkRoute(guardian.area,guardian.point,p).length)??guardian.point;
 return {plan:{area:guardian.area,point,pose:'idle',busy:false,status:guardianHome?'Mira is spending a little time near her big sister Luna.':'Mira is walking with her big sister Luna.'},state:{active,...(homeSince!==undefined?{homeSince}:{})}};
}
export function familyTogether(child:GatheringPresence,guardian:GatheringPresence|undefined){return !!guardian&&child.area===guardian.area&&!child.walking&&!child.blocked&&!guardian.walking&&!guardian.blocked&&Math.hypot(child.point.x-guardian.point.x,child.point.y-guardian.point.y)<=10;}

export function townFamilyContext(){return ' Household facts: Mira is Luna’s seven-to-eight-year-old little sister, the same age as Mana. She has her own bedroom inside Luna’s home, enjoys drawing and little discoveries, and only goes outdoors accompanied by Luna. This relationship does not prove they have met the speaker, shared a playdate, given permission, or completed an outing. Use it naturally only when relevant.';}
