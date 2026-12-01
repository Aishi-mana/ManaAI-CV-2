import {residentBookingAvailable} from '../core/residentCommitments';
import {residentBoundaryAllows,withResidentBoundary} from '../core/residentBoundaries';
import {declareGatheringPromise,reconcileGatheringPromises} from '../core/gatheringPromises';
import {withGatheringPreference} from '../core/gatheringPreferences';
import {gatheringParticipants,validateCharacterGatherings,type CharacterGathering,type GatheringSlot} from '../core/characterGatherings';
import {gatheringAlternatives,gatheringAnswerPrompt,pendingChangeDue,planSlot,readGatheringAnswer,sameGatheringSlot,type GatheringChangeMessage} from '../core/gatheringChanges';
import {journalClock} from '../core/clock';
import {townEconomyContext} from '../core/townEconomy';
import type {RoomState} from '../core/companionRoom';
import type {CustomTownEvent} from '../core/townEvents';
import type {TownCharacter} from '../core/townCharacters';

type Context={preferenceContext?:(owner:TownCharacter)=>string;room:RoomState;enabled:boolean;busy:boolean;sheltering:boolean;timeZone:string;events:readonly CustomTownEvent[];free:(id:TownCharacter)=>boolean;socialAllowed:(id:TownCharacter)=>boolean;decide:(id:TownCharacter,prompt:string,signal:AbortSignal)=>Promise<string>};
type Options={get:()=>Context;save:(plan:CharacterGathering)=>void;grounded:(plan:CharacterGathering)=>boolean};
// One bounded turn through the shared model lease. A counteroffer clears all earlier consent.
export async function negotiateGatheringChange(original:CharacterGathering,signal:AbortSignal,{get,save,grounded}:Options){
 if(!pendingChangeDue(original))return;
 let plan=original;
 const people=gatheringParticipants(plan);
 const available=()=>{const c=get(),time=journalClock(new Date(),c.timeZone).time;return time>='09:00'&&time<'19:00'&&!signal.aborted&&c.enabled&&!c.busy&&document.visibilityState==='visible'&&grounded(plan)&&people.every(id=>c.free(id)&&c.socialAllowed(id)&&(id===plan.host||residentBoundaryAllows(c.room,plan.host,id)));};
 if(!available())return;
 plan={...plan,change:{...plan.change!,attempts:plan.change!.attempts+1,attemptedAt:new Date().toISOString()}};
 save(plan);
 const stamp=plan.change!.attemptedAt;
 const live=()=>{const plans=get().room.characterGatherings??[],p=plans.find(p=>p.id===plan.id);return p?.status==='pending'&&!!p.change&&p.change.attemptedAt===stamp&&!plans.some(other=>other.id!==plan.id&&(other.status==='planned'||other.status==='going'))&&available()&&Date.now()<Date.parse(p.change.expiresAt);};
 let cached:{eventKey:string;timeZone:string;sheltering:boolean;halfHour:number;slots:GatheringSlot[]}|undefined;
 const choices=()=>{
  const c=get(),halfHour=Math.floor(Date.now()/1800000),eventKey=JSON.stringify(c.events);
  // Snapshot contents, since the scene recreates its event array on each animation update.
  if(!cached||cached.eventKey!==eventKey||cached.timeZone!==c.timeZone||cached.sheltering!==c.sheltering||cached.halfHour!==halfHour)cached={eventKey,timeZone:c.timeZone,sheltering:c.sheltering,halfHour,slots:gatheringAlternatives({...plan,style:plan.style??'relaxed'},c.timeZone,c.events,new Date(),c.sheltering)};
  return cached.slots.filter(s=>Date.parse(s.startsAt)-Date.now()>=15*60_000&&residentBookingAvailable(c.room,people,Date.parse(s.startsAt),Date.parse(s.endsAt),c.timeZone,plan.id));
 };
 const write=(message:GatheringChangeMessage)=>{if(message.decision==='decline'){const c=get();for(const other of people.filter(id=>id!==message.speaker))c.room.residentBoundaries=withResidentBoundary(c.room,message.speaker,other,plan.id+':'+message.speaker+':'+other).residentBoundaries;}plan={...declareGatheringPromise(withGatheringPreference(plan,message.speaker,message.preference,message.at),message.speaker,message.promise,message.text,new Date(message.at)),change:{...plan.change!,messages:[...plan.change!.messages,message].slice(-24)}};save(plan);};
 if(!plan.change!.candidate||!choices().some(s=>sameGatheringSlot(s,plan.change!.candidate!))){
  const c=get(),slots=choices();if(!slots.length){save({...plan,status:'cancelled',reason:'There is no suitable shared free time for this change.'});return;}
  const prompt=`You are organizing a change because ${plan.change!.reason==='weather'?'outdoor weather requires shelter':'the previous offer or schedule did not suit everyone'}. Look for a gentle compromise between the declared wishes, including relaxed company when quiet and social wishes differ. You may offer one supplied alternative, or decline and leave everyone free. To propose, use decision alternative with a supplied id. Accept is not a proposal. `+gatheringAnswerPrompt(plan.host,plan,planSlot(plan),slots,c.timeZone);
  const answer=readGatheringAnswer(await c.decide(plan.host,prompt+(c.preferenceContext?.(plan.host)??'')+townEconomyContext(c.room,plan.host),signal),slots);
  if(!live()||!answer)return;
  if(answer.decision==='decline'){write({speaker:plan.host,decision:'decline',text:answer.text,preference:answer.preference,promise:answer.promise,at:new Date().toISOString()});save({...plan,status:'cancelled',reason:'The organizer chose not to arrange another time.'});return;}
  if(answer.decision!=='alternative'||!answer.slot||!choices().some(s=>sameGatheringSlot(s,answer.slot!)))return;
  plan={...plan,change:{...plan.change!,candidate:answer.slot}};
  write({speaker:plan.host,decision:'propose',text:answer.text,preference:answer.preference,promise:answer.promise,slot:answer.slot,at:new Date().toISOString()});
 }
 const candidate=plan.change!.candidate!;
 for(const owner of people){
  if(!live()||!choices().some(s=>sameGatheringSlot(s,candidate)))return;
  const c=get(),slots=choices(),answer=readGatheringAnswer(await c.decide(owner,gatheringAnswerPrompt(owner,plan,candidate,slots,c.timeZone)+(c.preferenceContext?.(owner)??'')+townEconomyContext(c.room,owner),signal),slots);
  if(!live()||!answer||!choices().some(s=>sameGatheringSlot(s,candidate)))return;
  if(answer.decision==='decline'){write({speaker:owner,decision:'decline',text:answer.text,preference:answer.preference,promise:answer.promise,at:new Date().toISOString()});save({...plan,status:'cancelled',reason:'A friend declined the changed plan. Everyone keeps their own routine.'});return;}
  if(answer.decision==='alternative'&&answer.slot&&!sameGatheringSlot(candidate,answer.slot)){
   if(!choices().some(s=>sameGatheringSlot(s,answer.slot!)))return;
   plan={...plan,change:{...plan.change!,candidate:answer.slot}};write({speaker:owner,decision:'alternative',text:answer.text,preference:answer.preference,promise:answer.promise,slot:answer.slot,at:new Date().toISOString()});return;
  }
  write({speaker:owner,decision:'accept',text:answer.text,preference:answer.preference,promise:answer.promise,slot:candidate,at:new Date().toISOString()});
 }
 if(!live()||!choices().some(s=>sameGatheringSlot(s,candidate)))return;
 const messages=plan.change!.messages,reply=(owner:TownCharacter)=>messages.filter(m=>m.speaker===owner).slice(-1)[0]!.text;
 const agreed:CharacterGathering={...plan,kind:candidate.kind,style:candidate.style,startsAt:candidate.startsAt,endsAt:candidate.endsAt,status:'planned',reason:'Everyone agreed to this changed plan.',message:reply(plan.host),reply:reply(plan.guest),...(plan.group?{invitations:plan.invitations!.map(i=>people.includes(i.guest)?{...i,decision:'accept' as const,accepted:true,reply:reply(i.guest)}:i)}:{})};
 // A promise for a newly selected activity becomes actionable only after unanimous consent.
 const promised=messages.reduce((p,m)=>declareGatheringPromise(p,m.speaker,m.promise,m.text,new Date(m.at)),agreed);
 const valid=validateCharacterGatherings([reconcileGatheringPromises(promised)])[0];if(valid)save(valid);
}
