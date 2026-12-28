# Luna full sprite template

Luna-only review set, built from ImageGen cutouts matching the approved walk reference. Other residents retain their existing artwork. The modular builder remains separate.

The atlas uses four columns and five rows. Every frame is 443 × 443 pixels with genuine transparency. Standing poses use the existing 435-pixel floor registration. Seated poses retain their physical proportions; sleeping is centered horizontally for mattress placement rather than stretched upright.

| Row | Poses, left to right |
| --- | --- |
| 1 | Idle, blink, think, wave |
| 2 | Read, sketch, write/work, window gaze |
| 3 | Relaxed sleep, picked-up/drag, seated rest, leaf discovery/play |
| 4 | Approved walk contact A, down A, passing A, up A |
| 5 | Approved walk contact B, down B, passing B, up B |

The eight walk files are reused unchanged at 90 ms per frame. Sleep uses modest nightwear and socks, no hat or boots, with legs extended and a small pillow. The bed anchor is calibrated for this reclining pose. Prop drawings belong only to the matching activity. Window gaze contains no embedded window or furniture, and the drag pose contains no comic icons.

The live resolver includes all twelve stationary poses for Luna, including her normal idle/blink, read/write/sketch routines and sleep. Automatic blink retains its existing 3.2-second interval and 145 ms closed-eye duration. The full sheet provides wave/rest/play for appropriate future callers without changing her schedule.

Assets and atlas: `public/companion-room/luna-template-v1`. Layout, cutout hashes and registration: `luna-full-template-v1.json`. Built-in generation prompts: `luna-full-template-prompts.json`. Review poster, blink loop and bedroom screenshot: `work/town-events/luna-full-template-v1`.

Validation uses `tests/chibi-template.test.cjs`, `tests/activity-visual-audit.test.cjs`, `tests/bundledAssets.test.cjs`, `scripts/inspect-luna-full-template.cjs` and `scripts/inspect-luna-walk-review.cjs v3`. The browser checks exercise actual town sprite resolution, automatic blink and the bedroom transform in an isolated profile; they do not load a user save or certify every town situation.
