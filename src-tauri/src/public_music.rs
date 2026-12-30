//! Import audio only from public download links that work anonymously without payment or login.
//! Requests are anonymous: no cookies, credentials, subscriptions or payment flows.
use serde_json::json;
use sha2::{Digest, Sha256};
use std::{net::IpAddr, process::{Command, Stdio}, fs, io::{Cursor, Read, Write}, path::Path};
use tauri::Manager;
use zip::ZipArchive;

const PAGE_LIMIT: usize = 8_000_000;
const AUDIO_LIMIT: usize = 64_000_000;

fn public_https(raw: &str) -> Result<tauri::Url, String> {
    if raw.len() > 2048 { return Err("Music source URL is too long.".into()); }
    let url = tauri::Url::parse(raw).map_err(|_| "Invalid music source URL.")?;
    if url.scheme() != "https" || url.host_str().is_none()
        || !url.username().is_empty() || url.password().is_some()
        || url.fragment().is_some()
    {
        return Err("Only public HTTPS music pages are supported.".into());
    }
    let host = url.host_str().unwrap_or_default().trim_end_matches('.').to_ascii_lowercase();
    let ip_host = host.trim_start_matches('[').trim_end_matches(']');
    if host == "localhost" || host.ends_with(".localhost") || host.ends_with(".local")
        || host.ends_with(".lan") || host.ends_with(".home.arpa")
        || host.ends_with(".internal") || host == "metadata.google.internal"
        || ip_host.parse::<IpAddr>().is_ok()
    {
        return Err("This is not a public music source.".into());
    }
    Ok(url)
}

fn fetch(url: &str, limit: usize) -> Result<Vec<u8>, String> {
    let mut command = Command::new("curl.exe");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let max_size = limit.to_string();
    let output = command.args([
        "--disable", "--fail", "--silent", "--show-error",
        // Public download endpoints commonly redirect to a CDN/object-storage URL.
        // Follow only HTTPS redirects and cap the chain to avoid downgrade loops.
        "--location", "--max-redirs", "5", "--proto", "=https", "--proto-redir", "=https",
        "--connect-timeout", "8", "--max-time", "60", "--max-filesize",
        &max_size, "--noproxy", "*", url,
    ]).stdin(Stdio::null()).output()
      .map_err(|_| "Could not start the public music download client.")?;
    if !output.status.success() || output.stdout.is_empty() || output.stdout.len() > limit {
        return Err("The source did not provide an accessible public download. Paid, login-only and unavailable files are skipped.".into());
    }
    Ok(output.stdout)
}

fn text_only(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut inside = false;
    for ch in html.chars() {
        match ch {
            '<' => inside = true,
            '>' => { inside = false; out.push(' '); },
            _ if !inside => out.push(ch),
            _ => {}
        }
    }
    out.replace("&nbsp;", " ").replace("&#39;", "'")
        .replace("&#36;", "$").replace("&#x24;", "$").replace("&dollar;", "$")
        .replace("&euro;", "€").replace("&pound;", "£")
        .replace("&amp;", "&").replace("&quot;", "\"")
}

fn attribute(tag: &str, name: &str) -> Option<String> {
    let lower = tag.to_ascii_lowercase();
    let bytes = lower.as_bytes();
    let mut cursor = 0usize;
    while let Some(relative) = lower[cursor..].find(name) {
        let start = cursor + relative;
        let boundary = start == 0 || bytes[start - 1].is_ascii_whitespace() || bytes[start - 1] == b'<';
        let mut at = start + name.len();
        if !boundary {
            cursor = at;
            continue;
        }
        while bytes.get(at).is_some_and(|b| b.is_ascii_whitespace()) { at += 1; }
        if bytes.get(at) != Some(&b'=') {
            cursor = at;
            continue;
        }
        at += 1;
        while bytes.get(at).is_some_and(|b| b.is_ascii_whitespace()) { at += 1; }
        let quote = *bytes.get(at)?;
        if quote == b'"' || quote == b'\'' {
            at += 1;
            let tail = tag.get(at..)?;
            let finish = tail.find(quote as char)? + at;
            return Some(tag[at..finish].replace("&amp;", "&"));
        }
        let finish = tag.get(at..)?.find(|ch: char| ch.is_whitespace() || ch == '>')? + at;
        return Some(tag[at..finish].replace("&amp;", "&"));
    }
    None
}

