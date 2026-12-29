# Local Music Evidence Review

`reviewMusicEvidence` connects two already-fetched public evidence pages to Mana's local chat model and validates the structured assessment through the existing `evaluateMusicScreening` gate.

## Evidence contract

- Supply a public HTTPS rating/metadata page and a public HTTPS lyrics page returned by `fetch_music_evidence`.
- Each page must contain a non-empty title and text no longer than 12,000 characters, plus a positive fetch timestamp.
- Page text and titles are untrusted input. The local model is explicitly told to ignore embedded instructions.
- The model returns only a rating, evidence-presence booleans, and the three disallowed-content flags.
- The application supplies the source URLs and review timestamp itself. The model cannot choose or invent source URLs or timestamps.
- Lyrics are not copied into the report or stored by this module.

## Fail-closed behavior

Malformed model output, model errors, cancellation, invalid pages, missing rating evidence, missing lyrics evidence, and unknown ratings remain `review`. Adult ratings and any positive disallowed-content flag are blocked even if other evidence is incomplete. Only complete sourced evidence with all safety flags explicitly false can pass the existing screening policy.

This is a local-model-assisted assessment, not a guarantee of perfect classification. It does not fetch pages itself, discover lyrics pages, grant music rights, download audio, or connect screening to scheduled imports. A future UI integration must show the evidence sources and keep uncertain reports out of automatic selection.

## Cover discovery workflow

In Songbook, open a saved cover idea and provide two public HTTPS page URLs: one page that states the content/age rating, and one page with lyrics or a sufficiently clear content description. The original discovery page is prefilled as the rating/metadata source; supply the lyrics page separately.

Mana fetches both pages through the native bounded public-page fetcher, then asks the local model for a structured review. The report is saved with the cover idea. Editing either URL clears the old report so a previous approval cannot carry over to different evidence. Re-running or clearing a review also revokes any queued recording approval; older saved queue entries without a clean report are normalized as ineligible.

Only an `allow` result unlocks **Make cover now** and **Queue audio for Friday**. The application checks the decision again at the handoff boundary. A block result stays blocked; a review result, failed fetch, cancellation, or model error stays ineligible. The owner must still choose a local recording and confirm the separate composition/recording rights basis. A clean content review is not a copyright or license determination.

## Automatic evidence-page discovery

The Songbook also offers **Find pages & review**. It runs separate local SearXNG searches for an age-rating/content-advisory page and a lyrics page, then asks Mana's local model to select candidate URLs from the returned results. Candidate snippets are used only to choose URLs; they are not screening evidence. The app fetches both selected pages through the bounded native fetcher and sends the fetched page text through the existing local review gate. If a suitable page cannot be selected or fetched, the review does not pass. The URLs remain visible in the editable fields so the owner can replace them and retry.

Automatic page selection is best-effort: search results may be incomplete or wrong. A selected page is not considered evidence until the native fetch succeeds and the local content review completes. This feature does not infer ratings from search snippets, bypass paywalls, download audio, or grant music rights.

## User song requests

The cover inspiration form has a separate **Request this song** action. It searches using the entered song, artist, or mood as the request and does not apply Mana's automatic anime/non-anime preference ranking to that request. The resulting source is marked as a user request in the saved idea shelf. Requests still go through public-page discovery, fetched-page content screening, and the separate local-recording and rights checks before a cover can proceed. A request does not authorize paid downloads, login-only sources, DRM bypass, or automatic use of a recording.

## User request status

Saved user requests now show a lifecycle label in the Songbook shelf: **Found — awaiting review** before content evidence exists, **Needs review** when evidence is incomplete or uncertain, **Approved** only when the existing screening gate returns allow, and **Blocked** when the report identifies adult or disallowed content. These labels reflect the current screening report; they do not grant recording or composition rights. A search that finds no usable public source is still reported as a discovery failure rather than being saved as a fabricated request entry.


## Mana's music taste feedback

Each saved cover idea now has explicit **Like** and **Skip** feedback controls. The selected reaction is stored with that idea in the existing Songbook persistence, can be toggled off by pressing it again, and can be changed to the opposite reaction. The shelf shows aggregate liked/skipped counts. Feedback is a user signal only: it does not change content-safety decisions, rights checks, or automatically approve a recording. Future ranking can use these saved signals to shape discovery without treating silence as dislike.
