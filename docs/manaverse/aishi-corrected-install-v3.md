# Aishi corrected actions and swimming — installed

> 2026-12-19 follow-up: the historical v3 blink has been superseded by a reference-guided v4 blink registered to the exact restored idle. Idle and accepted walk assets remain unchanged. See [current native acceptance](../Reliability-checks.md) and [blink provenance](../../work/town-events/aishi-blink-continuity-20261219/registration.json). The earlier installation account below is historical.

Installed after user approval of the corrected action/swimwear previews and the final swimming hand corrections in frames 2 and 3.

- Exact approved v15 standing sprite, original source, world sizing, eight accepted walking files, frame order and 120 ms timing remain unchanged. Verified against the independent standing restoration hashes.
- Eleven corrected actions (including blink, sleep, carry/rest/play) come from `work/town-events/aishi-actions-master-v15-preview-v1`. The unrelated `aishi-hands-preview-v2` action revision is NOT used.
- Swimwear is the reviewed v15-based preview; swimming is the final `aishi-swimming-frame23-v3` set. All eight installed swim PNGs match their preview files byte-for-byte. Frames 2 and 3 include the final far-hand corrections.
- Only transparent padding was repacked for 443-pixel land action canvases; no artwork resized, deformed, generated or spliced during installation. Sleep receives centered padding for the existing bed renderer. Swim frames retain their original 512-pixel preview canvases; water-specific canvas width and anchors compensate so figure scale is preserved without changing walking.
- Standing idle/map aliases remain on the exact original. Cove shore uses swimwear while stationary; shore movement retains the accepted walk. Water uses the swimming cycle. Leaving the cove restores regular land appearance.

Validation: production build passed; ten focused tests passed. Isolated browser with the actual player hook and scene CSS navigated living → street → park → beach → cove, entered and left water with normal motion, observed all eight swimming frames, confirmed the new asset source, returned to shore swimwear, restored original standing on the beach, loaded all ten non-blink action slots, and exited dive mode. No browser errors. Evidence is in `work/town-events/aishi-corrected-install-v3/browser-check.json` and screenshots.

Provenance and hashes: `docs/manaverse/aishi-corrected-assets-v3.json`. Old assets and original references retained.
