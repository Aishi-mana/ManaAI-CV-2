import {townArt} from '../core/townArt';
import type {ResidentAfternoons} from '../core/residentAfternoons';
import type {ResidentLessons} from '../core/residentTeaching';
import HomeImprovementCollection from './HomeImprovementCollection';
import type {HomeImprovementGoal} from '../core/homeImprovements';
import type {FreeTimeMode} from '../core/freeTimeChoices';
import ActivityKeepsake from './ActivityKeepsake';
import type {ActivityKeepsake as Keepsake} from '../core/activityKeepsakes';
import MapTransferArrow from './MapTransferArrow';
import ManaverseDoor from './ManaverseDoor';
import SceneViewport from './SceneViewport';
import CharacterGesture from './CharacterGesture';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {ROOM_ART,roomSleepNight} from '../core/companionRoom';
import {isResidentFloor,lyraRoomLanding} from '../core/officeWalk';
import type {StreetPoint} from '../core/manaverseStreet';
import ResidentSprite from './ResidentSprite';
import {residentBedPose} from '../core/residentBedPose';
import ManaSprite from './ManaSprite';
import {useEntranceWalk} from './useEntranceWalk';
import {sceneTravelMs} from '../core/manaverseMovement';
import {manaversePassage} from '../core/manaversePassage';
import {manaverseWalkRoute} from '../core/manaverseNavigation';
import {libraryStoryText} from '../core/libraryStory';
import {useSceneLine} from './SceneVoice';
import RoomSpeech from './ManaRoomSpeech';

import {residentProfiles,type ResidentActivity,type ResidentId} from '../core/residentProfiles';
import {chooseResidentFreeActivity,type ActivityPreferences} from '../core/activityPreferences';
import {eveningWindDown,residentEveningActivity,eveningGoodnightPrompt,EVENING_TIDY_MS} from '../core/eveningWindDown';

