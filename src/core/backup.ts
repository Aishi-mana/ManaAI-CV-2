import {MANAVERSE_RETURN_KEY,validateManaverseReturn} from './manaverseReturn';
import {CHARACTER_BUILDER_KEY,validateCharacterBuilder} from './characterBuilder';
import {GAME_DEV_KEY,validateGameDev} from "./gameDev";
import {ROOM_KEY,validateRoom} from "./companionRoom";
import {validateStudio} from './musicStudio';
import {validateCodeGames} from './codeGames';
import {validateCustomVoice,upgradeCustomVoice} from './customVoice';
import {validateWhisper} from './whisper';
import {readStored,flushPersistence,restoreStored} from './persistence';
import {validateSettings,validateChat} from './settings';
import {validateIdentity,validateMemories} from './character';
import {validateStats} from './progress';
import {validateAvatarConfig} from './avatar';
import {validateDiary} from './diary';
import {validateJournalState} from './dailyJournal';
import {validateInitiative} from './initiative';
import {validateInternalState} from './internalState';
import {validateRelationship} from './relationship';
import {validateActivity} from './activity';
import {validateGoals} from './goals';
import {validateInterests} from './interests';
import {validateWork} from './work';
import {validatePlaytests} from './playtests';
import {isRecord,stringList} from './validation';
import {validateFollowups} from './followups';
import {validateSharedActivities} from './sharedActivities';
import {validateChatArchives} from './chatArchives';
import {validatePersonality} from './personality';
import {validateThoughts} from './thoughts';
import {validateEvents} from './events';
import {validateEpisodes} from './episodes';
import {validateNarratives} from './narratives';
import {validatePractice} from './skills';
import {validateSpeechPreferences} from './speechPreferences';
import {validateVisionSettings} from './vision';
import {MUSIC_DRAFTS_KEY,validateMusicDrafts} from './musicDrafts';
import {validateSavedImages} from './savedImages';
import {SKETCHBOOK_KEY,validateSketchbook} from './sketchbook';
import {SONGBOOK_KEY,validateSongbook} from './songbook';

