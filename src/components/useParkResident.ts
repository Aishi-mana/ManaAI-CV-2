import {useEffect,useRef,useState} from 'react';
import {PARK_GARDEN_EXIT,PARK_ENTRY,parkBenches,parkStops,nearestParkStop,type ParkPoint} from '../core/manaversePark';
import {roomSleepNight} from '../core/companionRoom';
import {useParkWalk} from './useParkWalk';

export function useParkResident(contact:keyof typeof parkBenches,active:boolean,timeZone:string,onExit:()=>void,meetup=false,paused=false,meetingHost?:keyof typeof parkBenches,sheltering=false,garden?:{visit:boolean;inside:boolean;onArrive:()=>boolean},gathering?:{point:ParkPoint;pose:string}){
 const park=useParkWalk(active&&!garden?.inside,onExit,paused,garden?PARK_GARDEN_EXIT:PARK_ENTRY);
 const bench=parkBenches[contact];
 const meetingStop=gathering?(nearestParkStop(gathering.point)??bench.stop):meetingHost&&meetingHost!==contact?parkBenches[meetingHost].meetupStop:bench.stop;
 const [resting,setResting]=useState(false);
 const actions=useRef(park);
 actions.current=park;
 useEffect(()=>{
  if(!active||garden?.inside||park.moving){setResting(false);return;}
  if(garden?.visit){actions.current.goGarden(()=>{if(!garden.onArrive())actions.current.releaseExit();});return;}
  if(sheltering||roomSleepNight(new Date(),timeZone)){setResting(false);actions.current.leave();return;}
  if(park.stop!==meetingStop){actions.current.walk(meetingStop);return;}
  setResting(true);
  if(meetup||paused||gathering)return;
  const timer=window.setTimeout(()=>{
   setResting(false);
   actions.current.leave();
  },22_000);
  return ()=>clearTimeout(timer);
 },[active,bench,meetingStop,park.moving,park.stop,timeZone,meetup,paused,sheltering,garden?.visit,garden?.inside,gathering?.point.x,gathering?.point.y]);
 const restingBench=gathering?{...bench,point:parkStops[meetingStop],pose:gathering.pose}:meetingHost&&meetingHost!==contact?{...bench,point:parkStops[meetingStop]}:bench;
 return park.walker?{contact,walker:park.walker,bench:resting&&!sheltering&&park.stop===meetingStop&&!park.moving?restingBench:undefined,drop:!resting&&!meetup&&!paused?park.drop:undefined}:undefined;
}

