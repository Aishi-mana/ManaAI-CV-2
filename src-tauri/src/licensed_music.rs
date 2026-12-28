//! No URL, filename or license from the model.
#[path = "opening_search.rs"]
mod opening_search;
use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    fs,
    process::{Command, Stdio},
};

#[derive(Deserialize)]
struct Track {
    id: String,
    title: String,
    file: String,
    sha256: String,
}

fn catalog() -> Vec<Track> {
    serde_json::from_str(include_str!("licensed_singles.json")).expect("bundled singles catalog")
}
fn allowed(v: &Value) -> bool {
    matches!(
        v.as_str(),
        Some(
            "https://creativecommons.org/licenses/by/3.0/"
                | "http://creativecommons.org/licenses/by/3.0/"
        )
    )
}
fn fetch(url: &str, limit: usize) -> Result<Vec<u8>, String> {
    let mut cmd = Command::new("curl.exe");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    let out = cmd
        .args([
            "--disable",
            "--fail",
            "--silent",
            "--proto",
            "=https",
            "--connect-timeout",
            "6",
            "--max-time",
            "45",
            "--max-filesize",
            &limit.to_string(),
            url,
        ])
        .stdin(Stdio::null())
        .output()
        .map_err(|e| e.to_string())?;
    if !out.status.success() || out.stdout.len() > limit {
        return Err("Internet Archive request failed. No recording accepted.".into());
    }
    Ok(out.stdout)
}
fn metadata(url: &str) -> Result<Value, String> {
    serde_json::from_slice(&fetch(url, 1_048_576)?).map_err(|_| "Invalid archive response.".into())
}
fn discover() -> Result<Vec<Value>, String> {
    let data=metadata("https://archive.org/advancedsearch.php?q=creator%3A%22Josh%20Woodward%22%20AND%20identifier%3Ajamendo-*&fl%5B%5D=identifier,title,licenseurl&rows=100&output=json")?;
    let docs = data["response"]["docs"]
        .as_array()
        .ok_or("Missing archive results.")?;
    let matches=catalog().into_iter().filter(|t|docs.iter().any(|d|d["identifier"]==t.id&&d["title"]==t.title&&allowed(&d["licenseurl"])))
 .map(|t|json!({"id":t.id,"title":t.title,"url":format!("https://archive.org/details/{}",t.id)})).collect::<Vec<_>>();
    if matches.is_empty() {
        return Err("No matching CC BY singles returned by Internet Archive.".into());
    }
    Ok(matches)
}
fn verify(t: &Track, data: &Value) -> Result<String, String> {
    let m = &data["metadata"];
    let album = t.id.strip_prefix("jamendo-").ok_or("Unknown album.")?;
    if m["identifier"] != t.id
        || m["creator"] != "Josh Woodward"
        || m["title"] != t.title
        || m["source"] != format!("https://www.jamendo.com/album/{album}")
        || !allowed(&m["licenseurl"])
        || !data["files"].as_array().is_some_and(|files| {
            files
                .iter()
                .any(|f| f["name"] == t.file && f["source"] == "original")
        })
    {
        return Err("Recording or CC BY 3.0 metadata changed. Import stopped.".into());
    }
    let host = data["d1"].as_str().ok_or("No archive host.")?;
    let dir = data["dir"].as_str().ok_or("No archive directory.")?;
    if !host.ends_with(".archive.org")
        || !host
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'.' || b == b'-')
        || !dir.ends_with(&format!("/items/{}", t.id))
        || !dir
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'/' || b == b'-')
    {
        return Err("Unexpected archive location.".into());
    }
    Ok(format!(
        "https://{host}{dir}/{}",
        t.file.replace(' ', "%20")
    ))
}
const FAIR_ID: &str = "commons-scarborough-fair";
const FAIR_TITLE: &str =
    "Scarborough Fair · traditional, sung by Makemi (English · also in WorldEnd)";
const FAIR_PAGE: &str = "https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg";
const FAIR_FILE: &str = "https://upload.wikimedia.org/wikipedia/commons/a/a4/Scarborough_Fair.ogg";
const FAIR_DIGEST: &str = "893e7bf9920fa1e05b0893191c04fec062e5b7ab6c313e3d265de82111d7643a";

fn check_fair_page() -> Result<(), String> {
    let page = fetch(FAIR_PAGE, 2_000_000)?;
    let html = String::from_utf8_lossy(&page);
    if !html.contains(FAIR_FILE)
        || !html.contains("creativecommons.org/licenses/by-sa/3.0/")
        || !html.contains("Makemi")
    {
        return Err("Scarborough Fair source or license changed. Import stopped.".into());
    }
    Ok(())
}

