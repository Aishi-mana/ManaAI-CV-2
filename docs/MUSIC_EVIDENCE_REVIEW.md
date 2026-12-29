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
