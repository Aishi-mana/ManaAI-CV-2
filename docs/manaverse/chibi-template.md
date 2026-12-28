# Shared chibi avatar template

This is the active world-avatar standard. Every human stays in cel-shaded anime chibi style. The earlier natural-proportion age experiment is historical; its files remain preserved but are not used by the world renderer.

The shared base-avatar registration uses a 443-pixel square canvas, with standing feet at y=435. All 236 currently installed wardrobe entries instead use a 512-pixel land canvas; the wardrobe renderer anchors their floor at y=495. A common scale preserves proportions across poses; transparent padding does not determine visible size. Sleeping and carried poses have their own registration. A 443px review plan is not automatically a packaged runtime wardrobe asset.

## Current wardrobe generation requirements — 2026-12-18

New wardrobe art must contain **only the character and worn clothing/accessories, with empty hands**. No windows or frames, scenery, furniture, pillows, books, paper, tools, toys or other loose objects. Action names describe poses: `window` means the full-body character looking upward/right, without a window. `read`, `sketch`, `work` and `play` use empty-hand gestures. Preserve the installed resident's identity, head/body ratio and pose anatomy. Existing installed assets are not replaced by this policy update.

The full Luna-style wardrobe sheet uses four columns and five rows, following `LUNA_SPRITE_TEMPLATE` in `src/core/spriteTemplate.ts`:

| Row | Frames, left to right |
| --- | --- |
| 1 | Idle, blink, think, wave |
| 2 | Read, sketch, work, looking upward/right (`window`) |
| 3 | Sleep, drag, rest, play |
| 4 | Walk frames 1–4 in installed source order |
| 5 | Walk frames 5–8 in installed source order |

Sleep lies horizontally with the head on the character's own hands; drag retains the resident's upright suspended pose. Copy the eight actual installed walk drawings as pose references, including their near/far limbs and arm swing. Generic phase labels cannot substitute for reviewing those drawings. Supply no more than five references per built-in generation call; four-pose clothing-only walk batches fit that limit. Review cross-batch clothing, scale and floor continuity before packaging. Twenty populated cells or four populated cells alone do not pass pose/gait review.

Review queue, failures and installed packages: [wardrobe review registry](wardrobe-review-candidates.json). Tavi Outfit 2 and Fenn Outfit 2 are installed, each from five corrected character-only sources. Other candidates remain uninstalled. Original generated PNGs stay unchanged; runtime PNGs are mechanically compiled exports.

Fenn's action sheet was rebuilt as three small groups from her installed pose references after runtime review exposed a head-size change. A second-half background haze was regenerated to clean alpha. The final package measures 512px square with all land floors at y=495 and a 1px walk-height spread. The discarded full action sheet and hazy strip are retained as drafts, not runtime sources. No body parts were stretched or spliced.

The shared commands now support both residents: `python scripts/wardrobe-registration-plan.py --owner fenn --continuity`, `node scripts/package-wardrobe-svg.cjs --owner fenn --rasterize`, `node scripts/install-wardrobe-package.cjs fenn`, and `python scripts/verify-wardrobe-runtime.py --owner fenn`. The installer accepts only the reviewed owner/package list, checks hashes and refuses to overwrite a different installed frame. Shared integration tests cover both packages' actual renderer selection, purchase/equip/reload and coast restoration.

`scripts/package-wardrobe-svg.cjs --rasterize` packages Tavi's continuity plan into 20 self-contained intermediate SVG image wrappers, then exports ordinary 512px PNGs with the isolated `@resvg/resvg-js` tool under `work/wardrobe-render-tools`. SVGs only clip/register whole raster figures; no body parts are edited. Intermediate SVGs stay in the review directory, while only the 20 compact PNG exports ship under `public/companion-room/wardrobe-v1/tavi-route-card-day/`. The original PNG bytes and prompt history remain preserved. The package is about 2.9 MB rather than the intermediates' 29 MB, and the existing renderer needs no atlas or runtime dependency changes.

Tavi's continuity pass registers both walk halves to the same idle-height target; preserving each older base half's different height had retained a visible jump. Final exported bounds are measured rather than inferred from the plan: all walking floors are y=495, height spread is 4px, all corners are transparent and no figure touches an image edge. See `work/town-events/wardrobe-expansion-v1/tavi-outfit-2-runtime-v1/runtime-verification.json`. Native live animation/acceptance remains open.

