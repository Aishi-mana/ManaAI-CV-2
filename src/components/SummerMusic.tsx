import {useEffect,useRef,useState} from 'react';
import {createSummerMusic} from '../core/summerMusic';
import {useTownWeather} from './TownWeather';

export default function SummerMusic({ready,active=true}:{ready:boolean;active?:boolean}){
 const {settings}=useTownWeather(),[playing,setPlaying]=useState(false),[message,setMessage]=useState('');
 const engine=useRef<ReturnType<typeof createSummerMusic>|undefined>(undefined),version=useRef(0),starting=useRef(false);
 const allowed=ready&&active&&settings.audio!==false&&(settings.volume??.25)>0;
 const live=useRef({allowed,volume:settings.volume??.25});live.current={allowed,volume:settings.volume??.25};
 async function stop(){version.current++;setPlaying(false);await engine.current?.stop().catch(()=>{});}
 async function play(){
  if(starting.current||!live.current.allowed||document.visibilityState!=='visible')return;
  const token=++version.current,volume=live.current.volume;starting.current=true;setMessage('');
  try{if(!engine.current){if(typeof AudioContext==='undefined'){setMessage('Music playback is unavailable here.');return;}engine.current=createSummerMusic(new AudioContext());}
   await engine.current.play(volume);if(token!==version.current||!live.current.allowed||document.visibilityState!=='visible'){await engine.current.stop();return;}if(volume!==live.current.volume)engine.current.volume(live.current.volume);setPlaying(true);
  }catch{if(token===version.current)setMessage('Music could not start. You can try again.');}finally{starting.current=false;}
 }
 useEffect(()=>{if(!allowed)void stop();else if(playing)engine.current?.volume(settings.volume??.25);},[allowed,settings.volume]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=='visible')void stop();};document.addEventListener('visibilitychange',hidden);return ()=>{version.current++;document.removeEventListener('visibilitychange',hidden);const old=engine.current;engine.current=undefined;void old?.dispose().catch(()=>{});};},[]);
 return <div className="summer-music-controls"><button className="btn" disabled={!allowed} onClick={()=>{if(playing)void stop();else void play();}}>{playing?'Pause music':'Listen to the chime set'}</button><small>{!ready?'Waiting for Nova, Edda and their audience to arrive.':settings.audio===false||(settings.volume??.25)===0?'Enable town sounds in Weather to listen.':'A short locally synthesized town melody · no vocals.'}</small>{message&&<p role="status">{message}</p>}</div>;
}
