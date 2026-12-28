# Japanese anime playlist downloads

The desktop source supports an authorized Subsonic-compatible music library. Use a dedicated account with download access to your own recordings and a playlist of Japanese anime vocals you have permission to cover. Mana treats playlist membership as your approval. She cannot verify the language or rights from the recording title.

Set these environment variables locally for the Mana process before launching the updated desktop build. Keep credentials out of chat and source control. Child processes inherit environment variables, so use a dedicated low-privilege account.

| Variable | Value |
| --- | --- |
| MANA_SUBSONIC_URL | HTTPS server base URL, without /rest |
| MANA_SUBSONIC_USER | Library account name |
| MANA_SUBSONIC_PASSWORD | Dedicated account password |
| MANA_SUBSONIC_APPROVED_JA_ANIME_PLAYLIST | Approved playlist ID |

Choose Mousey v2 as the singing voice and Japanese anime songs in Songbook. Use the library download button or the weekly web schedule. Mana chooses from unused recordings, checks membership again and downloads the selected audio. The language model sees song titles and artist names. It never receives credentials or constructs URLs.

The temporary original is removed after conversion. A stereo WAV stays under exports/singing/library-<id>/track.wav for reuse. Keep the source WAV while a Studio project uses it. Imports allow WAV, MP3, FLAC and OGG up to 96 MiB and ten minutes. The importer checks for a 20 GiB reserve plus staging space. Singing has its own space check.

Without a connected playlist or a new match, the app can use already reviewed audio or suggest a web page for review. A web suggestion is not a completed download.