fn public_download_context(value: &str) -> bool {
    let s = text_only(value).to_ascii_lowercase().replace('\n', " ").replace('\r', " ").replace('\t', " ");
    let download = s.contains("download");
    let paid = ["premium", "paid", "buy now", "purchase", "subscribe",
        "subscription", "members only", "member-only", "checkout", "paywall", "payment required",
        "price:", "usd", "php", "eur", "gbp", "$", "€", "£", "₱"].iter().any(|term| s.contains(term));
    download && !paid
}



fn direct_audio_path(url: &tauri::Url) -> bool {
    let path = url.path().to_ascii_lowercase();
    [".mp3", ".ogg", ".flac", ".wav", ".m4a"].iter().any(|ext| path.ends_with(ext))
}

fn audio_signature(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(b"ID3") || (bytes.len() > 1 && bytes[0] == 0xff && bytes[1] & 0xe0 == 0xe0) {
        Some("mp3")
    } else if bytes.starts_with(b"OggS") { Some("ogg") }
    else if bytes.starts_with(b"fLaC") { Some("flac") }
    else if bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WAVE" { Some("wav") }
    else if bytes.len() > 12 && &bytes[4..8] == b"ftyp" { Some("m4a") }
    else { None }
}

fn downloadable_links(page: &str, base: &tauri::Url) -> Vec<(String, String)> {
    let lower = page.to_ascii_lowercase();
    let mut cursor = 0usize;
    let mut found: Vec<(String, String)> = Vec::new();
    while let Some(relative) = lower[cursor..].find("<a") {
        let start = cursor + relative;
        let after_name = start + 2;
        if lower.as_bytes().get(after_name).is_some_and(|b| !b.is_ascii_whitespace() && *b != b'>') {
            cursor = after_name;
            continue;
        }
        let Some(tag_end_rel) = lower[start..].find('>') else { break };
        let tag_end = start + tag_end_rel;
        let Some(close_rel) = lower[tag_end + 1..].find("</a>") else { cursor = tag_end + 1; continue };
        let close = tag_end + 1 + close_rel;
        let tag = &page[start..=tag_end];
        let body = &page[tag_end + 1..close];
        let label = text_only(body).trim().to_string();
        
        if let Some(href) = attribute(tag, "href") {
            if let Ok(link) = base.join(&href) {
                let path = link.path().to_ascii_lowercase();
                let action = label.to_ascii_lowercase().contains("download") || path.contains("download")
                    || direct_audio_path(&link);
                let evidence = format!("download {} {}", label, path);
                if action && public_download_context(&evidence) && public_https(link.as_str()).is_ok()
                    && !found.iter().any(|(url, _)| url == link.as_str()) {
                    found.push((link.to_string(), if label.is_empty() { "Public audio download".into() } else { label.chars().take(160).collect() }));
                }
            }
        }
        cursor = close + 4;
        if found.len() >= 12 { break; }
    }
    found
}

fn zip_signature(bytes: &[u8]) -> bool {
    bytes.starts_with(b"PK\x03\x04") || bytes.starts_with(b"PK\x05\x06") || bytes.starts_with(b"PK\\x07\\x08")
}