const validators:Record<string,(value:unknown)=>unknown>={
 [CHARACTER_BUILDER_KEY]:validateCharacterBuilder,
 [MANAVERSE_RETURN_KEY]:validateManaverseReturn,
 [MUSIC_DRAFTS_KEY]:validateMusicDrafts,
 [GAME_DEV_KEY]:validateGameDev,
 [ROOM_KEY]:validateRoom,
 'mana.settings.v1':validateSettings,'mana.chat.v1':validateChat,'mana.identity.v1':validateIdentity,
 'mana.memories.v1':validateMemories,'mana.stats.v1':validateStats,'mana.avatar.v1':validateAvatarConfig,
 'mana.diary.v1':validateDiary,'mana.daily_journal.v1':validateJournalState,'mana.initiative.v1':validateInitiative,
 'mana.internal_state.v1':validateInternalState,'mana.relationship.v1':validateRelationship,'mana.activity.v1':validateActivity,
 'mana.goals.v1':validateGoals,'mana.interests.v1':validateInterests,'mana.work.v1':validateWork,
 'mana.playtests.v1':validatePlaytests,'mana.memory_reviews.v1':stringList,
 'mana.followups.v1':validateFollowups,
 'mana.shared_activities.v1':validateSharedActivities,
 'mana.chat_archives.v1':validateChatArchives,
 'mana.personality.v1':validatePersonality,
 'mana.thoughts.v1':validateThoughts,
 'mana.events.v1':validateEvents,
 'mana.episodes.v1':validateEpisodes,
 'mana.narratives.v1':validateNarratives,
 'mana.skills.v1':validatePractice,
 'mana.speech.v1':validateSpeechPreferences,
 'mana.vision.v1':validateVisionSettings,
 'mana.images.v1':validateSavedImages,
 [SKETCHBOOK_KEY]:validateSketchbook,
 [SONGBOOK_KEY]:validateSongbook,
 'mana.code_games.v1':validateCodeGames,
 'mana.whisper.v1':validateWhisper,
 'mana.custom_voice.v1':validateCustomVoice,
};
export const BACKUP_MAX_BYTES=256_000_000;
export interface Backup {format:'mana-backup';version:1;createdAt:string;data:Record<string,unknown>}
const sorted=(v:unknown):unknown=>Array.isArray(v)?v.map(sorted):isRecord(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
export function validateBackup(raw:string):Backup {
 if(raw.length>BACKUP_MAX_BYTES||(raw.length>BACKUP_MAX_BYTES/3&&new TextEncoder().encode(raw).length>BACKUP_MAX_BYTES))throw new Error('Backup exceeds 256 MB.');
 const value:unknown=JSON.parse(raw);
 if(!isRecord(value)||value.format!=='mana-backup'||value.version!==1||typeof value.createdAt!=='string'||!Number.isFinite(Date.parse(value.createdAt))||!isRecord(value.data))throw new Error('Unsupported or malformed Mana backup.');
 const data={...value.data};
 // Validate time-limited room records at export time, not at restore time.
 // Ordinary room loading still expires intentions against the current clock.
 const roomAtSnapshot=(room:unknown)=>validateRoom(room,undefined,value.createdAt as string,Date.parse(value.createdAt as string));
 if(!Object.prototype.hasOwnProperty.call(data,CHARACTER_BUILDER_KEY))data[CHARACTER_BUILDER_KEY]=validateCharacterBuilder(null);
 if(!Object.prototype.hasOwnProperty.call(data,GAME_DEV_KEY))data[GAME_DEV_KEY]=validateGameDev(null);
 if(!Object.prototype.hasOwnProperty.call(data,ROOM_KEY))data[ROOM_KEY]=roomAtSnapshot(null);
 if(!Object.prototype.hasOwnProperty.call(data,MANAVERSE_RETURN_KEY))data[MANAVERSE_RETURN_KEY]=validateManaverseReturn(null);
 const room=data[ROOM_KEY];
 if(isRecord(room)&&room.layout===undefined&&isRecord(room.position)){
   const {u,v}=room.position;
   if(typeof u==='number'&&u>=0&&u<=1&&typeof v==='number'&&v>=0&&v<=1){
     const legacyRoom={position:{u,v},...(typeof room.wateredAt==='string'&&Number.isFinite(Date.parse(room.wateredAt))?{wateredAt:room.wateredAt}:{})};
     if(JSON.stringify(sorted(room))===JSON.stringify(sorted(legacyRoom)))data[ROOM_KEY]=roomAtSnapshot(legacyRoom);
   }
 }
 if(!Object.prototype.hasOwnProperty.call(data,MUSIC_DRAFTS_KEY))data[MUSIC_DRAFTS_KEY]=validateMusicDrafts(null);
 if(isRecord(data['mana.initiative.v1'])&&!Object.prototype.hasOwnProperty.call(data['mana.initiative.v1'],'music'))data['mana.initiative.v1']={...data['mana.initiative.v1'],music:validateInitiative(null).music};
 if(isRecord(data['mana.initiative.v1'])&&!Object.prototype.hasOwnProperty.call(data['mana.initiative.v1'],'studio'))data['mana.initiative.v1']={...data['mana.initiative.v1'],studio:validateInitiative(null).studio};
 const storedInitiative=data['mana.initiative.v1'];
 if(isRecord(storedInitiative)&&isRecord(storedInitiative.studio)&&Array.isArray(storedInitiative.studio.projects)){
   // Older v1 exports did not store these optional arrangement settings.
   const projects=storedInitiative.studio.projects.map(project=>{
     if(!isRecord(project)||!isRecord(project.settings))return project;
     const normalized=validateStudio({projects:[project]}).projects[0];
     if(!normalized)return project;
     const settings={...project.settings};
     for(const key of ['percussion','genreLead','bandSource','followBass'] as const){
       if(!(key in settings)&&normalized.settings[key]!==undefined)settings[key]=normalized.settings[key];
     }
     return {...project,settings};
   });
   data['mana.initiative.v1']={...storedInitiative,studio:{...storedInitiative.studio,projects}};
 }
 const initiative=data['mana.initiative.v1'];
 if(isRecord(initiative)&&isRecord(initiative.music)&&!Object.prototype.hasOwnProperty.call(initiative.music,'songs'))data['mana.initiative.v1']={...initiative,music:{...initiative.music,songs:validateInitiative(null).music!.songs}};
 if(isRecord(data['mana.custom_voice.v1']))data['mana.custom_voice.v1']=upgradeCustomVoice(data['mana.custom_voice.v1']);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.custom_voice.v1'))data['mana.custom_voice.v1']=validateCustomVoice(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.whisper.v1'))data['mana.whisper.v1']=validateWhisper(null);
 // Existing version-1 backups predate follow-ups. They restore an empty follow-up list.
 if(!Object.prototype.hasOwnProperty.call(data,'mana.followups.v1'))data['mana.followups.v1']=validateFollowups(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.shared_activities.v1'))data['mana.shared_activities.v1']=validateSharedActivities(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.chat_archives.v1'))data['mana.chat_archives.v1']=[];
 if(!Object.prototype.hasOwnProperty.call(data,'mana.personality.v1'))data['mana.personality.v1']=validatePersonality(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.thoughts.v1'))data['mana.thoughts.v1']=validateThoughts(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.events.v1'))data['mana.events.v1']=[];
 if(!Object.prototype.hasOwnProperty.call(data,'mana.episodes.v1'))data['mana.episodes.v1']=[];
 if(!Object.prototype.hasOwnProperty.call(data,'mana.narratives.v1'))data['mana.narratives.v1']=[];
 if(!Object.prototype.hasOwnProperty.call(data,'mana.skills.v1'))data['mana.skills.v1']=[];
 if(!Object.prototype.hasOwnProperty.call(data,'mana.speech.v1'))data['mana.speech.v1']=validateSpeechPreferences(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.vision.v1'))data['mana.vision.v1']=validateVisionSettings(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.images.v1'))data['mana.images.v1']=[];
 // Backups created before Sketchbook must remain restorable with drawing disabled.
 if(!Object.prototype.hasOwnProperty.call(data,SKETCHBOOK_KEY))data[SKETCHBOOK_KEY]=validateSketchbook(null);
 // Older backups predate Songbook; restore safely with weekly generation OFF.
 if(!Object.prototype.hasOwnProperty.call(data,SONGBOOK_KEY))data[SONGBOOK_KEY]=validateSongbook(null);
 if(!Object.prototype.hasOwnProperty.call(data,'mana.code_games.v1'))data['mana.code_games.v1']=validateCodeGames(null);
 // Speech preferences before speed/volume retain their old voice and automatic choice.
 if(isRecord(data['mana.speech.v1'])){
   const speech={...data['mana.speech.v1']};
   if(!Object.prototype.hasOwnProperty.call(speech,'rate'))speech.rate=0;
   if(!Object.prototype.hasOwnProperty.call(speech,'volume'))speech.volume=100;
   data['mana.speech.v1']=speech;
 }
 if(Object.keys(data).length!==Object.keys(validators).length||Object.keys(data).some(k=>!Object.prototype.hasOwnProperty.call(validators,k)))throw new Error('Backup has missing or unknown data sections.');
 for(const [key,validate] of Object.entries(validators)){
   if(JSON.stringify(sorted(data[key]))!==JSON.stringify(sorted(key===ROOM_KEY?roomAtSnapshot(data[key]):validate(data[key]))))throw new Error(`Invalid data in ${key}. Restore cancelled rather than silently repairing records.`);
 }
 return {...value,data} as unknown as Backup;
}
export function snapshotBackup():Backup{
 const createdAt=new Date().toISOString();
 const data:Record<string,unknown>={};
 for(const [key,validate] of Object.entries(validators)){const raw=readStored(key),value=raw===null?null:JSON.parse(raw);data[key]=key===ROOM_KEY?validateRoom(value,undefined,createdAt,Date.parse(createdAt)):validate(value);}
 return {format:'mana-backup',version:1,createdAt,data};
}
export async function createBackup():Promise<Backup>{
 await flushPersistence();
 const backup=snapshotBackup();
 // Every exported file must itself pass the same restore validation.
 validateBackup(JSON.stringify(backup));
 return backup;
}
export function backupCounts(backup:Backup):string {
 const count=(key:string)=>Array.isArray(backup.data[key])?(backup.data[key] as unknown[]).length:0;
 return `${count('mana.chat.v1')} chat messages · ${count('mana.memories.v1')} memories · ${count('mana.diary.v1')} diary entries (including deleted) · ${count('mana.goals.v1')} goals · ${count('mana.work.v1')} artifacts · ${count('mana.playtests.v1')} playtests · ${(backup.data['mana.code_games.v1'] as {games:unknown[]}).games.length} game versions · ${(backup.data['mana.code_games.v1'] as {reports:unknown[]}).reports.length} game reports`;
}
export async function restoreBackup(backup:Backup,prepareFiles?:()=>Promise<void>){
 const valid=validateBackup(JSON.stringify(backup));
 const safety=await createBackup();
 if(prepareFiles)await prepareFiles();
 await restoreStored(Object.fromEntries(Object.entries(valid.data).map(([k,v])=>[k,JSON.stringify(v)])),JSON.stringify(safety));
}