fn import(id: String, pairs: Option<Vec<[String; 2]>>) -> Result<Value, String> {
    if id.starts_with("op") {
        return opening_search::import(&id, pairs);
    }
    if id == FAIR_ID {
        check_fair_page()?;
        let bytes = fetch(FAIR_FILE, 5_000_000)?;
        return import_verified(&id, FAIR_TITLE, "ogg", FAIR_DIGEST, bytes);
    }
    let t = catalog()
        .into_iter()
        .find(|t| t.id == id)
        .ok_or("Unreviewed recording.")?;
    let data = metadata(&format!("https://archive.org/metadata/{id}"))?;
    let bytes = fetch(&verify(&t, &data)?, 16_000_000)?;
    import_verified(&id, &t.title, "mp3", &t.sha256, bytes)
}
fn import_verified(
    id: &str,
    title: &str,
    extension: &str,
    digest: &str,
    bytes: Vec<u8>,
) -> Result<Value, String> {
    if format!("{:x}", Sha256::digest(&bytes)) != digest {
        return Err("Recording changed since review. Import stopped.".into());
    }
    import_audio(id, title, extension, bytes)
}
fn import_audio(id: &str, title: &str, extension: &str, bytes: Vec<u8>) -> Result<Value, String> {
    let temp = std::env::temp_dir().join(format!("mana-{id}-{}.{extension}", std::process::id()));
    let mut f = fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&temp)
        .map_err(|e| e.to_string())?;
    let written = std::io::Write::write_all(&mut f, &bytes);
    drop(f);
    let result = written.map_err(|e| e.to_string()).and_then(|_| {
        crate::singing::import_track(temp.to_string_lossy().into_owned(), id.starts_with("op"))
    });
    let _ = fs::remove_file(temp);
    let mut audio = result?;
    audio["name"] = json!(title);
    Ok(audio)
}
#[tauri::command]
pub fn opening_search_requested() -> bool {
    std::env::args().any(|a| a == "--find-one-opening")
}
#[tauri::command]
pub async fn licensed_cover_search(
    anime: Option<bool>,
    openings: Option<bool>,
    pairs: Option<Vec<[String; 2]>>,
) -> Result<Vec<Value>, String> {
    if openings == Some(true) {
        return tauri::async_runtime::spawn_blocking(move || opening_search::search(pairs))
            .await
            .map_err(|e| e.to_string())?;
    }
    if anime == Some(true) {
        return tauri::async_runtime::spawn_blocking(|| {
            check_fair_page()?;
            Ok(vec![
                json!({"id":FAIR_ID,"title":FAIR_TITLE,"url":FAIR_PAGE}),
            ])
        })
        .await
        .map_err(|e| e.to_string())?;
    }
    tauri::async_runtime::spawn_blocking(discover)
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn licensed_cover_import(
    id: String,
    pairs: Option<Vec<[String; 2]>>,
) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || import(id, pairs))
        .await
        .map_err(|e| e.to_string())?
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_unreviewed_or_changed_sources() {
        assert!(import("https://example.org/track".into(), None).is_err());
        let t = &catalog()[0];
        let mut data = json!({"metadata":{"identifier":t.id,"creator":"Josh Woodward","title":t.title,"source":"https://www.jamendo.com/album/125536","licenseurl":"https://creativecommons.org/licenses/by/3.0/"},"files":[{"name":t.file,"source":"original"}],"d1":"ia123.archive.org","dir":"/0/items/jamendo-125536"});
        assert!(verify(t, &data).is_ok());
        data["d1"] = json!("other.test");
        assert!(verify(t, &data).is_err());
        data["d1"] = json!("ia123.archive.org");
        for license in ["by-nd", "by-nc", "by-sa", "unknown"] {
            data["metadata"]["licenseurl"] = json!(format!(
                "https://creativecommons.org/licenses/{license}/3.0/"
            ));
            assert!(verify(t, &data).is_err());
        }
    }
    #[test]
    #[ignore = "uses Internet Archive and imports a real recording"]
    fn live_import() {
        let fair = import(FAIR_ID.into(), None).unwrap();
        assert!((fair["seconds"].as_f64().unwrap() - 167.5).abs() < 0.1);
        let tracks = discover().unwrap();
        let audio = import(tracks[0]["id"].as_str().unwrap().into(), None).unwrap();
        assert!(audio["seconds"].as_f64().unwrap() > 30.);
        println!("{} eligible, {}", tracks.len(), audio);
    }
}
