# M3.6 — Scheduled Music Content Screening

Friday automatic public-cover discovery now uses the same evidence-based content gate as manual Songbook review.

## Scheduled flow

1. Search public music source pages and let Mana select a candidate.
2. Search separately for an age-rating/content-advisory page and a lyrics page.
3. Let Mana select suitable evidence pages from the search results.
4. Fetch both pages through the bounded native public-HTTPS evidence fetcher.
5. Review the fetched page text with the local Mana model.
6. Save the discovered song and its screening report in the existing Songbook state.
7. Continue to public audio import only when the report evaluates to `allow`.

A blocked, incomplete, unavailable, or malformed review does not proceed to audio download. The saved report remains visible through the existing Songbook review status. A future scheduled attempt may discover another candidate.

## Existing safeguards retained

- Search snippets are used only to choose evidence pages; they are not passed as screening evidence.
- Fetched page text is treated as untrusted data by the local reviewer.
- The evidence fetcher remains anonymous, HTTPS-only, bounded, and does not download audio.
- Audio import still uses the existing public free-download importer and its validation.
- This content gate does not grant composition or recording rights. Existing rights checks remain separate.
- Previously queued web recordings are revalidated against a clean screening report before scheduled selection.

## Scope

This change closes the automatic Friday web-cover screening path. It does not change local-folder cover scheduling, manual Songbook review, music preference ranking, or the public importer policy.