For reference-guided sources, `scripts/wardrobe-registration-audit.py` measures opaque connected figures without changing pixels. A nominal equal-cell edge crossing does not prove a clipped character. `scripts/wardrobe-registration-plan.py --owner tavi` (or `fenn`) writes whole-figure scale/translation metadata; `scripts/wardrobe-registered-preview.cjs` renders it through CSS. The earlier Tavi preview has 20 reference-guided review frames and the earlier Fenn preview has eight walk frames. Those historical computed previews stay inside 443px canvases with walk floors at y=435. Both residents now have separate complete installed 512px packages documented above. Preserve one uniform scale per walking source, review near/far limbs against the actual installed frames, and inspect cross-batch clothing/head-size continuity before packaging. Extra style-sheet references can leak the wrong pose order; the rejected Fenn second-half attempt is recorded in the registry.

Paid-art structural readiness now requires blink, all ten stationary action paths and eight populated distinct walk paths; swimsuits also require eight populated distinct swim paths. This code gate prevents incomplete paid sets being sold, but does not establish semantic pose/gait acceptance.

## Earlier four-by-four master layout

The original master sheets used this sixteen-slot layout; retain its ordering when reading those historical sources:

| Row | Frames, left to right |
| --- | --- |
| 1 | Idle, blink, read, think |
| 2 | Walk contact A, pass A, contact B, pass B |
| 3 | Sleep, drag, sketch, signature activity |
| 4 | Wave, window, rest, play |

The layout reserves slots for future actions; a resident without a specific drawing uses their existing neutral fallback. Unsupported player poses remain empty. Runtime adapters retain Mana's animated care and play sequences, Aishi's player atlas, and Office Coffee's repaired eight-frame alternating walk. These extensions use the same frame registration. Pet Bot retains its separate robot scale.

Age remains subtle within chibi style: Mana and Mira use a 2.75-head target and 144-pixel visible height; the coffee twins use 3 heads and 152 pixels; adults use 3.25 heads and 160 pixels. These are drawing targets, not automatic anatomical stretching. All map sizes derive from the same measured standing-art height and scene scale.

The new reading, thinking, sketching and signature poses are individual drawings. Mana tinkers with a gear toy, Mira studies a leaf, Luna writes stories, Lyra reviews a systems plan, Bram pours a drink, and Tessa repairs a mechanism. The full cast's mannerisms live in `src/core/spriteTemplate.ts`. Signature work props appear only when the resident's actual stationary work plan supports them; ordinary reading, travel and visits keep their own poses.

`scripts/plan_chibi_template.cjs` records the generation prompts and approved chibi references. `scripts/package_chibi_template.py --activate` requires all sixteen characters before switching the live mappings. `scripts/record_chibi_template.cjs` records provenance, template coverage and asset hashes in `chibi-template-manifest.json`. Original art and historical manifests remain intact.

Runtime packaging update (2026-12-18): Corin and Ellis Outfit 2 meet this contract with 5px/3px walk-height spreads. The installer now requires successful staged raster measurements matching every frame hash. Use the shared jobs registry and `verify-wardrobe-runtime.py --owner OWNER --staged` before installation; review actual normal-alpha exports as well.

2026-12-18 continuation: Soren/Mallow Outfit 2 use the same 512px/y495 contract with 4px/2px walk-height spreads. Before copying any file, installation preflights all source hashes, destination conflicts and manifest compatibility. Staged evidence must cover exactly the canonical twenty named frames. Static normal-alpha review remains necessary; raster measurements do not establish semantic pose or gait acceptance.

2026-12-18 continuation: Rhea Ribbon Workshop and Solene Pocket-First Set meet the 512px/y495 contract with 2px walk-height spreads. Long sleeves and plain clothing/pocket details are consistent after built-in corrections. `node scripts/wardrobe-bundle-audit.cjs` checks all registered installed package URLs and installation/public/production hashes (8 packages, 160 PNGs). Measurements and bundle integrity do not replace native visual/animation acceptance.

2026-12-18 continuation: Cardmaker’s Day and Pattern-Sampler meet the existing 512px/y495 contract with 4px/6px walk-height spreads. Job aliases `rhea3` and `solene3` select explicit owner/outfit/runtime-directory metadata without reusing Outfit 2 staging paths. Ten installed packages/200 PNGs pass production bundle hash and manifest-selection checks. Native animation acceptance remains separate.

2026-12-18 continuation: Quiet-Coast Weekend and Binding-Bench Apron meet the existing 512px/y495 contract with 2px/3px walk-height spreads. Before writing staging files, the packager prepares all twenty wrappers/rasters; missing sources, clipped geometry or renderer failure leave earlier exports intact. Twelve installed packages/240 PNGs pass production bundle verification. Native visual/animation acceptance remains open.

2026-12-18 continuation: Model-Boat Afternoon and Orchard Flowers meet the existing 512px/y495 contract with 2px/3px walk-height spreads. Installation now cross-checks all per-frame bounds/heights/floors and derives walk spread/hash uniqueness from the detailed evidence. All fourteen real staged reports pass; production audit verifies fourteen packages/280 PNGs. Native visual/animation acceptance remains open.

