import {journalClock} from './clock';
import {manaverseWalkRoute} from './manaverseNavigation';
import type {TownCharacter} from './townCharacters';
import type {GatheringPresence,StaffActor,StaffPlan} from './workforce';
import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';

export const townFamilies={mira:{guardian:'luna',age:'7',home:'luna-home',bedroom:'mira-home',peer:'mana'}} as const;
export const isChildResident=(id:string)=>['mana','mira','git-coffee','office-coffee'].includes(id);
export const isFamiliarDaytimeArea=(area:string)=>['park','square','street','district','library'].includes(area);
const residentAge=(id:string)=>id in characterAges?characterAges[id as keyof typeof characterAges]:0;
export function youngChildHasGuardian(child:string,companions:readonly string[]){
 if(residentAge(child)>=INDEPENDENT_MINOR_AGE)return true;
 const eligible=child==='mira'?['luna']:child==='mana'?['lyra','aishi']:companions.filter(id=>residentAge(id)>=18);
 return eligible.some(id=>companions.includes(id));
}
export function supervisedPair(first:TownCharacter,second:TownCharacter){
 if(first!=='mira'&&second!=='mira')return true;
 const other=first==='mira'?second:first;
 return other==='luna'||isChildResident(other);
}
export type ChildEscort={active:boolean;homeSince?:number;returning?:boolean;skipSession?:number};
/** Mira can use familiar park paths alone by day; family outings still follow actual guardian presence. */
export function childEscortPlan(actor:StaffActor,home:StaffPlan,guardian:GatheringPresence|undefined,state:ChildEscort,now:Date,timeZone:string,shelter:boolean,eventOuting=false){
 const time=journalClock(now,timeZone).time,indoors=actor.area==='mira-home'||actor.area==='luna-home';
 if(home.pose==='sleep')return {plan:home,state:{active:false}};
 if(state.returning){if(actor.area!=='mira-home'||actor.walking)return {plan:home,state};state={active:false,skipSession:actor.session};}
 if(!eventOuting&&state.skipSession===actor.session&&actor.area==='mira-home')return {plan:home,state};
 const daytime=time>='09:00'&&time<'17:00';
 if(!eventOuting&&daytime&&!shelter&&isFamiliarDaytimeArea(home.area))return {plan:home,state:{active:false}};
 if(!eventOuting&&(shelter||!daytime)){
  if(indoors)return {plan:home,state:{active:false}};
  return {plan:{...home,status:'Mira is heading home after her daytime outing.'},state:{active:false,returning:true}};
 }
 if(!guardian||guardian.blocked){
  if(indoors)return {plan:home,state:{active:false}};
  return {plan:{...home,status:'Mira is heading home after her daytime outing.'},state:{active:false,returning:true}};
 }
 const guardianHome=guardian.area==='luna-home'||guardian.area==='mira-home';
 const homeSince=guardianHome&&actor.area==='luna-home'?(state.homeSince??now.getTime()):undefined;
 if(!eventOuting&&homeSince!==undefined&&now.getTime()-homeSince>=120000)return {plan:home,state:{active:false,returning:true}};
 let active=state.active;
 if(actor.area===guardian.area&&Math.hypot(actor.point.x-guardian.point.x,actor.point.y-guardian.point.y)<16)active=true;
 // No new late outing or solo journey to catch up with an absent adult.
 if(!active&&!guardianHome)return {plan:home,state:{active:false}};
 if(!active&&(shelter||time<'09:00'||time>=(eventOuting?'18:45':'17:00')))return {plan:home,state:{active:false}};
 const visitDownstairs=eventOuting||actor.session%4===2||active||actor.area==='luna-home';
 if(guardianHome&&!visitDownstairs)return {plan:home,state:{active:false}};
 if(!eventOuting&&guardianHome&&actor.area==='mira-home'&&active&&time>='17:00')return {plan:home,state:{active:false}};
 if(!eventOuting&&guardianHome&&actor.area==='luna-home'&&time>='17:00')return {plan:home,state:{active:false}};
 const point=[{x:guardian.point.x+6,y:guardian.point.y+3},{x:guardian.point.x-6,y:guardian.point.y+3},guardian.point].find(p=>manaverseWalkRoute(guardian.area,guardian.point,p).length)??guardian.point;
 return {plan:{area:guardian.area,point,pose:'idle',busy:false,status:guardianHome?'Mira is spending a little time near her big sister Luna.':'Mira is walking with her big sister Luna.'},state:{active,...(homeSince!==undefined?{homeSince}:{})}};
}
export function familyTogether(child:GatheringPresence,guardian:GatheringPresence|undefined){return !!guardian&&child.area===guardian.area&&!child.walking&&!child.blocked&&!guardian.walking&&!guardian.blocked&&Math.hypot(child.point.x-guardian.point.x,child.point.y-guardian.point.y)<=10;}

export type FamilyEventEscort={key:string;phase:'collect'|'outing'|'home'|'done'};
export function advanceFamilyEventEscort(state:FamilyEventEscort|undefined,key:string|undefined,guardian:GatheringPresence|undefined,child:GatheringPresence|undefined,now:Date,zone:string,available:boolean,shelter:boolean){
 const time=journalClock(now,zone).time,atHome=(p:GatheringPresence|undefined)=>!!p&&!p.walking&&!p.blocked&&(p.area==='mira-home'||p.area==='luna-home');
 if(!state){return key&&available&&!shelter&&time>='09:00'&&time<'17:00'&&guardian&&child?{key,phase:'collect' as const}:undefined;}
 if(state.phase==='done')return state.key===key?state:undefined;
 if(state.phase!=='home'&&(state.key!==key||shelter||time>='17:00'||time<'07:00'))return {...state,phase:'home' as const};
 if(state.phase==='collect'&&available&&atHome(guardian)&&atHome(child)&&guardian!.area===child!.area&&Math.hypot(guardian!.point.x-child!.point.x,guardian!.point.y-child!.point.y)<=12)return {...state,phase:'outing' as const};
 if(state.phase==='home'&&atHome(guardian)&&atHome(child))return {...state,phase:'done' as const};
 return state;
}

export function townFamilyContext(){return ' Household facts: Mana is Aishi’s virtual daughter, and Aishi is her parent. Lyra is Aishi’s virtual wife. Aishi and the player are the same person; these virtual family roles do not change with the player’s name or gender. Git Coffee (boy) and Office Coffee (girl) are nine-year-old twins sharing one home, with a living room and separate bedrooms. Their engineering and coordination roles are playful AI workforce roles, not adult ages. Lyra is a trusted virtual maternal figure to Mana, not her biological mother. Mira is Luna’s seven-year-old little sister, the same age as Mana. She has her own bedroom inside Luna’s home, enjoys drawing and little discoveries, and can explore familiar town paths and the park by herself during daytime. Luna sometimes joins her. Mana, Mira, Git Coffee, and Office Coffee can explore familiar public areas such as the park, square, and main streets during daylight; the younger children do not need an escort for these familiar places. Under-thirteen residents still need their trusted adult nearby for purchases and café orders. Beach, cove, and market group trips for anyone under eighteen require an accompanying adult; late-evening group plans for minors also require an adult in the group. This relationship does not prove they have met the speaker, shared a playdate, given permission, or completed an outing. Use it naturally only when relevant.';}
