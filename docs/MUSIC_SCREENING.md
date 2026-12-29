# Mana Music Screening — M3 foundation

This milestone adds a fail-closed evidence gate for song screening reports.

## Rules

- General and teen-rated content may pass only when rating metadata and lyric review are both complete and have public HTTPS source references.
- Adult-rated content, explicit sexual content, hate content, and extreme violence are blocked.
- Missing lyrics, missing sources, unknown ratings, malformed reports, or incomplete reviews require review and must not enter automatic scheduling.
- Screening timestamps must be valid ISO timestamps.
- Lyrics are not copied into this report or persisted by this module.

## Important boundary

`evaluateMusicScreening` validates a report produced by a reviewer. It does **not** fetch lyrics, inspect a webpage, or classify song content by itself. A later M3 integration task must connect a trustworthy metadata/lyrics acquisition path and a local review step. Until then, existing discovery/import flows remain unchanged and this gate is not an automatic safety guarantee.

The importer remains responsible only for anonymous public downloads and audio validation. Screening does not grant music rights or change the zero-budget/no-login/no-paywall rules.
