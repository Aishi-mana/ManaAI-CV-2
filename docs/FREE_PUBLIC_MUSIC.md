# Mana's Free Public Music Downloads

Mana's web-cover discovery is intentionally broad. She may explore songs across artists, genres, languages and countries; anime is only an optional search preference, not an approved-song list.

## Zero-budget download rule

The public importer accepts a source page only when it exposes a nearby download link. The link must return audio through an anonymous HTTPS request, without an account, subscription or payment.

- No cookies, saved credentials, account sessions, subscription access, payment flows or purchases are used.
- Pages that advertise premium downloads, paid access, subscriptions, checkout or purchase requirements are rejected.
- A listening-only page is not enough. If the page does not expose a public download link, or the anonymous request requires payment or login, Mana skips it.
- The fetched response must be an actual supported audio file (MP3, OGG, FLAC, WAV or M4A), within the import size limit, before it reaches the existing singing pipeline.
- The import writes a local provenance file beside the normalized audio, recording the source page, download URL, SHA-256 digest and the fact that the importer fetched the public link anonymously without payment or login.

The importer does not claim that a free download grants commercial-use rights or that a source's rights metadata has been independently verified. Mana's personal covers are not published by this flow. Do not use this importer to bypass DRM, access controls, paywalls, login requirements or paid plans.

## Discovery flow

1. Mana searches the web for public music sources.
2. Her local model chooses a promising source page; preferences only guide that choice.
3. The native importer inspects the page for a public download link.
4. It downloads anonymously, verifies the audio signature and imports a working copy through the existing FFmpeg/singing pipeline.
5. Mana's finished cover is saved in Music Studio with the source page recorded in weekly history.

If a page offers only streaming or playback, the importer deliberately stops. It does not capture a stream or extract audio from a player.
## Local download library

After the public audio response passes validation, Mana saves the original downloaded audio file in the project folder `public/downloaded-songs/` before importing a separate working WAV through the existing singing pipeline. Filenames are sanitized and timestamped to avoid collisions. This folder is excluded from Git so downloaded music stays on the user's computer and is not committed with source code.

## Manual Songbook discovery

The Songbook's Explore music and Request this song actions now append public-download terms and supported audio formats to the SearXNG query. Mana chooses a candidate page, then tries up to five distinct HTTPS search results with the native `public_music_import` command until one produces validated audio. A successful import stores the original audio in `public/downloaded-songs/` and creates a separate working copy through the existing singing importer. If the page is streaming-only, paid, login-gated, or has no usable public download link, the source idea remains saved and the status reports that the download was skipped. Downloading does not itself authorize a cover: the existing content-safety review and the user's explicit composition/recording rights confirmation remain required before singing.

The manual search controls also show an immediate inline acknowledgement and display the discovery status directly beneath the controls, so a click or a blocker is visible without needing to find the general Songbook activity panel.

The weekly Find and sing free public music now action uses a separate web-cover path from the manual cover-inspiration search. Its manual path persists exact prerequisite blockers and search/download failures as the latest cover activity, preventing an earlier SearXNG error from remaining visible after a later attempt.

Public web discovery is available even when the selected singing voice is not ready; search and anonymous download do not depend on voice configuration. The weekly button stays disabled only while another Songbook task is busy, and its starting/failure status is persisted to the visible latest-cover activity.

If the first content-rating search is inconclusive, weekly discovery now runs several targeted searches for parental advisories, explicit/clean labels, and album-level content metadata. Candidate selection may use a conservative keyword fallback, but every selected page is still fetched and independently reviewed; this does not bypass the content-safety gate.

Evidence fetching now allows public HTML pages up to 5 MB while extracting at most 12,000 visible characters. Rating and lyrics discovery each combine multiple targeted searches and retain up to 15 candidates; conservative keyword fallback can select a candidate page, but the fetched page must still pass the independent content review before any download is allowed.

