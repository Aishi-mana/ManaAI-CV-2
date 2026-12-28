//! Targeted, fail-closed importer for English opening discovery.
use super::{fetch, import_audio, metadata};
use serde_json::{json, Value};
use sha1::Sha1;
use sha2::{Digest, Sha256};

const PICKS: [(&str, &str); 3] = [
    ("The Day", "My Hero Academia"),
    ("Guren no Yumiya", "Attack on Titan"),
    ("ADAMAS", "Sword Art Online"),
];
const LICENSE: &str = "https://creativecommons.org/licenses/by/4.0/";
fn valid_id(id: &str) -> bool {
    (1..=100).contains(&id.len())
        && id
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"-_".contains(&c))
}
fn words(s: &str) -> String {
    s.split(|c: char| !c.is_alphanumeric())
        .filter(|x| !x.is_empty())
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}
fn target(title: &str, picks: &[(&str, &str)]) -> Option<usize> {
    let t = format!(" {} ", words(title));
    if ![
        " english cover ",
        " english version ",
        " english vocal cover ",
        " english ver ",
        " english dub cover ",
        " english full cover ",
    ]
    .iter()
    .any(|s| t.contains(s))
        || [
            " instrumental ",
            " karaoke ",
            " nightcore ",
            " mix ",
            " mashup ",
            " remix ",
            " podcast ",
            " compilation ",
            " reaction ",
            " medley ",
            " playlist ",
            " short ",
            " preview ",
            " backing ",
            " commentary ",
            " tutorial ",
            " ai cover ",
        ]
        .iter()
        .any(|s| t.contains(s))
    {
        return None;
    }
    picks.iter().position(|(song, show)| {
        t.contains(&format!(" {} ", words(song))) && t.contains(&format!(" {} ", words(show)))
    })
}
// Archive license tags alone can refer to a podcast, description or mix.
// Require an affirmative, scoped rights declaration on the original audio item.
fn scoped(m: &Value) -> bool {
    if m["licenseurl"] != LICENSE {
        return false;
    }
    let Some(raw) = m["rights"].as_str() else {
        return false;
    };
    let r = format!(" {} ", words(raw));
    let all = format!(" {} {} ", r, words(m["description"].as_str().unwrap_or("")));
    if [
        " not ",
        " no ",
        " except ",
        " only ",
        " reserved ",
        " prohibited ",
        " excluded ",
        " restrictions apply ",
        " belongs to ",
        " fair use ",
        " cannot ",
        " do not ",
        " permission required ",
        " noncommercial ",
        " non commercial ",
        " all rights ",
        " without permission ",
        " third party ",
        " unauthorized ",
        " no derivatives ",
    ]
    .iter()
    .any(|x| all.contains(x))
    {
        return false;
    }
    // Do not combine unrelated claims (e.g. "I own the recording. English lyrics by ...").
    let Some((claim, grant)) = raw.split_once('.') else {
        return false;
    };
    let normalized = words(claim);
    let Some(scope) = [
        "i own ",
        "we own ",
        "i control ",
        "we control ",
        "i have permission to license ",
        "we have permission to license ",
    ]
    .iter()
    .find_map(|prefix| normalized.strip_prefix(prefix)) else {
        return false;
    };
    let mut parts = scope
        .split_whitespace()
        .filter(|w| {
            !matches!(
                *w,
                "the" | "and" | "this" | "sound" | "musical" | "original"
            )
        })
        .collect::<Vec<_>>();
    if !parts.windows(2).any(|p| p == ["english", "lyrics"]) {
        return false;
    }
    parts.sort_unstable();
    if parts != ["composition", "english", "lyrics", "recording"] {
        return false;
    }
    let grant = words(grant);
    [
        "all licensed under ",
        "all are licensed under ",
        "all released under ",
        "i license all under ",
        "we license all under ",
    ]
    .iter()
    .any(|prefix| {
        matches!(
            grant.strip_prefix(prefix),
            Some(
                "cc by 4 0"
                    | "creative commons attribution 4 0"
                    | "creative commons attribution 4 0 international"
            )
        )
    })
}
struct Candidate {
    summary: Value,
    file: String,
    digest: String,
    size: usize,
    audio_url: String,
    rights: String,
}
fn inspect(id: &str, data: &Value, picks: &[(&str, &str)]) -> Option<Candidate> {
    let m = &data["metadata"];
    if !valid_id(id)
        || m["identifier"] != id
        || m["mediatype"] != "audio"
        || !scoped(m)
        || m.get("access-restricted-item").is_some()
        || m.get("noindex").is_some()
    {
        return None;
    }
    let pick = target(m["title"].as_str()?, picks)?;
    let author = m["creator"].as_str()?.trim();
    if author.is_empty() || author.len() > 72 || author.chars().any(char::is_control) {
        return None;
    }
    let mut audio = data["files"].as_array()?.iter().filter(|f| {
        f["source"] == "original"
            && f["name"]
                .as_str()
                .is_some_and(|n| n.to_lowercase().ends_with(".mp3"))
    });
    let f = audio.next()?;
    if audio.next().is_some() || f.get("private").is_some() {
        return None;
    }
    let file = f["name"].as_str()?;
    if file.len() > 200 || file.contains(['/', '\\']) || file.chars().any(char::is_control) {
        return None;
    }
    let size = f["size"].as_str()?.parse::<usize>().ok()?;
    let duration = f["length"].as_str()?.parse::<f64>().ok()?;
    let digest = f["sha1"].as_str()?;
    if !(100000..=24_000_000).contains(&size)
        || !(60.0..=600.).contains(&duration)
        || digest.len() != 40
        || !digest.bytes().all(|v| v.is_ascii_hexdigit())
    {
        return None;
    }
    let host = data["d1"].as_str()?;
    let dir = data["dir"].as_str()?;
    if !host.ends_with(".archive.org")
        || !host
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'.' || b == b'-')
        || !dir.ends_with(&format!("/items/{id}"))
        || !dir.starts_with('/')
        || !dir
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"/-_".contains(&b))
    {
        return None;
    }
    let mut url = tauri::Url::parse(&format!("https://{host}{dir}")).ok()?;
    url.path_segments_mut().ok()?.push(file);
    let (song, show) = picks[pick];
    let token = format!(
        "{:x}",
        Sha256::digest(
            serde_json::to_vec(&json!([
                id,
                song,
                show,
                m["title"],
                author,
                m["rights"],
                file,
                size,
                digest
            ]))
            .ok()?
        )
    );
    let summary = json!({"id":format!("op{pick}-{token}"),"url":format!("https://archive.org/details/{id}"),"title":format!("{song} · {show} · English cover by {author}"),"song":song,"licenseUrl":LICENSE});
    Some(Candidate {
        summary,
        file: file.into(),
        digest: digest.into(),
        size,
        audio_url: url.into(),
        rights: m["rights"].as_str()?.into(),
    })
}
fn archive(picks: &[(&str, &str)]) -> Result<Vec<Candidate>, String> {
    let mut url = tauri::Url::parse("https://archive.org/advancedsearch.php").unwrap();
    let terms = picks
        .iter()
        .map(|(song, show)| format!("(title:\"{song}\" AND title:\"{show}\")"))
        .collect::<Vec<_>>()
        .join(" OR ");
    url.query_pairs_mut()
        .append_pair(
            "q",
            &format!("mediatype:audio AND title:english AND ({terms}) AND licenseurl:*"),
        )
        .append_pair("fl[]", "identifier,title,licenseurl")
        .append_pair("rows", "100")
        .append_pair("output", "json");
    let data = metadata(url.as_str())?;
    let mut result = vec![];
    for doc in data["response"]["docs"]
        .as_array()
        .ok_or("Unexpected archive search response.")?
        .iter()
        .filter(|d| {
            d["licenseurl"] == LICENSE && target(d["title"].as_str().unwrap_or(""), picks).is_some()
        })
        .take(12)
    {
        let Some(id) = doc["identifier"].as_str().filter(|s| valid_id(s)) else {
            continue;
        };
        let details = metadata(&format!("https://archive.org/metadata/{id}"))?;
        if let Some(c) = inspect(id, &details, picks) {
            result.push(c)
        }
    }
    Ok(result)
}
fn commons_item(page: &Value, picks: &[(&str, &str)]) -> Option<Candidate> {
    let file = page["title"].as_str()?.strip_prefix("File:")?;
    let pick = target(file, picks)?;
    let (song, show) = picks[pick];
    let info = &page["imageinfo"][0];
    let ext = &info["extmetadata"];
    let author = ext["Artist"]["value"].as_str()?.trim();
    let rights = ext["ImageDescription"]["value"].as_str()?.trim();
    let size = info["size"].as_u64()?;
    let digest = info["sha1"].as_str()?;
    let url = info["url"].as_str()?;
    if info["mime"] != "audio/mpeg"
        || !file.to_lowercase().ends_with(".mp3")
        || !url.starts_with("https://upload.wikimedia.org/wikipedia/commons/")
        || url.contains(['?', '#', '\\'])
        || url.contains("/../")
        || !scoped(
            &json!({"licenseurl":ext["LicenseUrl"]["value"],"rights":rights,"description":ext["Restrictions"]["value"]}),
        )
        || !ext["Restrictions"]["value"]
            .as_str()
            .unwrap_or("")
            .is_empty()
        || author.is_empty()
        || author.len() > 72
        || author.contains(['<', '>'])
        || author.chars().any(char::is_control)
        || !(100000..=24000000).contains(&size)
        || digest.len() != 40
        || !digest.bytes().all(|v| v.is_ascii_hexdigit())
    {
        return None;
    }
    let page_url = format!(
        "https://commons.wikimedia.org/?curid={}",
        page["pageid"].as_u64()?
    );
    let token = format!(
        "{:x}",
        Sha256::digest(
            json!([song, show, page_url, file, author, rights, size, digest, url]).to_string()
        )
    );
    let summary = json!({"id":format!("op{pick}-{token}"),"url":page_url,"title":format!("{song} · {show} · English cover by {author}"),"song":song,"licenseUrl":LICENSE});
    Some(Candidate {
        summary,
        file: file.into(),
        size: size as usize,
        digest: digest.into(),
        audio_url: url.into(),
        rights: rights.into(),
    })
}
fn commons(picks: &[(&str, &str)]) -> Result<Vec<Candidate>, String> {
    let mut url=tauri::Url::parse("https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize%7Csha1%7Cmime").unwrap();
    let terms = picks
        .iter()
        .map(|(song, _)| format!("\"{song}\""))
        .collect::<Vec<_>>()
        .join(" OR ");
    url.query_pairs_mut()
        .append_pair("gsrsearch", &format!("({terms}) English filetype:audio"));
    let data = metadata(url.as_str())?;
    if data.get("error").is_some()
        || data.get("batchcomplete").is_none() && data["query"]["pages"].is_null()
    {
        return Err("Commons search unavailable.".into());
    }
    Ok(data["query"]["pages"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|page| commons_item(page, picks))
        .collect())
}
// Openverse supplies index leads only. Re-read the original Commons page for every decision.
fn openverse(picks: &[(&str, &str)]) -> Result<Vec<Candidate>, String> {
    let mut ids = std::collections::BTreeSet::new();
    for (song, show) in picks {
        let mut url = tauri::Url::parse(
            "https://api.openverse.org/v1/audio/?source=wikimedia_audio&license=by&page_size=20",
        )
        .unwrap();
        url.query_pairs_mut()
            .append_pair("q", &format!("{song} {show}"));
        let data = metadata(url.as_str())?;
        for item in data["results"]
            .as_array()
            .ok_or("Invalid Openverse results.")?
        {
            if item["source"] != "wikimedia_audio"
                || item["license"] != "by"
                || item["license_version"] != "4.0"
            {
                continue;
            }
            if let Some(id) = item["foreign_landing_url"]
                .as_str()
                .and_then(|s| s.strip_prefix("https://commons.wikimedia.org/w/index.php?curid="))
                .and_then(|v| v.parse::<u64>().ok())
            {
                ids.insert(id.to_string());
            }
        }
    }
    if ids.is_empty() {
        return Ok(vec![]);
    }
    let mut url=tauri::Url::parse("https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize%7Csha1%7Cmime").unwrap();
    url.query_pairs_mut().append_pair(
        "pageids",
        &ids.into_iter().take(20).collect::<Vec<_>>().join("|"),
    );
    let data = metadata(url.as_str())?;
    Ok(data["query"]["pages"]
        .as_array()
        .ok_or("Missing original Commons files.")?
        .iter()
        .filter_map(|p| commons_item(p, picks))
        .collect())
}
fn find(pairs: Option<Vec<[String; 2]>>) -> Result<Vec<Candidate>, String> {
    let custom;
    let picks = if let Some(list) = pairs.as_ref() {
        if !(1..=3).contains(&list.len())
            || list.iter().flatten().any(|v| {
                v.len() > 100
                    || words(v).len() < 2
                    || !v
                        .chars()
                        .all(|c| c.is_alphanumeric() || " -'!&:.,?".contains(c))
            })
        {
            return Err("Invalid opening names.".into());
        }
        custom = list
            .iter()
            .map(|[a, b]| (a.as_str(), b.as_str()))
            .collect::<Vec<_>>();
        custom.as_slice()
    } else {
        &PICKS[..]
    };
    std::thread::scope(|scope| {
        let index = scope.spawn(|| openverse(picks));
        let other = scope.spawn(|| commons(picks));
        let first = archive(picks);
        let direct = match (first, other.join().map_err(|_| "Commons unavailable.")?) {
            (Ok(mut a), Ok(b)) => {
                a.extend(b);
                Ok(a)
            }
            (Ok(a), Err(_)) | (Err(_), Ok(a)) => Ok(a),
            (Err(e), Err(_)) => Err(e),
        };
        let indexed = index.join().ok().and_then(Result::ok).unwrap_or_default();
        if indexed.is_empty() {
            return direct;
        }
        let mut all = direct.unwrap_or_default();
        for c in indexed {
            if !all.iter().any(|a| a.summary["url"] == c.summary["url"]) {
                all.push(c)
            }
        }
        Ok(all)
    })
}
pub(super) fn search(pairs: Option<Vec<[String; 2]>>) -> Result<Vec<Value>, String> {
    Ok(find(pairs)?.into_iter().map(|c| c.summary).collect())
}
fn checked_bytes(c: &Candidate, bytes: &[u8]) -> bool {
    bytes.len() == c.size
        && format!("{:x}", Sha1::digest(bytes)) == c.digest
        && (bytes.starts_with(b"ID3")
            || bytes.first() == Some(&255) && bytes.get(1).is_some_and(|v| v & 224 == 224))
}
pub(super) fn import(token: &str, pairs: Option<Vec<[String; 2]>>) -> Result<Value, String> {
    if token.len() != 68 || !token.starts_with("op") {
        return Err("Invalid opening selection.".into());
    }
    let c = find(pairs)?
        .into_iter()
        .find(|c| c.summary["id"] == token)
        .ok_or("Source, recording or license changed. No cover started.")?;
    let bytes = fetch(&c.audio_url, c.size)?;
    if !checked_bytes(&c, &bytes) {
        return Err("Opening audio did not match the selected recording.".into());
    }
    let credit = json!({"source":c.summary,"file":c.file,"rights":c.rights,"sha256":format!("{:x}",Sha256::digest(&bytes)),"change":"Vocal adaptation by Mana"});
    let audio = import_audio(token, c.summary["title"].as_str().unwrap(), "mp3", bytes)?;
    let path = std::path::Path::new(audio["path"].as_str().ok_or("Missing import path.")?)
        .with_file_name("credits.json");
    std::fs::write(path, credit.to_string()).map_err(|e| e.to_string())?;
    Ok(audio)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn matches_only_openings() {
        for (i, (song, show)) in PICKS.iter().enumerate() {
            let name = format!("{song} - {show} (English Cover)");
            assert_eq!(target(&name, &PICKS), Some(i));
            for suffix in [" remix", " instrumental", " podcast", " karaoke"] {
                assert_eq!(target(&(name.clone() + suffix), &PICKS), None)
            }
        }
        assert_eq!(
            target("Another day - My Hero Academia English cover", &PICKS),
            None
        );
        assert_eq!(
            target("ADAMAS - Sword Art Online Japanese cover", &PICKS),
            None
        );
    }
    #[test]
    fn checks_scope_and_content() {
        let bytes = vec![255u8; 100000];
        let mut data = json!({"metadata":{"identifier":"sample","creator":"Artist","title":"Guren no Yumiya · Attack on Titan English Cover","mediatype":"audio","licenseurl":LICENSE,"rights":"We own the composition, English lyrics and recording. All licensed under CC BY 4.0."},"d1":"ia1.archive.org","dir":"/1/items/sample","files":[{"name":"song.mp3","source":"original","size":"100000","length":"230","sha1":format!("{:x}",Sha1::digest(&bytes))}]});
        let c = inspect("sample", &data, &PICKS).unwrap();
        assert!(checked_bytes(&c, &bytes));
        assert!(!checked_bytes(&c, &bytes[..99999]));
        for rights in ["CC BY 4.0","We own this recording, licensed under CC BY 4.0","We own the recording, not the composition or English lyrics. Licensed under CC BY 4.0."]{let mut bad=data.clone();bad["metadata"]["rights"]=json!(rights);assert!(inspect("sample",&bad,&PICKS).is_none())}
        data["metadata"]["licenseurl"] = json!("https://creativecommons.org/licenses/by-nd/4.0/");
        assert!(inspect("sample", &data, &PICKS).is_none());
    }
    #[test]
    fn checks_commons_scope_and_dynamic_selection() {
        let picks = [("Example Song", "Example Show")];
        let mut page = json!({"pageid":42,"title":"File:Example Song Example Show English cover.mp3","imageinfo":[{
         "mime":"audio/mpeg","size":4000000,"sha1":"a".repeat(40),"url":"https://upload.wikimedia.org/wikipedia/commons/a/ab/Test.mp3",
         "extmetadata":{"Artist":{"value":"Singer"},"LicenseUrl":{"value":LICENSE},"ImageDescription":{"value":"I control the composition, English lyrics and recording. All licensed under CC BY 4.0."}}
        }]});
        assert!(commons_item(&page, &PICKS).is_none());
        assert_eq!(
            commons_item(&page, &picks).unwrap().summary["song"],
            "Example Song"
        );
        page["imageinfo"][0]["url"] = json!("https://example.org/song.mp3");
        assert!(commons_item(&page, &picks).is_none());
        assert!(find(Some(vec![["http://example.org".into(), "show".into()]])).is_err());
    }
    #[test]
    #[ignore = "live archive search"]
    fn live() {
        println!("Openverse: {:?}", openverse(&PICKS).map(|x| x.len()));
        println!("Commons: {:?}", commons(&PICKS).map(|x| x.len()));
        println!("Archive: {:?}", archive(&PICKS).map(|x| x.len()));
        println!("eligible openings: {}", search(None).unwrap().len());
        let extra = std::env::var("MANA_TEST_PAIRS").ok();
        if let Some(raw) = extra {
            let pairs = serde_json::from_str(&raw).unwrap();
            println!(
                "eligible additional openings: {}",
                search(Some(pairs)).unwrap().len()
            );
        }
    }
}