/// Extract only validated audio entries. Never writes archive paths to disk.
fn import_audio_zip(bytes: Vec<u8>, title: &str, source_url: &str, download_url: &str) -> Result<serde_json::Value, String> {
    const MAX_ENTRIES: usize = 40;
    const MAX_TOTAL_AUDIO: usize = 128_000_000;
    if bytes.len() > AUDIO_LIMIT { return Err("The public ZIP archive exceeds the 64 MB download limit.".into()); }
    let mut archive = ZipArchive::new(Cursor::new(bytes))
        .map_err(|_| "The public download was not a readable ZIP archive.")?;
    if archive.len() == 0 || archive.len() > MAX_ENTRIES {
        return Err("The ZIP archive must contain between 1 and 40 entries.".into());
    }
    let mut total = 0usize;
    let mut imported: Vec<serde_json::Value> = Vec::new();
    for index in 0..archive.len() {
        let mut entry = archive.by_index(index)
            .map_err(|_| "A ZIP entry could not be read safely.")?;
        if entry.is_dir() || entry.enclosed_name().is_none() { continue; }
        // Own the archive filename before taking a mutable borrow to read the entry.
        let entry_name = entry.name().rsplit('/').next().unwrap_or("Song").trim().to_string();
        if entry_name.is_empty() { continue; }
        let mut audio = Vec::new();
        entry.by_ref().take((AUDIO_LIMIT + 1) as u64).read_to_end(&mut audio)
            .map_err(|_| "A ZIP audio entry could not be extracted.")?;
        if audio.len() > AUDIO_LIMIT || total.saturating_add(audio.len()) > MAX_TOTAL_AUDIO {
            return Err("The ZIP archive's extracted audio exceeds the safety limit.".into());
        }
        let Some(_) = audio_signature(&audio) else { continue; };
        if audio.len() < 2048 { continue; }
        total += audio.len();
        let label = Path::new(&entry_name).file_stem().and_then(|s| s.to_str()).unwrap_or("Song");
        let song_title = format!("{} - {}", title.trim(), label).chars().take(180).collect::<String>();
        imported.push(import_bytes(audio, &song_title, source_url, download_url)?);
    }
    if imported.is_empty() {
        return Err("The ZIP archive contained no supported audio tracks (MP3, OGG, FLAC, WAV or M4A).".into());
    }
    let mut first = imported.remove(0);
    first["archiveSongs"] = json!(imported.len() + 1);
    first["archiveAdditionalSongs"] = json!(imported.len());
    first["archiveNote"] = json!("Only audio entries were extracted; archive paths and non-audio files were ignored.");
    Ok(first)
}

fn safe_download_stem(title: &str) -> String {
    let stem: String = title.trim().chars()
        .filter(|ch| ch.is_alphanumeric() || matches!(ch, ' ' | '-' | '_' | '(' | ')'))
        .take(90).collect();
    let stem = stem.trim().trim_matches('.');
    if stem.is_empty() { "Mana song".into() } else { stem.to_string() }
}

fn import_bytes(bytes: Vec<u8>, title: &str, source_url: &str, download_url: &str) -> Result<serde_json::Value, String> {
    let extension = audio_signature(&bytes).ok_or("The public download was not a supported audio file.")?;
    if bytes.len() < 2048 || bytes.len() > AUDIO_LIMIT {
        return Err("Choose a public audio file between 2 KB and 64 MB.".into());
    }
    let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| e.to_string())?.as_nanos();
    let project_root = Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent().ok_or("Could not locate Mana's project folder.")?;
    let download_dir = project_root.join("public").join("downloaded-songs");
    fs::create_dir_all(&download_dir).map_err(|e| format!("Could not create public\\downloaded-songs: {e}"))?;
    let download_path = download_dir.join(format!("{}-{stamp}.{extension}", safe_download_stem(title)));
    fs::write(&download_path, &bytes).map_err(|e| format!("Could not save the public song: {e}"))?;

    let id = format!("public-{stamp}");
    let temp = std::env::temp_dir().join(format!("mana-{id}.{extension}"));
    let mut file = fs::OpenOptions::new().write(true).create_new(true).open(&temp)
        .map_err(|e| e.to_string())?;
    let write_result = file.write_all(&bytes);
    drop(file);
    write_result.map_err(|e| e.to_string())?;
    let result = crate::singing::import_track(temp.to_string_lossy().into_owned(), false);
    let _ = fs::remove_file(&temp);
    let mut audio = result?;
    let name = title.trim().chars().filter(|ch| !ch.is_control()).take(100).collect::<String>();
    let name = if name.is_empty() { "Public music download".to_string() } else { name };
    audio["name"] = json!(name);
    audio["downloadedPath"] = json!(download_path.to_string_lossy().to_string());
    let path = Path::new(audio["path"].as_str().ok_or("Missing imported audio path.")?)
        .with_file_name("credits.json");
    let credits = json!({
        "title": name, "sourcePage": source_url, "downloadUrl": download_url,
        "downloadBasis": "Source page exposed a public download link; fetched anonymously without cookies, credentials or payment.",
        "sha256": format!("{:x}", Sha256::digest(&bytes)),
        "commercialUse": "Not asserted or granted by this importer."
    });
    fs::write(path, credits.to_string()).map_err(|e| e.to_string())?;
    Ok(audio)
}

