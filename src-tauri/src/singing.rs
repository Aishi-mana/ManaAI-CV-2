use std::{

    fs,

    io::{Read, Seek, SeekFrom, Write},

    path::{Path, PathBuf},

    process::{Child, Command, Stdio},

    sync::Mutex,

};

use tauri::Manager;

#[derive(Default)]

pub struct Singing(pub Mutex<Option<Job>>);

pub struct Job {

    child: Child,

    dir: PathBuf,

    process_tree: bool,

}

impl Drop for Job {

    fn drop(&mut self) {

        #[cfg(windows)]

        if self.process_tree && self.child.try_wait().ok().flatten().is_none() {

            use std::os::windows::process::CommandExt;

            let _=Command::new("taskkill.exe").args(["/PID",&self.child.id().to_string(),"/T","/F"]).creation_flags(0x08000000).stdout(Stdio::null()).stderr(Stdio::null()).status();

        }

        let _ = self.child.kill();

        let _ = self.child.wait();

    }

}

pub fn stop(state: &Singing) -> Result<(), String> {

    state.0.lock().map_err(|e| e.to_string())?.take();

    Ok(())

}

#[tauri::command]

pub fn singing_stop(state: tauri::State<Singing>) -> Result<(), String> {

    stop(&state)

}

/// Only direct, ordinary audio files in the exact user-selected folder may be
/// used for scheduled local covers. Never recurse or follow symbolic links.
fn local_cover_files(folder:&Path)->Result<Vec<(PathBuf,String)>,String>{
 if !folder.is_dir(){return Err("Choose an existing local music folder.".into());}
 let root=folder.canonicalize().map_err(|_|"Could not read the selected music folder.")?;
 let mut matches=Vec::new();
 for candidate in fs::read_dir(&root).map_err(|_|"Unable to list the selected music folder.")?.take(5000){
  let Ok(entry)=candidate else{continue};
  if !entry.file_type().map(|t|t.is_file()&&!t.is_symlink()).unwrap_or(false){continue;}
  let source=entry.path();
  let ext=source.extension().and_then(|s|s.to_str()).unwrap_or("").to_ascii_lowercase();
  if !["wav","mp3","flac","ogg","m4a"].contains(&ext.as_str()){continue;}
  let Ok(actual)=source.canonicalize() else{continue};
  if actual.parent()!=Some(root.as_path())||!actual.is_file(){continue;}
  let Ok(info)=actual.metadata() else{continue};
  if info.len()<1024||info.len()>2_000_000_000{continue;}
  let name=entry.file_name().to_string_lossy().to_string();
  if name.starts_with('.')||name.len()>180{continue;}
  matches.push((actual,name));
 }
 matches.sort_by(|a,b|a.1.to_lowercase().cmp(&b.1.to_lowercase()));
 matches.truncate(200);
 Ok(matches)
}

#[tauri::command]
pub fn singing_local_cover_files(folder:String)->Result<Vec<serde_json::Value>,String>{
 Ok(local_cover_files(Path::new(&folder))?.into_iter().map(|(path,name)|
  serde_json::json!({"path":path.to_string_lossy().to_string(),"name":name})
 ).collect())
}
#[cfg(windows)]
fn check_cover_import_space(source_bytes:u64)->Result<(),String>{
    #[link(name="kernel32")]
    extern "system" {
        fn GetDiskFreeSpaceExW(path:*const u16,available:*mut u64,total:*mut u64,free:*mut u64)->i32;
    }
    let root=[67u16,58,92,0]; // C:\ holds both the WAV workspace and Windows reserve.
    let mut available=0u64;
    // SAFETY: root is NUL terminated, available is writable, other outputs optional.
    let ok=unsafe{GetDiskFreeSpaceExW(root.as_ptr(),&mut available,std::ptr::null_mut(),std::ptr::null_mut())};
    if ok==0{return Err("Could not check available space on C.".into());}
    // Budget for on-demand sync plus the largest one-hour stereo PCM import.
    if available < (20u64<<30)+source_bytes+3601*44100*4+(16<<20){
        return Err("Import paused to preserve 20 GiB on C.".into());
    }
    Ok(())
}

#[tauri::command]
pub fn singing_import_folder_track(folder:String,source:String)->Result<serde_json::Value,String>{
 let files=local_cover_files(Path::new(&folder))?;
 let source=Path::new(&source).canonicalize().map_err(|_|"Local cover audio is unavailable.")?;
 if !files.iter().any(|(file,_)|file==&source){
  return Err("The selected song is not a permitted direct file in the approved music folder.".into());
 }
 #[cfg(windows)] check_cover_import_space(source.metadata().map_err(|_|"Could not check recording size.")?.len())?;
 singing_import_track(source.to_string_lossy().to_string())
}

#[tauri::command]

pub fn singing_import_track(source:String)->Result<serde_json::Value,String>{
    import_track(source,false)
}

pub(crate) fn import_track(source:String,opening:bool)->Result<serde_json::Value,String>{

    let input=Path::new(&source);

    if !input.is_file() || !["wav","mp3","flac","ogg","m4a"].contains(&input.extension().and_then(|s|s.to_str()).unwrap_or("").to_ascii_lowercase().as_str()) {return Err("Choose a WAV, MP3, FLAC, OGG or M4A audio track.".into());}

    let ffmpeg=Path::new("C:/AI/Applio/ffmpeg.exe");

    if !ffmpeg.is_file(){return Err("Local FFmpeg is missing.".into());}

    let id=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();

    let dir=Path::new("C:/AI/ManaAI-CV-2/exports/singing").join(format!("import-{id}"));fs::create_dir_all(&dir).map_err(|e|e.to_string())?;

    let path=dir.join("track.wav");let mut cmd=Command::new(ffmpeg);

    // Decode archive opening imports as local MP3s only, with a ten-minute limit.

    if opening {cmd.args(["-protocol_whitelist","file","-f","mp3"]);}
    cmd.args(["-hide_banner","-loglevel","error","-nostdin","-i",&source,"-t",if opening {"601"} else {"3601"},"-ar","44100","-ac","2","-c:a","pcm_s16le"]).arg(&path).stdout(Stdio::null()).stderr(Stdio::piped());

    #[cfg(windows)] {use std::os::windows::process::CommandExt;cmd.creation_flags(0x08000000);}

    let result=cmd.output().map_err(|e|e.to_string())?;

    if !result.status.success(){return Err(format!("Cannot import this audio: {}",String::from_utf8_lossy(&result.stderr).chars().take(600).collect::<String>()));}

    let seconds=wav_seconds(&path).ok_or("Cannot read imported WAV duration.")?;

    if opening&&!(60.0..=600.0).contains(&seconds){let _=fs::remove_file(&path);return Err("Expected a one to ten minute opening.".into());}
    if !(0.1..=3600.0).contains(&seconds){let _=fs::remove_file(&path);return Err("Choose a track between 0.1 seconds and one hour.".into());}

    Ok(serde_json::json!({"path":path,"seconds":seconds,"name":input.file_stem().and_then(|s|s.to_str()).unwrap_or("Track")}))

}

fn band_style(style:&str)->bool { matches!(style,"rock"|"jazz"|"pop"|"country") }

fn validate_arrangement_range(vocal:&str,instrumental:&str,start:f64,seconds:f64)->Result<(),String>{
    validate_arrangement_duration(vocal,instrumental,start,seconds,false)
}

fn validate_arrangement_duration(vocal:&str,instrumental:&str,start:f64,seconds:f64,band:bool)->Result<(),String>{

    let (minimum,maximum)=if band {(8.0,360.0)} else {(1.0,60.0)};
    if !start.is_finite()||start<0.0||!seconds.is_finite()||!(minimum..=maximum).contains(&seconds){return Err(format!("Choose a nonnegative start and {minimum}–{maximum} second duration."));}

    let root=if cfg!(test){std::env::temp_dir().join("mana-singing-preflight-fixtures")}else{PathBuf::from(r"C:\AI\ManaAI-CV-2\exports\singing")};
    let root=root.canonicalize().map_err(|e|e.to_string())?;

    for path in [vocal,instrumental]{let file=Path::new(path).canonicalize().map_err(|e|e.to_string())?;if !file.starts_with(&root)||!file.is_file()||file.extension().and_then(|s|s.to_str())!=Some("wav"){return Err("Choose saved generated vocal and instrument stems.".into());}

        let duration=wav_seconds(&file).ok_or("Cannot read this stem's WAV duration.")?;

        if start+seconds>duration+0.000001{return Err(format!("This stem is {duration:.2} seconds long. Choose a start and duration ending within the song."));}

    }Ok(())

}

#[tauri::command]