2026-12-18 continuation: Soren Outfit 2/3 corrected packages pass with 0px/3px walk-height spreads; Tavi Outfit 4 passes at 2px. Versioned replacements require matching previous manifest and all twenty old raster hashes before writing. Shared canvas remains 512px/y495. Anatomy review is separate from raster geometry checks.

2026-12-18 continuation: Fenn/Rhea Outfit 4 use the same 512px/y495 contract with 3px/4px walk-height spreads. Run `node scripts/wardrobe-pose-comparison.cjs JOB` for eight original/export pose pairs (standing, seated and walk 1/3/5/8), then review the full twenty-frame sheet. Geometry checks alone do not establish anatomy or semantic pose quality.

2026-12-18 continuation: Solene/Mallow Outfit 4 retain the 512px/y495 contract with 4px/0px walk-height spreads. Original-guided reviews caught sleeve length, gesture and seated-pose drift before installation. Solene's 7px walk draft was corrected rather than loosening the 6px gate. Geometry passing remains separate from anatomy/semantic review and native animation acceptance.

2026-12-18 continuation: Soren/Corin Outfit 4 retain the 512px/y495 contract at 4px/2px walk-height spreads. Action-gesture drift and an unwanted background glow were corrected in source art before installation. Complete contact-sheet and original/export comparison review remain separate from geometry checks and native live acceptance.

2026-12-18: Ellis Outfit 4 / Tavi Outfit 5 pass the 512px/y495 contract at 2px/6px walk-height spreads. `node scripts/wardrobe-costume-reference.cjs SOURCE_STRIP.png OUTPUT.png` creates one whole idle-figure costume reference using uniform scale and a crop, leaving source bytes unchanged and recording hashes/bounds in OUTPUT.png.json. This avoids presenting four costume poses beside four pose references, but does not guarantee pose or garment correctness: Tavi still needed a built-in correction. Inspect full exported sheets and original/export pairs. No body-part scaling or raster cleanup is permitted.

2026-12-18: Fenn Lantern-Tale Dress / Ellis Rest-Stop Weekend retain compact original-guided proportions in full twenty-frame and eight-pair static reviews. Runtime walk-height spreads are 1px/2px with the unchanged 512px/y495 contract. Fenn's gold hem details are sewn clothing decoration; sprites contain no held objects or scenery. Native live animation remains open.

2026-12-18: Rhea Thoughtful Errands / Solene After-Hours Linen pass the unchanged 512px/y495 contract at 5px/6px walk-height spreads. Original-guided source corrections removed a pen remnant and fixed hand placement, sleeve length, drag pose and gait height. Solene's first 9px walk export was rejected; the final source redraw passes without per-frame scaling or a relaxed gate. Full exported sheets and eight original/export pairs were visually reviewed. Native live animation remains open.

2026-12-18: Soren Quiet Breakwater / Mallow Harvest Picnic pass the unchanged 512px/y495 contract at 3px/2px walk-height spreads. Soren retains broad-head/compact-body proportions; Mallow retains a continuous skirt in seated and walking poses. Full twenty-frame sheets and eight original/export pairs per set were visually reviewed. Whole-figure uniform packaging preserves anatomy. Native live animation remains open.

2026-12-18: Corin Pottery Gallery completes daily-outfit parity. Twenty character-only frames pass the 512px/y495 contract at 6px walk-height spread, with full exported-sheet and eight-pair original/export review. The next swimsuit packages need eight swimming frames in addition to the twenty land frames; extend verification rather than installing a land-only swimsuit. Native live animation remains open.

2026-12-18: Red Buoy Rashguard establishes complete 28-frame continuation packaging: 20 land frames on 512px/y495 and 8 swimming frames on 640px with [440,220] anchor. The installer and bundle audit reject missing/stale swim frames; stage checks require eight distinct swim hashes. Review original/export swimming pairs alongside standing, seated and walk comparisons. Soren passes at 4px walk spread; native animation acceptance remains open.

2026-12-18: Mallow Garden-Leaf Suit adds a second complete 28-frame continuation package. The 512px/y495 land and 640px/[440,220] swim contracts remain unchanged, with 4px walk-height spread. Full land-sheet, eight land-pair and eight swimming-pair static reviews check proportions and continuity. Background-contaminated generated drafts were rejected rather than cleaned by raster editing. Native animation acceptance remains open.

2026-12-18: Fenn Sea-Route Suit adds the third complete 28-frame continuation package. The 512px/y495 land and 640px/[440,220] swim contracts remain unchanged, with 1px walk-height spread. Full land-sheet and eight land/eight swimming original/export pairs were reviewed for proportions, limbs, long-hair flow and clothing continuity. Native animation acceptance remains open.

