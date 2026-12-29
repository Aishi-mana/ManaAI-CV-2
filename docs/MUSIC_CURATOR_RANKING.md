# Mana Music Curator — M2 Ranking

M2 adds a deterministic ranking layer for songs that have already been discovered.

## Ranking signals

- **Anime preference:** anime-related titles receive a strong preference boost. This uses the existing title-hint helper; a title is not proof of a song's origin or language.
- **Trending signal:** an optional 0–10 popularity/trend score contributes according to the configured priority.
- **Mood fit:** a candidate receives a boost when one of its mood tags matches Mana's current mood.
- **Novelty:** songs with fewer prior selections receive a modest boost.
- **Repeat penalty:** a recently selected song receives a decaying penalty, which reaches zero after 30 days.

Ties preserve discovery order. Duplicate IDs and malformed candidates are skipped. Non-anime candidates remain eligible by default; the existing preference can explicitly disable them.

## Scope and safety

The curator ranks candidates; it does not discover songs, inspect audio or lyrics, approve content, verify rights, download files, or start the singing pipeline. M1's content assessment remains a separate gate. A high ranking must never be interpreted as content approval or download permission.

The ranking function is now used by both local-folder and reviewed-web cover selection. Scheduled cover selection passes Mana's current mood and the saved cover history into the ranking layer. Mood matching is deliberately conservative: it uses clear descriptive words in song titles (for example, “soft” or “ballad”), not imagined audio analysis. History uses previously recorded source titles and timestamps.

Live popularity/trend scores are supported by the ranking contract but are not yet supplied by a trend provider. The curator does not invent popularity data. The existing importer and singing pipeline remain unchanged.


## Saved taste feedback in discovery

General **Explore music** discovery now applies explicit saved Like/Skip reactions to candidate source pages after the existing anime-preference ordering. Exact normalized title or URL matches are used: liked matches move up, skipped matches move down, and neutral candidates retain their previous relative order. No reaction is inferred from silence. **Request this song** deliberately bypasses these automatic taste signals so an explicit request is not suppressed by earlier feedback. Feedback affects discovery ranking only; it never changes content screening, rights checks, or download eligibility.


## Mana's taste summary

Songbook now displays a compact summary after at least one saved Like or Skip. It reports the explicit reaction counts and up to three distinct titles for each side. It does not infer genres, moods, language, or musical traits from a title; the summary is descriptive UI only and does not alter safety, rights, or discovery rules.


## Taste-aware selection explanations

For general Explore music, Mana receives a small context containing only explicit liked/skipped titles. She may mention that preference in her first-person source-selection reason only when a candidate title exactly matches one of those saved titles. Otherwise she must explain the candidate from its page information without inferring musical traits or claiming the user likes its style. Explicit song requests pass no taste context, preserving request priority. This affects explanation only; ranking, screening, rights, and download rules remain unchanged.


## Mana's source-pick voice

Mana's source-selection reason uses a warm, playful, curious, energetic voice and stays to one concise first-person sentence. Wording should feel natural rather than use a fixed catchphrase. She must be truthful about the limited evidence: the choice is based on the public page title and excerpt, not listening to the audio or confirming its quality. This changes presentation only, not candidate ranking or safety gates.


## Mana's musical curiosity

Mana may occasionally add one small curiosity to a source-pick reason when the candidate page title or excerpt directly states the detail. She frames it as something interesting to explore, not as a verified fact about audio she has not heard. If the source does not provide a clear detail, she skips the curiosity. She must not invent artist or song facts, genres, instruments, history, or musical qualities. This is a prompt-level presentation improvement only; it adds no new claims to saved metadata and does not affect ranking, screening, rights, or download eligibility.


## Mana's discovery intent

Each new cover idea may include a short optional first-person thought describing what Mana hopes to discover about the candidate. The thought must be a modest hope or question grounded in the candidate page title or excerpt, never a factual claim about unheard audio. If the page offers too little context, the field is omitted. Songbook displays this separately from Mana's source-selection reason. Existing saved ideas without the field remain valid. Discovery intent is explanatory only and does not affect ranking, screening, rights, or downloads.


## Curiosity continuity

General Explore music may pass up to three distinct, recent saved discovery-intent notes to Mana as lightweight continuity context. Mana may refer back to one only when the current candidate title or excerpt clearly supports the same subject; otherwise she ignores the history. Explicit song requests receive no prior curiosity context. The history is derived only from saved optional intent fields, is bounded, and does not affect candidate ranking, screening, rights, or download eligibility.


## Mana's music discovery journal

Songbook presents a compact, read-only discovery journal derived from the existing saved cover ideas. It summarizes the number of discoveries, user requests, and explicit Like/Skip reactions, then shows the five most recent entries in timestamp order with Mana's saved source-selection reason and optional discovery intent. Request and feedback labels are shown only when those fields were explicitly saved. No second journal store is created, and the journal does not affect ranking, screening, rights, imports, or singing.


## Searching the discovery journal

The journal search matches saved song titles, original discovery themes/queries, Mana's saved selection reasons, and optional curiosity notes. Search scans all saved cover ideas (not only the five recent entries), returns matches newest-first, and is capped at twenty results. An empty search keeps the compact five-entry recent view. Search is read-only and does not change saved records or discovery behavior.


## Personal journal notes

Each saved discovery can hold one optional user-authored follow-up note of up to 500 characters. Notes are trimmed, stored on the existing cover idea record, editable in place, and included in journal search. Clearing the field removes the note. Notes are not sent to the local model, used for ranking, or treated as evidence for content screening, rights, or downloads.


## Mana's music memories

Songbook shows a small read-only memory panel derived from saved cover discoveries. It counts discoveries, explicit likes/skips, personal journal notes, and discovery curiosities, then surfaces up to five recent highlights. A highlight is selected only from a user-authored journal note, an explicit Like reaction, or Mana's saved discovery-intent field. No listening experience or unrecorded event is invented. The panel reads the existing cover-idea records and creates no second store; it does not send personal notes to the local model or affect ranking, screening, rights, downloads, imports, or singing.