export default function ResidentRoom({interests,lessons,managedVisitors=[],onMiraRoom,homeImprovements=[],managedStatus,managed=false,onPresence,restoreRoutine=false,eveningCompleted,onEveningComplete,preferences={},coreMemories=[],preferredPose,freeTimeMode,onActivityDone,keepsake,resident,shown,away,outdoors,leavingHome=false,onResidentExit,onStreet,timeZone,manaPresent,manaLeaving=false,onManaExit,lunaVisiting=false,lunaLeaving=false,onLunaExit,storyLine,upstairs=false,onStairs,onActivityStatus,sharingActivity=false,chat}:{interests?:ResidentAfternoons;lessons?:ResidentLessons;managedVisitors?:readonly string[];onMiraRoom?:()=>void;homeImprovements?:HomeImprovementGoal[];managedStatus?:string;managed?:boolean;onPresence?:(presence:import('../core/workforce').GatheringPresence)=>void;restoreRoutine?:boolean;eveningCompleted?:string;onEveningComplete?:(resident:ResidentId,key:string,outcome:string)=>void;preferences?:ActivityPreferences;coreMemories?:string[];preferredPose?:string;freeTimeMode?:FreeTimeMode;onActivityDone:(resident:ResidentId,pose:string)=>void;keepsake?:Keepsake;resident:ResidentId;shown:boolean;away:boolean;outdoors:boolean;leavingHome?:boolean;onResidentExit?:()=>void;onStreet:()=>void;timeZone:string;manaPresent:boolean;manaLeaving?:boolean;onManaExit?:()=>void;lunaVisiting?:boolean;lunaLeaving?:boolean;onLunaExit?:()=>void;storyLine?:string;upstairs?:boolean;onStairs?:()=>void;onActivityStatus:(status:string)=>void;sharingActivity?:boolean;
 chat?:{ready:boolean;onSend:(message:string,context:string,onReply:(reply:string)=>void,signal:AbortSignal)=>Promise<void>};
}){
 const goalActivity=useRef({preferredPose,onActivityDone,preferences,coreMemories,freeTimeMode,lessons,interests});
 goalActivity.current={preferredPose,onActivityDone,preferences,coreMemories,freeTimeMode,lessons,interests};
 const [chatOpen,setChatOpen]=useState(false);
 const [eveningLine,setEveningLine]=useState<string>();
 const eveningDone=useRef(eveningCompleted);
 if(eveningCompleted)eveningDone.current=eveningCompleted;
 const completeEvening=useRef(onEveningComplete);completeEvening.current=onEveningComplete;
 useEffect(()=>{
  if(!eveningLine)return;
  if(!shown){setEveningLine(undefined);return;}
  const timer=window.setTimeout(()=>setEveningLine(undefined),10_000);
  return ()=>clearTimeout(timer);
 },[eveningLine,shown]);
 const {name,home,upstairs:bedroom,activities,sleep}=residentProfiles[resident];
 const place=home==='library'?'the library':'her home';
 const entrance=manaversePassage('street',home)!.entry;
 const nightActivity=sleep.activity;
 const isLyra=resident==='lyra';
 const [night,setNight]=useState(()=>roomSleepNight(new Date(),timeZone));
 const restoredSleepNight=useRef(restoreRoutine?night:undefined);
 const [feet,setFeet]=useState(()=>restoreRoutine&&night?nightActivity.position:isLyra&&night?lyraRoomLanding:entrance);
 const location=useRef(feet);
 const [walking,setWalking]=useState(false);
 const moving=useRef(false);
 const sharing=useRef(sharingActivity);
 sharing.current=sharingActivity;
 const [placementRevision,setPlacementRevision]=useState(0);
 const [facing,setFacing]=useState(1);
 const [activity,setActivity]=useState<ResidentActivity|undefined>(()=>restoreRoutine&&night?nightActivity:undefined);
 const [residentFloor,setResidentFloor]=useState<'library'|'lyra-room'|'luna-home'>(()=>isLyra&&night?'lyra-room':home);
 const locationFloor=useRef(residentFloor);
 const residentExit=useRef(onResidentExit);
 useEffect(()=>{residentExit.current=onResidentExit;},[onResidentExit]);

 useEffect(()=>{
  const check=()=>setNight(roomSleepNight(new Date(),timeZone));
  check();
  const timer=window.setInterval(check,15_000);
  document.addEventListener('visibilitychange',check);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check);};
 },[timeZone]);

 useEffect(()=>{
  if(managed)return;
  if(away||outdoors){
   locationFloor.current=home;
   location.current=entrance;
   setResidentFloor(home);
   setFeet(entrance);
   setActivity(undefined);
   moving.current=false;
   setWalking(false);
   return;
  }
  const destination=bedroom&&night&&!leavingHome?bedroom:home;
  const startFloor=locationFloor.current;
  if(!isResidentFloor(startFloor,location.current)){
   location.current=startFloor==='lyra-room'?lyraRoomLanding:entrance;
   setFeet(location.current);
  }
  let frame=0,timer=0,previousPose:string|undefined;
  let finishedStargazing=!!night&&restoredSleepNight.current===night;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function walk(target:StreetPoint,onArrival:()=>void){
   const floor=locationFloor.current;
   const route=manaverseWalkRoute(floor,location.current,target).slice(1);
   if(!route.length){
    setWalking(false);
    if(location.current.x===target.x&&location.current.y===target.y)onArrival();
    else timer=window.setTimeout(start,3000);
    return;
   }
   setActivity(undefined);
   moving.current=true;
   setWalking(!reduced);
   let from=location.current,index=0,started:number|undefined;
   function step(now:number){
    if(!moving.current)return;
    started??=now;
    const to=route[index],duration=Math.max(1,sceneTravelMs(floor,from,to));
    const t=reduced?1:Math.min(1,(now-started)/duration);
    location.current=t===1?to:{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
    setFeet(location.current);
    if(to.x!==from.x)setFacing(to.x<from.x?-1:1);
    if(t===1){
     if(++index===route.length){
      moving.current=false;
      setWalking(false);
      onArrival();
      return;
     }
     from=to;started=now;
    }
    frame=requestAnimationFrame(step);
   }
   frame=requestAnimationFrame(step);
  }

  function chooseActivity(){
   if(sharing.current){timer=window.setTimeout(chooseActivity,1000);return;}
   const beforeBed=finishedStargazing?undefined:sleep.beforeBed;
   const eveningKey=!night?eveningWindDown(new Date(),timeZone):undefined;
   const tidying=!!eveningKey&&eveningDone.current!==eveningKey;
   const choice:ResidentActivity=night
    ?(beforeBed??nightActivity)
    :eveningKey?residentEveningActivity(resident,tidying):chooseResidentFreeActivity(resident,goalActivity.current.preferences,goalActivity.current.coreMemories,previousPose,goalActivity.current.preferredPose,Math.random(),goalActivity.current.freeTimeMode,goalActivity.current.lessons,goalActivity.current.interests,timeZone);
   previousPose=choice.pose;
   walk(choice.position,()=>{
    setActivity(choice);
    if(choice===beforeBed)finishedStargazing=true;
    if(choice!==nightActivity)timer=window.setTimeout(()=>{
     if(tidying&&eveningKey&&eveningWindDown(new Date(),timeZone)===eveningKey&&!sharing.current){
      eveningDone.current=eveningKey;
      const outcome=resident==='luna'?'Luna put away her sketchbook for the evening.':'Lyra put her bottles away for the evening.';
      completeEvening.current?.(resident,eveningKey,outcome);
      setEveningLine(eveningGoodnightPrompt(name,outcome));
     }else if(!tidying&&!choice.shortPause&&!sharing.current)goalActivity.current.onActivityDone(resident,choice.pose);
     chooseActivity();
    },tidying?EVENING_TIDY_MS:choice.shortPause?6500:22000);
   });
  }

  function start(){
   if(locationFloor.current!==destination){
    const passage=manaversePassage(locationFloor.current,destination);
    if(!passage)return;
    walk(passage.exit,()=>{
     location.current=passage.entry;
     locationFloor.current=destination;
     setFeet(passage.entry);
     setResidentFloor(destination);
     start();
    });
   }else if(leavingHome){
    walk(entrance,()=>residentExit.current?.());
   }else chooseActivity();
  }
  timer=window.setTimeout(start,leavingHome?0:1800);
  return ()=>{moving.current=false;cancelAnimationFrame(frame);clearTimeout(timer);};
 },[managed,away,outdoors,night,resident,isLyra,home,activities,entrance,nightActivity,sleep,bedroom,placementRevision,leavingHome]);


 useEffect(()=>{onPresence?.({area:residentFloor,point:feet,walking,blocked:chatOpen});},[residentFloor,feet,walking,chatOpen,onPresence]);
 const inBed=activity===nightActivity;
 const floor=upstairs&&bedroom?bedroom:home;
 const bed=inBed?residentBedPose(resident,floor):undefined;
 const point=bed?.point??(inBed?sleep.point:isResidentFloor(floor,feet)?feet:upstairs?lyraRoomLanding:entrance);
 const activityStatus=managed?(managedStatus??`${name} has a home visit in progress.`):activity?.status??(walking?`${name} is walking around ${place}.`:`${name} is in ${place}.`);
 useEffect(()=>{onActivityStatus(activityStatus);},[activityStatus,onActivityStatus]);
 const artwork=isLyra?(upstairs?'lyra-upstairs':'lyra-library'):'luna-home-interior';
 const canChat=!managed&&shown&&!away&&!outdoors&&!upstairs&&!night&&!leavingHome&&residentFloor===floor&&!!chat;
 useEffect(()=>{if(!canChat)setChatOpen(false);},[canChat]);
 const line=useSceneLine(!managed&&shown&&!away&&!outdoors&&!upstairs&&!night&&!leavingHome&&residentFloor===floor&&!chatOpen&&(storyLine||eveningLine||activity)?
  storyLine?`You are looking at the library’s framed note with Mana. The note reads: ${storyLine}. Give a short reaction.`:
   eveningLine??`You are in ${place}. Current activity: ${activity?.status} Say a short thought about what you are doing.`:undefined,resident);
 return <div className="companion-room-body manaverse-outside" hidden={!shown}>
  <SceneViewport>
  <div className={`district-interior resident-interior ${artwork}`}>
   <img className="district-interior-shell" src={townArt(ROOM_ART+(isLyra?artwork:'luna-home-family-v2')+'.webp')} alt="" draggable={false}/>
   {canChat&&<button type="button" className="btn workforce-talk resident-room-talk" aria-label={`Talk to ${name}`} aria-pressed={chatOpen} style={{left:`${point.x}%`,top:`${point.y+1}%`,zIndex:Math.round(point.y)+1}} onClick={()=>setChatOpen(open=>!open)}>•••</button>}
   {keepsake&&shown&&!upstairs&&<ActivityKeepsake key={keepsake.id} keepsake={keepsake} timeZone={timeZone} reflect={!night&&!away&&!outdoors&&!leavingHome}
    style={{left:isLyra?'16%':'49%',top:isLyra?'58%':'49%',width:isLyra?'2.5%':'4%',zIndex:60}}/>}
   {shown&&!upstairs&&<HomeImprovementCollection owner={resident} goals={homeImprovements} timeZone={timeZone} reflect={!night&&!managed&&!away&&!outdoors&&!leavingHome}/>}
   {!managed&&!away&&!outdoors&&residentFloor===floor&&<CharacterGesture character={resident} asleep={inBed} onDrop={!activity&&(!isLyra||!walking)?point=>{
    if(!isResidentFloor(floor,point)||isLyra&&moving.current)return;
    const interrupted=moving.current;
    moving.current=false;
    location.current=point;
    setFeet(point);
    if(interrupted){
     setWalking(false);
     setPlacementRevision(value=>value+1);
    }
   }:undefined} className={`companion-room-mana living-visitor${inBed?' resident-in-bed':''}`} style={{
    left:`${point.x}%`,
    top:`${point.y}%`,
    zIndex:Math.round(point.y),
    transform:bed?.transform,
   }}>
    <ResidentSprite resident={resident} pose={activity?.pose??'idle'} walking={walking} facing={bed?.facing??(inBed?1:facing)} visible={shown}/>
   </CharacterGesture>}
   {canChat&&chatOpen&&chat&&<RoomSpeech name={name} open onClose={()=>setChatOpen(false)} ready={chat.ready}
    context={`You are in ${place}. ${activityStatus}`} onChat={chat.onSend}
    anchor={{'--thought-x':`${point.x}%`,'--thought-y':`${point.y-20}%`} as CSSProperties}/>}
   {!away&&!outdoors&&!upstairs&&line&&<div className="companion-room-thought scene-ambient-line" role="status" data-speaker={resident} style={{
    '--thought-x':`${point.x}%`,'--thought-y':`${point.y-20}%`,
   } as CSSProperties}><p>{line}</p></div>}
   {isLyra&&!upstairs&&<details className="library-note" onKeyDown={event=>{
    if(event.key!=='Escape'||!event.currentTarget.open)return;
    event.stopPropagation();
    event.currentTarget.open=false;
    event.currentTarget.querySelector('summary')?.focus();
   }}>
    <summary aria-label="Read the framed note" title="Read the framed note"><span aria-hidden="true"/></summary>
    <blockquote>
     <div>"Wanna get crazy?"<br/>-Aishi</div>
     <div>"Let's gooo~ 🌸💜"<br/>-Lyra</div>
    </blockquote>
   </details>}
   {isLyra&&lunaVisiting&&<HomeVisitor managed={managedVisitors.includes("luna")} visitor="luna" home="library" shown={shown&&!upstairs} hostPresent={!away&&!outdoors&&!night&&!leavingHome} leaving={lunaLeaving} onExit={onLunaExit}/>}
   {manaPresent&&<HomeVisitor managed={managedVisitors.includes("mana")} visitor="mana" home={isLyra?'library':'luna-home'} shown={shown&&!upstairs} hostPresent={!away&&!outdoors&&!night} leaving={manaLeaving} onExit={onManaExit}/>}
   {!isLyra&&onMiraRoom&&<ManaverseDoor from="luna-home" to="mira-home" className="family-interior-door" label="Open the moon door to Mira’s bedroom" onClick={onMiraRoom}/>}
   {isLyra&&<MapTransferArrow from={upstairs?'lyra-room':'library'} to={upstairs?'library':'lyra-room'}
    label={upstairs?"Return to the library":"Go to Lyra’s room"} onClick={onStairs}/>}
   {!upstairs&&<MapTransferArrow from={isLyra?'library':'luna-home'} to="street"
    label="Go to Manaverse Street" onClick={onStreet}/>}
  </div>
  </SceneViewport>
  <p role="status">{away?`${name} is visiting Mana.`:outdoors?`${name} is out in town.`:activityStatus}</p>
 </div>;
}