Weekly discovery now searches several public music catalogs and preference-aware download queries in parallel, then merges and deduplicates their results. Saved discoveries that have not yet been approved or used can be retried on later runs; only sources already used in a completed weekly cover are excluded from reuse.

Weekly public music discovery uses a dedicated SearXNG parser rather than the shared general web-search parser. It accepts title-only HTTPS music results (search engines frequently omit snippets), deduplicates them, and returns up to 20 candidates per query. Other web-search features retain their existing stricter parser and result limits.

The dedicated public-music SearXNG query is not restricted to the general category, allowing configured music/catalog engines in other categories to contribute results. Other app web searches retain their original category restriction.

## Anime opening and ending discovery

When anime openings are enabled or an anime preference is selected, Mana can ask her local model to suggest a real anime title and one of its opening/ending songs, then search the web using the anime title, song and artist together. This is only a discovery lead: search results and fetched rating/lyrics pages must still verify the song context and pass the existing screening checks. Search also includes public ZIP/OST archive queries. The importer already supports publicly linked ZIP files: it safely extracts only supported audio entries, ignores paths and non-audio files, enforces entry and expanded-size limits, and saves each extracted track under `public/downloaded-songs/`. A public ZIP still must be anonymously downloadable without payment or login.

## Download-source priority

Weekly discovery searches established public-download catalogs first (Free Music Archive, Pixabay Music, Musopen and Internet Archive audio), then other music catalogs such as Jamendo, anime-specific searches, and finally broad web results. These are search priorities, not guarantees: every selected page still has to expose an anonymous HTTPS download link that returns a supported audio file or ZIP. SoundCloud is not treated as a downloader source because its official help says listeners must sign in to download, and many tracks do not have downloads enabled. Mana may use SoundCloud pages as discovery references in a future flow, but must locate a separate genuinely public download before importing anything.

## Five preferred download catalogs, checked first

Weekly discovery now checks these five catalogs in strict priority order before any other catalog or general-web fallback: Free Music Archive, Pixabay Music, Internet Archive Audio, Bandcamp, and SoundClick. Each query uses the catalog name plus the requested song/theme instead of restrictive `site:` operators, which had been producing empty result sets in the user's SearXNG setup. Only after all five preferred catalog searches complete does Mana check Musopen and Jamendo, anime-specific OST/ZIP searches, and general web discovery. The UI status reports result and usable-candidate counts per source when no candidates are found. Availability is track-specific; the importer still requires an anonymous public HTTPS audio or ZIP download link and never bypasses login, payment, or rights checks.

## Downloading versus singing clearance

The Friday routine now saves an eligible public audio/ZIP download to `public/downloaded-songs/` and persists its discovery record before attempting rating and lyrics evidence searches. Missing evidence therefore no longer prevents the requested download from being kept. It does still prevent automatic singing: a track must pass the existing fetched-page content screening and explicit rights approval before it can be queued for a cover. An unreviewed download remains an ordinary local file and is not automatically played or sung.

## Large catalog page handling

The native importer now scans at most the first 8 MB of a non-audio catalog page for ordinary public download anchors rather than rejecting the entire page when it exceeds the HTML inspection limit. This accommodates large catalog pages while keeping HTML parsing bounded; it does not execute page scripts or bypass login/payment restrictions. Audio and ZIP files continue to be detected by signature before HTML parsing.

## HTTPS download redirects

Public download buttons often redirect to a CDN or object-storage URL. The importer now follows up to five redirects while requiring HTTPS for both the initial request and every redirect. It still uses anonymous requests and retains existing size and time limits.

## Duplicate discovery handling

Manual discovery normalizes saved and candidate URLs before duplicate filtering and checks up to ten fresh candidates. It only creates a new discovery record after the native importer confirms a validated saved audio file. Failed download attempts no longer try to save an already-known source, so the actual importer failure remains visible.

## Visible search and download progress