pub fn arrangement_validate(vocal:String,instrumental:String,start:f64,seconds:f64,style:Option<String>)->Result<(),String>{validate_arrangement_duration(&vocal,&instrumental,start,seconds,style.as_deref().is_some_and(band_style))}

fn validate_instrument_custom(custom:Option<&serde_json::Value>)->Result<(),String>{

    let Some(value)=custom else{return Ok(())};

    let map=value.as_object().ok_or("Invalid instrument settings")?;

    for (key,value) in map{

        let n=value.as_f64().filter(|v|v.is_finite()).ok_or("Use finite instrument settings")?;

        match key.as_str(){

            "pitch" if n.fract()==0.0 && (-12.0..=12.0).contains(&n)=>{},

            "extension" if (0.0..=1.5).contains(&n)=>{},

            _=>return Err("Use pitch -12 to +12 and note extension 0–1.5 seconds".into())

        }

    }Ok(())

}

fn validate_band_source(style:&str,source:Option<String>)->Result<Option<String>,String>{
    match source.as_deref() {
        None => Ok(None),
        Some("guitar"|"piano"|"keys"|"vocal") if band_style(style) => Ok(source),
        _ => Err("Choose guitar, piano, keys or vocal melody for a band arrangement.".into()),
    }
}

fn validate_genre_lead(style: &str, value: Option<String>) -> Result<Option<String>, String> {
    let choices: &[&str] = match style {
        "rock" => &["electric-guitar", "crunch-guitar", "rock-organ"],
        "jazz" => &["sax", "clarinet", "muted-trumpet"],
        "country" => &["fiddle", "clean-guitar", "harmonica", "banjo", "pedal-steel", "acoustic-guitar"],
        "pop" => &["electric-piano", "acoustic-piano", "synth-lead", "clean-guitar"],
        _ => &[],
    };
    let value=value.filter(|v| !v.is_empty());
    if choices.is_empty() {
        return if value.is_none() { Ok(None) } else { Err("This backing style does not offer a lead selector.".into()) };
    }
    let value=value.unwrap_or_else(||choices[0].to_string());
    if choices.contains(&value.as_str()) { Ok(Some(value)) } else { Err("Choose a lead offered for this backing style.".into()) }
}

#[tauri::command]

