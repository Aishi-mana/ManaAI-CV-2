use serde::{Deserialize, Serialize};
use std::{path::Path, process::{Command, Stdio}, thread, time::Duration};

const SEARCH_URL: &str = "http://127.0.0.1:8879/search";

#[derive(Serialize)]
pub struct WebSource {
    url: String,
    title: String,
    snippets: Vec<String>,
}

fn web_url(raw: &str) -> Result<tauri::Url, String> {
    let url = tauri::Url::parse(raw).map_err(|_| "Invalid source link.")?;
    if !matches!(url.scheme(), "https" | "http")
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return Err("Invalid source link.".into());
    }
    Ok(url)
}

fn search_once(query: &str, videos: bool, music: bool) -> Result<Vec<WebSource>, String> {
    let mut command = Command::new("curl.exe");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let mut args = vec![
        "--disable".to_string(),
        "--silent".to_string(),
        "--fail".to_string(),
        "--max-time".to_string(),
        "20".to_string(),
        "--connect-timeout".to_string(),
        "3".to_string(),
        "--max-filesize".to_string(),
        "1048576".to_string(),
        "--noproxy".to_string(),
        "*".to_string(),
        "--get".to_string(),
        "--data-urlencode".to_string(),
        format!("q={query}"),
        "--data-urlencode".to_string(),
        "format=json".to_string(),
    ];
    if videos {
        args.extend(["--data-urlencode".into(), "engines=youtube".into()]);
    } else {
        // Music discovery must use the same known-working general index as normal web search.
        // Omitting categories lets SearXNG apply its default category set, which can be empty
        // on a customized local instance even while /search?q=...&format=json works.
        args.extend(["--data-urlencode".into(), "categories=general".into()]);
    }
    args.push(SEARCH_URL.to_string());
    let output = command
        .args(args)
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .output()
        .map_err(|_| "Could not start the Windows web search client.")?;
    if output.status.code() == Some(7) {
        return Err("Local SearXNG is stopped.".into());
    }
    if !output.status.success() {
        return Err("Local SearXNG could not return search results. Check that it is running with JSON search enabled.".into());
    }
    if music { parse_music_sources(&output.stdout) } else { parse_sources(&output.stdout, videos) }
}


fn start_local_search() -> Result<(), String> {
    let project_root = Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .ok_or("Could not locate Mana's project folder.")?;
    let compose = project_root.join("tools").join("searxng").join("compose.yml");
    if !compose.is_file() {
        return Err("Mana's local search configuration is missing. Restore tools/searxng/compose.yml.".into());
    }
    let output = Command::new("docker.exe")
        .args(["compose", "-f"])
        .arg(&compose)
        .args(["up", "-d"])
        .stdin(Stdio::null())
        .output()
        .map_err(|_| "Docker Desktop is unavailable. Start Docker Desktop, then retry music search.")?;
    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr).chars().take(500).collect::<String>();
        return Err(format!("Could not start Mana's local search service. Start Docker Desktop and check its status. {detail}"));
    }
    Ok(())
}

fn search(query: &str, videos: bool) -> Result<Vec<WebSource>, String> {
    match search_once(query, videos, false) {
        Err(error) if error == "Local SearXNG is stopped." => {
            start_local_search()?;
            for attempt in 0..15 {
                match search_once(query, videos, false) {
                    Ok(results) => return Ok(results),
                    Err(error) if error == "Local SearXNG is stopped." && attempt < 14 => {
                        thread::sleep(Duration::from_secs(1));
                    }
                    Err(error) => return Err(error),
                }
            }
            Err("Mana's local search service did not become ready. Check Docker Desktop.".into())
        }
        result => result,
    }
}

fn parse_sources(body: &[u8], videos: bool) -> Result<Vec<WebSource>, String> {
    #[derive(Deserialize)]
    struct SearchResult {
        url: String,
        #[serde(default)]
        title: Option<String>,
        #[serde(default)]
        content: Option<String>,
    }
    #[derive(Deserialize)]
    struct Response {
        results: Vec<SearchResult>,
    }
    let response: Response =
        serde_json::from_slice(body).map_err(|_| "Unexpected local SearXNG response.")?;
    let mut seen = std::collections::HashSet::new();
    Ok(response
        .results
        .into_iter()
        .filter_map(|result| {
            let url = web_url(&result.url).ok()?;
            let snippet: String = result
                .content
                .unwrap_or_default()
                .trim()
                .chars()
                .take(850)
                .collect();
            if (snippet.is_empty() && !videos)
                || url.as_str().len() > 2048
                || !seen.insert(url.to_string())
            {
                return None;
            }
            let title = result
                .title
                .as_deref()
                .map(str::trim)
                .filter(|t| !t.is_empty())
                .unwrap_or(url.host_str()?)
                .chars()
                .take(200)
                .collect();
            Some(WebSource {
                url: url.to_string(),
                title,
                snippets: if snippet.is_empty() {
                    vec![]
                } else {
                    vec![snippet]
                },
            })
        })
        .take(if videos { 10 } else { 5 })
        .collect())
}


