# Aishi standing restoration

> 2026-12-19 follow-up: the historical v3 blink has been superseded by a reference-guided v4 blink registered to the exact restored idle. Idle and accepted walk assets remain unchanged. See [current native acceptance](../Reliability-checks.md) and [blink provenance](../../work/town-events/aishi-blink-continuity-20261219/registration.json). The earlier installation account below is historical.

Restored from `work/town-events/aishi-standing-v15/aishi-standing.png`, the exact approved original. Original PNG preserved byte-for-byte at `public/companion-room/aishi-standing-v15/approved-original.png`. The runtime WebP is one uniformly resized and positioned rendering of that complete drawing. No redraw, limb editing or new generation.

Scale reproduces the ratio in `scripts/compare-aishi-midpoint.py`, which created the approved comparison. That reference used a fixed scale carried from v12, with the ahoge above the shared crown line. The full-sheet packager had instead normalized the complete figure, including the ahoge, to 380 pixels. Restored idle opaque height is 413 on a 443 canvas; world canvas width stays unchanged, so walk frame rendering is unchanged. Feet remain at 435.

Idle and map aliases now resolve to this restored drawing. Blink temporarily uses the same exact standing drawing so idle blinking cannot reintroduce the rejected full-sheet head/body. Existing blink file is preserved. All eight walk files, sequence, 120ms timing and their world canvas width are unchanged. Legacy full-sheet packager now stops before overwriting this restoration.

Remaining drift review: think, wave, read, sketch, work, window, rest and play use the separately generated full-sheet face/body; they are visibly stockier/shorter-legged than the approved v15 master and need review. Sleep and carrying are separately generated corrected drawings; they are preserved but are not pixel-identical derivatives of the master. Swimwear and swim frames inherited the full-sheet identity/proportions and remain flagged for correction, not certified exact matches. No remaining action or swimming art replaced in this restoration.

Comparison and complete pose-review board: `work/town-events/aishi-standing-restoration-v1/`. Restoration script records original/source hashes, whole-image scale and before/after walk hashes in restoration.json. These records document provenance, not artistic approval.

Update: the pending corrected actions and swimwear described above were installed after explicit approval. See `aishi-corrected-install-v3.md` for the current sources and validation. The exact restored standing remains unchanged.