pub fn arrangement_start(app:tauri::AppHandle,state:tauri::State<Singing>,python:String,vocal:String,instrumental:String,style:String,start:f64,seconds:f64,preview_only:Option<bool>,guitar:Option<String>,stems:Option<Vec<serde_json::Value>>,bank:Option<String>,source_name:Option<String>,custom:Option<serde_json::Value>,notes:Option<Vec<serde_json::Value>>,percussion:Option<bool>,genre_lead:Option<String>,band_source:Option<String>,follow_bass:Option<bool>)->Result<(),String>{

    if !["sax-extract","piano-extract","keyboard-extract","electric-piano-extract","trumpet-extract","fine-stems","piano-trio","piano","gentle-piano","jazz","rock","pop","country","guitar-electric","review-stems","replace-guitar-sax-tenor","replace-guitar-sax-weresax","replace-guitar-sax","replace-guitar-piano","replace-guitar-electric-guitar","replace-guitar-electric-guitar-distorted","replace-guitar-acoustic-guitar","replace-guitar-nylon-guitar","replace-guitar-picked-bass","replace-guitar-finger-bass","replace-guitar-acoustic-bass","replace-guitar-violin","replace-guitar-strings","replace-guitar-flute","replace-guitar-trumpet","replace-guitar-harp","replace-guitar-drums-standard","replace-guitar-drums-rock","replace-guitar-drums-jazz","replace-guitar-drums-brush","replace-guitar-drums-electronic","replace-guitar-electric-piano","replace-guitar-fm-piano","replace-guitar-organ","replace-guitar-accordion","replace-guitar-harpsichord","replace-guitar-clavinet","replace-guitar-harmonica","replace-guitar-ocarina","replace-guitar-synth-square","replace-guitar-synth-saw","replace-guitar-synth-pad","replace-guitar-synth-poly","replace-guitar-weresax-synth","replace-guitar-weresax-saxcordion","replace-guitar-guitar-nam-warm","replace-guitar-guitar-nam-rhythm","replace-guitar-guitar-nam-lead","replace-guitar-guitar-bright-room","replace-guitar-guitar-black","replace-guitar-guitar-combo","replace-guitar-piano-treble","replace-guitar-piano-bass"].contains(&style.as_str()){return Err("Choose a supported arrangement style.".into());}

    let genre_lead=validate_genre_lead(&style,genre_lead)?;
    let band_source=validate_band_source(&style,band_source)?;
    validate_instrument_custom(custom.as_ref())?;
    if let Some(ref rows)=notes{validate_builder_notes(rows,seconds)?;if !style.starts_with("replace-guitar-"){return Err("Edited notes require an instrument replacement.".into());}}

    let source_name=source_name.unwrap_or_else(||"guitar".into());if !["vocal","guitar","piano","bass","other","drums","strings-estimate","winds-estimate","sax-extracted","piano-banquet","keyboard-extracted","electric-piano-extracted","trumpet-extracted"].contains(&source_name.as_str()){return Err("Choose a supported source part.".into());}

    if source_name=="vocal" && (!style.starts_with("replace-guitar-") || style.starts_with("replace-guitar-drums-")){return Err("Choose a supported vocal melody instrument.".into());}

    if style.starts_with("replace-guitar-") && ((source_name=="drums") != style.starts_with("replace-guitar-drums-")){return Err("Choose a drum kit for drums and a melodic instrument for other parts.".into());}

    let bank=bank.unwrap_or_else(||"fluidr3".into());if !["fluidr3","livehq","separate"].contains(&bank.as_str()){return Err("Choose a supported instrument bank.".into());}

    validate_arrangement_duration(&vocal,&instrumental,start,seconds,band_style(&style))?;

    let root=Path::new(r"C:\AI\ManaAI-CV-2");let exports=root.join("exports/singing").canonicalize().map_err(|e|e.to_string())?;

    for path in [&vocal,&instrumental]{let file=Path::new(path).canonicalize().map_err(|e|e.to_string())?;if !file.starts_with(&exports)||!file.is_file()||file.extension().and_then(|s|s.to_str())!=Some("wav"){return Err("Choose saved generated vocal and instrument stems.".into());}}

    if style.starts_with("replace-guitar-")||style=="fine-stems"{if style.starts_with("replace-guitar-"){let path=guitar.as_deref().ok_or("Prepare the selected instrument part first.")?;validate_arrangement_range(&vocal,path,start,seconds)?;}for part in stems.as_deref().unwrap_or(&[]){validate_arrangement_range(&vocal,part.get("path").and_then(|v|v.as_str()).ok_or("Missing stem path")?,start,seconds)?;let name=part.get("name").and_then(|v|v.as_str()).unwrap_or("");if !["guitar","piano","bass","drums","other","sax","electric-guitar","replacement-piano","electric-guitar-distorted","sax-tenor","sax-weresax","finger-bass","picked-bass","guitar-bright-room","guitar-nam-warm","guitar-nam-rhythm","guitar-nam-lead","strings-estimate","winds-estimate","sax-extracted","piano-banquet","keyboard-extracted","electric-piano-extracted","trumpet-extracted"].contains(&name){return Err("Invalid part label".into());}}}

    if ["sax-extract","piano-extract","keyboard-extract","electric-piano-extract","trumpet-extract"].contains(&style.as_str()){

        if seconds>30.0{return Err("Choose a 1–30 second section for optional extraction.".into());}

        let required=if ["keyboard-extract","electric-piano-extract","trumpet-extract"].contains(&style.as_str()){vec!["data/msst-mega/mvsep_mega_model_bs_roformer_53_stems_v1.ckpt","data/msst-mega/mvsep_mega_model_bs_roformer_53_stems.yaml"]}else if style=="sax-extract"{vec!["data/sax-demucs/filosax_demucs_v3_14.22_SDR.th"]}else{vec!["data/query-bandit/checkpoints/ev-pre-aug.ckpt","data/query-bandit/config/models/bandit-query.yml","data/separator-references/piano.wav"]};

        for file in required{if !root.join(file).is_file(){return Err("Optional extractor setup is missing. Restore its project model/reference files.".into());}}

    }

    if style=="fine-stems"{

        if seconds>30.0{return Err("Choose a 1–30 second section for finer extraction.".into());}

        let repo=root.join("data/AudioSep");

        for file in ["checkpoint/audiosep_base_4M_steps.ckpt","checkpoint/music_speech_audioset_epoch_15_esc_89.98.pt"]{if !repo.join(file).is_file(){return Err("AudioSep setup is missing. Restore its project checkpoint files.".into());}}

        if stems.as_ref().is_some_and(|parts|!parts.is_empty()&&!parts.iter().any(|p|p.get("name").and_then(|v|v.as_str())==Some("other"))){return Err("This project needs an Other/mixed part for finer extraction.".into());}

    }

    let mut slot=state.0.lock().map_err(|e|e.to_string())?;if slot.is_some(){return Err("A singing job is already active.".into());}

    let id=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();let dir=PathBuf::from(exports.join(format!("arrangement-{id}")).to_string_lossy().trim_start_matches(r"\\?\").to_string());fs::create_dir(&dir).map_err(|e|e.to_string())?;

    let script=app.path().resolve("scripts/arrangement_job.py",tauri::path::BaseDirectory::Resource).ok().filter(|p|p.is_file()).unwrap_or_else(||root.join("scripts/arrangement_job.py"));

    let log=fs::File::create(dir.join("job.log")).map_err(|e|e.to_string())?;let mut cmd=Command::new(python);cmd.arg(script).env("PYTHONUNBUFFERED","1").env("PYTHONIOENCODING","utf-8").stdin(Stdio::piped()).stdout(Stdio::from(log.try_clone().map_err(|e|e.to_string())?)).stderr(Stdio::from(log));

    #[cfg(windows)] {use std::os::windows::process::CommandExt;cmd.creation_flags(0x08000000);}

    let mut child=cmd.spawn().map_err(|e|e.to_string())?;let data=serde_json::to_vec(&serde_json::json!({"notes":notes,"follow_bass":band_style(&style)&&follow_bass.unwrap_or(false),"band_source":band_source,"genre_lead":genre_lead,"percussion":percussion.unwrap_or(false),"custom":custom,"data_root":root,"vocal":vocal,"instrumental":instrumental,"style":style,"previewOnly":preview_only.unwrap_or(false),"bank":bank,"source_name":source_name,"guitar":guitar,"stems":stems.unwrap_or_default(),"start":start,"seconds":seconds,"output":dir,"result":dir.join("result.json")})).map_err(|e|e.to_string())?;

    let result=fs::write(dir.join("request.json"),&data).map_err(|e|e.to_string()).and_then(|_|child.stdin.take().ok_or("Job input unavailable".into()).and_then(|mut f|f.write_all(&data).map_err(|e|e.to_string())));

    if let Err(e)=result{let _=child.kill();let _=child.wait();return Err(e);}*slot=Some(Job{child,dir,process_tree:false});Ok(())

}

fn validate_original(prompt:&str,lyrics:&str,style:&str,duration:f64,seed:i64)->Result<(),String>{

    if prompt.trim().is_empty()||prompt.chars().count()>2000{return Err("Describe the song in 1–2000 characters.".into());}

    if lyrics.chars().count()>6000{return Err("Lyrics must be at most 6000 characters.".into());}

    if !["gentle-piano","acoustic-guitar","jazz","rock","synth-pop"].contains(&style){return Err("Choose an available song style.".into());}

    if !duration.is_finite()||!(10.0..=180.0).contains(&duration)||!(0..=2147483647).contains(&seed){return Err("Choose 10–180 seconds and a seed from 0 to 2147483647.".into());}Ok(())

}

#[tauri::command]

pub fn original_song_start(app:tauri::AppHandle,state:tauri::State<Singing>,title:String,prompt:String,lyrics:String,style:String,duration:f64,seed:i64,instrumental:bool,preview_only:bool,chat_port:Option<u16>,artistic_feedback:Option<serde_json::Value>)->Result<(),String>{

    validate_original(&prompt,&lyrics,&style,duration,seed)?;

    // Preview-only controls library discovery, not length; full previews use
    // the same validated 10–180 second boundary as saved original songs.

    let root=Path::new(r"C:\AI\ManaAI-CV-2");

    let python=root.join("data/music-tools/Scripts/python.exe");

    for file in [python.clone(),PathBuf::from("C:/AI/acestep.cpp/build/Release/ace-lm.exe"),PathBuf::from("C:/AI/acestep.cpp/build/Release/ace-synth.exe")]{if !file.is_file(){return Err("Local original-song generator is missing. Restore ACE-Step binaries and music-tools Python.".into());}}

    for name in ["acestep-5Hz-lm-4B-Q8_0.gguf","acestep-v15-base-Q8_0.gguf","Qwen3-Embedding-0.6B-Q8_0.gguf","vae-BF16.gguf"]{if !Path::new("C:/AI/Manaverse-BGM-Generator/models").join(name).is_file(){return Err(format!("Missing local music model: {name}"));}}

    let mut slot=state.0.lock().map_err(|e|e.to_string())?;if slot.is_some(){return Err("A singing job is already active.".into());}

    let id=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();

    let dir=root.join(format!("exports/singing/original-{id}"));fs::create_dir(&dir).map_err(|e|e.to_string())?;

    let script=app.path().resolve("scripts/original_song_job.py",tauri::path::BaseDirectory::Resource).ok().filter(|p|p.is_file()).unwrap_or_else(||root.join("scripts/original_song_job.py"));

    let log=fs::File::create(dir.join("job.log")).map_err(|e|e.to_string())?;

    let mut cmd=Command::new(python);cmd.arg(script).env("PYTHONUNBUFFERED","1").env("PYTHONIOENCODING","utf-8").stdin(Stdio::piped()).stdout(Stdio::from(log.try_clone().map_err(|e|e.to_string())?)).stderr(Stdio::from(log));

    #[cfg(windows)]{use std::os::windows::process::CommandExt;cmd.creation_flags(0x08000000);}

    let mut child=cmd.spawn().map_err(|e|e.to_string())?;

    let data=serde_json::to_vec(&serde_json::json!({"kind":"original","chatPort":chat_port,"artisticFeedback":artistic_feedback,"title":title.chars().take(120).collect::<String>(),"prompt":prompt,"lyrics":lyrics,"style":style,"duration":duration,"seed":seed,"instrumental":instrumental,"previewOnly":preview_only,"output":dir,"result":dir.join("result.json")})).map_err(|e|e.to_string())?;

    let result=fs::write(dir.join("request.json"),&data).map_err(|e|e.to_string()).and_then(|_|child.stdin.take().ok_or("Job input unavailable".into()).and_then(|mut f|f.write_all(&data).map_err(|e|e.to_string())));

    if let Err(e)=result{let _=child.kill();let _=child.wait();return Err(e);}*slot=Some(Job{child,dir,process_tree:true});Ok(())

}

fn valid_harmony_direction(direction:&str)->bool{["above","below"].contains(&direction)}
fn valid_harmony_key(key:&str)->bool{let Some((tonic,mode))=key.split_once(':') else{return false};tonic.parse::<u8>().is_ok_and(|n|n<12)&&["major","minor"].contains(&mode)}

#[tauri::command]

pub fn singing_start(

    app: tauri::AppHandle,

    state: tauri::State<Singing>,

    python: String,

    repo: String,

    source: String,

    reference: String,

    start: f64,

    seconds: f64,

    separate: bool,

    backing_gain: f64,

    whole_song: Option<bool>,

    extractor: Option<String>,

    harmony_key: Option<String>,
    harmony_direction: Option<String>,
    voice_profile: Option<String>,
    genre: Option<String>,
    genre_lead: Option<String>,
    band_source: Option<String>,
    follow_bass: Option<bool>,
    percussion: Option<bool>,
    delivery: Option<Vec<serde_json::Value>>,
    saved_takes: Option<Vec<serde_json::Value>>,
    artistic_feedback: Option<serde_json::Value>,
    preview_only: Option<bool>,
    japanese_full: Option<bool>,

) -> Result<(), String> {

    let genre=genre.unwrap_or_else(||"original".into());
    if !["original","rock","jazz","pop","country","piano-trio","guitar-electric"].contains(&genre.as_str()) {return Err("Choose a supported backing style.".into());}
    if genre!="original" && (!separate || harmony_key.is_some()) {return Err("Genre remix requires separated instruments and a lead vocal cover.".into());}
    let genre_lead=validate_genre_lead(&genre,genre_lead)?;
    let band_source=validate_band_source(&genre,band_source)?;
    let extractor=extractor.unwrap_or_else(||"mega-lead".into());

    if !["mega-lead","demucs"].contains(&extractor.as_str()) {return Err("Choose lead-only or Demucs vocal extraction.".into());}

    let root = Path::new(r"C:\AI\ManaAI-CV-2");

    if separate && extractor=="mega-lead" {

        for file in ["data/msst-mega/mvsep_mega_model_bs_roformer_53_stems_v1.ckpt","data/msst-mega/mvsep_mega_model_bs_roformer_53_stems.yaml","data/mega-packages"] {

            if !root.join(file).exists(){return Err("Lead-only separator setup is missing. Restore its installed model and dependencies.".into());}

        }

    }

    if !backing_gain.is_finite() || !(0.0..=1.0).contains(&backing_gain) {

        return Err("Backing volume must be between 0 and 1.".into());

    }

    let whole_song = whole_song.unwrap_or(false);

    if harmony_direction.as_deref().is_some_and(|d| !valid_harmony_direction(d)){return Err("Choose a third above or below.".into());}
    if let Some(key)=harmony_key.as_deref(){

        if key!="auto" && !valid_harmony_key(key){return Err("Choose Auto or an available major/minor key.".into());}

        if separate || (!whole_song && (!seconds.is_finite() || !(1.0..=30.0).contains(&seconds))){return Err("Choose a 1-30 second dry vocal section or Whole song for harmony.".into());}
        if whole_song {
            let exports=root.join("exports/singing").canonicalize().map_err(|e|e.to_string())?;
            let file=Path::new(&source).canonicalize().map_err(|e|e.to_string())?;
            let duration=wav_seconds(&file).ok_or("Cannot read the harmony vocal duration.")?;
            if !file.starts_with(exports) || !(1.0..=3600.0).contains(&duration){return Err("Choose a saved vocal between one second and one hour.".into());}
        } else {validate_arrangement_range(&source,&source,start,seconds)?;}

    }

    let (minimum,maximum)=if band_style(&genre) {(8.0,360.0)} else {(1.0,60.0)};
    if !whole_song && (!start.is_finite()

        || !seconds.is_finite()

        || start < 0.0

        || start > 3600.0

        || !(minimum..=maximum).contains(&seconds))

    {

        return Err(format!("Use a segment of {minimum}–{maximum} seconds, starting within one hour."));

    }

    for file in [&python, &source, &reference] {

        if !Path::new(file).is_file() {

            return Err(format!("Missing singing file: {file}"));

        }

    }

    let inferred_profile = [
        ("mana-trained-v1", "data/applio-training/engine/logs/mana-current-trial-v1/mana-current-trial-v1_50e_2800s.pth"),
        ("mousey-trained-v2", "data/applio-training/engine/logs/mousey-v2-trial-v1/mousey-v2-trial-v1_50e_8300s.pth"),
    ].into_iter().find(|(_,relative)| reference.replace('\\',"/").eq_ignore_ascii_case(&format!("{}/{}",root.to_string_lossy().replace('\\',"/"),relative))).map(|(id,_)|id);
    let trained_voice = harmony_key.is_none() && inferred_profile.is_some();
    if voice_profile.is_some() && harmony_key.is_none() {
        let selected=crate::custom_voice::trained_voice_selection(voice_profile.as_deref(),false)?;
        if selected!=trained_voice || (selected && voice_profile.as_deref()!=inferred_profile) {return Err("The selected singing voice does not match its installed voice file.".into());}
    }

    let japanese_full = japanese_full.unwrap_or(false);
    if japanese_full && (!whole_song || !separate || genre!="original" || extractor!="mega-lead"
        || !trained_voice || inferred_profile!=Some("mousey-trained-v2")) {
        return Err("Japanese covers require whole-song lead separation, original backing and Mousey v2.".into());
    }

    if !trained_voice && !Path::new(&repo).join("inference.py").is_file() {

        return Err("Seed-VC source folder is missing.".into());

    }

    let mut slot = state.0.lock().map_err(|e| e.to_string())?;

    if slot.is_some() {

        return Err("A singing job is already active.".into());

    }

    let root = Path::new(r"C:\AI\ManaAI-CV-2");

    let id = std::time::SystemTime::now()

        .duration_since(std::time::UNIX_EPOCH)

        .map_err(|e| e.to_string())?

        .as_millis();

    let dir = root.join("exports/singing").join(id.to_string());

    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    let script = app

        .path()

        .resolve(

            "scripts/singing_job.py",

            tauri::path::BaseDirectory::Resource,

        )

        .ok()

        .filter(|p| p.is_file())

        .unwrap_or_else(|| root.join("scripts/singing_job.py"));

    let log = fs::File::create(dir.join("job.log")).map_err(|e| e.to_string())?;

    let mut cmd = Command::new(python);

    cmd.arg(script)

        .env("CUDA_VISIBLE_DEVICES", "")

        .env("PYTHONUNBUFFERED", "1")

        .env("PYTHONIOENCODING", "utf-8")

        .env("PYTHONUTF8", "1")

        .stdin(Stdio::piped())

        .stdout(Stdio::from(log.try_clone().map_err(|e| e.to_string())?))

        .stderr(Stdio::from(log));

    #[cfg(windows)]

    {

        use std::os::windows::process::CommandExt;

        cmd.creation_flags(0x08000000);

    }

    let mut child = cmd.spawn().map_err(|e| e.to_string())?;

    let data=serde_json::to_vec(&serde_json::json!({"japaneseFull":japanese_full,"artisticFeedback":artistic_feedback,"delivery":delivery,"savedTakes":saved_takes.unwrap_or_default(),"previewOnly":preview_only.unwrap_or(false),"percussion":percussion.unwrap_or(false),"genre":genre,"follow_bass":band_style(&genre)&&follow_bass.unwrap_or(false),"band_source":band_source,"genre_lead":genre_lead,"voice_profile":if trained_voice {inferred_profile}else{None},"trained_voice":trained_voice,"harmony_key":harmony_key,"harmony_direction":harmony_direction,"data_root":root,"repo":repo,"source":source,"reference":reference,"start":if whole_song {0.0}else{start},"seconds":seconds,"whole_song":whole_song,"separate":separate,"extractor":extractor,"diffusion_steps":50,"pitch_smoothing":true,"seed":42,"backing_gain":backing_gain,"output":dir,"result":dir.join("result.json")})).map_err(|e|e.to_string())?;

    if let Err(error)=fs::write(dir.join("request.json"),&data){let _=child.kill();let _=child.wait();return Err(error.to_string());}

    if let Err(e) = child

        .stdin

        .take()

        .ok_or("Job input unavailable".to_string())

        .and_then(|mut f| f.write_all(&data).map_err(|e| e.to_string()))

    {

        let _ = child.kill();

        let _ = child.wait();

        return Err(e);

    }

    *slot = Some(Job { child, dir, process_tree:true });

    Ok(())

}



pub(crate) fn wav_seconds(path:&Path)->Option<f64>{

    let mut file=fs::File::open(path).ok()?;let mut header=[0u8;12];file.read_exact(&mut header).ok()?;

    if &header[..4]!=b"RIFF"||&header[8..]!=b"WAVE"{return None;}

    let mut rate=0u32;

    for _ in 0..100{

        let mut chunk=[0u8;8];file.read_exact(&mut chunk).ok()?;let size=u32::from_le_bytes(chunk[4..8].try_into().ok()?);

        if &chunk[..4]==b"fmt "&&size>=16{let mut format=[0u8;16];file.read_exact(&mut format).ok()?;rate=u32::from_le_bytes(format[8..12].try_into().ok()?);file.seek(SeekFrom::Current((size-16) as i64+(size%2) as i64)).ok()?;}

        else if &chunk[..4]==b"data"&&rate>0{return Some(size as f64/rate as f64);}

        else{file.seek(SeekFrom::Current(size as i64+(size%2) as i64)).ok()?;}

    }None

}

#[cfg(test)]

mod library_tests{

    use super::*;

    #[test]

    fn arrangement_preflight_checks_shorter_stem_before_launch(){

        let dir=std::env::temp_dir().join("mana-singing-preflight-fixtures").join(format!("preflight-test-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));fs::create_dir_all(&dir).unwrap();

        let write=|name:&str,frames:u32|{let mut bytes=vec![];bytes.extend_from_slice(b"RIFF");bytes.extend_from_slice(&(36+frames*2).to_le_bytes());bytes.extend_from_slice(b"WAVEfmt ");bytes.extend_from_slice(&16u32.to_le_bytes());bytes.extend_from_slice(&1u16.to_le_bytes());bytes.extend_from_slice(&1u16.to_le_bytes());bytes.extend_from_slice(&8000u32.to_le_bytes());bytes.extend_from_slice(&16000u32.to_le_bytes());bytes.extend_from_slice(&2u16.to_le_bytes());bytes.extend_from_slice(&16u16.to_le_bytes());bytes.extend_from_slice(b"data");bytes.extend_from_slice(&(frames*2).to_le_bytes());bytes.resize(44+frames as usize*2,0);let file=dir.join(name);fs::write(&file,bytes).unwrap();file.to_string_lossy().to_string()};

        let vocal=write("vocal.wav",24000);let backing=write("backing.wav",16000);

        assert!(validate_arrangement_range(&vocal,&backing,1.0,1.0).is_ok());

        assert!(validate_arrangement_range(&vocal,&backing,1.0,2.0).unwrap_err().contains("2.00"));

        assert!(validate_arrangement_range(&vocal,&backing,0.0,61.0).is_err());

        fs::remove_file(vocal).unwrap();fs::remove_file(backing).unwrap();fs::remove_dir(dir).unwrap();

    }

    #[test]

    fn excerpts_preserve_frames_and_reject_invalid_ranges(){

        let mut wave=vec![];wave.extend_from_slice(b"RIFF");wave.extend_from_slice(&100u32.to_le_bytes());wave.extend_from_slice(b"WAVEfmt ");wave.extend_from_slice(&16u32.to_le_bytes());wave.extend_from_slice(&1u16.to_le_bytes());wave.extend_from_slice(&1u16.to_le_bytes());wave.extend_from_slice(&8u32.to_le_bytes());wave.extend_from_slice(&16u32.to_le_bytes());wave.extend_from_slice(&2u16.to_le_bytes());wave.extend_from_slice(&16u16.to_le_bytes());wave.extend_from_slice(b"data");wave.extend_from_slice(&64u32.to_le_bytes());for sample in 0..32u16{wave.extend_from_slice(&sample.to_le_bytes());}

        let excerpt=cut_wave(&wave,1.0,2.0).unwrap();assert_eq!(&excerpt[44..],&wave[60..92]);assert_eq!(u32::from_le_bytes(excerpt[40..44].try_into().unwrap()),32);

        assert!(cut_wave(&wave,3.0,2.0).is_err());assert!(cut_wave(&wave,f64::NAN,2.0).is_err());assert!(cut_wave(&wave,0.0,31.0).is_err());assert!(cut_wave(&wave[..50],0.0,1.0).is_err());

    }

    #[test]

    fn wav_metadata_reads_duration_and_rejects_invalid_header(){

        let path=std::env::temp_dir().join(format!("mana-studio-duration-{}.wav",std::process::id()));

        let mut wave=vec![];wave.extend_from_slice(b"RIFF");wave.extend_from_slice(&32036u32.to_le_bytes());wave.extend_from_slice(b"WAVEfmt ");wave.extend_from_slice(&16u32.to_le_bytes());wave.extend_from_slice(&1u16.to_le_bytes());wave.extend_from_slice(&1u16.to_le_bytes());wave.extend_from_slice(&8000u32.to_le_bytes());wave.extend_from_slice(&16000u32.to_le_bytes());wave.extend_from_slice(&2u16.to_le_bytes());wave.extend_from_slice(&16u16.to_le_bytes());wave.extend_from_slice(b"data");wave.extend_from_slice(&32000u32.to_le_bytes());wave.resize(32044,0);fs::write(&path,wave).unwrap();assert_eq!(wav_seconds(&path),Some(2.0));fs::write(&path,b"invalid").unwrap();assert_eq!(wav_seconds(&path),None);fs::remove_file(path).unwrap();

    }

    #[test]

    fn discovered_covers_use_existing_generated_files(){

        let covers=singing_library().unwrap();

        for cover in covers{let audio=if cover["kind"]=="original"{cover["mix"].as_str().unwrap()}else{cover["vocal"].as_str().unwrap()};assert!(Path::new(audio).is_file());assert!(audio.to_lowercase().starts_with("c:/ai/manaai-cv-2/exports/singing/"));assert!(cover["seconds"].as_f64().unwrap()>0.0);}

    }

}

#[tauri::command]

pub fn singing_library()->Result<Vec<serde_json::Value>,String>{

    let root=Path::new(r"C:\AI\ManaAI-CV-2\exports\singing");if !root.exists(){return Ok(vec![]);}let root=root.canonicalize().map_err(|e|e.to_string())?;

    let mut dirs=fs::read_dir(&root).map_err(|e|e.to_string())?.filter_map(Result::ok).collect::<Vec<_>>();dirs.sort_by_key(|e|std::cmp::Reverse(e.file_name()));

    let mut projects=vec![];

    for entry in dirs{

        let result_path=entry.path().join("result.json");

        if !result_path.is_file()||!result_path.canonicalize().map(|p|p.starts_with(&root)).unwrap_or(false)||fs::metadata(&result_path).map(|m|m.len()>64000).unwrap_or(true){continue;}

        let result=match fs::read(&result_path).ok().and_then(|b|serde_json::from_slice::<serde_json::Value>(&b).ok()){Some(v)=>v,None=>continue};

        if result.get("error").and_then(|v|v.as_str()).is_some_and(|s|!s.is_empty()){continue;}

        let safe=|value:&str|->String{let path=Path::new(value);match path.canonicalize(){Ok(p) if p.starts_with(&root)&&p.is_file()&&p.extension().is_some_and(|e|e=="wav")=>p.to_string_lossy().trim_start_matches(r"\\?\").replace('\\',"/"),_=>String::new()}};

        let vocal=safe(result.get("vocal").and_then(|v|v.as_str()).unwrap_or(""));let original=result.get("kind").and_then(|v|v.as_str())==Some("original");

        let mix=safe(result.get("mix").and_then(|v|v.as_str()).unwrap_or(""));if vocal.is_empty()&&(!original||mix.is_empty()){continue;}

        let instrumental=safe(&entry.path().join("instrumental.wav").to_string_lossy());

        let request=fs::read(entry.path().join("request.json")).ok().filter(|b|b.len()<64000).and_then(|b|serde_json::from_slice::<serde_json::Value>(&b).ok()).unwrap_or_default();

        if request.get("harmony_key").and_then(|v|v.as_str()).is_some() || result.get("harmony").and_then(|v|v.as_bool())==Some(true){continue;}

        if request.get("previewOnly").and_then(|v|v.as_bool())==Some(true){continue;}

        let source=request.get("source").and_then(|v|v.as_str()).unwrap_or("");let name=entry.file_name().to_string_lossy().into_owned();

        let id=format!("studio-{}",name.chars().filter(|c|c.is_ascii_alphanumeric()||*c=='-').collect::<String>());

        let title=if original{request.get("title").and_then(|v|v.as_str()).filter(|s|!s.trim().is_empty()).unwrap_or("Original song").to_owned()}else{Path::new(source).file_stem().and_then(|s|s.to_str()).map(str::to_owned).unwrap_or_else(||format!("Saved cover {name}"))};

        projects.push(serde_json::json!({"kind":if original{"original"}else{"cover"},"original":if original{request.clone()}else{serde_json::Value::Null},"generatedLyrics":result.get("generatedLyrics"),"id":id,"title":title,"createdAtMs":entry.metadata().ok().and_then(|m|m.modified().ok()).and_then(|t|t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d|d.as_millis()).unwrap_or(0),"status":"ready","stems":result.get("stems").and_then(|v|v.as_array()).map(|parts|parts.iter().take(8).map(|part|serde_json::json!({"name":part.get("name"),"path":safe(part.get("path").and_then(|v|v.as_str()).unwrap_or("")),"gain":1,"muted":false})).collect::<Vec<_>>()).unwrap_or_default(),"source":source,"vocal":vocal,"mix":mix,"instrumental":instrumental,"seconds":wav_seconds(Path::new(if vocal.is_empty(){&mix}else{&vocal})).unwrap_or(0.0),"artwork":"","error":"","settings":{"percussion":request.get("percussion").and_then(|v|v.as_bool()).unwrap_or(false),"genre":request.get("genre").and_then(|v|v.as_str()).unwrap_or("original"),"genreLead":request.get("genre_lead"),"bandSource":request.get("band_source"),"followBass":request.get("follow_bass"),"wholeSong":request.get("whole_song").and_then(|v|v.as_bool()).unwrap_or(false),"start":request.get("start").and_then(|v|v.as_f64()).unwrap_or(0.0),"seconds":request.get("seconds").and_then(|v|v.as_f64()).unwrap_or(10.0),"separate":request.get("separate").and_then(|v|v.as_bool()).unwrap_or(true),"extractor":request.get("extractor").and_then(|v|v.as_str()).unwrap_or("demucs"),"backingGain":request.get("backing_gain").and_then(|v|v.as_f64()).unwrap_or(0.3),"reference":request.get("reference").and_then(|v|v.as_str()).unwrap_or("")}}));

        if projects.len()>=1000{break;}

    }Ok(projects)

}

#[tauri::command]

pub fn singing_poll(state: tauri::State<Singing>) -> Result<serde_json::Value, String> {

    let mut slot = state.0.lock().map_err(|e| e.to_string())?;

    let job = slot.as_mut().ok_or("Singing job stopped.")?;

    let mut log = Vec::new();

    if let Ok(mut file) = fs::File::open(job.dir.join("job.log")) {

        let size = file.metadata().map(|m| m.len()).unwrap_or(0);

        let _ = file.seek(SeekFrom::Start(size.saturating_sub(2000)));

        let _ = file.take(2000).read_to_end(&mut log);

    }

    let tail = String::from_utf8_lossy(&log[log.len().saturating_sub(2000)..]).to_string();

    if job.child.try_wait().map_err(|e| e.to_string())?.is_none() {

        return Ok(serde_json::json!({"done":false,"log":tail}));

    }

    let result=fs::read(job.dir.join("result.json")).ok().and_then(|b|serde_json::from_slice::<serde_json::Value>(&b).ok()).unwrap_or_else(||serde_json::json!({"done":true,"error":"Singing process exited without a result. See job log."}));

    slot.take();

    Ok(serde_json::json!({"done":true,"log":tail,"result":result}))

}

#[tauri::command]

pub fn singing_audio(path: String) -> Result<tauri::ipc::Response, String> {

    let root = Path::new(r"C:\AI\ManaAI-CV-2\exports\singing")

        .canonicalize()

        .map_err(|e| e.to_string())?;

    let file = Path::new(&path).canonicalize().map_err(|e| e.to_string())?;

    if !file.starts_with(root)

        || file.extension().and_then(|s| s.to_str()) != Some("wav")

        || fs::metadata(&file).map_err(|e| e.to_string())?.len() > 256000000

    {

        return Err("Choose a generated singing WAV under 256 MB.".into());

    }

    Ok(tauri::ipc::Response::new(

        fs::read(file).map_err(|e| e.to_string())?,

    ))

}



fn cut_wave(bytes:&[u8],start:f64,seconds:f64)->Result<Vec<u8>,String>{

    if !start.is_finite()||start<0.0||!seconds.is_finite()||!(1.0..=30.0).contains(&seconds){return Err("Choose a 1–30 second clip and a nonnegative start.".into());}

    if bytes.len()<12||&bytes[..4]!=b"RIFF"||&bytes[8..12]!=b"WAVE"{return Err("Unsupported WAV header.".into());}

    let mut offset=12;let mut fmt=None;let mut data=None;

    while offset+8<=bytes.len(){let size=u32::from_le_bytes(bytes[offset+4..offset+8].try_into().unwrap()) as usize;let end=offset.checked_add(8+size).ok_or("Invalid WAV chunk")?;if end>bytes.len(){return Err("Truncated WAV file.".into());}match &bytes[offset..offset+4]{b"fmt "=>fmt=Some(&bytes[offset+8..end]),b"data"=>data=Some(&bytes[offset+8..end]),_=>{}}offset=end+size%2;}

    let fmt=fmt.ok_or("Missing WAV format")?;let data=data.ok_or("Missing WAV audio")?;if fmt.len()<16{return Err("Invalid WAV format.".into());}

    let format=u16::from_le_bytes(fmt[..2].try_into().unwrap());let rate=u32::from_le_bytes(fmt[4..8].try_into().unwrap()) as f64;let block=u16::from_le_bytes(fmt[12..14].try_into().unwrap()) as usize;

    if ![1,3,65534].contains(&format)||rate==0.0||block==0{return Err("Choose a PCM or floating-point WAV.".into());}

    let first=(start*rate).round() as usize;let count=(seconds*rate).round() as usize;let frames=data.len()/block;

    if count==0||first>frames||count>frames-first{return Err("The excerpt ends beyond the song. Choose an earlier start or shorter length.".into());}

    let clip=&data[first*block..(first+count)*block];let fmt_pad=fmt.len()%2;let data_pad=clip.len()%2;

    let mut out=Vec::new();out.extend_from_slice(b"RIFF");out.extend_from_slice(&((4+8+fmt.len()+fmt_pad+8+clip.len()+data_pad) as u32).to_le_bytes());out.extend_from_slice(b"WAVEfmt ");out.extend_from_slice(&(fmt.len() as u32).to_le_bytes());out.extend_from_slice(fmt);if fmt_pad>0{out.push(0);}out.extend_from_slice(b"data");out.extend_from_slice(&(clip.len() as u32).to_le_bytes());out.extend_from_slice(clip);if data_pad>0{out.push(0);}Ok(out)

}

#[tauri::command]

pub async fn singing_excerpt(path:String,start:f64,seconds:f64)->Result<String,String>{

    tauri::async_runtime::spawn_blocking(move||{

        let root=Path::new(r"C:\AI\ManaAI-CV-2\exports\singing").canonicalize().map_err(|e|e.to_string())?;

        let file=Path::new(&path).canonicalize().map_err(|e|e.to_string())?;

        if !file.starts_with(&root)||!file.is_file()||file.extension().and_then(|s|s.to_str())!=Some("wav")||fs::metadata(&file).map_err(|e|e.to_string())?.len()>256000000{return Err("Choose a generated singing WAV under 256 MB.".into());}

        let clip=cut_wave(&fs::read(file).map_err(|e|e.to_string())?,start,seconds)?;

        let dir=root.join("excerpts");fs::create_dir_all(&dir).map_err(|e|e.to_string())?;let dir=dir.canonicalize().map_err(|e|e.to_string())?;if !dir.starts_with(&root){return Err("Excerpt folder must stay inside singing exports.".into());}

        let id=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();

        let output=dir.join(format!("excerpt-{id}.wav"));let mut target=fs::OpenOptions::new().write(true).create_new(true).open(&output).map_err(|e|e.to_string())?;target.write_all(&clip).map_err(|e|e.to_string())?;

        Ok(output.to_string_lossy().trim_start_matches(r"\\?\").replace('\\',"/"))

    }).await.map_err(|e|e.to_string())?

}



#[tauri::command]
pub async fn singing_band_mix(app:tauri::AppHandle,paths:Vec<String>,gains:Vec<f64>)->Result<serde_json::Value,String>{
    const PARTS:[&str;5]=["vocal.wav","lead.wav","accompaniment.wav","bass.wav","drums.wav"];
    if paths.len()!=PARTS.len()||gains.len()!=PARTS.len()||gains.iter().any(|g|!g.is_finite()||!(0.0..=1.5).contains(g)){
        return Err("Choose five band tracks with levels between 0% and 150%.".into());
    }
    tauri::async_runtime::spawn_blocking(move||{
        let project=Path::new(r"C:\AI\ManaAI-CV-2");
        let root=project.join("exports/singing").canonicalize().map_err(|e|e.to_string())?;
        let mut parts=Vec::new();
        for (path,name) in paths.iter().zip(PARTS){
            let part=Path::new(path).canonicalize().map_err(|e|e.to_string())?;
            if !part.starts_with(&root)||!part.is_file()
                ||part.file_name().and_then(|s|s.to_str())!=Some(name)
                ||part.parent().and_then(Path::file_name).and_then(|s|s.to_str())!=Some("band-mix-parts")
                ||parts.first().is_some_and(|first:&PathBuf|first.parent()!=part.parent()){
                return Err("Choose the five tracks from the same band preview.".into());
            }
            parts.push(part);
        }
        let parent=root.join("mixes");
        fs::create_dir_all(&parent).map_err(|e|e.to_string())?;
        let parent=parent.canonicalize().map_err(|e|e.to_string())?;
        if !parent.starts_with(&root){return Err("Invalid mix folder.".into());}
        let id=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();
        let output=parent.join(format!("band-{id}"));
        fs::create_dir(&output).map_err(|e|e.to_string())?;
        let script=app.path().resolve("scripts/band_mix.py",tauri::path::BaseDirectory::Resource).ok().filter(|p|p.is_file()).unwrap_or_else(||project.join("scripts/band_mix.py"));
        let mut cmd=Command::new(project.join("data/music-tools/Scripts/python.exe"));
        cmd.arg(script).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
        #[cfg(windows)] {use std::os::windows::process::CommandExt;cmd.creation_flags(0x08000000);}
        let mut child=cmd.spawn().map_err(|e|e.to_string())?;
        let request=serde_json::to_vec(&serde_json::json!({"paths":parts,"gains":gains,"output":output})).map_err(|e|e.to_string())?;
        child.stdin.take().ok_or("Cannot open the mix worker input.")?.write_all(&request).map_err(|e|e.to_string())?;
        let result=child.wait_with_output().map_err(|e|e.to_string())?;
        if !result.status.success(){return Err(String::from_utf8_lossy(&result.stderr).lines().last().unwrap_or("Band mix failed.").to_owned());}
        let mut paths:serde_json::Value=serde_json::from_slice(&result.stdout).map_err(|e|e.to_string())?;
        for name in ["mix","vocal","instrumental"]{
            let path=paths[name].as_str().ok_or("The mix worker returned an incomplete mix.")?;
            paths[name]=serde_json::Value::String(path.trim_start_matches(r"\\?\").replace('\\',"/"));
        }
        Ok(paths)
    }).await.map_err(|e|e.to_string())?
}

/// Only the generated trained vocal and a separately imported backing WAV
/// may be mixed. Both files must live under the app's own singing exports.
fn english_mix_input_shapes(vocal:&Path,backing:&Path)->bool{
 let voice_name=vocal.file_name().and_then(|s|s.to_str());
 let backing_name=backing.file_name().and_then(|s|s.to_str());
 let voice_dir=vocal.parent().and_then(Path::file_name).and_then(|s|s.to_str()).unwrap_or("");
 let backing_dir=backing.parent().and_then(Path::file_name).and_then(|s|s.to_str()).unwrap_or("");
 matches!(voice_name,Some("vc_mana-trained-v1.wav"|"vc_mousey-trained-v2.wav")) &&
 !voice_dir.is_empty()&&voice_dir.chars().all(|c|c.is_ascii_digit()) &&
 backing_name==Some("track.wav")&&backing_dir.starts_with("import-")&&
 backing_dir.len()>7&&backing_dir[7..].chars().all(|c|c.is_ascii_digit())
}

#[tauri::command]
pub async fn songbook_mix_translation_backing(vocal:String,backing:String)
 ->Result<serde_json::Value,String>{
 tauri::async_runtime::spawn_blocking(move||{
  let root=Path::new(r"C:\AI\ManaAI-CV-2\exports\singing")
   .canonicalize().map_err(|_|"Singing export folder is missing.")?;
  let v=Path::new(&vocal).canonicalize().map_err(|_|"Generated Mana vocal is missing.")?;
  let b=Path::new(&backing).canonicalize().map_err(|_|"Approved imported backing is missing.")?;
  if v==b||!v.starts_with(&root)||!b.starts_with(&root)||
     !v.is_file()||!b.is_file()||!english_mix_input_shapes(&v,&b){
   return Err("Choose a generated trained vocal and an imported instrumental backing.".to_string());
  }
  let length=wav_seconds(&v).ok_or("Could not read Mana vocal duration.")?;
  let backing_length=wav_seconds(&b).ok_or("Could not read imported backing duration.")?;
  if !(1.0..=3600.0).contains(&length)||!backing_length.is_finite()||
      (length-backing_length).abs()>1.0 {
   return Err("The imported instrumental must align with the Mana vocal within one second.".to_string());
  }
  if [v.as_path(),b.as_path()].iter().any(|p|
     p.metadata().map(|m|m.len()>512_000_000).unwrap_or(true)){
   return Err("Guide and backing audio must be under 512 MB each.".to_string());
  }
  let ffmpeg=Path::new(r"C:\AI\Applio\ffmpeg.exe");
  if !ffmpeg.is_file(){return Err("Local FFmpeg is missing.".to_string());}
  let dir=root.join("mixes");fs::create_dir_all(&dir).map_err(|e|e.to_string())?;
  let dir=dir.canonicalize().map_err(|e|e.to_string())?;
  if !dir.starts_with(&root){return Err("Invalid mix output directory.".to_string());}
  let nonce=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)
   .map_err(|e|e.to_string())?.as_nanos();
  let output=dir.join(format!("english-adaptation-{nonce}.wav"));
  let mut cmd=Command::new(ffmpeg);
  cmd.args(["-hide_banner","-loglevel","error","-nostdin","-n"])
   .arg("-i").arg(&v).arg("-i").arg(&b)
   .args(["-filter_complex",
    "[0:a]volume=0.9[v];[1:a]volume=0.45[b];[v][b]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.98[out]",
    "-map","[out]","-ar","44100","-ac","2","-c:a","pcm_s16le"])
   .arg(&output).stdout(Stdio::null()).stderr(Stdio::piped());
  #[cfg(windows)]{use std::os::windows::process::CommandExt;cmd.creation_flags(0x08000000);}
  let run=cmd.output().map_err(|e|e.to_string())?;
  if !run.status.success(){
   let _=fs::remove_file(&output);
   return Err(format!("English backing mix failed: {}",
    String::from_utf8_lossy(&run.stderr).chars().take(600).collect::<String>()));
  }
  let seconds=wav_seconds(&output).ok_or("The finished instrumental mix is not readable.")?;
  if seconds<1.0||(seconds-length).abs()>1.0{
   let _=fs::remove_file(&output);
   return Err("The instrumental mix duration did not match the singing guide.".to_string());
  }
  Ok(serde_json::json!({"mix":output.to_string_lossy().trim_start_matches(r"\\?\").replace('\\',"/"),"seconds":seconds}))
 }).await.map_err(|e|e.to_string())?
}

#[cfg(test)]
mod english_guide_mix_tests{
 use super::*;
 #[test]
 fn only_trained_guide_and_imported_backing_are_accepted(){
  assert!(english_mix_input_shapes(
   Path::new("/exports/singing/123456/vc_mana-trained-v1.wav"),
   Path::new("/exports/singing/import-987654/track.wav")));
  assert!(!english_mix_input_shapes(
   Path::new("/exports/singing/import-123/track.wav"),
   Path::new("/exports/singing/import-987654/track.wav")));
  assert!(english_mix_input_shapes(
   Path::new("/exports/singing/123456/vc_mousey-trained-v2.wav"),
   Path::new("/exports/singing/import-987654/track.wav")));
  assert!(!english_mix_input_shapes(
   Path::new("/exports/singing/123456/vc_unknown.wav"),
   Path::new("/exports/singing/import-987654/track.wav")));
  assert!(!english_mix_input_shapes(
   Path::new("/exports/singing/123456/vc_mana-trained-v1.wav"),
   Path::new("/exports/singing/elsewhere/track.wav")));
 }
}

#[tauri::command]

pub fn singing_save_mix(bytes:Vec<u8>)->Result<String,String>{

    if bytes.len()>256000000||bytes.len()<44||&bytes[..4]!=b"RIFF"||&bytes[8..12]!=b"WAVE"{return Err("Choose a WAV mix under 256 MB.".into());}

    let root=Path::new(r"C:\AI\ManaAI-CV-2\exports\singing").canonicalize().map_err(|e|e.to_string())?;

    let dir=root.join("mixes");fs::create_dir_all(&dir).map_err(|e|e.to_string())?;let dir=dir.canonicalize().map_err(|e|e.to_string())?;if !dir.starts_with(root){return Err("Invalid mix folder.".into());}

    let id=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();let path=dir.join(format!("mix-{id}.wav"));let mut file=fs::OpenOptions::new().write(true).create_new(true).open(&path).map_err(|e|e.to_string())?;file.write_all(&bytes).map_err(|e|e.to_string())?;Ok(path.to_string_lossy().trim_start_matches(r"\\?\").replace('\\',"/"))

}

#[tauri::command]

pub fn singing_export(path:String,destination:String)->Result<(),String>{

    let root=Path::new(r"C:\AI\ManaAI-CV-2\exports\singing").canonicalize().map_err(|e|e.to_string())?;let source=Path::new(&path).canonicalize().map_err(|e|e.to_string())?;

    if !source.starts_with(root)||!source.is_file()||source.extension().and_then(|v|v.to_str())!=Some("wav"){return Err("Choose a generated WAV.".into());}

    let target=Path::new(&destination);if target.extension().and_then(|v|v.to_str()).map(|s|s.eq_ignore_ascii_case("wav"))!=Some(true){return Err("Export as a .wav file.".into());}

    let mut output=fs::OpenOptions::new().write(true).create_new(true).open(target).map_err(|e|format!("Choose a new filename; existing files are kept. {e}"))?;let mut input=fs::File::open(source).map_err(|e|e.to_string())?;std::io::copy(&mut input,&mut output).map_err(|e|e.to_string())?;Ok(())

}



#[cfg(test)]

mod original_input_tests{

 use super::*;

 #[test]fn original_request_validation(){

  assert!(validate_original("Cozy piano","","gentle-piano",90.0,42).is_ok());

  for seconds in [f64::NAN,9.0,181.0]{assert!(validate_original("Song","","rock",seconds,42).is_err());}

  assert!(validate_original(" ","","rock",30.0,42).is_err());

  assert!(validate_original("Song","","unknown",30.0,42).is_err());

  assert!(validate_original("Song","","rock",30.0,-1).is_err());

 }

}

#[cfg(test)]

mod builder_import_tests{

 use super::*;

 #[test]fn reject_missing_builder_import(){assert!(singing_import_track("C:/AI/ManaAI-CV-2/no-such-track.wav".into()).is_err());}

 #[test]fn builder_import_resamples_without_touching_source(){

  if !Path::new("C:/AI/Applio/ffmpeg.exe").is_file(){return;}

  let source=Path::new("C:/AI/ManaAI-CV-2/exports/singing/applio-cover-audition-2026-10-13/fcpe.wav");

  if !source.is_file(){return;}

  let before=fs::read(source).unwrap();let expected=wav_seconds(source).unwrap();

  let result=singing_import_track(source.to_string_lossy().to_string()).unwrap();

  let imported=PathBuf::from(result["path"].as_str().unwrap());

  assert_ne!(source,imported.as_path());assert!((wav_seconds(&imported).unwrap()-expected).abs()<0.01);

  assert_eq!(fs::read(source).unwrap(),before);assert_eq!(result["name"],"fcpe");

  let mut file=fs::File::open(&imported).unwrap();file.seek(SeekFrom::Start(24)).unwrap();let mut rate=[0u8;4];file.read_exact(&mut rate).unwrap();assert_eq!(u32::from_le_bytes(rate),44100);

  let _=fs::remove_file(imported);

 }

}



#[cfg(all(test,windows))]

mod original_process_tests{

 use super::*;

 use std::io::{BufRead,BufReader};

 #[test]fn dropping_original_job_stops_its_child_process(){

  use std::os::windows::process::CommandExt;

  let mut child=Command::new("powershell.exe").args(["-NoProfile","-Command","$p=Start-Process powershell.exe -ArgumentList '-NoProfile','-Command','Start-Sleep -Seconds 30' -WindowStyle Hidden -PassThru; Write-Output $p.Id; Start-Sleep -Seconds 30"]).creation_flags(0x08000000).stdout(Stdio::piped()).spawn().unwrap();

  let mut line=String::new();BufReader::new(child.stdout.take().unwrap()).read_line(&mut line).unwrap();let pid=line.trim().parse::<u32>().unwrap();

  drop(Job{child,dir:PathBuf::new(),process_tree:true});

  let probe=Command::new("powershell.exe").args(["-NoProfile","-Command",&format!("if(Get-Process -Id {pid} -ErrorAction SilentlyContinue){{exit 1}}else{{exit 0}}")]).creation_flags(0x08000000).status().unwrap();

  assert!(probe.success(),"Owned generator child should stop with its job");

 }

}



#[cfg(test)]

mod instrument_custom_tests{

    use super::*;

    #[test]

    fn tuning_rejects_bad_values_before_launch(){

        assert!(validate_instrument_custom(None).is_ok());

        assert!(validate_instrument_custom(Some(&serde_json::json!({"pitch":-12,"extension":1.5}))).is_ok());

        for value in [serde_json::json!({"pitch":13}),serde_json::json!({"pitch":1.2}),serde_json::json!({"extension":-1}),serde_json::json!({"extension":2}),serde_json::json!({"pitch":true}),serde_json::json!({"unexpected":1}),serde_json::json!([])]{

            assert!(validate_instrument_custom(Some(&value)).is_err());

        }

    }

}



#[cfg(test)]

mod harmony_tests{

 #[test]

 fn keys_reject_unknown_modes_and_tonics(){
  assert!(super::valid_harmony_direction("above"));assert!(super::valid_harmony_direction("below"));assert!(!super::valid_harmony_direction("both"));

  for key in ["0:major","11:minor","1:major"]{assert!(super::valid_harmony_key(key));}

  for key in ["12:major","-1:minor","0:dorian","bad","0:major:extra"]{assert!(!super::valid_harmony_key(key));}

 }

}


fn validate_builder_notes(notes:&[serde_json::Value],seconds:f64)->Result<(),String>{if notes.len()>4096{return Err("Use at most4096 notes.".into());}for note in notes{let row=note.as_array().ok_or("Invalid note")?;if row.len()!=4{return Err("Use start/end/pitch/strength.".into());}let v=row.iter().map(|x|x.as_f64().filter(|n|n.is_finite()).ok_or("Invalid note value")).collect::<Result<Vec<_>,_>>()?;if v[0]<0.||v[1]<=v[0]||v[1]>seconds||v[2].fract()!=0.||!(0.0..=127.).contains(&v[2])||!(0.0..=1.).contains(&v[3]){return Err("Notes must fit the section with pitch0–127 and strength0–1.".into());}}Ok(())}
#[tauri::command]pub fn builder_notes_read(path:String)->Result<serde_json::Value,String>{let root=Path::new("C:/AI/ManaAI-CV-2/exports/singing").canonicalize().map_err(|e|e.to_string())?;let file=Path::new(&path).canonicalize().map_err(|e|e.to_string())?;if !file.starts_with(root)||file.extension().and_then(|x|x.to_str())!=Some("json")||fs::metadata(&file).map_err(|e|e.to_string())?.len()>2_000_000{return Err("Choose saved notes.json under exports/singing (up to2MB).".into());}serde_json::from_slice(&fs::read(file).map_err(|e|e.to_string())?).map_err(|e|e.to_string())}
#[cfg(test)]mod builder_note_tests{use super::*;
 #[test]fn edited_notes_reject_invalid_values_before_launch(){assert!(validate_builder_notes(&[],1.).is_ok());assert!(validate_builder_notes(&[serde_json::json!([0.,1.,60,0.5])],1.).is_ok());for note in [serde_json::json!([0.,2.,60,0.5]),serde_json::json!([0.,1.,128,0.5]),serde_json::json!([0.,1.,60,2.]),serde_json::json!([true,1.,60,0.5])]{assert!(validate_builder_notes(&[note],1.).is_err());}}
}

#[cfg(test)]
mod local_cover_folder_tests{
 use super::*;
 #[test]
 fn local_scan_filters_extensions_never_recurses_and_import_rejects_strangers(){
  let dir=std::env::temp_dir().join(format!("mana-local-cover-{}-{}",std::process::id(),
   std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
  fs::create_dir_all(dir.join("nested")).unwrap();
  fs::write(dir.join("song.wav"),vec![2u8;2048]).unwrap();
  fs::write(dir.join("also.MP3"),vec![3u8;2048]).unwrap();
  fs::write(dir.join("ignore.txt"),vec![4u8;2048]).unwrap();
  fs::write(dir.join("nested").join("secret.wav"),vec![5u8;2048]).unwrap();
  let tracks=local_cover_files(&dir).unwrap();
  assert_eq!(tracks.len(),2);
  assert!(tracks.iter().all(|(_,name)|name.ends_with(".wav")||name.ends_with(".MP3")));
  assert!(singing_import_folder_track(dir.to_string_lossy().to_string(),
   dir.join("nested/secret.wav").to_string_lossy().to_string()).is_err());
  assert!(singing_import_folder_track(dir.to_string_lossy().to_string(),
   dir.join("ignore.txt").to_string_lossy().to_string()).is_err());
  fs::remove_dir_all(dir).unwrap();
 }
}

#[tauri::command]
pub async fn japanese_library(app:tauri::AppHandle,pick:Option<String>)->Result<serde_json::Value,String>{
    let root=Path::new("C:/AI/ManaAI-CV-2");
    let script=app.path().resolve("scripts/remote_anime_library.py",tauri::path::BaseDirectory::Resource)
        .ok().filter(|p|p.is_file()).unwrap_or_else(||root.join("scripts/remote_anime_library.py"));
    tauri::async_runtime::spawn_blocking(move ||{
        let mut cmd=Command::new(root.join("data/music-tools/Scripts/python.exe"));
        cmd.args(["-I","-B"]).arg(script);
        if let Some(key)=pick {
            if key.len()!=64||!key.bytes().all(|b|b.is_ascii_hexdigit()){return Err("Invalid library selection.".to_string());}
            cmd.arg(key);
        }
        #[cfg(windows)] {use std::os::windows::process::CommandExt;cmd.creation_flags(0x08000000);}
        let result=cmd.output().map_err(|_|"Cannot start library reader.".to_string())?;
        if !result.status.success(){return Err("Library import failed. Check account, playlist, recording size and disk reserve.".to_string());}
        serde_json::from_slice(&result.stdout).map_err(|_|"Invalid library response.".to_string())
    }).await.map_err(|e|e.to_string())?
}