2026-12-18: Corin Sea-Glass Panels adds the fourth complete 28-frame continuation package. The 512px/y495 land and 640px/[440,220] swim contracts remain unchanged, with 5px walk-height spread. Original/export swimming review rejected an oversized-head draft and selected replacement art closer to the original head/body ratio and horizontal torso length. All land poses and eight swimming pairs were reviewed statically; native animation acceptance remains open.

2026-12-18: Rhea Knotwork Suit adds the fifth complete 28-frame continuation package. The 512px/y495 land and 640px/[440,220] swim contracts remain unchanged, with 3px walk-height spread. Static original/export comparisons check anatomy, gestures and costume continuity; pen-bearing and obsolete hip-decoration drafts were superseded before installation. Native animation acceptance remains open.

2026-12-19: Solene Seamline Suit adds the sixth complete 28-frame continuation package. Land remains 512px/y495; swimming remains 640px/[440,220]. A 7px walk-spread draft was superseded by source art passing at 4px under the unchanged 6px gate. Original/export comparisons check anatomy, gait and cream seam continuity. Native animation acceptance remains open.

2026-12-19: Tavi Seafoam Buoy Set adds the seventh complete 28-frame continuation package. Land remains 512px/y495; swimming remains 640px/[440,220]. Walk art passes at 5px under the unchanged 6px height-spread gate. Original/export comparisons check anatomy, gait, long sleeves and costume continuity. Native animation acceptance remains open.

2026-12-19: Ellis Quiet-Cove Rashguard adds the eighth complete 28-frame continuation package. Land remains 512px/y495; swimming remains 640px/[440,220]. Walk art passes at 5px under the unchanged 6px height-spread gate. Original/export comparisons check anatomy, gait, long sleeves and costume continuity. Native animation acceptance remains open.

2026-12-19: Soren Tiny-Sail Trunks adds the ninth complete 28-frame continuation package. Land remains 512px/y495; swimming remains 640px/[440,220]. Walk art passes at 3px under the unchanged 6px height-spread gate. Original/export comparisons check anatomy, gait, bare feet and sailboat-print continuity. Native animation acceptance remains open.

2026-12-19: Mallow Citrus-Blossom Swim Set adds the tenth complete 28-frame continuation package. Land remains 512px/y495; swimming remains 640px/[440,220]. Walk art passes at 4px under the unchanged 6px height-spread gate. Original/export comparisons check anatomy, gait, coral/green trim and costume continuity. Native animation acceptance remains open.

2026-12-19: Fenn Paper-Boat source drafts are incomplete and uninstalled. Original-guided prompts and source copying do not establish runtime anatomy or registration acceptance; all eight swimming poses and measured export review remain. The installed count stays 230.

2026-12-19: Corin Ceramic-Glaze Suit adds the eleventh complete 28-frame continuation package. Land remains 512px/y495, swimming 640px/[440,220]; walk-height spread is 3px under the unchanged 6px gate. Original/export anatomy, gait and matte-panel continuity were reviewed. Fenn remains incomplete; native animation acceptance remains open.

2026-12-19: Rhea Handmade-Card Swim Set adds the twelfth complete 28-frame continuation package. Land remains 512px/y495, swimming 640px/[440,220]; walk-height spread is 4px under the unchanged 6px gate. Original/export anatomy, gait and cream/apricot/plum panel continuity were reviewed. Fenn remains incomplete; native animation acceptance remains open.

2026-12-19: Solene Fabric-Pattern Swim Set adds the thirteenth complete 28-frame continuation package. Land remains 512px/y495, swimming 640px/[440,220]; walk-height spread is 5px under the unchanged 6px gate. Original/export anatomy, gait and teal/plum/gold panel continuity were reviewed. Fenn remains incomplete; native animation acceptance remains open.

2026-12-19: Tavi Route-Card Swim Set adds the fourteenth complete 28-frame continuation package. Land remains 512px/y495, swimming 640px/[440,220]; walk-height spread is 6px within the unchanged 6px gate. Original/export anatomy, gait and butter-yellow/navy rashguard and shorts continuity were reviewed. Fenn remains incomplete; native animation acceptance remains open.

2026-12-19: Ellis Scenic-Detour Swim Set adds the fifteenth complete 28-frame continuation package. Land remains 512px/y495, swimming 640px/[440,220]; walk-height spread is 5px within the unchanged 6px gate. Original/export anatomy, gait and mustard/teal panel and chest-motif continuity were reviewed. Fenn remains incomplete; native animation acceptance remains open.

2026-12-19: Fenn Paper-Boat Swim Set completes the sixteenth 28-frame swimsuit continuation package and all 48 missing wardrobe sets. Land remains 512px/y495, swimming 640px/[440,220], with 2px walk-height spread. Original/export proportions, hair flow, gait and coral/ivory continuity reviewed manually. Native animation acceptance remains open.
