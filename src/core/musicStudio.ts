import {checkedBandSource,checkedGenreLead,isBandStyle,type BandSource} from './musicGenres';
import {TRAINED_MANA_MODEL} from './voiceProfiles';
import {validateLyrics,type LyricLine} from './lyrics';
import {validateOriginalBrief,type OriginalBrief} from './originalSong';
import {validateBuilderTracks,type BuilderTrack} from './coverBuilder';
import type {CoverAttribution} from './coverHandoff';
import type {TranslationAttribution,GuideRecordingRightsBasis} from './translationHandoff';
export const STUDIO_PROJECT_LIMIT=1000;
export const TRAINED_SINGING_VOICE=TRAINED_MANA_MODEL;
export const SINGING_REFERENCE='C:/AI/ManaAI-CV-2/data/custom-voice/references/mana-v2/singing-stable-v1.wav';
export const BAND_MIX_NAMES=['vocal','lead','accompaniment','bass','drums'] as const;
export type BandMixPart={name:typeof BAND_MIX_NAMES[number];path:string;gain:number;available?:boolean};
export interface SingingTake{
 bucket:string;preset:'original'|'gentle'|'clear'|'steady';score:number;favorite?:boolean;
}
function validTake(raw:unknown):SingingTake|undefined{
 const t=raw as SingingTake;
 if(!t||typeof t.bucket!=='string'||!/^(?:-12|0|12)\/(?:[1-9]|1\d|20)$/.test(t.bucket)||
    !['original','gentle','clear','steady'].includes(t.preset)||!Number.isFinite(t.score)||t.score<.45||t.score>1)return;
 return {bucket:t.bucket,preset:t.preset,score:t.score,favorite:t.favorite===true};
}
interface PracticeReview{bucket:string;offNote:number;missing:number;similarity:number;windows:number}
function checkedPractice(raw:unknown):PracticeReview|undefined{
 const p=raw as PracticeReview;
 if(!p||typeof p.bucket!=='string'||!/^(?:-12|0|12)\/(?:[1-9]|1\d|20)$/.test(p.bucket)||
    !Number.isInteger(p.windows)||p.windows<3||p.windows>3600||
    ![p.offNote,p.missing,p.similarity].every(n=>Number.isFinite(n)&&n>=0&&n<=1))return;
 return {bucket:p.bucket,offNote:p.offNote,missing:p.missing,similarity:p.similarity,windows:p.windows};
}
export function singingChoices(projects:StudioProject[],currentSource=''){
 const best=new Map<string,SingingTake>();
 const history=new Map<string,PracticeReview[]>();
 const seen=new Set<string>();
 const normalize=(path:string)=>path.replace(/\\/g,'/').toLowerCase();
 for(const p of [...projects].sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''))){
  if(p.status!=='ready'||p.kind!=='cover'||!p.vocal||!p.settings.wholeSong)continue;
  const review=checkedPractice(p.practiceReview);
  if(review&&p.source&&normalize(p.settings.reference||'').endsWith('/mousey-v2-trial-v1_50e_8300s.pth')){
   const source=normalize(p.source);
   const rows=history.get(review.bucket)??[];
   if(!seen.has(source)&&rows.length<6&&(!currentSource||![source,normalize(p.vocal),normalize(p.mix||'')].includes(normalize(currentSource)))){
    seen.add(source);
    rows.push(review);
    history.set(review.bucket,rows);
   }
  }
  const t=validTake(p.singingTake);
  if(!t)continue;
  const previous=best.get(t.bucket);
  if(!previous||(!previous.favorite&&(t.favorite||t.score>previous.score)))best.set(t.bucket,t);
 }
 return [...best.values(),...[...history].map(([bucket,practice])=>({bucket,practice}))];
}
type DeliveryPart=import('./lyricDelivery').Passage;
function deliveryParts(raw:unknown){
 if(!Array.isArray(raw))return [];
 return raw.slice(0,120).filter((p):p is DeliveryPart=>p&&Number.isFinite(p.start)&&p.start>=0&&
  Number.isFinite(p.end)&&p.end>p.start&&p.end<=3601&&
  ['tender','wistful','hopeful','joyful','defiant','tense','calm'].includes(p.mood)&&
  ['swell','release','hold','accent'].includes(p.gesture)).map(({start,end,mood,gesture,breathAt,depth,breath,vibrato,vote,tone,ornament:o,ornamentVote,arc})=>({start,end,mood,gesture,
   ...(arc&&['intro','verse','build','chorus','bridge','outro','other'].includes(arc.section)&&Number.isFinite(arc.intensity)&&arc.intensity>=1&&arc.intensity<=5?
      {arc:{section:arc.section,intensity:arc.intensity}}:{}),
   ...(o&&['run','turn','fall','scoop','catch','slide'].includes(o.kind)&&Number.isFinite(o.start)&&Number.isFinite(o.end)&&
       o.start>=start-.01&&o.end<=end+.01&&o.end>o.start&&o.end-o.start<=1?
     {ornament:{kind:o.kind,start:o.start,end:o.end,strong:o.strong===true,
       ...(o.direction==='up'||o.direction==='down'?{direction:o.direction}:{}),
       ...(o.basis==='listener'||o.basis==='takes'?{basis:o.basis}:{})},
       ...(ornamentVote==='more'||ornamentVote==='less'?{ornamentVote}:{})}:{}),
   ...(Array.isArray(tone)&&tone.length===3&&tone.every(v=>Number.isFinite(v)&&Math.abs(v)<=100)?{tone}:{}),
   ...(vote==='more'||vote==='less'?{vote}:{}),
   ...(['before','middle','after','skip'].includes(breath??'')?{breath}:{}),
   ...(['none','light','warm','full'].includes(vibrato??'')?{vibrato}:{}),
   ...(typeof breathAt==='number'&&Number.isFinite(breathAt)&&breathAt>=0&&breathAt<=3601?{breathAt}:{}),
   ...(typeof depth==='number'&&Number.isFinite(depth)&&depth>0&&depth<=30?{depth}:{}),
  }));
}
type ListeningMark={at:number;issue:'robotic'|'metallic'|'natural'};
function listeningMarks(value:unknown):ListeningMark[]{
 return Array.isArray(value)?value.filter(m=>m&&Number.isFinite(m.at)&&m.at>=0&&m.at<3600&&['robotic','metallic','natural'].includes(m.issue)).slice(-32).map(({at,issue})=>({at,issue})):[];
}
export function artisticFeedback(projects:StudioProject[]){
 const listening:Record<string,ListeningMark[]>={};
 const songs:Record<string,'more'|'less'>={};
 const covers:{style:string;preset?:string;vote:'more'|'less'}[]=[];
 for(const item of projects){
  if(item.status!=='ready')continue;
  if(item.kind==='original'&&item.listening?.length){
   const id=[item.vocal,item.mix].map(path=>path?.replaceAll('\\','/').match(/\/(original-\d+)\/Mana-score[.]wav$/i)?.[1]).find(Boolean);
   if(id)listening[id]=listeningMarks(item.listening);
  }
  if(item.kind==='original'&&item.artisticVote){
   const match=item.mix.replaceAll('\\','/').match(/\/(original-\d+)\/Mana-score[.]wav$/i);
   if(match)songs[match[1]]=item.artisticVote;
  }
  if(item.kind==='cover'&&covers.length<40){
   const votes=item.passages?.reduce((total,part)=>total+(part.vote==='more'?1:part.vote==='less'?-1:0),0)??0;
   if(!votes&&!item.singingTake?.favorite)continue;
   covers.push({style:item.settings.genre??'original',preset:item.singingTake?.preset,vote:votes<0?'less':'more'});
  }
 }
 return {songs,covers,...(Object.keys(listening).length?{listening}:{})};
}
export interface StudioProject{
 artisticVote?:'more'|'less';
 listening?:ListeningMark[];
 practiceReview?:PracticeReview;
 passages?:DeliveryPart[];
 singingTake?:SingingTake;
 bandMixParts?:BandMixPart[];
 lyrics?:LyricLine[];kind?:'cover'|'original'|'builder';original?:OriginalBrief;generatedLyrics?:string;builderTracks?:BuilderTrack[];
 qualityNotes?:string;
 singingReview?:string;
 coverAttribution?:CoverAttribution;
 translationAttribution?:TranslationAttribution;
 id:string;title:string;createdAt:string;status:'rendering'|'ready'|'error'|'stopped'|'interrupted';
 stems?:{name:string;path:string;gain:number;muted:boolean}[];
 source:string;vocal:string;mix:string;instrumental:string;seconds:number;artwork:string;error:string;
 settings:{percussion?:boolean;genre?:'original'|'rock'|'jazz'|'pop'|'country'|'piano-trio'|'guitar-electric';genreLead?:string;bandSource?:BandSource;followBass?:boolean;wholeSong:boolean;start:number;seconds:number;separate:boolean;backingGain:number;vocalGain?:number;reference:string;extractor?:'mega-lead'|'demucs'};
}
export interface StudioState{projects:StudioProject[];selectedId:string|null}
/** Persist provenance as an owner-declared review, not a verified license. */
export function validateCoverAttribution(raw:unknown):CoverAttribution|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const v=raw as Record<string,unknown>;
 if(typeof v.ideaId!=='string'||!/^cover-[a-zA-Z0-9_-]{1,80}$/.test(v.ideaId)||
   typeof v.sourceTitle!=='string'||!v.sourceTitle.trim()||v.sourceTitle.length>200||
   typeof v.sourceUrl!=='string'||v.sourceUrl.length>2048||
   !['owned','licensed','public-domain'].includes(String(v.rightsBasis))||
   typeof v.reviewedAt!=='string'||!Number.isFinite(Date.parse(v.reviewedAt)))return;
 try{
  const u=new URL(v.sourceUrl);
  if(u.protocol!=='https:'||!u.hostname||u.username||u.password||u.hash||
    /^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|::1)$/i.test(u.hostname)||
    /\.(?:local|internal)$/i.test(u.hostname))return;
  return {...(v.rightsBasis==='licensed'&&v.licenseUrl==='https://creativecommons.org/licenses/by/4.0/'&&
   /^cover-op[0-2]-[a-f0-9]{64}$/.test(v.ideaId)&&/^https:\/\/(?:archive\.org\/details\/[a-zA-Z0-9_-]{1,100}|commons\.wikimedia\.org\/\?curid=\d+)$/.test(v.sourceUrl)?
   {licenseUrl:'https://creativecommons.org/licenses/by/4.0/' as const}:{}),
   ...(v.rightsBasis==='licensed'&&v.sourceUrl==='https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg'&&
   v.licenseUrl==='https://creativecommons.org/licenses/by-sa/3.0/'?{licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/' as const}:{}),
   ...(v.rightsBasis==='licensed'&&v.licenseUrl==='https://creativecommons.org/licenses/by/3.0/'&&
   /^https:\/\/archive\.org\/details\/jamendo-\d+$/.test(v.sourceUrl)?{licenseUrl:'https://creativecommons.org/licenses/by/3.0/' as const}:{}),
   ideaId:v.ideaId,sourceTitle:v.sourceTitle.trim(),sourceUrl:u.toString(),
   rightsBasis:v.rightsBasis as CoverAttribution['rightsBasis'],reviewedAt:v.reviewedAt};
 }catch{return;}
}