The Songbook displays a live current status and an expandable timestamped history of public music search steps. It reports SearXNG result counts, Mana's source selection, fresh candidate counts, each download attempt and failure reason, validated audio, and save completion. The history retains the latest 30 status changes.

## Duplicate discovery after a successful download

If a source URL is already in the Songbook, Mana now reuses that discovery record after the importer confirms the audio file was saved. A duplicate metadata record can no longer turn a completed download into a false failure. Content and rights review remains a separate gate before singing.

## Per-task activity history and download status

The Songbook clears the search/download step history when a new operation starts, retaining only the current or most recently completed task. The `queued recordings` count refers to the singing queue, not files downloaded to `public/downloaded-songs`. A download can succeed while later content-evidence screening prevents the track from being cleared for singing.

## Scheduled downloads and local-cover setup

A scheduled web-cover task reports a confirmed file saved in `public/downloaded-songs` as a successful download even if later content screening cannot be completed. That does not clear the track for singing: screening and rights review remain separate gates. A completed download is not retried automatically, avoiding duplicate archive files. The Tuesday local-cover toggle requires only selecting a folder; no additional checkbox is required.


## Avoiding unrelated or instrumental downloads

Scheduled anime-opening discovery now includes recent Songbook/download titles in Mana's selection prompt and rejects an exact repeat. Search results must mention the selected song plus its anime or artist, and listings labeled instrumental, karaoke, backing track, off-vocal, background music, score, or cover are skipped. Scheduled imports accept a verified single audio file only; ZIP/multi-track archives are rejected because their contents can be unrelated instrumentals even when the search result title looks relevant. The download filename must not be treated as proof of the embedded track metadata.

The local folder setup no longer asks for an extra rights checkbox in this personal project. Selecting the folder is sufficient to enable Tuesday's schedule.


## Separate weekly download and singing routine

- Optional web-download sessions are scheduled for Monday, Wednesday, Friday and Sunday at noon in the configured journal timezone. These sessions search and download a public audio file into `public/downloaded-songs`, then perform the existing content-evidence review; they do not start singing.
- Optional local singing sessions are scheduled for Tuesday, Thursday and Saturday at noon. They choose an unused supported audio file from the selected folder and create the cover separately.
- Both schedules remain opt-in and run only while Mana is open and idle. Each scheduled day is reserved independently so a missed day does not block the other days in the same week, and a task does not repeat on the same day after it has been reserved.
- The download workflow still requires a publicly offered audio download. It does not rip arbitrary YouTube streams; creator-authorized downloads or other public download links are the supported path.


### Search reliability update (2026-12-31)

Music searches now explicitly use SearXNG's `general` category, the same index category used by Mana's working ordinary web search. The previous music-only request omitted the category parameter, which could leave a customized SearXNG instance searching an empty default category. Scheduled downloads now use broad catalog queries instead of generated exact-song/artist queries with restrictive vocal and negative-term filters. Every scheduled web slot performs a fresh download search even when a cleared recording is already queued; it never switches into singing. Previously saved source URLs are excluded to reduce repeats. A successful file download is reported immediately and is left in the selected music folder for a separate local singing day.

- If the first promising result is a listening page or otherwise has no accessible public audio, the scheduled downloader tries up to five distinct candidates before reporting failure. Successful downloads are retained even if the idea shelf is full; downloaded source URLs are tracked to avoid repeat downloads.


### YouTube audio source

Music discovery uses SearXNG's default engine set rather than forcing the general category, because the local instance's direct JSON search works with its default engine selection and the forced general category returned zero results in the app. Scheduled discovery also queries SearXNG's dedicated YouTube video engine. When a selected candidate is a YouTube video, Mana uses the official yt-dlp release executable (downloaded to the app data tools folder on first use) and the existing local FFmpeg installation to extract one audio track, with playlists disabled. The MP3 is saved in `public/downloaded-songs` and imported through the existing singing pipeline. Non-YouTube public music pages continue through the existing public-download importer.
