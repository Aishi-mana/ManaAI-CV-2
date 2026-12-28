import {BAND_STYLE_OPTIONS,SOURCE_NOTE_STYLE_OPTIONS,isBandStyle,genreLeadOptions,checkedBandSource,checkedGenreLead,type BackingStyle,type BandSource} from '../core/musicGenres';
import VoiceProfileSelect from './VoiceProfileSelect';
import {type VoiceProfileId,voiceProfile} from '../core/voiceProfiles';
import {musicDuration} from '../core/musicTime';
import MusicTimeInput from './MusicTimeInput';
import {planDelivery,singingStyle} from '../core/lyricDelivery';
import {loadWhisper} from '../core/whisper';
import {excerptLyrics} from '../core/lyrics';
import StudioLyrics from './StudioLyrics';
import {useEffect,useRef,useState} from 'react';
import {invoke} from '@tauri-apps/api/core';
import {open,save as saveDialog} from '@tauri-apps/plugin-dialog';
import OriginalSongPanel from './OriginalSongPanel';
import CoverBuilder from './CoverBuilder';
import BandPreviewMix from './BandPreviewMix';
import StudioIcon from './StudioIcon';
import {loadMusicDrafts,saveMusicDrafts,type CoverPreviewDraft,type OriginalPreviewDraft} from '../core/musicDrafts';
import {type BuilderDraft} from '../core/coverBuilder';
import {type OriginalBrief} from '../core/originalSong';
import StemReview,{type StemLevels} from './StemReview';
import {mixStems,mixWave} from '../core/studioMix';
import {loadCustomVoice,saveCustomVoice,singingVoiceReference} from '../core/customVoice';
import SongPoolPanel from './SongPoolPanel';
import StudioArtwork from './StudioArtwork';
import {singingChoices,STUDIO_PROJECT_LIMIT,singingVoiceLabel,durationLabel,mergeDiscovered,validateStudio,type StudioProject,type StudioState} from '../core/musicStudio';
import type {InitiativeState} from '../core/initiative';
import {uid} from '../core/types';
import type {CoverAttribution,CoverHandoff} from '../core/coverHandoff';
import type {TranslationAttribution,TranslationHandoff} from '../core/translationHandoff';
function DeliveryNotes({parts,onVote,disabled}:{parts:StudioProject['passages'];onVote?:(i:number,vote:'more'|'less',ornament?:boolean)=>void;disabled?:boolean}){
 if(!parts?.length)return null;
 const label=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
 return <details className="studio-song-details"><summary>How Mana chose to sing</summary>
  <p className="hint-soft">Mana’s interpretation of the lyrics. Automatic transcription can miss words.</p>
  {onVote&&<p className="hint-soft">Rate the phrasing you heard. Mana uses these choices on future songs with similar emotions. For passages with a tone profile, your vote also guides how Mana chooses between syllable repairs. Click the same choice to undo.</p>}
  {parts.map((part,i)=><div key={i}><p><strong>{label(part.start)}–{label(part.end)}</strong> · {part.mood} · {part.gesture}
   {part.arc?' · '+part.arc.section+' · intensity '+Number(part.arc.intensity.toFixed(1))+'/5':''}
   {part.breathAt!==undefined?' · Inhale at '+part.breathAt.toFixed(1)+'s':''}
   {part.depth?' · '+part.vibrato+' vibrato (up to '+part.depth+' cents)':''}{part.tone?' · Tone profile ready':''}</p>
   {onVote&&(['more','less'] as const).map(v=><button key={v} type="button" className="btn" disabled={disabled}
    aria-pressed={part.vote===v} onClick={()=>onVote(i,v)}>{part.vote===v?'✓ ':''}{v==='more'?'More like this':'Less like this'}</button>)}
   {part.ornament&&<div><p>Vocal {part.ornament.kind} at {part.ornament.start.toFixed(2)}s
    {part.ornament.direction==='up'?' · starts upward':part.ornament.direction==='down'?' · starts downward':''}
    {part.ornament.basis==='listener'?' · guided by your ratings':part.ornament.basis==='takes'?' · guided by past takes':''}</p>
    {onVote&&(['more','less'] as const).map(v=><button key={v} type="button" className="btn" disabled={disabled}
      aria-pressed={part.ornamentVote===v} onClick={()=>onVote(i,v,true)}>{part.ornamentVote===v?'✓ ':''}{v==='more'?'More':'Less'} of this {part.ornament?.kind}</button>)}</div>}
  </div>)}
 </details>;
}
function QualityNotes({notes}:{notes?:string}){
 if(!notes)return null;
 return <details className="studio-song-details"><summary>Full-song quality check</summary>
  <p style={{whiteSpace:'pre-line'}}>{notes}</p>
  <p className="hint-soft">English recognition and voice matches are estimates. Listen to flagged times. Guide bleed detection checks for aligned copies of the lead in the original backing.</p>
 </details>;
}
interface Result{qualityNotes?:string;passages?:StudioProject['passages'];practiceReview?:StudioProject['practiceReview'];singingTake?:StudioProject['singingTake'];singingReview?:string;lyricsAdjusted?:boolean;durationLimited?:boolean;generatedLyrics?:string;error?:string;vocal?:string;mix?:string;seconds?:number;stems?:StudioProject['stems'];bandMixParts?:StudioProject['bandMixParts']}
interface Props{externalBusy?:boolean;memoryIdea?:string;chatPort?:number;active:boolean;onClose:()=>void;onBusy:(busy:boolean)=>void;initiative:InitiativeState;onInitiative:(state:InitiativeState)=>void;coverHandoff?:CoverHandoff|null;onCoverHandoffConsumed?:()=>void;translationHandoff?:TranslationHandoff|null;onTranslationHandoffConsumed?:()=>void}
import {artisticFeedback} from '../core/musicStudio';
export default function SingingDrawer(p:Props){
 const props=useRef(p);props.current=p;const studio=validateStudio(p.initiative.studio);const state=useRef(studio);state.current=studio;
 const arrangementNames:Record<string,string>={'keyboard-extract':'Keyboard extraction','electric-piano-extract':'Electric piano extraction','trumpet-extract':'Trumpet extraction','sax-extract':'Sax extraction','piano-extract':'Acoustic piano extraction','piano-trio':'Piano trio','fine-stems':'Strings & winds',piano:'Piano','gentle-piano':'Gentle piano',jazz:'Jazz swing',pop:'Pop band',rock:'Rock band',country:'Country band','guitar-electric':'Electric guitar · source notes','review-stems':'Instrument parts','replace-guitar-sax':'Guitar → Sax','replace-guitar-piano':'Guitar → Piano','replace-guitar-electric-guitar':'Guitar → Clean electric guitar','replace-guitar-electric-guitar-distorted':'Guitar → Distorted electric guitar'};
 const replacementCache=useRef(new Map<string,StudioProject>());
 const [arrDraft,setArrDraft]=useState<{project:StudioProject;key:string;style?:string}|null>(null);
 const [arrStyle,setArrStyle]=useState('piano-trio'),[arrStart,setArrStart]=useState(0),[arrEnd,setArrEnd]=useState(12),[arrError,setArrError]=useState('');
 const [arrWhole,setArrWhole]=useState(false);
 const [accompanimentOpen,setAccompanimentOpen]=useState(false);
 const [vocalGain,setVocalGain]=useState(1),[mixBacking,setMixBacking]=useState(.3);
 const [source,setSource]=useState(''),[title,setTitle]=useState(''),[start,setStart]=useState(0),[end,setEnd]=useState(10),[backingGain,setBackingGain]=useState(1),[separate,setSeparate]=useState(true),[wholeSong,setWholeSong]=useState(true);
 const [handoffSource,setHandoffSource]=useState('');
 const [coverAttribution,setCoverAttribution]=useState<CoverAttribution|undefined>();
 const [translationAttribution,setTranslationAttribution]=useState<TranslationAttribution|undefined>();
 const [restoredDrafts]=useState(loadMusicDrafts);
 const [coverDraft,setCoverDraft]=useState<CoverPreviewDraft|null>(()=>restoredDrafts.cover&&!studio.projects.some(project=>project.id===restoredDrafts.cover?.project.id)?restoredDrafts.cover:null);
 const [percussion,setPercussion]=useState(false),[arrPercussion,setArrPercussion]=useState(false);
 const [genre,setGenre]=useState<BackingStyle>('original');
 const [followBass,setFollowBass]=useState(false);
 const [bandSource,setBandSource]=useState<BandSource>('guitar');
 const [genreLeads,setGenreLeads]=useState<Record<string,string>>({});
 const leadFor=(style:string)=>checkedGenreLead(style,genreLeads[style]);
 const setLead=(style:string,lead:string)=>setGenreLeads(previous=>({...previous,[style]:lead}));
 const seconds=musicDuration(start,end);
 const [extractor,setExtractor]=useState<'mega-lead'|'demucs'>('mega-lead'),[singingProfile,setSingingProfile]=useState<VoiceProfileId>(()=>loadCustomVoice().singingVoiceProfile);
 const [busy,setBusy]=useState(false),[poolActive,setPoolActive]=useState(false),[playing,setPlaying]=useState(false),[loading,setLoading]=useState(false),[status,setStatus]=useState(''),[log,setLog]=useState(''),[tab,setTab]=useState<'create'|'pool'|'review'|'original'|'builder'|'player'>(()=>restoredDrafts.cover?'create':restoredDrafts.original?'original':restoredDrafts.builder.tracks.length||restoredDrafts.builder.title?'builder':'original'),[search,setSearch]=useState(''),[mode,setMode]=useState<'mix'|'vocal'|'instrumental'>('mix'),[url,setUrl]=useState(''),[position,setPosition]=useState(0),[duration,setDuration]=useState(0),[volume,setVolume]=useState(.8);
 const bandSourceField=<label className="field">Follow instrument<select value={bandSource} disabled={busy||poolActive||loading} onChange={e=>setBandSource(checkedBandSource(e.target.value))}><option value="guitar">Follow guitar</option><option value="piano">Follow piano</option><option value="keys">Follow keys</option><option value="vocal">Follow vocal melody</option></select></label>;
 const followBassField=<label className="studio-check"><input type="checkbox" checked={followBass} disabled={busy||poolActive||loading} onChange={e=>setFollowBass(e.target.checked)}/> Follow bass groove</label>;
 const autoplayRequested=useRef(true);
 const planning=useRef<AbortController|null>(null);
 const token=useRef(0),preview=useRef(0),activeUrl=useRef(''),audio=useRef<HTMLAudioElement|null>(null),loaded=useRef(''),currentJob=useRef<string|null>(null),alive=useRef(true);
 const [originalDraft,setOriginalDraft]=useState<OriginalPreviewDraft|undefined>(()=>restoredDrafts.original&&!studio.projects.some(project=>project.id===restoredDrafts.original?.project.id)?restoredDrafts.original:undefined);
 const [lyricsActive,setLyricsActive]=useState(false);
 const [builderDraft,setBuilderDraft]=useState<BuilderDraft>(()=>restoredDrafts.builder),[builderActive,setBuilderActive]=useState(false);
 useEffect(()=>{saveMusicDrafts({builder:builderDraft,cover:coverDraft,original:originalDraft??null});},[builderDraft,coverDraft,originalDraft]);
 const selected=tab==='original'&&originalDraft?originalDraft.project:studio.projects.find(project=>project.id===studio.selectedId);
 const arrWholeSong=isBandStyle(arrStyle)&&arrWhole;
 const arrFrom=arrWholeSong?0:arrStart;
 const arrSeconds=arrWholeSong?(selected?.seconds??0):musicDuration(arrStart,arrEnd);
 function save(next:StudioState){const valid=validateStudio(next);state.current=valid;props.current.onInitiative({...props.current.initiative,studio:valid});}
 function patch(id:string,changes:Partial<StudioProject>){save({...state.current,projects:state.current.projects.map(project=>project.id===id?{...project,...changes}:project)});}
 function clearPlayer(){autoplayRequested.current=true;preview.current++;audio.current?.pause();if(activeUrl.current)URL.revokeObjectURL(activeUrl.current);activeUrl.current='';loaded.current='';setUrl('');setPlaying(false);setLoading(false);setPosition(0);setDuration(0);}
 useEffect(()=>{p.onBusy(busy||poolActive||playing||loading||builderActive||lyricsActive);},[busy,poolActive,playing,loading,builderActive,lyricsActive]);
 useEffect(()=>{if(!p.active){clearPlayer();setPoolActive(false);}else if(p.externalBusy&&!busy){setTab('player');}},[p.active]);
 useEffect(()=>{alive.current=true;const recovered={...state.current,projects:state.current.projects.map(project=>project.status==='rendering'?{...project,status:'interrupted' as const,error:'The app closed before this conversion finished. Completed files may still be discoverable.'}:project)};if(recovered.projects.some((project,i)=>project.status!==state.current.projects[i].status))save(recovered);return()=>{alive.current=false;planning.current?.abort();token.current++;preview.current++;audio.current?.pause();if(activeUrl.current)URL.revokeObjectURL(activeUrl.current);void invoke('singing_stop').catch(()=>{});props.current.onBusy(false);};},[]);
 async function discover(){if(!('__TAURI_INTERNALS__' in window)){setStatus('Layout preview · audio and saved-cover discovery run in the Mana desktop app.');return;}try{const raw=await invoke<(StudioProject&{createdAtMs?:number})[]>('singing_library');if(!alive.current)return;const found=validateStudio({projects:raw.map(project=>({...project,createdAt:new Date(project.createdAtMs??Date.now()).toISOString()}))}).projects;save(mergeDiscovered(state.current,found));setStatus(found.length?'Saved covers discovered. Rename them to your preferred song titles.':'No completed covers found yet.');}catch(e){if(alive.current)setStatus(String(e));}}
 // Disk recovery is explicit: opening the studio must not import old auditions
 // or bring a removed library entry back into the user's collection.
 async function stop(){planning.current?.abort();token.current++;clearPlayer();setPoolActive(false);if(currentJob.current)patch(currentJob.current,{status:'stopped',error:'Stopped by you. Completed files remain on disk.'});currentJob.current=null;setBusy(false);await invoke('singing_stop').catch(()=>{});setStatus('Stopped. Files are kept in exports/singing.');}
 async function generateOriginal(songTitle:string,brief:OriginalBrief,mode: "short"|"full-preview"){
  const fullLength=mode==="full-preview";
  if(busy||poolActive||loading)return;
  clearPlayer();const epoch=++token.current;setBusy(true);setLog('');setStatus('Planning original song…');
  const project:StudioProject={id:'studio-'+uid(),kind:'original',original:brief,title:songTitle.trim()||'Original song',createdAt:new Date().toISOString(),status:'rendering',source:'',vocal:'',mix:'',instrumental:'',seconds:0,artwork:'',error:'',settings:{wholeSong:fullLength,start:0,seconds:Math.min(60,brief.duration),separate:false,backingGain:1,vocalGain:0,reference:''}};
  currentJob.current=null;
  try{await invoke('original_song_start',{chatPort:p.chatPort,artisticFeedback:/^\[Mana (Compose|Score)\]/.test(brief.lyrics)?artisticFeedback(state.current.projects):undefined,title:project.title,prompt:brief.prompt,lyrics:brief.lyrics,style:brief.style,instrumental:brief.instrumental,seed:brief.seed,duration:fullLength?brief.duration:Math.min(15,brief.duration),previewOnly:true});
   const deadline=Date.now()+30*60*1000;
   while(epoch===token.current){if(Date.now()>deadline)throw Error('Original generation timed out. Try a shorter song.');await new Promise(resolve=>setTimeout(resolve,1000));if(epoch!==token.current)return;
    const poll=await invoke<{done:boolean;log:string;result?:Result}>('singing_poll');setLog(poll.log);
    if(poll.done){if(poll.result?.error)throw Error(poll.result.error);if(!poll.result?.mix)throw Error('Generator returned no audio.');
     const ready:StudioProject={...project,status:'ready',singingReview:poll.result.singingReview,mix:poll.result.mix,seconds:poll.result.seconds??0,generatedLyrics:poll.result.generatedLyrics??'',instrumental:brief.instrumental?poll.result.mix.replace(/[^/\\]+$/,'instrumental.wav'):''};
     setOriginalDraft({project:ready,brief,lyrics:ready.generatedLyrics??'',fullLength,saved:false,requestedSeconds:fullLength?brief.duration:Math.min(15,brief.duration),lyricsAdjusted:poll.result.lyricsAdjusted===true,durationLimited:poll.result.durationLimited===true});setMode('mix');setStatus(fullLength?'Full preview ready. Listen and seek, then save this exact version without regenerating.':'Short preview ready. It may contain only the introduction.');return;
    }
   }
  }catch(error){if(epoch===token.current){setStatus(String(error));await invoke('singing_stop').catch(()=>{});}}
  finally{if(epoch===token.current){currentJob.current=null;setBusy(false);}}
 }
 function saveOriginalPreview(songTitle:string){if(!originalDraft?.fullLength||originalDraft.saved||busy)return;if(state.current.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry first.');return;}const project={...originalDraft.project,title:songTitle.trim()||originalDraft.project.title,settings:{...originalDraft.project.settings,wholeSong:true}};save({...state.current,projects:[project,...state.current.projects],selectedId:project.id});setOriginalDraft({...originalDraft,project,saved:true});setStatus('Original song saved from this preview. No regeneration.');}
 function ratePassage(project:StudioProject,index:number,vote:'more'|'less',ornament=false){
  const parts=project.passages;
  if(!parts?.[index])return;
  const field=ornament?'ornamentVote':'vote';
  const clear=parts[index][field]===vote;
  patch(project.id,{passages:parts.map((part,i)=>i===index?{...part,[field]:clear?undefined:vote}:part)});
  setStatus(clear?'Phrasing feedback cleared.':'Mana will consider this when singing another '+parts[index].mood+' passage.');
 }
 function preferDelivery(project:StudioProject){
  const take=project.singingTake;
  if(!take)return;
  const current=state.current;
  const projects=current.projects.map(p=>p.singingTake?.bucket===take.bucket?
   {...p,singingTake:{...p.singingTake,favorite:p.id===project.id&&!take.favorite}}:p);
  save({...current,projects});
  setStatus(take.favorite?'Delivery preference cleared.':'Mana will favor these settings for similar vocal ranges when the preview checks pass.');
 }
 function saveCoverPreview(project=coverDraft?.project){
  if(!project||!coverDraft||coverDraft.saved||busy)return false;
  if(state.current.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry before saving.');return false;}
  save({...state.current,projects:[project,...state.current.projects],selectedId:project.id});
  setCoverDraft({...coverDraft,project,saved:true});setStatus('This exact preview is saved to your library. No regeneration.');
  return true;
 }
 function openCoverInEditTracks(project:StudioProject){
  select(project.id);
  const style=project.settings.genre;
  if(style&&style!=='original'){
   setArrStyle(style);
   setBandSource(checkedBandSource(project.settings.bandSource));
   setFollowBass(project.settings.followBass===true);
   setArrPercussion(project.settings.percussion===true);
   const lead=project.settings.genreLead;
   if(lead)setLead(style,lead);
  }else{
   setArrStyle('piano-trio');
   setBandSource('guitar');
   setFollowBass(false);
   setArrPercussion(false);
  }
  setArrStart(0);setArrEnd(Math.min(project.seconds||12,12));setArrWhole(project.settings.wholeSong);
  setAccompanimentOpen(true);setTab('review');
  setStatus('Editing tracks for '+project.title+'.');
 }
 function saveArrangementPreview(project:StudioProject){
  if(state.current.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry before saving.');return false;}
  clearPlayer();save({projects:[project,...state.current.projects],selectedId:project.id});
  setArrDraft(null);setMode('mix');setStatus('Preview saved to your library without regenerating.');
  return true;
 }
 async function convert(japaneseFull=false){
  if(busy||poolActive||loading)return;
  const linkedAttribution=source===handoffSource?coverAttribution:undefined;
  const linkedTranslation=source===handoffSource?translationAttribution:undefined;
  const targetProfile=singingProfile;
  if(japaneseFull&&(linkedTranslation||targetProfile!=='mousey-trained-v2'||!wholeSong||!separate||genre!=='original'||extractor!=='mega-lead')){
   setStatus('For a Japanese cover, choose Mousey v2, Original, Whole song and lead-only separation.');return;
  }
  if(linkedTranslation?.backingAudio&&targetProfile==='mana-reference'){
   setStatus('Choose a trained singing voice for an English guide with a backing track.');return;
  }
  // A rendered OpenUtau guide is already sung English. Do not attempt
  // vocal separation or re-translation on the dry singing source.
  const conversionGenre=linkedTranslation?'original':genre;
  const conversionSeparate=linkedTranslation?false:separate;
  const conversionWholeSong=linkedTranslation?true:wholeSong;
  const conversionBackingGain=linkedTranslation?0:backingGain;
  clearPlayer();const epoch=++token.current,config=loadCustomVoice(),reference=singingVoiceReference({...config,singingVoiceProfile:targetProfile});
  const project:StudioProject={
   ...(linkedAttribution?{coverAttribution:linkedAttribution}:{}),...(linkedTranslation?{translationAttribution:linkedTranslation}:{}),id:'studio-'+uid(),title:title.trim()||source.replace(/\\/g,'/').split('/').pop()?.replace(/\.[^.]+$/,'')||'Untitled cover',createdAt:new Date().toISOString(),status:'rendering',source,vocal:'',mix:'',instrumental:'',seconds:0,artwork:'',error:'',settings:{genre:conversionGenre,genreLead:linkedTranslation?undefined:leadFor(genre),bandSource:!linkedTranslation&&isBandStyle(genre)?bandSource:undefined,followBass:!linkedTranslation&&isBandStyle(genre)&&followBass,percussion:!linkedTranslation&&percussion,wholeSong:conversionWholeSong,start:conversionWholeSong?0:start,seconds:conversionWholeSong?1:seconds,separate:conversionSeparate,backingGain:conversionBackingGain,reference,extractor}};
  currentJob.current=null;setBusy(true);setStatus('Preparing your cover preview…');setLog('');
  try{
   const ctrl=new AbortController();
   planning.current=ctrl;
   const delivery=!japaneseFull&&p.chatPort&&targetProfile==='mousey-trained-v2'?await planDelivery({
    projects:state.current.projects,path:source,genre:conversionGenre,port:p.chatPort,signal:ctrl.signal,invoke,whisper:loadWhisper,status:setStatus,
    start:project.settings.start,seconds:conversionWholeSong?3600:seconds,
    lines:state.current.projects.find(item=>item.vocal===source||item.mix===source)?.lyrics
   }):undefined;
   if(epoch!==token.current)return;
   planning.current=null;
   await invoke('singing_start',{japaneseFull,artisticFeedback:artisticFeedback(state.current.projects),delivery,savedTakes:singingChoices(state.current.projects,source),previewOnly:true,genre:conversionGenre,genreLead:project.settings.genreLead,bandSource:project.settings.bandSource,followBass:project.settings.followBass,percussion:project.settings.percussion,voiceProfile:targetProfile,python:config.singingPython,repo:config.singingRepo,source,reference,start:project.settings.start,seconds:project.settings.seconds,separate:conversionSeparate,backingGain:conversionBackingGain,wholeSong:conversionWholeSong,extractor});
   if(epoch!==token.current){await invoke('singing_stop');return;}
   let deadline=Date.now()+(conversionWholeSong?120:30)*60*1000, lastJapaneseLog='';
   while(epoch===token.current){
    if(Date.now()>deadline)throw Error('Conversion timed out. Try a shorter excerpt.');
    await new Promise(resolve=>setTimeout(resolve,1000));if(epoch!==token.current)return;
    const poll=await invoke<{done:boolean;log:string;result?:Result}>('singing_poll');if(japaneseFull&&poll.log!==lastJapaneseLog){
     lastJapaneseLog=poll.log;
     deadline=Date.now()+120*60*1000;
    }
    setLog(poll.log);setStatus(japaneseFull?(poll.log.split(/\r?\n/).reverse().find(line=>line.startsWith('Japanese '))||'Preparing the Japanese cover…'):poll.log.includes('Checking full-song')?'Checking the whole vocal and repairing flagged passages…':poll.log.includes('Restyling instrumental backing')&&!poll.log.includes('Converting guide vocal')?'Restyling the instruments…':poll.log.includes('Converting guide vocal')?'Bringing Mana’s voice into the song…':(poll.log.includes('Separating vocals')||poll.log.includes('Lead extraction'))?'Separating the voice and instruments…':'Preparing the song…');
    if(poll.done){
     if(poll.result?.error)throw Error(poll.result.error);
     const result=poll.result;if(!result?.vocal)throw Error('Conversion returned no vocal file.');
     let mix=result.mix??'',instrumental=conversionSeparate?
      result.vocal.replace(/[^/\\]+$/,'instrumental.wav'):'';
     let backingError='';
     if(linkedTranslation?.backingAudio){
      setStatus('Mixing Mana’s English vocal with your approved instrumental…');
      try{
       const mixed=await invoke<{mix:string;seconds:number}>('songbook_mix_translation_backing',{
        vocal:result.vocal,backing:linkedTranslation.backingAudio,
       });
       if(epoch!==token.current)return;
       mix=mixed.mix;instrumental=linkedTranslation.backingAudio;
      }catch(e){backingError=' The instrumental mix failed: '+String(e)+'. The dry Mana vocal is still available.';}
     }
     if(epoch!==token.current)return;
     setCoverDraft({project:{...project,status:'ready',qualityNotes:result.qualityNotes,passages:result.passages,practiceReview:result.practiceReview,singingTake:result.singingTake,singingReview:result.singingReview,vocal:result.vocal,mix,
      instrumental,seconds:result.seconds??0,bandMixParts:result.bandMixParts,error:''},saved:false});
     setStatus(japaneseFull?(result.singingReview||'Japanese cover ready. Listen before saving.'):'Mana’s English vocal preview is ready. Listen before saving.'+backingError);
     return;
    }
   }
  }catch(error){if(epoch===token.current){setStatus(String(error));await invoke('singing_stop').catch(()=>{});}}finally{if(epoch===token.current){currentJob.current=null;setBusy(false);}}
 }
 async function arrange(previewOnly=false,style=arrStyle,chosenStart=arrFrom,chosenSeconds=arrSeconds,guitar?:string,autoPlay=true,bank:'fluidr3'|'livehq'|'separate'='fluidr3',sourceName='guitar'){
  if(!selected?.vocal||!selected.instrumental||busy||poolActive||loading)return;
  setArrError('');
  const band=isBandStyle(style), minSeconds=band?8:1, maxSeconds=band?360:60;
  if(!Number.isFinite(chosenStart)||chosenStart<0||!Number.isFinite(chosenSeconds)||chosenSeconds<minSeconds||chosenSeconds>maxSeconds){
   setArrError(band?'Choose an excerpt or song between 8 seconds and 6 minutes.':'Choose a nonnegative start and 1–60 second duration.');return;
  }
  if(['fine-stems','sax-extract','piano-extract','keyboard-extract','electric-piano-extract','trumpet-extract'].includes(style)&&chosenSeconds>30){setArrError('Choose a 1–30 second section for finer extraction.');return;}
  if(selected.seconds>0&&chosenStart+chosenSeconds>selected.seconds){setArrError(`The song is ${selected.seconds.toFixed(2)} seconds long. Start plus duration must fit within it.`);return;}
  if(!previewOnly&&state.current.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry first.');return;}
  const original=selected;const validationEpoch=preview.current;setLoading(true);
  try{await invoke('arrangement_validate',{vocal:original.vocal,instrumental:original.instrumental,start:chosenStart,seconds:chosenSeconds,style});}catch(error){setArrError(String(error));setStatus(String(error));return;}finally{setLoading(false);}
  if(validationEpoch!==preview.current||!props.current.active)return;
  clearPlayer();setArrDraft(null);const epoch=++token.current;
  const draftKey=JSON.stringify(style.startsWith('replace-guitar-')?[original.id,style,chosenStart,chosenSeconds,bank,sourceName,guitar]:[original.id,style,chosenStart,chosenSeconds,...(style==='piano-trio'?[arrPercussion]:[]),...(leadFor(style)?[leadFor(style),bandSource,followBass]:[])]);
  const project:StudioProject={...original,kind:'cover',builderTracks:[],lyrics:excerptLyrics(original.lyrics,chosenStart,chosenSeconds),id:'studio-'+uid(),title:original.title.slice(0,95)+(' · '+(arrangementNames[style]??style.replace('replace-guitar-','Replacement · '))),createdAt:new Date().toISOString(),status:'rendering',vocal:'',mix:'',instrumental:'',seconds:0,error:'',settings:{...original.settings,genre:['rock','jazz','pop','country','piano-trio','guitar-electric'].includes(style)?style as BackingStyle:original.settings.genre,genreLead:leadFor(style),bandSource:band?bandSource:undefined,followBass:band&&followBass,percussion:style==='piano-trio'&&arrPercussion,wholeSong:band&&chosenStart===0&&chosenSeconds===original.seconds,start:chosenStart,seconds:chosenSeconds,separate:true}};
  currentJob.current=previewOnly?null:project.id;if(!previewOnly)save({projects:[project,...state.current.projects],selectedId:project.id});setBusy(true);setLog('');setStatus('Preparing the arrangement…');
  try{await invoke('arrangement_start',{python:loadCustomVoice().singingPython,vocal:original.vocal,instrumental:original.instrumental,style,genreLead:leadFor(style),bandSource:project.settings.bandSource,followBass:project.settings.followBass,start:chosenStart,seconds:chosenSeconds,previewOnly,guitar,stems:original.stems,bank,sourceName,percussion:style==='piano-trio'&&arrPercussion});if(epoch!==token.current){await invoke('singing_stop');return;}
   const deadline=Date.now()+(band?60:10)*60*1000;
   while(epoch===token.current){if(Date.now()>deadline)throw Error('Arrangement timed out. Try a shorter section.');await new Promise(resolve=>setTimeout(resolve,1000));if(epoch!==token.current)return;
    const poll=await invoke<{done:boolean;log:string;result?:Result}>('singing_poll');setLog(poll.log);setStatus(['sax-extract','piano-extract','keyboard-extract','electric-piano-extract','trumpet-extract'].includes(style)?'Extracting '+(arrangementNames[style]??'instrument')+'…':style==='fine-stems'?'Separating strings and winds…':'Estimating chords and rendering '+(arrangementNames[style]??'selected instrument')+'…');
    if(poll.done){if(poll.result?.error)throw Error(poll.result.error);if(!poll.result?.vocal||!poll.result.mix)throw Error('Arrangement returned no audio.');const ready:StudioProject={...project,status:'ready',vocal:poll.result.vocal,mix:poll.result.mix,instrumental:poll.result.vocal.replace(/[^/\\]+$/,'instrumental.wav'),seconds:poll.result.seconds??chosenSeconds,stems:poll.result.stems??[],bandMixParts:poll.result.bandMixParts};
     if(previewOnly){if(state.current.selectedId!==original.id)return;setArrDraft({project:ready,key:draftKey,style});if(!autoPlay)return ready;const auditionPath=style.startsWith('replace-guitar-')?ready.stems?.find(part=>part.name===(style==='replace-guitar-piano'?'replacement-piano':style.slice('replace-guitar-'.length)))?.path:ready.mix;if(!auditionPath)throw Error('Replacement returned no instrument stem.');const raw=await invoke<ArrayBuffer|number[]>('singing_audio',{path:auditionPath});if(epoch!==token.current||!props.current.active||state.current.selectedId!==original.id)return;const bytes=raw instanceof ArrayBuffer?raw:new Uint8Array(raw).buffer;activeUrl.current=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));loaded.current=ready.bandMixParts?auditionPath:'arrangement-preview';setUrl(activeUrl.current);setStatus(style==='replace-guitar-sax'?'Selected replacement preview.':'Arrangement preview. Save this preview to keep this exact version.');}
     else{patch(project.id,ready);setMode('mix');if(style==='review-stems'||style==='fine-stems')setTab('review');setStatus(style==='review-stems'||style==='fine-stems'?'Instrument parts ready. Review each estimated part.':'Arrangement ready. Listen before adding a short clip to chat.');}return ready;}

   }
  }catch(error){if(epoch===token.current){if(!previewOnly)patch(project.id,{status:'error',error:String(error)});setArrError(String(error));setStatus(String(error));await invoke('singing_stop').catch(()=>{});}}finally{if(epoch===token.current){currentJob.current=null;setBusy(false);}}
 }
 useEffect(()=>{if(p.active&&tab==='create'&&!(coverAttribution&&source===handoffSource)&&!(translationAttribution&&source===handoffSource))
  setSingingProfile(loadCustomVoice().singingVoiceProfile);},[p.active,tab]);

 // Only a direct, owner-initiated Songbook handoff may populate these settings.
 // Never overwrite an unsaved cover preview without confirmation.
 useEffect(()=>{
  const handoff=p.coverHandoff;
  if(!p.active||!handoff||busy||poolActive||loading)return;
  if(coverDraft&&!coverDraft.saved&&!window.confirm(
    'A cover preview is already unsaved. Replace that preview with this reviewed Songbook cover?')){
    setStatus('Kept your existing cover preview. The new local audio was not used.');
    p.onCoverHandoffConsumed?.();
    return;
  }
  clearPlayer();setCoverDraft(null);setArrDraft(null);
  setSource(handoff.localAudio);setTitle(handoff.title);
  setHandoffSource(handoff.localAudio);setCoverAttribution(handoff.attribution);setTranslationAttribution(undefined);
  setSingingProfile(loadCustomVoice().singingVoiceProfile);setGenre('original');setSeparate(true);
  setExtractor('mega-lead');setWholeSong(true);setStart(0);setEnd(10);
  setBackingGain(1);setLog('');
  setTab('create');
  setStatus('Reviewed local recording ready. Generate a preview, listen, then save.');
  p.onCoverHandoffConsumed?.();
 },[p.active,p.coverHandoff?.token,busy,poolActive,loading]);

 useEffect(()=>{
  const handoff=p.translationHandoff;
  if(!p.active||!handoff||busy||poolActive||loading)return;
  if(coverDraft&&!coverDraft.saved&&!window.confirm(
    'A Music Studio cover preview is unsaved. Replace it with this English guide?')){
    setStatus('Kept the unsaved preview. The imported English guide WAV is untouched.');
    p.onTranslationHandoffConsumed?.();return;
  }
  clearPlayer();setCoverDraft(null);setArrDraft(null);
  setSource(handoff.localAudio);setTitle(handoff.title);
  setHandoffSource(handoff.localAudio);
  setCoverAttribution(undefined);setTranslationAttribution(handoff.attribution);
  setSingingProfile(loadCustomVoice().singingVoiceProfile);setGenre('original');setSeparate(false);
  setWholeSong(true);setExtractor('mega-lead');setStart(0);setEnd(10);
  setBackingGain(0);setLog('');setTab('create');
  setStatus('Reviewed English OpenUtau guide ready. The preview uses the selected voice without separation or translation.');
  p.onTranslationHandoffConsumed?.();
 },[p.active,p.translationHandoff?.token,busy,poolActive,loading]);
 const track=selected?(mode==='mix'?selected.mix||selected.vocal:mode==='vocal'?selected.vocal:selected.instrumental):'';
 async function play(selectedTrack=track){
  if(!selectedTrack||busy||poolActive||loading)return;
  if((loaded.current===selectedTrack||(selectedTrack===track&&loaded.current==='arrangement-preview'))&&audio.current){if(playing)audio.current.pause();else await audio.current.play().catch(e=>setStatus(String(e)));return;}
  clearPlayer();const epoch=preview.current;setLoading(true);
  try{const raw=await invoke<ArrayBuffer|number[]>('singing_audio',{path:selectedTrack});if(epoch!==preview.current||!props.current.active)return;const bytes=raw instanceof ArrayBuffer?raw:new Uint8Array(raw).buffer;activeUrl.current=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));loaded.current=selectedTrack;setUrl(activeUrl.current);}catch(error){if(epoch===preview.current)setStatus(String(error));}finally{if(epoch===preview.current)setLoading(false);}
 }
 useEffect(()=>{if(url&&audio.current){audio.current.volume=volume;if(autoplayRequested.current)void audio.current.play().catch(error=>setStatus(String(error)));}},[url]);
 useEffect(()=>{
  const path=originalDraft?.project.mix;
  if(!p.active||tab!=='original'||!path)return;
  clearPlayer();autoplayRequested.current=false;
  const epoch=preview.current;let cancelled=false;setLoading(true);
  void invoke<ArrayBuffer|number[]>('singing_audio',{path}).then(raw=>{
   if(cancelled||epoch!==preview.current)return;
   const bytes=raw instanceof ArrayBuffer?raw:new Uint8Array(raw).buffer;
   activeUrl.current=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));loaded.current=path;setUrl(activeUrl.current);
  }).catch(error=>{if(!cancelled&&epoch===preview.current)setStatus('Preview could not load: '+String(error));})
   .finally(()=>{if(!cancelled&&epoch===preview.current)setLoading(false);});
  return()=>{cancelled=true;};
 },[originalDraft?.project.mix,tab,p.active]);
 useEffect(()=>{if(audio.current)audio.current.volume=volume;},[volume]);
 async function artwork(file:File){
  const id=selected?.id;if(!id)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10000000){setStatus('Choose a PNG, JPEG or WebP image under 10 MB.');return;}
  const uri=URL.createObjectURL(file);
  try{const image=new Image();image.src=uri;await image.decode();const canvas=document.createElement('canvas');canvas.width=384;canvas.height=384;const context=canvas.getContext('2d');if(!context)throw Error('Artwork preview is unavailable.');const size=Math.min(image.width,image.height);context.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,384,384);let art=canvas.toDataURL('image/jpeg',.8);if(art.length>150000)art=canvas.toDataURL('image/jpeg',.5);if(art.length>150000)throw Error('Artwork is too large after resizing. Try another image.');patch(id,{artwork:art});setStatus('Album artwork saved.');}catch(error){setStatus(String(error));}finally{URL.revokeObjectURL(uri);}
 }
 async function renderMix(keep:boolean){
  if(!selected?.vocal||!selected.instrumental||busy||poolActive||loading)return;
  if(keep&&state.current.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry before saving a new mix.');return;}
  const project=selected;clearPlayer();const epoch=preview.current;setLoading(true);setStatus('Mixing saved stems…');
  const context=new AudioContext();
  try{const decode=async(path:string)=>{const raw=await invoke<ArrayBuffer|number[]>('singing_audio',{path});return context.decodeAudioData((raw instanceof ArrayBuffer?raw:new Uint8Array(raw).buffer).slice(0));};
   const vocal=await decode(project.vocal),backing=await decode(project.instrumental);if(epoch!==preview.current)return;
   const bytes=mixWave(vocal,backing,vocalGain,mixBacking);
   if(keep){const path=await invoke<string>('singing_save_mix',{bytes:Array.from(new Uint8Array(bytes))});if(!alive.current)return;const next={...project,id:'studio-'+uid(),title:(project.title.slice(0,105)+' · New mix'),createdAt:new Date().toISOString(),mix:path,settings:{...project.settings,backingGain:mixBacking,vocalGain}};save({projects:[next,...state.current.projects],selectedId:next.id});setMode('mix');setStatus('New mix saved as a separate library entry. Original audio and pool clips are kept.');}
   else{if(!props.current.active)return;activeUrl.current=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));loaded.current='mix-preview';setUrl(activeUrl.current);setStatus('Balance preview ready. Save a new mix when you like it.');}
  }catch(error){if(epoch===preview.current)setStatus(String(error));}finally{await context.close();if(epoch===preview.current)setLoading(false);}
 }
 async function mixParts(levels:StemLevels,keep:boolean){
  if(!selected||busy||poolActive||loading)return;
  if(keep&&studio.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry first.');return;}
  const project=selected;
  const replacements=levels.filter(part=>!!part.replacement&&!part.muted);
  for(const replacement of replacements){
   const instrument=replacement.replacement!;const label=instrument==='piano'?'replacement-piano':instrument;const style='replace-guitar-'+instrument;const bank=replacement.bank??'separate';
   const key=JSON.stringify([project.id,style,0,Math.min(project.seconds||12,60),bank,replacement.name,replacement.path]);
   const ready=replacementCache.current.get(key)??(arrDraft?.key===key?arrDraft.project:await arrange(true,style,0,Math.min(project.seconds||12,60),replacement.path,false,bank,replacement.name));
   if(ready){if(replacementCache.current.size>=50)replacementCache.current.clear();replacementCache.current.set(key,ready);}
   const path=ready?.stems?.find(part=>part.name===label)?.path;if(!path||state.current.selectedId!==project.id||!props.current.active)return;
   // Keep the source part identity: several parts can use the same target instrument.
   levels=levels.map(part=>part.name===replacement.name?{...part,path,replacement:undefined}:part);
  }
  clearPlayer();const epoch=preview.current;setLoading(true);const context=new AudioContext();
  try{const parts=[];for(const part of levels){const raw=await invoke<ArrayBuffer|number[]>('singing_audio',{path:part.path});if(epoch!==preview.current)return;const bytes=raw instanceof ArrayBuffer?raw:new Uint8Array(raw).buffer;parts.push({audio:await context.decodeAudioData(bytes.slice(0)),gain:part.muted?0:part.gain});}
   if(epoch!==preview.current||state.current.selectedId!==project.id)return;
   const bytes=mixStems(parts);
   if(keep){const path=await invoke<string>('singing_save_mix',{bytes:Array.from(new Uint8Array(bytes))});if(!alive.current)return;const next={...project,id:'studio-'+uid(),title:project.title.slice(0,100)+' · Reviewed mix',createdAt:new Date().toISOString(),mix:path,stems:levels.filter(p=>p.name!=='vocal'&&['guitar','piano','bass','drums','other','sax','electric-guitar','replacement-piano','electric-guitar-distorted','sax-tenor','sax-weresax','finger-bass','picked-bass','guitar-bright-room','guitar-nam-warm','guitar-nam-rhythm','guitar-nam-lead','strings-estimate','winds-estimate','sax-extracted','piano-banquet','keyboard-extracted','electric-piano-extracted','trumpet-extracted','trumpet'].includes(p.name)),settings:{...project.settings,vocalGain:levels[0].muted?0:levels[0].gain,backingGain:project.stems?.length?1:(levels[1]?.muted?0:levels[1]?.gain??.3)}};save({projects:[next,...state.current.projects],selectedId:next.id});setMode('mix');setStatus('Reviewed mix saved separately. Original accompaniment and pool clips are kept.');}
   else{if(!props.current.active)return;activeUrl.current=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));loaded.current='arrangement-preview';setUrl(activeUrl.current);setStatus('Review preview. Selected instruments with your volume and checkbox choices.');}
  }catch(error){if(epoch===preview.current)setStatus(String(error));}finally{await context.close();if(epoch===preview.current)setLoading(false);}
 }
 async function exportTrack(){
  if(!selected||!track||busy||poolActive||loading)return;
  const path=track;clearPlayer();setLoading(true);
  try{const filename=selected.title.replace(/[<>:"/\\|?*]/g,'_').slice(0,80)+'-'+mode+'.wav';const destination=await saveDialog({defaultPath:filename,filters:[{name:'WAV audio',extensions:['wav']}]});if(destination){await invoke('singing_export',{path,destination});setStatus('WAV exported.');}}catch(error){setStatus(String(error));}finally{setLoading(false);}
 }
 function select(id:string){setArrDraft(null);setArrError('');clearPlayer();save({...state.current,selectedId:id});setMode('mix');const project=state.current.projects.find(p=>p.id===id);setVocalGain(project?.settings.vocalGain??1);setMixBacking(project?.settings.backingGain??.3);}
 const blocked=busy||poolActive||loading||builderActive;const candidates=studio.projects.filter(project=>project.title.toLowerCase().includes(search.toLowerCase()));
 const playbackAudio=(url||(tab==='original'&&originalDraft))?<audio controls={tab==='original'||tab==='create'||tab==='review'} aria-label="Song preview player" ref={audio} src={url||undefined} preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>{setPlaying(false);setPosition(audio.current?.currentTime??0);}} onSeeked={()=>setPosition(audio.current?.currentTime??0)} onEnded={()=>{setPlaying(false);setPosition(audio.current?.currentTime??0);}} onError={()=>{setPlaying(false);setStatus('This audio could not be played. Try another version or check its saved file.');}} onLoadedMetadata={()=>{const time=audio.current?.duration??0;if(Number.isFinite(time)){setDuration(time);if(tab==='player'&&selected&&selected.seconds===0)patch(selected.id,{seconds:time});}}} onTimeUpdate={()=>setPosition(audio.current?.currentTime??0)}/>:null;
 return <section className="music-studio" hidden={!p.active} aria-label="Music Studio"><header className="studio-header"><div><small>MANA • MUSIC</small><h1>Music Studio</h1></div><p>{p.externalBusy?'Mana is busy. Song Player is available while creation waits.':'A little music, made together.'}</p><button className="btn" onClick={p.onClose}>Back to chat</button></header>
 <nav className="studio-navigation" aria-label="Music Studio tools">{([['player','Song Player'],['create','Create Cover'],['builder','Cover Builder'],['original','Original Song'],['review','Edit Tracks'],['pool','Chat Clips']] as const).map(([value,label])=><button key={value} className={`btn${tab===value?' selected-mode':''}`} aria-current={tab===value?'page':undefined} disabled={blocked||(p.externalBusy&&value!=='player')||(value==='review'&&!selected)} onClick={()=>{clearPlayer();setTab(value);}}>{label}</button>)}</nav><div className={`studio-layout${tab==='builder'?' is-builder':tab==='player'?' is-player':' is-focused'}`}><aside className="studio-library" hidden={tab!=="player"}><div className="studio-section-head"><h2>Your library</h2><span>{studio.projects.length} songs</span></div><input aria-label="Search songs" placeholder="Find a song…" value={search} onChange={e=>setSearch(e.target.value)}/><button className="btn" disabled={busy} onClick={()=>void discover()}>Find saved covers</button><p className="hint-soft">Recovery also finds older versions and test mixes. Nothing is imported automatically.</p><div className="studio-track-list">{candidates.map(project=><button key={project.id} className={`studio-track${project.id===studio.selectedId?' selected':''}`} disabled={blocked} onClick={()=>select(project.id)}><StudioArtwork image={project.artwork} title={project.title} small/><span><strong>{project.title}</strong><small>{project.status==='ready'?durationLabel(project.seconds):project.status} · {project.kind==='original'?'Original':project.kind==='builder'?'Builder':'Cover'}</small></span></button>)}{!candidates.length&&<p className="hint-soft">{studio.projects.length?'No matching songs.':'Your first song starts here. Create a cover or discover your saved ones.'}</p>}</div></aside>
 <section className="studio-player" hidden={tab!=="player"}><div className="studio-player-heading"><span className="studio-badge">{selected?.status==='ready'?'READY TO LISTEN':selected?.status.toUpperCase()??'YOUR NEXT SONG'}</span><span className="hint-soft">{selected?.kind==='original'?(selected.original?.instrumental?'Original instrumental':'Generated guide singer'):'Mana’s voice'}</span></div><StudioArtwork image={selected?.artwork??''} title={selected?.title??''}/><h2>{selected?.title??'Make room for a little music'}</h2><p className="hint-soft">{selected?(selected.kind==='original'?'Original • Local library':'Cover • Local library'):'Choose a song from your library, or make a new cover.'}</p>
 <div className="studio-modes">{(['mix','vocal','instrumental'] as const).map(value=><button className={`btn${mode===value?' selected-mode':''}`} key={value} disabled={busy||poolActive||!selected||(value==='instrumental'&&!selected.instrumental)} onClick={()=>{clearPlayer();setMode(value);}}>{value==='mix'?'Full mix':value==='vocal'?'Mana vocal':'Instruments'}</button>)}</div>
 <input className="studio-seek" aria-label="Song position" type="range" min={0} max={duration||selected?.seconds||1} step={.1} value={position} disabled={!url} onChange={e=>{const time=Number(e.target.value);if(audio.current){audio.current.currentTime=time;setPosition(time);}}}/><div className="studio-times"><span>{durationLabel(position)}</span><span>{durationLabel(duration||selected?.seconds||0)}</span></div>
 <div className="studio-transport"><button className="btn icon-btn" title="Restart" aria-label="Restart" disabled={!url} onClick={()=>{if(audio.current){audio.current.currentTime=0;setPosition(0);}}}><StudioIcon name="restart"/></button><button className="btn primary" disabled={blocked||!track||selected?.status!=='ready'} title={playing?'Pause':'Play'} aria-label={playing?'Pause':'Play'} onClick={()=>void play()}><StudioIcon name={playing?'pause':'play'}/></button><button className="btn icon-btn" title="Stop playback or processing" aria-label="Stop" onClick={()=>void stop()}><StudioIcon name="stop"/></button></div><label className="studio-volume">Volume <input aria-label="Studio volume" type="range" min={0} max={1} step={.01} value={volume} onChange={e=>setVolume(Number(e.target.value))}/><span>{Math.round(volume*100)}%</span></label>
 {tab==='player'&&playbackAudio}
 {selected?.status==='ready'&&selected.kind==='original'&&[selected.vocal,selected.mix].some(path=>/original-\d+[\\/]Mana-score\.wav$/i.test(path))&&
 <details className="studio-song-details"><summary>Vocal feedback · {selected.listening?.length??0} marks</summary>
 <p className="hint-soft">Pause or seek to the vowel you hear in Mana’s score vocal. Marking the same spot replaces its feedback. Mana uses saved marks on future Studio scores. The current recording stays unchanged.</p>
 <div className="studio-modes">
 {(['robotic','metallic','natural'] as const).map(issue=><button type="button" className="btn" key={issue}
 disabled={blocked||!url||loaded.current!==track||!/[\\/]Mana-score\.wav$/i.test(track)||position>=duration}
 onClick={()=>{
 const at=Math.round(position*100)/100;
 const marks=(selected.listening??[]).filter(m=>Math.abs(m.at-at)>.08);
 if(marks.length>=32){setStatus('Remove a mark to add another one.');return;}
 patch(selected.id,{listening:[...marks,{at,issue}]});
 setStatus('Vocal feedback saved at '+at.toFixed(2)+' s.');
 }}>{issue==='natural'?'Sounds natural':issue==='robotic'?'Too robotic':'Too metallic'} · {position.toFixed(2)} s</button>)}
 </div>
 {selected.listening?.map((m,i)=><button type="button" className="btn" key={i} disabled={blocked}
 onClick={()=>patch(selected.id,{listening:selected.listening?.filter((_,j)=>j!==i)})}>Remove {m.issue} · {m.at.toFixed(2)} s</button>)}
 </details>}
 {selected?.status==='ready'&&selected.kind==='original'&&selected.original?.lyrics.startsWith('[Mana Compose]')&&
 <div className="studio-modes" role="group" aria-label="Songwriting feedback">
 {(['more','less'] as const).map(vote=><button type="button" className="btn" key={vote} aria-pressed={selected.artisticVote===vote}
 disabled={blocked} onClick={()=>patch(selected.id,{artisticVote:selected.artisticVote===vote?undefined:vote})}>
 {selected.artisticVote===vote?'✓ ':''}{vote==='more'?'More like this':'Less like this'}</button>)}
 <p className="hint-soft">Guides future compositions when the take passes lyric and voice checks. Click again to undo.</p></div>}
 {selected?.status==='ready'&&<StudioLyrics key={selected.id} project={selected} position={loaded.current===track?position:-1} playing={playing&&loaded.current===track} readPosition={()=>loaded.current===track?(audio.current?.currentTime??position):-1} busy={blocked} onBusy={setLyricsActive} onSave={lines=>patch(selected.id,{lyrics:lines})}/>}
 {selected?.status==='ready'&&<details className="studio-song-details"><summary>Mix balance & export</summary><label className="field">Mana vocal · {Math.round(vocalGain*100)}%<input aria-label="Mix vocal level" type="range" min={0} max={1} step={.05} value={vocalGain} disabled={blocked} onChange={e=>setVocalGain(Number(e.target.value))}/></label><label className="field">Instruments · {Math.round(mixBacking*100)}%<input aria-label="Mix instruments level" type="range" min={0} max={1} step={.05} value={mixBacking} disabled={blocked} onChange={e=>setMixBacking(Number(e.target.value))}/></label><p className="hint-soft">Uses saved stems, with shared peak reduction to prevent clipping. Missing instruments disable mixing.</p><button className="btn" disabled={blocked||!selected.vocal||!selected.instrumental||vocalGain+mixBacking===0} onClick={()=>void renderMix(false)}>Preview balance</button> <button className="btn" disabled={blocked||!selected.vocal||!selected.instrumental||vocalGain+mixBacking===0} onClick={()=>void renderMix(true)}>Save new mix</button><p><button className="btn" disabled={blocked||!track} onClick={()=>void exportTrack()}>Export {mode==='mix'?'full mix':mode==='vocal'?'Mana vocal':'instruments'} WAV</button></p><p className="hint-soft">Export uses the saved version selected above. Save a new mix first to export an adjusted balance. Choose a new filename; existing files are kept.</p></details>}
 {selected&&studio.projects.some(project=>project.id===selected.id)&&<details className="studio-song-details"><summary>Song details & artwork</summary>{selected.kind!=='original'&&<p className="hint-soft">Voice: {singingVoiceLabel(selected.settings.reference)}. Saved songs keep the voice used when they were made.</p>}<label className="field">Title<input value={selected.title} maxLength={120} disabled={busy} onChange={e=>{if(e.target.value.trim())patch(selected.id,{title:e.target.value});}}/></label><label className="btn studio-art-picker">Choose album artwork<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void artwork(file);e.target.value='';}}/></label>{selected.error&&<p className="msg-error">{selected.error}</p>}{selected.translationAttribution&&<p className="hint-soft">English adaptation: {selected.translationAttribution.sourceTitle} · OpenUtau melody: {selected.translationAttribution.melodySource} · Guide recording rights: {selected.translationAttribution.guideRightsBasis} (owner-declared). English lines: {selected.translationAttribution.englishLyrics.join(' / ')}</p>}{selected.coverAttribution&&<p className="hint-soft">{selected.coverAttribution.licenseUrl?<>Mana vocal adaptation of {selected.coverAttribution.sourceTitle} · {selected.coverAttribution.sourceUrl} · {selected.coverAttribution.licenseUrl.includes('/by-sa/')?'Adaptation under CC BY-SA 3.0':selected.coverAttribution.licenseUrl.endsWith('/4.0/')?'CC BY 4.0 · uploader declaration':'CC BY 3.0'} · {selected.coverAttribution.licenseUrl}</>:<>Source inspiration: {selected.coverAttribution.sourceTitle} · Rights basis: {selected.coverAttribution.rightsBasis} (owner-declared; not independently verified).</>}</p>}{selected.singingTake&&selected.kind==='cover'&&selected.settings.wholeSong&&<div>
 <button type="button" className="btn" disabled={blocked} aria-pressed={!!selected.singingTake.favorite} onClick={()=>preferDelivery(selected)}>{selected.singingTake.favorite?'✓ Preferred delivery':'Prefer this delivery'}</button>
 <p className="hint-soft">Mana compares strong saved takes for similar vocal ranges. Choose one favorite per range. Click again to clear.</p>
 </div>}<QualityNotes notes={selected.qualityNotes}/><DeliveryNotes parts={selected.passages} disabled={busy||loading} onVote={selected.kind==='cover'?(i,v,o)=>ratePassage(selected,i,v,o):undefined}/>
 {selected.passages?.length?<details className="studio-song-details"><summary>Mana’s singing preferences</summary>
 <p className="hint-soft">Across saved covers, a favorite or two strong takes can guide a mood. Your passage ratings take priority.</p>
 {singingStyle(studio.projects).map((item,i)=><p key={i}>{item.mood} · {item.direction} {item.gesture}{item.breath?' · breath '+item.breath:''}{item.vibrato?' · vibrato '+item.vibrato:''} ({item.basis})</p>)}
 </details>:null}{selected.singingReview&&<p className="hint-soft">{selected.singingReview}</p>}<p className="hint-soft">{selected.original?.prompt||selected.source||'Imported saved cover'}</p>{selected.kind==='builder'&&!!selected.builderTracks?.length&&<button className="btn" disabled={blocked} onClick={()=>{clearPlayer();setBuilderDraft({title:selected.title,tracks:selected.builderTracks!});setTab('builder');}}>Open in Cover Builder</button>}{selected.kind==='original'&&selected.original&&!selected.original.instrumental&&<button className="btn" disabled={blocked} onClick={()=>{clearPlayer();setSource(selected.mix);setTitle(selected.title+' · Mana voice');setSeparate(true);setWholeSong(true);setLog('');setStatus('Original song selected. Choose a singing voice, then make your cover.');setTab('create');}}>Create Mana cover from this song</button>}<p className="hint-soft">Audio stays in exports/singing; library metadata and resized artwork are backed up.</p><button className="btn" disabled={busy} onClick={()=>{clearPlayer();save({...state.current,projects:state.current.projects.filter(project=>project.id!==selected.id),selectedId:null});setStatus('Removed from library. Audio and chat-pool clips are kept.');}}>Remove from library</button></details>}
 </section>
 <div style={{display:"contents"}} inert={p.externalBusy||undefined}><section className="studio-builder-area" hidden={tab!=="builder"}><CoverBuilder feedback={artisticFeedback(studio.projects)} draft={builderDraft} onChange={setBuilderDraft} busy={busy||poolActive||loading} active={p.active&&tab==="builder"} onBusy={value=>{if(value)clearPlayer();setBuilderActive(value);}} canSave={studio.projects.length<STUDIO_PROJECT_LIMIT} onSave={project=>{clearPlayer();save({projects:[project,...state.current.projects],selectedId:project.id});setStatus("Cover Builder project saved. Your original tracks are kept.");}}/></section><section className="studio-workspace" hidden={tab==="builder"||tab==="player"} aria-label={tab==='original'?'Original Song':tab==='create'?'Create Cover':tab==='review'?'Edit Tracks':'Chat Clips'}>
 <div hidden={tab!=='original'}><OriginalSongPanel memoryIdea={p.memoryIdea} busy={blocked} log={log} onGenerate={(title,brief,preview)=>void generateOriginal(title,brief,preview)} draft={originalDraft?{title:originalDraft.project.title,path:originalDraft.project.mix,brief:originalDraft.brief,lyrics:originalDraft.lyrics,fullLength:originalDraft.fullLength,saved:originalDraft.saved,seconds:originalDraft.project.seconds,requestedSeconds:originalDraft.requestedSeconds,lyricsAdjusted:originalDraft.lyricsAdjusted,durationLimited:originalDraft.durationLimited}:undefined} player={tab==='original'?playbackAudio:null} onDiscardPreview={()=>{clearPlayer();setOriginalDraft(undefined);setStatus('Original song preview discarded.');}} previewPlaying={playing} onSavePreview={saveOriginalPreview} onPreview={path=>void play(path)} onCover={path=>{setSource(path);setTitle((originalDraft?.project.title??'Original song')+' · Mana voice');setSeparate(true);setWholeSong(true);setLog('');setStatus('Original song selected. Choose a singing voice, then make your cover.');setTab('create');}} onStop={()=>void stop()}/></div>{tab==='create'?<div className="studio-cover-form"><span className="studio-badge">CREATE COVER</span><h2>Give a song Mana’s voice</h2><p className="hint-soft">Bring the song. Mana brings her voice.</p><label className="field">Song title<input placeholder="Give your cover a name" value={title} maxLength={120} disabled={blocked} onChange={e=>setTitle(e.target.value)}/></label><label className="field">Guide audio<input placeholder="Choose a song or sung guide" value={source} disabled={blocked} onChange={e=>{setSource(e.target.value);setCoverAttribution(undefined);setTranslationAttribution(undefined);setHandoffSource('');}}/></label><button className="btn" disabled={blocked} onClick={()=>void open({multiple:false,filters:[{name:'Audio',extensions:['wav','mp3','flac','ogg','m4a']}]}).then(path=>{if(typeof path==='string'){setSource(path);setCoverAttribution(undefined);setTranslationAttribution(undefined);setHandoffSource('');if(!title)setTitle(path.replace(/\\/g,'/').split('/').pop()?.replace(/\.[^.]+$/,'')??'');}})}>Choose audio</button>{coverAttribution&&source===handoffSource&&<div className="studio-cover-handoff" role="status"><strong>From Songbook: {coverAttribution.sourceTitle}</strong><p>Rights basis: {coverAttribution.rightsBasis.replace('-', ' ')} (owner-declared; not independently verified). The local recording was chosen by you and imported separately from the source page.</p><button className="btn" type="button" onClick={()=>void invoke('open_web_source',{url:coverAttribution.sourceUrl}).catch(error=>setStatus(String(error)))}>Review source page</button></div>}{translationAttribution&&source===handoffSource&&<div className="studio-cover-handoff" role="status">
 <strong>From Songbook: {translationAttribution.sourceTitle} · English adaptation</strong>
 <p>Adaptation, melody and rendered guide recording/voicebank rights: {translationAttribution.lyricRightsBasis}, {translationAttribution.melodyRightsBasis}, {translationAttribution.guideRightsBasis} (owner-declared). Your local OpenUtau English WAV is the source—not a Japanese vocal recording.</p>
 <p>{translationAttribution.backingAudio?'An approved instrumental will be mixed after the new vocal is converted.':'Dry English vocal guide: vocal-only preview without backing.'}</p>
 <p>Uses your selected singing voice. Preview the results before saving.</p>
 </div>}<label className="field">Backing style<select value={genre} disabled={blocked||!!(translationAttribution&&source===handoffSource)} onChange={e=>{const next=e.target.value as typeof genre;setGenre(next);if(next!=='original'){setSeparate(true);setWholeSong(false);setEnd(start+20);}}}><option value="original">Original instruments</option>{BAND_STYLE_OPTIONS.map(([value,label])=><option key={value} value={value}>{label}</option>)}{SOURCE_NOTE_STYLE_OPTIONS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>{isBandStyle(genre)&&<>{bandSourceField}{followBassField}{genreLeadOptions(genre)&&<label className="field">Lead instrument<select value={leadFor(genre)} disabled={blocked} onChange={e=>setLead(genre,e.target.value)}>{genreLeadOptions(genre)?.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}<p className="hint-soft">Builds a band from the selected instrument’s melody and the source beat. Best for clear guitar-, piano-, or keyboard-led 4/4 songs. Choose a section or whole song from 8 seconds to 6 minutes. Preview before saving. Singing voice is selected separately.</p></>}{genre==='guitar-electric'&&<p className="hint-soft">Follows the detected guitar notes with electric-guitar samples and an amp. Keeps the other instruments and converts the singer separately. Up to 60 seconds; bends and slides may differ. This changes the guitar, not the whole genre.</p>}{genre==='piano-trio'&&<><label className="studio-check"><input type="checkbox" checked={percussion} disabled={blocked} onChange={e=>setPercussion(e.target.checked)}/> Add soft percussion taps</label><p className="hint-soft">Follows extracted piano notes with warm keys and sparse bass. Best for piano-led songs. Choose up to 60 seconds and preview before saving.</p></>}<label className="studio-check"><input type="checkbox" checked={wholeSong} disabled={blocked||!!(translationAttribution&&source===handoffSource)||(genre!=='original'&&!isBandStyle(genre))} onChange={e=>setWholeSong(e.target.checked)}/> Whole song</label>{!wholeSong&&<div className="studio-excerpt"><label className="field">Start (seconds or m:ss)<MusicTimeInput min={0} max={3600} value={start} disabled={blocked} onChange={value=>setStart(value)}/></label><label className="field">End (seconds or m:ss)<MusicTimeInput min={0} value={end} disabled={blocked} onChange={value=>setEnd(value)}/></label></div>}<details className="studio-song-details"><summary>Voice & extraction settings</summary><label className="studio-check"><input type="checkbox" checked={separate} disabled={blocked||!!(translationAttribution&&source===handoffSource)||genre!=='original'} onChange={e=>setSeparate(e.target.checked)}/> Separate voice & instruments</label>{separate&&<label className="field">Vocal extraction<select value={extractor} disabled={blocked} onChange={e=>setExtractor(e.target.value as 'mega-lead'|'demucs')}><option value="mega-lead">Lead only · recommended</option><option value="demucs">Voice & harmonies · Demucs</option></select></label>}<VoiceProfileSelect label="Singing voice" value={singingProfile} disabled={blocked} onChange={id=>{setSingingProfile(id);saveCustomVoice({...loadCustomVoice(),singingVoiceProfile:id});}}/><p className="hint-soft">This singing voice applies to new covers and Songbook conversions. Chat has its own setting.</p><label className="field">{genre==='piano-trio'?'Piano backing':genre==='original'?'Original backing':'Arranged backing'} · {Math.round(backingGain*100)}%<input type="range" min={0} max={1} step={.05} value={backingGain} disabled={blocked} onChange={e=>setBackingGain(Number(e.target.value))}/></label><p className="hint-soft">{separate?'Set backing to 0 for vocal only.':'Dry sung guide: no backing will be generated.'}</p><p className="hint-soft">Voice: {voiceProfile(singingProfile).name}</p></details>{!(translationAttribution&&source===handoffSource)&&<>
 <button className="btn" disabled={blocked||!source||!wholeSong||!separate||extractor!=='mega-lead'||genre!=='original'||singingProfile!=='mousey-trained-v2'} onClick={()=>void convert(true)}>Sing full Japanese cover</button>
 <p className="hint-soft">Choose Mousey v2, Original backing, Whole song and lead-only separation. CHiAKi sings recognized phrases. Unclear sections use Mousey voice conversion. Review the mix before saving.</p>
 </>}<button className="btn primary studio-create" disabled={blocked||!source} onClick={()=>void convert()}>{busy?'Making your cover…':translationAttribution&&source===handoffSource?'Generate Mana English vocal preview':wholeSong?'Generate full cover preview':'Generate excerpt preview'}</button>{busy&&<><progress aria-label="Cover processing"/><button className="btn" onClick={()=>void stop()}>Stop conversion</button><p className="hint-soft">You can return to chat without losing this project. Conversion continues; chat generation waits until it finishes.</p></>}{coverDraft&&<section className="cover-preview" aria-label="Cover preview"><h3>{coverDraft.project.title} · Preview</h3><QualityNotes notes={coverDraft.project.qualityNotes}/><DeliveryNotes parts={coverDraft.project.passages}/>{coverDraft.project.singingReview&&<p>{coverDraft.project.singingReview}</p>}<p>Listen to this version before saving. Changing the form does not change this generated audio.</p>{coverDraft.project.bandMixParts?<BandPreviewMix key={coverDraft.project.id} project={coverDraft.project} initialMix={coverDraft.mix} onMixChange={mix=>setCoverDraft(current=>current&&!current.saved?{...current,mix}:current)} disabled={blocked} saved={coverDraft.saved} playing={playing} onPlay={path=>void play(path)} onStop={clearPlayer} onSave={saveCoverPreview}/>:<div className="builder-actions"><button className="btn" disabled={blocked} onClick={()=>void play(coverDraft.project.mix||coverDraft.project.vocal)}>{playing?'Pause preview':'Play preview'}</button><button className="btn" disabled={busy} onClick={()=>{clearPlayer();setStatus('Preview stopped.');}}>Stop preview</button><button className="btn primary" disabled={busy||coverDraft.saved} onClick={()=>saveCoverPreview()}>{coverDraft.saved?'Saved to library':'Save this preview to library'}</button></div>}{coverDraft.saved&&<button className="btn" disabled={blocked} onClick={()=>openCoverInEditTracks(coverDraft.project)}>Open in Edit Tracks</button>}{!coverDraft.saved&&<button className="btn" disabled={blocked} onClick={()=>{clearPlayer();setCoverDraft(null);setStatus('Cover preview discarded.');}}>Discard preview</button>}{playbackAudio}</section>}<p role="status" className="cover-inline-status">{status}</p>{studio.projects.length>=STUDIO_PROJECT_LIMIT&&<button className="btn" onClick={()=>setTab('player')}>Open Song Player to make room</button>}<details><summary>Processing details</summary><pre className="studio-log">{log}</pre></details></div>:tab==='review'?p.active&&<>{selected?.status==='ready'&&<h2>{selected.title}</h2>}{selected?.status==='ready'&&!!selected.vocal&&<details className="studio-song-details" open={accompanimentOpen} onToggle={e=>setAccompanimentOpen(e.currentTarget.open)}><summary>New accompaniment</summary><label className="field">Backing style<select value={arrStyle} disabled={blocked} onChange={e=>setArrStyle(e.target.value)}>{BAND_STYLE_OPTIONS.map(([value,label])=><option key={value} value={value}>{label}</option>)}<option value="piano">Piano</option><option value="gentle-piano">Gentle piano</option>{SOURCE_NOTE_STYLE_OPTIONS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>{genreLeadOptions(arrStyle)&&<label className="field">Lead instrument<select value={leadFor(arrStyle)} disabled={blocked} onChange={e=>setLead(arrStyle,e.target.value)}>{genreLeadOptions(arrStyle)?.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}{arrStyle==='piano-trio'&&<label className="studio-check"><input type="checkbox" checked={arrPercussion} disabled={blocked} onChange={e=>setArrPercussion(e.target.checked)}/> Add soft percussion taps</label>}{isBandStyle(arrStyle)&&<>{bandSourceField}{followBassField}</>}{isBandStyle(arrStyle)&&<label className="studio-check"><input type="checkbox" checked={arrWholeSong} disabled={blocked} onChange={e=>setArrWhole(e.target.checked)}/> Whole song</label>}{!arrWholeSong&&<div className="studio-excerpt"><label className="field">Start (seconds or m:ss)<MusicTimeInput min={0} step={.1} value={arrStart} disabled={blocked} onChange={value=>setArrStart(value)}/></label><label className="field">End (seconds or m:ss)<MusicTimeInput min={0} step={.1} value={arrEnd} disabled={blocked} onChange={value=>setArrEnd(value)}/></label></div>}<p className="hint-soft">Piano trio follows extracted piano notes with warm keys and sparse bass. Best for piano-led songs; preview other songs carefully. Keeps Mana’s existing vocal. Band styles support excerpts and whole songs from 8 seconds to 6 minutes, and work best on clear guitar-, piano-, or keyboard-led 4/4 songs. Guitar-only keeps the other backing. Preview before saving.</p>{!['rock','jazz','pop','country'].includes(arrStyle)&&<button className="btn" disabled={blocked||!selected.instrumental} onClick={()=>void arrange()}>Make arrangement</button>} <button className="btn" disabled={blocked||!selected.instrumental} onClick={()=>void arrange(true)}>Preview arrangement</button>{arrDraft&&arrDraft.key===JSON.stringify([selected.id,arrStyle,arrFrom,arrSeconds,...(arrStyle==='piano-trio'?[arrPercussion]:[]),...(leadFor(arrStyle)?[leadFor(arrStyle),bandSource,followBass]:[])])&&(arrDraft.project.bandMixParts?<BandPreviewMix key={arrDraft.project.id} project={arrDraft.project} disabled={blocked} playing={playing} onPlay={path=>void play(path)} onStop={clearPlayer} onSave={saveArrangementPreview}/>:<p><button className="btn primary" disabled={blocked||studio.projects.length>=STUDIO_PROJECT_LIMIT} onClick={()=>saveArrangementPreview(arrDraft.project)}>Save this preview</button></p>)}{arrError&&<p className="msg-error" role="alert">{arrError}</p>}{!selected.instrumental&&<p className="hint-soft">This cover needs a separated instrument stem.</p>}</details>}{playbackAudio}<StemReview key={selected?.id} project={selected} busy={blocked} error={arrError} onPreview={path=>void play(path)} onMix={(levels,keep)=>void mixParts(levels,keep)} fineCandidate={['review-stems','fine-stems','sax-extract','piano-extract','keyboard-extract','electric-piano-extract','trumpet-extract'].includes(arrDraft?.style??'')?arrDraft?.project:undefined} onKeepFine={()=>{if(!arrDraft||!['review-stems','fine-stems','sax-extract','piano-extract','keyboard-extract','electric-piano-extract','trumpet-extract'].includes(arrDraft.style??''))return;if(state.current.projects.length>=STUDIO_PROJECT_LIMIT){setStatus('Library is full. Remove an entry before saving this audition.');return;}clearPlayer();save({projects:[arrDraft.project,...state.current.projects],selectedId:arrDraft.project.id});setArrDraft(null);setMode('mix');setStatus('Audition saved. Estimated instrument labels still need listening review.');}} onFine={(start,seconds,kind)=>void arrange(true,kind??'fine-stems',start,seconds,undefined,false)} onPrepare={(start,seconds)=>void arrange(true,'review-stems',start,seconds,undefined,false)}/></>:tab==='pool'&&p.active&&<SongPoolPanel initiative={p.initiative} onInitiative={p.onInitiative} onBusy={value=>{if(value)clearPlayer();setPoolActive(value);}} candidate={selected?.mix||selected?.vocal||''} busy={busy}/>}
 </section></div></div>{tab!=='player'&&tab!=='original'&&tab!=='create'&&tab!=='review'&&<div hidden>{playbackAudio}</div>}<footer className="studio-status" role="status">{status||'Choose a song and settle in.'}</footer></section>;
}