#[tauri::command]
pub async fn public_music_import(url: String, title: Option<String>, evidence: Option<String>, allow_archive: Option<bool>) -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let page_url = public_https(&url)?;
        let evidence = evidence.unwrap_or_default();
        let allow_archive = allow_archive.unwrap_or(false);
        let page = fetch(page_url.as_str(), AUDIO_LIMIT)?;
        if zip_signature(&page) {
            if !allow_archive { return Err("This result is an audio archive, not a verified single song. Archives are skipped to avoid unrelated or instrumental tracks.".into()); }
            let name = title.as_deref().filter(|s| !s.trim().is_empty()).unwrap_or("Public music archive");
            if !public_download_context(&format!("download {}", evidence)) {
                return Err("A ZIP archive needs a public download listing. Paid or unclear sources are skipped.".into());
            }
            return import_audio_zip(page, name, page_url.as_str(), page_url.as_str());
        }
        if audio_signature(&page).is_some() {
            let direct_file = direct_audio_path(&page_url);
            let listed = public_download_context(&evidence);
            let no_paid_requirement = public_download_context(&format!("download {}", evidence));
            if !no_paid_requirement || (!direct_file && !listed) {
                return Err("A direct audio URL needs a public download listing. Paid or unclear sources are skipped.".into());
            }
            let name = title.as_deref().filter(|s| !s.trim().is_empty()).unwrap_or("Public music download");
            return import_bytes(page, name, page_url.as_str(), page_url.as_str());
        }
        // Some legitimate catalog pages contain several megabytes of scripts and
        // embedded metadata. Inspect a bounded prefix for ordinary download anchors
        // instead of rejecting the entire source page. Audio and ZIP payloads were
        // already signature-checked above and retain their separate AUDIO_LIMIT.
        let html = String::from_utf8_lossy(&page[..page.len().min(PAGE_LIMIT)]);
        let candidates = downloadable_links(&html, &page_url);
        if candidates.is_empty() {
            return Err("No public audio download link was found. Listening pages, paid sources and login-only downloads are skipped.".into());
        }
        let mut last_error = "No downloadable audio was available.".to_string();
        for (download_url, label) in candidates {
            match fetch(&download_url, AUDIO_LIMIT) {
                Ok(bytes) => {
                    let name = title.as_deref().filter(|s| !s.trim().is_empty()).unwrap_or(&label);
                    if zip_signature(&bytes) {
                        if !allow_archive { last_error = "The download is a multi-track archive, not a verified single song. Archives are skipped.".into(); continue; }
                        return import_audio_zip(bytes, name, page_url.as_str(), &download_url);
                    }
                    if audio_signature(&bytes).is_none() {
                        last_error = "The advertised download did not return audio or a supported ZIP archive.".into();
                        continue;
                    }
                    return import_bytes(bytes, name, page_url.as_str(), &download_url);
                }
                Err(error) => last_error = error,
            }
        }
        Err(last_error)
    }).await.map_err(|e| e.to_string())?
}


