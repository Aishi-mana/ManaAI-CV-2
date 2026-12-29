//! Fetch bounded public metadata/lyrics evidence for local music screening.
//! This command never downloads audio, follows redirects, stores pages, or uses credentials.
use serde::Serialize;
use std::{net::IpAddr, process::{Command, Stdio}, time::{SystemTime, UNIX_EPOCH}};

const PAGE_LIMIT: usize = 1_000_000;
const TEXT_LIMIT: usize = 12_000;

#[derive(Serialize)]
pub struct MusicEvidencePage {
    pub url: String,
    pub title: String,
    pub text: String,
    pub fetched_at_unix: u64,
}

fn public_https(raw: &str) -> Result<tauri::Url, String> {
    if raw.len() > 2048 { return Err("Music evidence URL is too long.".into()); }
    let url = tauri::Url::parse(raw).map_err(|_| "Invalid music evidence URL.")?;
    if url.scheme() != "https" || url.host_str().is_none()
        || !url.username().is_empty() || url.password().is_some() || url.fragment().is_some()
    {
        return Err("Only public HTTPS metadata and lyrics pages are supported.".into());
    }
    let host = url.host_str().unwrap_or_default().trim_end_matches('.').to_ascii_lowercase();
    let ip_text = host.trim_start_matches('[').trim_end_matches(']');
    if host == "localhost" || host.ends_with(".localhost") || host.ends_with(".local")
        || host.ends_with(".lan") || host.ends_with(".internal")
        || host.ends_with(".home.arpa") || ip_text.parse::<IpAddr>().is_ok_and(|ip| match ip {
            IpAddr::V4(v) => v.is_private() || v.is_loopback() || v.is_link_local() || v.is_unspecified() || v.is_broadcast(),
            IpAddr::V6(v) => v.is_loopback() || v.is_unique_local() || v.is_unicast_link_local() || v.is_unspecified(),
        })
    {
        return Err("This is not a public music evidence source.".into());
    }
    Ok(url)
}

fn html_title(page: &str) -> Option<String> {
    let lower = page.to_ascii_lowercase();
    let start = lower.find("<title")?;
    let content_start = start + lower[start..].find('>')? + 1;
    let end = lower[content_start..].find("</title>")? + content_start;
    let title = plain_text(&page[content_start..end]);
    let title = title.trim();
    (!title.is_empty()).then(|| title.chars().take(200).collect())
}

fn plain_text(input: &str) -> String {
    let mut output = String::with_capacity(input.len().min(TEXT_LIMIT));
    let mut in_tag = false;
    let mut tag = String::new();
    let mut hidden: Option<String> = None;
    let mut cursor = 0usize;
    let lower = input.to_ascii_lowercase();
    while cursor < input.len() && output.chars().count() < TEXT_LIMIT {
        let ch = input[cursor..].chars().next().unwrap();
        let next = cursor + ch.len_utf8();
        if ch == '<' {
            in_tag = true;
            tag.clear();
        } else if ch == '>' && in_tag {
            let name = tag.trim().trim_start_matches('/').split_whitespace().next()
                .unwrap_or("").trim_end_matches('/').to_ascii_lowercase();
            let closing = tag.trim_start().starts_with('/');
            if closing && hidden.as_deref() == Some(name.as_str()) { hidden = None; }
            if !closing && (name == "script" || name == "style" || name == "noscript" || name == "svg") {
                hidden = Some(name);
            }
            if matches!(name.as_str(), "p" | "div" | "br" | "li" | "tr" | "h1" | "h2" | "h3" | "section") && hidden.is_none() {
                output.push('\n');
            }
            in_tag = false;
        } else if in_tag {
            if tag.len() < 80 { tag.push(ch); }
        } else if hidden.is_none() {
            output.push(ch);
        }
        cursor = next;
    }
    output.replace("&nbsp;", " ").replace("&#39;", "'")
        .replace("&quot;", "\"").replace("&amp;", "&")
        .replace("&lt;", "<").replace("&gt;", ">")
        .split_whitespace().collect::<Vec<_>>().join(" ")
        .chars().take(TEXT_LIMIT).collect()
}

fn fetch_page(url: &tauri::Url) -> Result<Vec<u8>, String> {
    let mut command = Command::new(if cfg!(windows) { "curl.exe" } else { "curl" });
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let max_size = PAGE_LIMIT.to_string();
    let output = command.args([
        "--disable", "--fail", "--silent", "--show-error",
        "--proto", "=https", "--connect-timeout", "5", "--max-time", "20",
        "--max-filesize", &max_size, "--noproxy", "*", url.as_str(),
    ]).stdin(Stdio::null()).output()
        .map_err(|_| "Could not start the public evidence fetch client.")?;
    if !output.status.success() || output.stdout.is_empty() || output.stdout.len() > PAGE_LIMIT {
        return Err("The public evidence page was unavailable or exceeded the 1 MB limit.".into());
    }
    Ok(output.stdout)
}

#[tauri::command]
pub async fn fetch_music_evidence(url: String) -> Result<MusicEvidencePage, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let safe_url = public_https(&url)?;
        let bytes = fetch_page(&safe_url)?;
        let page = String::from_utf8_lossy(&bytes);
        let title = html_title(&page).unwrap_or_else(|| safe_url.host_str().unwrap_or("Public source").to_string());
        let text = plain_text(&page);
        if text.trim().is_empty() {
            return Err("The public page did not contain readable text evidence.".into());
        }
        let fetched_at_unix = SystemTime::now().duration_since(UNIX_EPOCH)
            .map_err(|e| e.to_string())?.as_secs();
        Ok(MusicEvidencePage {
            url: safe_url.to_string(), title, text, fetched_at_unix,
        })
    }).await.map_err(|_| "Music evidence retrieval was interrupted.")?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_public_https_pages_are_accepted() {
        assert!(public_https("https://lyrics.example.org/song").is_ok());
        for url in [
            "http://lyrics.example.org/song", "https://localhost/song",
            "https://127.0.0.1/song", "https://10.0.0.4/song",
            "https://192.168.1.2/song", "https://[::1]/song",
            "https://user@example.org/song", "https://example.org/song#lyrics",
        ] { assert!(public_https(url).is_err(), "{url}"); }
    }

    #[test]
    fn extracts_title_and_visible_text_without_script_or_style_content() {
        let html = "<html><head><title>Song &amp; Artist</title><style>.x{}</style></head><body><h1>Song</h1><script>ignore me</script><p>Clean lyrics evidence</p></body></html>";
        assert_eq!(html_title(html).as_deref(), Some("Song & Artist"));
        let text = plain_text(html);
        assert!(text.contains("Clean lyrics evidence"));
        assert!(!text.contains("ignore me"));
        assert!(!text.contains(".x{}"));
    }

    #[test]
    fn visible_text_is_bounded() {
        assert!(plain_text(&format!("<p>{}</p>", "a".repeat(TEXT_LIMIT * 2))).len() <= TEXT_LIMIT);
    }
}
