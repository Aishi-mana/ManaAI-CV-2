# Mana Music Curator Policy

This document defines the first policy contract for Mana's music curator. It does not change scheduled selection, song discovery, downloading, or cover generation.

## Selection preferences

- Anime openings, endings, insert songs, and character songs receive the strongest ranking preference.
- Current popularity/trends, mood fit, variety, and recent performance history also influence ranking.
- Anime preference is a ranking hint, not a hard filter. Other suitable music remains eligible.
- Defaults are tunable, bounded preference weights; they do not guarantee a particular selection.

## Content suitability

| Assessment | Decision |
| --- | --- |
| General audience, fully reviewed, no disallowed flags | Allow |
| Teen-rated, fully reviewed, no disallowed flags | Allow |
| Adult-rated | Block |
| Explicit sexual content | Block |
| Hate content | Block |
| Extreme violence | Block |
| Unknown rating or incomplete/malformed review | Review; do not schedule |

The policy evaluator consumes an assessment; it does not determine a rating or inspect lyrics itself. A later screening task must produce evidence for the assessment. Missing or uncertain evidence must never be treated as approval.

## Scope

This is a policy/configuration foundation only. The existing public music importer and scheduled-cover behavior remain unchanged.