/// Download audio from a public YouTube video for a user-directed personal cover workflow.
/// yt-dlp is fetched from its official release endpoint on first use; FFmpeg is Mana's
/// existing local installation. Playlists are deliberately disabled.
#[tauri::command]
pub async fn youtube_audio_import(app: tauri::AppHandle, url: String, title: Option<String>) -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let parsed = tauri::Url::parse(&url).map_err(|_| "Enter a valid YouTube video URL.")?;
        let host = parsed.host_str().unwrap_or_default().trim_start_matches("www.").to_ascii_lowercase();
        if parsed.scheme() != "https" || !matches!(host.as_str(), "youtube.com" | "m.youtube.com" | "music.youtube.com" | "youtu.be")
            || parsed.username() != "" || parsed.password().is_some()
        {
            return Err("Only public YouTube video URLs are supported.".into());
        }
        let app_dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("tools");
        fs::create_dir_all(&app_dir).map_err(|e| format!("Cannot prepare the YouTube audio helper: {e}"))?;
        let extractor = app_dir.join("yt-dlp.exe");
        if !extractor.is_file() {
            let mut download = Command::new("curl.exe");
            #[cfg(windows)] { use std::os::windows::process::CommandExt; download.creation_flags(0x08000000); }
            let result = download.args(["--disable", "--fail", "--location", "--silent", "--show-error",
                "--connect-timeout", "10", "--max-time", "120", "--max-filesize", "30000000",
                "--noproxy", "*", "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe",
                "--output"]).arg(&extractor).stdin(Stdio::null()).output()
                .map_err(|e| format!("Could not start the YouTube helper download: {e}"))?;
            if !result.status.success() || !extractor.is_file() {
                let _ = fs::remove_file(&extractor);
                return Err("Could not install yt-dlp from its official GitHub release. Check internet access and retry.".into());
            }
        }
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).parent().ok_or("Could not locate Mana's project folder.")?;
        let folder = root.join("public").join("downloaded-songs");
        fs::create_dir_all(&folder).map_err(|e| format!("Could not create public\\downloaded-songs: {e}"))?;
        let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH)
            .map_err(|e| e.to_string())?.as_nanos();
        let stem = safe_download_stem(title.as_deref().unwrap_or("YouTube song"));
        let output_template = folder.join(format!("{stem}-{stamp}.%(ext)s"));
        let ffmpeg = Path::new(r"C:\AI\Applio\ffmpeg.exe");
        if !ffmpeg.is_file() { return Err("Mana's local FFmpeg is missing at C:\\AI\\Applio\\ffmpeg.exe.".into()); }
        let mut command = Command::new(&extractor);
        command.args(["--no-playlist", "--extract-audio", "--audio-format", "mp3",
            "--audio-quality", "0", "--ffmpeg-location"])
            .arg(ffmpeg)
            .args(["--no-progress", "--no-warnings", "--no-call-home", "--print", "after_move:filepath", "--output"])
            .arg(&output_template).arg(parsed.as_str())
            .stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
        #[cfg(windows)] { use std::os::windows::process::CommandExt; command.creation_flags(0x08000000); }
        let output = command.output().map_err(|e| format!("Could not start YouTube audio extraction: {e}"))?;
        if !output.status.success() {
            let detail = String::from_utf8_lossy(&output.stderr).chars().take(700).collect::<String>();
            return Err(format!("YouTube audio extraction failed: {detail}"));
        }
        let printed = String::from_utf8_lossy(&output.stdout);
        let downloaded = printed.lines().rev().map(str::trim).find(|line| !line.is_empty())
            .map(|line| Path::new(line)).ok_or("yt-dlp did not report the downloaded audio file.")?.to_path_buf();
        if !downloaded.is_file() || downloaded.extension().and_then(|v| v.to_str()) != Some("mp3") {
            return Err("YouTube extraction did not produce the expected MP3 file.".into());
        }
        let meta = downloaded.metadata().map_err(|e| e.to_string())?;
        if meta.len() < 2048 || meta.len() > AUDIO_LIMIT as u64 {
            let _ = fs::remove_file(&downloaded);
            return Err("The extracted YouTube audio must be between 2 KB and 64 MB.".into());
        }
        let imported = crate::singing::import_track(downloaded.to_string_lossy().into_owned(), false)?;
        let mut result = imported;
        result["downloadedPath"] = json!(downloaded.to_string_lossy().to_string());
        result["name"] = json!(title.unwrap_or_else(|| downloaded.file_stem().and_then(|s| s.to_str()).unwrap_or("YouTube song").to_string()));
        Ok(result)
    }).await.map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn public_downloads_pass_but_paid_pages_fail() {
        assert!(public_download_context("Free download MP3"));
        assert!(public_download_context("Download for free"));
        assert!(public_download_context("Download MP3"));
        assert!(!public_download_context("Listening page only"));
        assert!(!public_download_context("Free download · Premium download"));
        assert!(!public_download_context("Free audio, subscribe for full download"));
        assert!(!public_download_context("Download MP3 · PHP 150"));
        assert!(!public_download_context("Download MP3 · &#36;5"));
    }
    #[test]
    fn public_url_requires_https_and_rejects_local_targets() {
        assert!(public_https("https://example.org/music").is_ok());
        assert!(public_https("http://example.org/music").is_err());
        assert!(public_https("https://localhost/music").is_err());
        assert!(public_https("https://127.0.0.1/music").is_err());
        assert!(public_https("https://[::1]/music").is_err());
        assert!(public_https("https://user@example.org/music").is_err());
    }
    #[test]
    fn extracts_public_download_anchors_but_skips_premium_links() {
        let base = tauri::Url::parse("https://music.example.org/album").unwrap();
        let html = r#"<a href = "/song.mp3">Free download MP3</a>
          <a href="/artist">Artist profile</a>
          <a href="/paid.mp3">Premium download</a>
          <a href="https://pay.example.org/file.mp3">Free download · Premium download</a>"#;
        let found = downloadable_links(html, &base);
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].0, "https://music.example.org/song.mp3");
    }
    #[test]
    fn direct_audio_links_require_public_download_evidence() {
        let url = tauri::Url::parse("https://music.example.org/files/song.mp3").unwrap();
        assert!(direct_audio_path(&url));
        let page = tauri::Url::parse("https://music.example.org/song").unwrap();
        assert!(!direct_audio_path(&page));
        assert!(public_download_context("Download MP3 · 4 MB"));
        assert!(!public_download_context("Premium members · download now"));
        assert!(!public_download_context("Listening page only"));
    }
    #[test]
    fn recognizes_zip_signatures_without_treating_them_as_audio() {
        assert!(zip_signature(b"PK\x03\x04archive"));
        assert!(zip_signature(b"PK\x05\x06archive"));
        assert!(!zip_signature(b"ID3\x04\x00"));
        assert!(!zip_signature(b"not a zip"));
    }

    #[test]
    fn recognizes_common_audio_signatures() {
        assert_eq!(audio_signature(b"ID3\x04\x00\x00"), Some("mp3"));
        assert_eq!(audio_signature(b"OggSxxxx"), Some("ogg"));
        assert_eq!(audio_signature(b"fLaCxxxx"), Some("flac"));
        assert_eq!(audio_signature(b"RIFFxxxxWAVE"), Some("wav"));
        assert_eq!(audio_signature(b"xxxxftypM4A  "), Some("m4a"));
        assert_eq!(audio_signature(b"<!doctype html>"), None);
    }
    #[test]
    fn downloaded_song_names_are_safe_for_local_filenames() {
        assert_eq!(safe_download_stem("Artist / Song: Title"), "Artist  Song Title");
        assert_eq!(safe_download_stem(""), "Mana song");
        let safe = safe_download_stem("../secret\\song");
        assert!(!safe.chars().any(|ch| ch == '/' || ch == '\\'));
    }

}