/// Music discovery accepts title-only SearXNG results and returns a wider pool.
/// The existing general search parser remains unchanged for other app features.
fn parse_music_sources(body: &[u8]) -> Result<Vec<WebSource>, String> {
    #[derive(Deserialize)]
    struct SearchResult {
        url: String,
        #[serde(default)]
        title: Option<String>,
        #[serde(default)]
        content: Option<String>,
    }
    #[derive(Deserialize)]
    struct Response { results: Vec<SearchResult> }
    let response: Response = serde_json::from_slice(body)
        .map_err(|_| "Unexpected local SearXNG response during music discovery.")?;
    let mut seen = std::collections::HashSet::new();
    Ok(response.results.into_iter().filter_map(|result| {
        let mut url = web_url(&result.url).ok()?;
        // Some SearXNG engines still publish legacy HTTP result URLs. Try the equivalent HTTPS endpoint.
        if url.scheme() == "http" && url.set_scheme("https").is_err() { return None; }
        if url.scheme() != "https" || url.as_str().len() > 2048 || !seen.insert(url.to_string()) {
            return None;
        }
        let title = result.title.as_deref().map(str::trim).filter(|s| !s.is_empty())
            .unwrap_or(url.host_str()?).chars().take(200).collect::<String>();
        let snippet = result.content.unwrap_or_default().trim().chars().take(850).collect::<String>();
        Some(WebSource { url: url.to_string(), title,
            snippets: if snippet.is_empty() { vec![] } else { vec![snippet] } })
    }).take(20).collect())
}

fn search_music(query: &str) -> Result<Vec<WebSource>, String> {
    match search_once(query, false, true) {
        Err(error) if error == "Local SearXNG is stopped." => {
            start_local_search()?;
            for attempt in 0..15 {
                match search_once(query, false, true) {
                    Ok(results) => return Ok(results),
                    Err(error) if error == "Local SearXNG is stopped." && attempt < 14 =>
                        thread::sleep(Duration::from_secs(1)),
                    Err(error) => return Err(error),
                }
            }
            Err("Mana's local search service did not become ready. Check Docker Desktop.".into())
        }
        result => result,
    }
}

#[tauri::command]
pub async fn search_public_music(query: String) -> Result<Vec<WebSource>, String> {
    let query = query.trim();
    if query.is_empty() || query.chars().count() > 600 || query.split_whitespace().count() > 75 {
        return Err("Enter a music search of up to 600 characters and 75 words.".into());
    }
    let query = query.to_owned();
    tauri::async_runtime::spawn_blocking(move || search_music(&query))
        .await.map_err(|_| "Public music search was interrupted.")?
}

#[tauri::command]
pub async fn search_web(query: String, videos: Option<bool>) -> Result<Vec<WebSource>, String> {
    let query = query.trim();
    if query.is_empty() || query.chars().count() > 600 || query.split_whitespace().count() > 75 {
        return Err("Enter a question of up to 600 characters and 75 words.".into());
    }
    let query = query.to_owned();
    tauri::async_runtime::spawn_blocking(move || search(&query, videos == Some(true)))
        .await
        .map_err(|_| "Web search was interrupted.")?
}

#[tauri::command]
pub fn open_web_source(url: String) -> Result<(), String> {
    let url = web_url(&url)?;
    Command::new("explorer.exe")
        .arg(url.as_str())
        .spawn()
        .map(|_| ())
        .map_err(|_| "Could not open the source in your browser.".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn video_titles_can_have_empty_snippets() {
        let data =
            br#"{"results":[{"title":"Opening","url":"https://www.youtube.com/watch?v=1"}]}"#;
        assert_eq!(parse_sources(data, true).unwrap().len(), 1);
        assert!(parse_sources(data, false).unwrap().is_empty());
    }
    #[test]
    fn parses_searxng_results_and_excludes_duplicates_unsafe_or_empty_sources() {
        let sources = parse_sources(
            br#"{"results":[
            {"url":"https://example.org/","title":"Example","content":"Evidence"},
            {"url":"javascript:alert(1)","title":"Unsafe","content":"Ignore"},
            {"url":"https://example.net/","title":"Empty","content":null},
            {"url":"https://example.org/","title":"Duplicate","content":"Evidence"}
        ]}"#,
            false,
        )
        .unwrap();
        assert_eq!(sources.len(), 1);
        assert_eq!(sources[0].title, "Example");
    }
    #[test]
    fn music_search_keeps_title_only_https_results_and_returns_more_than_five() {
        let results = (0..24).map(|i| format!(
            r#"{{"url":"https://music{i}.example.org/song","title":"Song {i}","content":""}}"#
        )).collect::<Vec<_>>().join(",");
        let body = format!(r#"{{"results":[{results}]}}"#);
        let parsed = parse_music_sources(body.as_bytes()).unwrap();
        assert_eq!(parsed.len(), 20);
        assert!(parsed.iter().all(|source| source.snippets.is_empty()));
    }

    #[test]
    fn music_search_rejects_http_and_deduplicates_urls() {
        let body = br#"{"results":[
            {"url":"http://music.example.org/song","title":"HTTP","content":"Free download"},
            {"url":"https://music.example.org/song","title":"HTTPS","content":""},
            {"url":"https://music.example.org/song","title":"Duplicate","content":"Free download"}
        ]}"#;
        let parsed = parse_music_sources(body).unwrap();
        assert_eq!(parsed.len(), 1);
        assert_eq!(parsed[0].title, "HTTPS");
    }

}
