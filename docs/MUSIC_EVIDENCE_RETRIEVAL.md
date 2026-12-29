# Public Music Screening Evidence Retrieval

The native `fetch_music_evidence` command retrieves a small text-only evidence snapshot from a public HTTPS metadata or lyrics page for the next local-review stage.

## Boundaries

- Accepts HTTPS URLs only; rejects embedded credentials, fragments, localhost and literal private/local IP addresses.
- Makes an anonymous request with no cookies, account sessions, credentials or payment.
- Does not follow redirects. A redirect must be reviewed and opened as a separate public URL.
- Caps the response at 1 MB and returned visible text at 12,000 characters.
- Removes HTML tags and script/style/noscript/SVG content; returns the source URL, page title, text excerpt and retrieval timestamp.
- Does not download audio, classify content, infer a rating, verify copyright/licensing, or persist the fetched page.
- The returned excerpt is transient input for local screening. Missing, unreadable or unavailable evidence must remain **review**, never approval.

This is an evidence-fetching boundary only. The local model review and scheduling gate are separate follow-up steps.