export const generatedAudioPath=(value:unknown):string=>{
 if(typeof value!=='string')return '';const path=value.replace(/\\/g,'/');
 return path.toLowerCase().startsWith('c:/ai/manaai-cv-2/exports/singing/')&&path.toLowerCase().endsWith('.wav')&&!path.split('/').some(s=>s==='.'||s==='..')?path:'';
};
const adaptationRights=(value:unknown):value is 'owned'|'licensed'|'public-domain'=>
 value==='owned'||value==='licensed'||value==='public-domain';
const adaptationStamp=(value:unknown):value is string=>
 typeof value==='string'&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
const adaptationName=(value:unknown,max:number):value is string=>
 typeof value==='string'&&!!value.trim()&&value.length<=max;
export function validateTranslationAttribution(raw:unknown):TranslationAttribution|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const p=raw as Record<string,unknown>;
 if(!(typeof p.projectId==='string'&&/^translation-[a-zA-Z0-9_-]{1,80}$/.test(p.projectId))||!adaptationName(p.sourceTitle,120)||
   !adaptationRights(p.lyricRightsBasis)||!adaptationRights(p.melodyRightsBasis)||!adaptationRights(p.guideRightsBasis)||
   !adaptationName(p.melodySource,180)||!adaptationName(p.guideAudioName,100)||
   !adaptationName(p.englishRevision,4500)||!adaptationStamp(p.reviewedAt)||
   !Array.isArray(p.englishLyrics)||p.englishLyrics.length<1||p.englishLyrics.length>16||
   !p.englishLyrics.every(line=>typeof line==='string'&&line.length<=250))return;
 const backingAudio=p.backingAudio===undefined?undefined:generatedAudioPath(p.backingAudio);
 if(p.backingAudio!==undefined&&(!backingAudio||!adaptationRights(p.backingRightsBasis)))return;
 if(p.backingAudio===undefined&&p.backingRightsBasis!==undefined)return;
 return {
  projectId:p.projectId,sourceTitle:p.sourceTitle.trim(),
  englishLyrics:(p.englishLyrics as string[]).map(x=>x.trim()),
  lyricRightsBasis:p.lyricRightsBasis,melodyRightsBasis:p.melodyRightsBasis,
  guideRightsBasis:p.guideRightsBasis,
  melodySource:p.melodySource,englishRevision:p.englishRevision,
  reviewedAt:p.reviewedAt,guideAudioName:p.guideAudioName,
  ...(backingAudio?{backingAudio,backingRightsBasis:p.backingRightsBasis as GuideRecordingRightsBasis}:{})
 };
}
export function validateStudio(value:unknown):StudioState{
 const raw=value&&typeof value==='object'?value as Record<string,unknown>:{};const projects:StudioProject[]=[];
 for(const item of (Array.isArray(raw.projects)?raw.projects:[]).slice(0,STUDIO_PROJECT_LIMIT)){
  if(!item||typeof item!=='object')continue;const p=item as Record<string,unknown>;
  if(typeof p.id!=='string'||!/^studio-[a-z0-9-]{1,80}$/.test(p.id)||projects.some(q=>q.id===p.id)||typeof p.title!=='string'||!p.title.trim()||typeof p.createdAt!=='string'||!Number.isFinite(Date.parse(p.createdAt)))continue;
  const settings=p.settings&&typeof p.settings==='object'?p.settings as Record<string,unknown>:{};
  const number=(v:unknown,fallback:number,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:fallback;
  projects.push({listening:listeningMarks(p.listening),...(p.artisticVote==='more'||p.artisticVote==='less'?{artisticVote:p.artisticVote}:{}),practiceReview:checkedPractice(p.practiceReview),...(typeof p.qualityNotes==='string'?{qualityNotes:p.qualityNotes.slice(0,48000)}:{}),...(p.passages?{passages:deliveryParts(p.passages)}:{}),...(p.singingTake?{singingTake:validTake(p.singingTake)}:{}),...(typeof p.singingReview==='string'&&p.singingReview?{singingReview:p.singingReview.slice(0,1800)}:{}),coverAttribution:validateCoverAttribution(p.coverAttribution),translationAttribution:validateTranslationAttribution(p.translationAttribution),lyrics:p.lyrics===undefined?undefined:validateLyrics(p.lyrics),kind:p.kind==='original'?'original':p.kind==='builder'?'builder':'cover',builderTracks:validateBuilderTracks(p.builderTracks),original:validateOriginalBrief(p.original),generatedLyrics:typeof p.generatedLyrics==='string'?p.generatedLyrics.slice(0,6000):'',id:p.id,title:p.title.trim().slice(0,120),createdAt:p.createdAt,status:['rendering','ready','error','stopped','interrupted'].includes(String(p.status))?p.status as StudioProject['status']:'error',stems:Array.isArray(p.stems)?p.stems.slice(0,8).flatMap((item:unknown)=>{if(!item||typeof item!=='object')return [];const stem=item as Record<string,unknown>;const path=generatedAudioPath(stem.path);return path&&typeof stem.name==='string'&&['guitar','piano','bass','drums','other','sax','electric-guitar','replacement-piano','electric-guitar-distorted','sax-tenor','sax-weresax','finger-bass','picked-bass','guitar-bright-room','guitar-nam-warm','guitar-nam-rhythm','guitar-nam-lead','strings-estimate','winds-estimate','sax-extracted','piano-banquet','keyboard-extracted','electric-piano-extracted','trumpet-extracted','trumpet'].includes(stem.name)?[{name:stem.name,path,gain:number(stem.gain,1,0,1),muted:stem.muted===true}]:[];}):[],source:typeof p.source==='string'?p.source.slice(0,2000):'',vocal:generatedAudioPath(p.vocal),mix:generatedAudioPath(p.mix),instrumental:generatedAudioPath(p.instrumental),seconds:number(p.seconds,0,0,86400),artwork:typeof p.artwork==='string'&&p.artwork.length<=150000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.artwork)?p.artwork:'',error:typeof p.error==='string'?p.error.slice(0,1000):'',settings:{percussion:settings.percussion===true,genre:['rock','jazz','pop','country','piano-trio','guitar-electric'].includes(String(settings.genre))?settings.genre as 'rock'|'jazz'|'pop'|'country'|'piano-trio'|'guitar-electric':'original',genreLead:checkedGenreLead(String(settings.genre),settings.genreLead),bandSource:isBandStyle(String(settings.genre))?checkedBandSource(settings.bandSource):undefined,followBass:isBandStyle(String(settings.genre))&&settings.followBass===true,extractor:settings.extractor==='mega-lead'?'mega-lead':'demucs',wholeSong:settings.wholeSong===true,start:number(settings.start,0,0,3600),seconds:number(settings.seconds,10,1,isBandStyle(String(settings.genre))?360:60),separate:settings.separate!==false,backingGain:number(settings.backingGain,.3,0,1),vocalGain:number(settings.vocalGain,1,0,1),reference:typeof settings.reference==='string'?settings.reference.slice(0,2000):''}});
 }
 return {projects,selectedId:projects.some(p=>p.id===raw.selectedId)?raw.selectedId as string:projects[0]?.id??null};
}
export const durationLabel=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export function mergeDiscovered(state:StudioState,found:StudioProject[]):StudioState{
 const paths=new Set(state.projects.flatMap(p=>[p.vocal,p.mix]).filter(Boolean));
 const additions=found.filter(p=>!state.projects.some(q=>q.id===p.id)&&![p.vocal,p.mix].filter(Boolean).some(path=>paths.has(path)));
 return validateStudio({...state,projects:[...state.projects,...additions]});
}

export function singingVoiceLabel(reference:string):string{const file=reference.replace(/\\/g,'/').split('/').pop()?.toLowerCase();return file==='mousey-v2-trial-v1_50e_8300s.pth'?'Mousey v2 · 50 passes':file==='mana-current-trial-v1_50e_2800s.pth'?'Trained Mana voice v1 · 50 passes':file==='singing-stable-v1.wav'?'Stable Mana voice v1':file==='singing.wav'?'Earlier singing reference':file==='default-r2.wav'?'Mana chat reference':reference?'Custom voice reference':'Not recorded';}