const noteSpots={mana:{x:13,y:68},luna:{x:19,y:68}};

function HomeVisitor({visitor,home,shown,hostPresent,leaving=false,onExit,managed=false}:{managed?:boolean;
 visitor:'mana'|'luna';home:'library'|'luna-home';shown:boolean;hostPresent:boolean;leaving?:boolean;onExit?:()=>void;
}){
 const door=manaversePassage('street',home)!.entry;
 const note=home==='library'?noteSpots[visitor]:undefined;
 const {point,walking,facing,place}=useEntranceWalk(home,true,door,leaving?door:note,managed);
 const atNote=!!note&&point.x===note.x&&point.y===note.y&&!leaving;
 const [reading,setReading]=useState(false);
 useEffect(()=>{
  setReading(atNote);
  if(!atNote)return;
  const timer=window.setTimeout(()=>setReading(false),9000);
  return ()=>window.clearTimeout(timer);
 },[atNote]);
 useEffect(()=>{
  if(leaving&&!walking&&point.x===door.x&&point.y===door.y)onExit?.();
 },[leaving,walking,point,door,onExit]);
 const line=useSceneLine(!managed&&shown&&reading&&!leaving?
  `NPC conversation: You are looking at the framed note in the library${hostPresent?' with Lyra':' alone'}. Its recorded story is: ${libraryStoryText} Give one short reaction${hostPresent?' directly to Lyra':''}.`:undefined,visitor);
 if(!shown||managed)return null;
 return <>
  <CharacterGesture character={visitor} className="companion-room-mana living-visitor" style={{
   left:`${point.x}%`,top:`${point.y}%`,zIndex:Math.round(point.y),
  }} onDrop={!walking&&!leaving&&home==='luna-home'?point=>{if(isResidentFloor(home,point))place(point);}:undefined}>
   {visitor==='luna'?<ResidentSprite resident="luna" walking={walking} facing={facing} visible={shown}/>:
    <ManaSprite walking={walking} facing={facing} pose={reading&&!leaving?'think':'idle'} visible={shown}/>}
  </CharacterGesture>
  {line&&<div className="companion-room-thought scene-conversation-line" role="status" style={{
   '--thought-x':`${point.x}%`,'--thought-y':`${point.y-20}%`,
  } as CSSProperties} data-speaker={visitor}><p>{line}</p></div>}
 </>;
}


