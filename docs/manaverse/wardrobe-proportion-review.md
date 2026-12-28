# Character proportion review — 2026-12-18

The read-only comparison covers the eight later Coast Lane owners: original idle, Outfit 2 idle and Outfit 3 idle. Run `node scripts/wardrobe-proportion-review.cjs`. Output: [comparison](../../work/town-events/wardrobe-expansion-v1/proportion-review-20261218.png). Original 443px canvases are translated onto the same 512px/y495 registration without changing world scale. WebP references are decoded into disposable PNG previews because Resvg does not display WebP; source and installed assets are untouched.

Total height, transparent corners and foot-floor checks do not establish anatomical consistency. Compare head size, chin/shoulder position, torso length, hip position and leg length within each owner, allowing for garment volume. This is a visual assessment, not an automated anatomical measurement.

Findings:

- Soren Outfit 2/3 previously showed smaller-looking heads and longer bodies. Forty corrected frames are now installed in versioned packages after original/old/new comparison and full action/walk review. The broader head and compact silhouette are closer to the original. Old files remain preserved. [Before/after comparison](../../work/town-events/wardrobe-expansion-v1/soren-before-after-proportions-20261218.png). Passing geometry alone did not resolve this issue; native animation acceptance remains open.
- Corin Sea-Glass Walk and Ellis Landmark Sketch Day were reviewed against original and Outfit 2 before installation. Their static silhouettes are reasonably close; Corin's bun/hair mass and Ellis's forelock remain consistent. No anatomy stretch or body-part splicing was used.
- Tavi, Fenn, Rhea, Solene and Mallow retain recognizable silhouettes across these idle variants. Clothing changes apparent width; this idle comparison alone does not certify all action/walk proportions or older wardrobe sets.

Next: continue original-guided anatomy review for remaining wardrobe sets. Extend comparison to action/walk poses and older residents. Native in-app animation acceptance remains open.

Tavi Outfit 4 was also reviewed against her original poses with compact proportions and a corrected final walk stride. Its twenty-frame static contact sheet passes; native live acceptance remains open.

## Story Exchange and Color Study — 2026-12-18

Fenn/Rhea Outfit 4 were compared against their original standing, seated and walking sprites at unchanged world scale. Head widths, chin/shoulder levels and compact body lengths remain reasonably close; garment volume changes apparent width. No anatomy stretching or splicing was used. Rhea's skirt fold was redrawn to retain a continuous skirt rather than the original culotte shape. Full twenty-frame sheets were also reviewed before installation. Native live animation remains unverified.

Run `node scripts/wardrobe-pose-comparison.cjs fenn4` or `rhea4`. The helper draws eight pairs: idle, think, rest, play, walk-1, walk-3, walk-5, walk-8. It reads actual exports and decodes original WebP references into disposable previews only. It does not produce an anatomy pass/fail score or replace full-frame review.

- [Fenn original/export comparison](../../work/town-events/wardrobe-expansion-v1/fenn-outfit-4-runtime-v1/original-pose-comparison.png)
- [Rhea original/export comparison](../../work/town-events/wardrobe-expansion-v1/rhea-outfit-4-runtime-v1/original-pose-comparison.png)

## Shop-Floor Ease and Seasonal Crate — 2026-12-18

Solene/Mallow Outfit 4 were compared against original standing, seated and walking poses at unchanged world scale, followed by complete twenty-frame contact-sheet review. Head/body proportions remain reasonably close in static comparisons. Solene's cardigan changes apparent width; Mallow's darker ochre/forest palette differentiates her original yellow/olive outfit. Sleeve length, seated pose and gesture drift were corrected through built-in source edits before packaging. No anatomy stretching or body-part splicing was used. Native live animation remains open.

- [Solene original/export comparison](../../work/town-events/wardrobe-expansion-v1/solene-outfit-4-runtime-v1/original-pose-comparison.png)
- [Mallow original/export comparison](../../work/town-events/wardrobe-expansion-v1/mallow-outfit-4-runtime-v1/original-pose-comparison.png)

## Tide-Chart Notes and Careful Repair — 2026-12-18

Soren/Corin Outfit 4 were reviewed against original standing, seated and walking poses at unchanged world scale, alongside complete twenty-frame sheets. Their head/body proportions remain reasonably close in static comparisons. Both sets needed action-gesture corrections; Corin also needed bib/belt removal and a clean redraw after an edit retained background glow. Only the clean character-only sources are packaged. No anatomy stretching or body-part splicing was used. Native live animation remains open.

- [Soren original/export comparison](../../work/town-events/wardrobe-expansion-v1/soren-outfit-4-runtime-v1/original-pose-comparison.png)
- [Corin original/export comparison](../../work/town-events/wardrobe-expansion-v1/corin-outfit-4-runtime-v1/original-pose-comparison.png)

## Scenic Detour and Keyless Afternoon — 2026-12-18

Ellis Outfit 4 and Tavi Outfit 5 were reviewed in full twenty-frame exported sheets and eight original/export pairs at unchanged world scale. Compact head/body ratios remain reasonably close in static comparisons. Ellis's trousers were extended in source art to remove exposed shins; Tavi's sleep/seated group was corrected to remove an extra figure, old outfit and pillow. Final sprites contain only the character. Mechanical packaging uses only whole-figure uniform scale/translation/clipping. Geometry checks and manual anatomy review do not replace native live animation acceptance, which remains open.

- [Ellis full runtime sheet](../../work/town-events/wardrobe-expansion-v1/ellis-outfit-4-runtime-v1/runtime-review.png)
- [Ellis original/export comparison](../../work/town-events/wardrobe-expansion-v1/ellis-outfit-4-runtime-v1/original-pose-comparison.png)
- [Tavi full runtime sheet](../../work/town-events/wardrobe-expansion-v1/tavi-outfit-5-runtime-v1/runtime-review.png)
- [Tavi original/export comparison](../../work/town-events/wardrobe-expansion-v1/tavi-outfit-5-runtime-v1/original-pose-comparison.png)

## Lantern-Tale Dress and Rest-Stop Weekend — 2026-12-18

Fenn and Ellis Outfit 5 were reviewed in full twenty-frame exported sheets and eight original/export pairs at unchanged world scale. Static head/body proportions remain reasonably close to the original compact silhouettes. Fenn's long hair, gold pin and dress hem details remain consistent; Ellis retains his broad copper forelock, soft-teal sweater, full-length trousers and low brown shoes. Read/sketch/work/play sprites have empty hands, and sleep sprites have no pillow. Eight distinct source-guided walk phases pass geometry checks at 1px/2px height spreads. Manual visual assessment and geometry do not replace native live animation acceptance, which remains open.

- [Fenn full runtime sheet](../../work/town-events/wardrobe-expansion-v1/fenn-outfit-5-runtime-v1/runtime-review.png)
- [Fenn original/export comparison](../../work/town-events/wardrobe-expansion-v1/fenn-outfit-5-runtime-v1/original-pose-comparison.png)
- [Ellis full runtime sheet](../../work/town-events/wardrobe-expansion-v1/ellis-outfit-5-runtime-v1/runtime-review.png)
- [Ellis original/export comparison](../../work/town-events/wardrobe-expansion-v1/ellis-outfit-5-runtime-v1/original-pose-comparison.png)

## Thoughtful Errands and After-Hours Linen — 2026-12-18

Rhea/Solene Outfit 5 were compared against original standing, seated and walking poses at unchanged world scale, alongside complete twenty-frame exported sheets. Static head/body ratios remain reasonably close to the compact originals. Rhea retains her asymmetric plum bob, coral barrette and turquoise eyes, with two separate cream culotte legs. Solene retains her braided crown/low bun, warm skin, cream tunic and plum trousers. Built-in source edits removed Rhea's pen remnant and corrected play hands and sleeve length; Solene's tucked-knee drag pose and 9px walk-height spread were corrected before installation. Final walk spreads are 5px/6px under the unchanged gate. No anatomy stretching or body-part splicing was used. Native live animation acceptance remains open.

- [Rhea full runtime sheet](../../work/town-events/wardrobe-expansion-v1/rhea-outfit-5-runtime-v1/runtime-review.png)
- [Rhea original/export comparison](../../work/town-events/wardrobe-expansion-v1/rhea-outfit-5-runtime-v1/original-pose-comparison.png)
- [Solene full runtime sheet](../../work/town-events/wardrobe-expansion-v1/solene-outfit-5-runtime-v1/runtime-review.png)
- [Solene original/export comparison](../../work/town-events/wardrobe-expansion-v1/solene-outfit-5-runtime-v1/original-pose-comparison.png)

## Quiet Breakwater and Harvest Picnic — 2026-12-18

Soren/Mallow Outfit 5 were compared against original standing, seated and walking poses at unchanged world scale, alongside complete twenty-frame exported sheets. Soren's broad head and compact body remain reasonably close to the original, avoiding the smaller-head/longer-body drift found in earlier sets. Mallow retains her copper braid, worn leaf clip and continuous skirt. Hands are empty; no rescue equipment, boats, baskets, plants or pillows remain. Eight distinct source-guided walk phases pass the unchanged geometry gate at 3px/2px height spreads. These are manual static observations, not an automatic anatomy score or native animation acceptance.

- [Soren full runtime sheet](../../work/town-events/wardrobe-expansion-v1/soren-outfit-5-runtime-v1/runtime-review.png)
- [Soren original/export comparison](../../work/town-events/wardrobe-expansion-v1/soren-outfit-5-runtime-v1/original-pose-comparison.png)
- [Mallow full runtime sheet](../../work/town-events/wardrobe-expansion-v1/mallow-outfit-5-runtime-v1/runtime-review.png)
- [Mallow original/export comparison](../../work/town-events/wardrobe-expansion-v1/mallow-outfit-5-runtime-v1/original-pose-comparison.png)

## Pottery Gallery — 2026-12-18

Corin Outfit 5 was compared against original standing, seated and walking poses at unchanged world scale, alongside the complete twenty-frame exported sheet. Her open loop bun, wavy bob and compact head/body ratio remain reasonably close to the original. The ochre blouse keeps long sleeves, and the teal skirt remains continuous in seated/cross-legged and walking poses. Hands are empty; no shells, cups, pots or pillows remain. Eight distinct source-guided walk phases pass the unchanged geometry gate at 6px height spread. Manual static review does not replace native animation acceptance.

- [Corin full runtime sheet](../../work/town-events/wardrobe-expansion-v1/corin-outfit-5-runtime-v1/runtime-review.png)
- [Corin original/export comparison](../../work/town-events/wardrobe-expansion-v1/corin-outfit-5-runtime-v1/original-pose-comparison.png)

## Red Buoy Rashguard — 2026-12-18

Static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body proportions, compact torso, short limbs, identity, clothing and gait were compared visually. Sources remain unchanged; packaging uses only whole-figure uniform registration and mechanical SVG export. No body-part stretching, raster splicing, objects, windows, scenery or water effects. Swimming drawings preserve the original prone facing and compact silhouette. Long sleeves cover forearms; legs remain bare below navy trunks. Static visual judgment is not an automatic anatomy score or native animation acceptance.

- [Land original/export pairs](../../work/town-events/wardrobe-expansion-v1/soren-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/soren-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Garden-Leaf Suit — 2026-12-18

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body ratio, compact torso, short limbs, gestures, gait and costume continuity were compared visually. Three background-contaminated drafts were rejected and retained separately. All ten saved generated sources match their originals by hash; only seven selected groups feed packaging. No raster cleanup or independent body-part edits were used. The braid, leaf hairclip, green eyes, cream suit trim and bare feet remain consistent across land and prone swimming poses. Original/export comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Mallow land original/export pairs](../../work/town-events/wardrobe-expansion-v1/mallow-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight Mallow swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/mallow-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Sea-Route Suit — 2026-12-18

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Her large head, compact torso, short limbs, gestures, gait, hair flow and costume continuity were compared with the originals. All seven generated source PNGs match their saved originals by hash. Packaging uses only whole-figure uniform registration and mechanical SVG export; no anatomy stretching, raster cleanup or body-part splicing. Static comparison checks hair and identity continuity alongside visible arm/leg anatomy and swimming strokes. This is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Fenn land original/export pairs](../../work/town-events/wardrobe-expansion-v1/fenn-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight Fenn swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/fenn-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Sea-Glass Panels — 2026-12-18

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. The first two swimming groups had an oversized head relative to the originals and were rejected. Replacement groups use the original swimming poses directly to keep the head/body ratio and horizontal torso length closer. Both rejected groups remain separate provenance; seven selected groups feed packaging. All nine saved generated PNGs match their originals by hash. Only whole-figure uniform registration and mechanical SVG export were used, with no raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Corin land original/export pairs](../../work/town-events/wardrobe-expansion-v1/corin-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight corrected Corin swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/corin-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Knotwork Suit — 2026-12-18

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, gait and clothing continuity were checked against the originals. A pen-bearing gesture draft and three swimming costume drafts were rejected or superseded. All eleven saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Imagegen corrected semantic art issues; packaging uses only whole-figure uniform registration and mechanical SVG export, with no raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Rhea land original/export pairs](../../work/town-events/wardrobe-expansion-v1/rhea-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight Rhea swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/rhea-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Seamline Suit — 2026-12-19

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, opposing arm/leg phases, hair and costume continuity were compared with the originals. A faint-seam swimming draft and a walk source with 7px height spread were superseded. Corrected art passes at **4px walk-height spread** under the unchanged 6px limit. All nine saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic changes use imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Solene land original/export pairs](../../work/town-events/wardrobe-expansion-v1/solene-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight Solene swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/solene-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Seafoam Buoy Set — 2026-12-19

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. All seven saved generated PNGs match their originals by hash and feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Tavi land original/export pairs](../../work/town-events/wardrobe-expansion-v1/tavi-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight Tavi swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/tavi-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Quiet-Cove Rashguard — 2026-12-19

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. A walk draft with background haze was rejected. All eight saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Ellis land original/export pairs](../../work/town-events/wardrobe-expansion-v1/ellis-swimsuit-2-runtime-v1/original-pose-comparison.png)
- [All eight Ellis swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/ellis-swimsuit-2-runtime-v1/original-swim-comparison.png)

## Tiny-Sail Trunks — 2026-12-19

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. A walk draft with a shoe-like sole was rejected and redrawn with a bare foot. All eight saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Soren land original/export pairs](../../work/town-events/wardrobe-expansion-v1/soren-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Soren swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/soren-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Citrus-Blossom Swim Set — 2026-12-19

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. A swimming trim draft, a swimming draft with faint green body marks and a walk draft with 7px height spread were superseded. Corrected sources pass at 4px under the unchanged 6px gate. All ten saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Mallow land original/export pairs](../../work/town-events/wardrobe-expansion-v1/mallow-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Mallow swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/mallow-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Fenn Paper-Boat draft — 2026-12-19

Five land source groups were drawn against original pose references. A textured-background walk draft was rejected. These sources have no runtime proportion/gait/registration acceptance; swimming generation was blocked before any swim source existed. No anatomy stretching, body-part edits or raster cleanup occurred. See [the continuation checkpoint](wardrobe-continuation-checkpoint.md).

## Ceramic-Glaze Suit — 2026-12-19

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. A resting-pose draft with background glow and a swimming draft with inconsistent back panels were rejected or superseded. All nine saved generated PNGs match their originals by hash; seven selected groups feed packaging. Semantic corrections use imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Corin land original/export pairs](../../work/town-events/wardrobe-expansion-v1/corin-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Corin swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/corin-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Handmade-Card Swim Set — 2026-12-19

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. A swimming draft with background haze and old hip bows, and a walk source with 8px height spread, were superseded. Corrected source art passes at 4px under the unchanged 6px gate. All nine saved generated PNGs match their originals by hash; seven selected groups feed packaging. Semantic corrections use imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Rhea land original/export pairs](../../work/town-events/wardrobe-expansion-v1/rhea-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Rhea swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/rhea-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Fabric-Pattern Swim Set — 2026-12-19

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. Two resting-pose drafts with background glow were rejected; the selected fresh source has clear alpha. All nine saved generated PNGs match their originals by hash; seven selected groups feed packaging. Verbatim prompts for the earlier seven land calls were unavailable after session compaction and are explicitly marked unavailable rather than reconstructed; both new swimming prompts are preserved. Source paths, statuses and hashes remain recorded. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Solene land original/export pairs](../../work/town-events/wardrobe-expansion-v1/solene-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Solene swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/solene-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Route-Card Swim Set — 2026-12-19

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. One resting-pose draft with background glow was rejected; the selected fresh source has clear alpha. All eight saved generated PNGs match their originals by hash; seven selected groups feed packaging. All eight verbatim prompts, original paths, statuses and hashes are preserved. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Tavi land original/export pairs](../../work/town-events/wardrobe-expansion-v1/tavi-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Tavi swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/tavi-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Scenic-Detour Swim Set — 2026-12-19

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. Three resting-pose attempts with background haze, including an unsuccessful background-removal edit, were rejected; a fresh costume-guided source has clear alpha. All ten saved generated PNGs match their originals by hash; seven selected groups feed packaging. All ten verbatim prompts, original paths, statuses and hashes are preserved. The standing play gesture uses an empty open hand; the original leaf is omitted. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static comparison is manual visual judgment, not an automatic anatomy score or native animation acceptance.

- [Ellis land original/export pairs](../../work/town-events/wardrobe-expansion-v1/ellis-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Ellis swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/ellis-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Paper-Boat Swim Set — 2026-12-19

The earlier swimming-generation rejection is historical: both new reference-guided swim strips succeeded in this continuation. The original blocked request and prompts remain preserved in `prompts-fennSwim3-blocked-history-20261219.json`; no CLI/API fallback was used. Eight generated source copies match their originals by hash, with seven selected groups and one rejected textured-background walk draft. All prompts and source paths are retained. Manual normal-alpha review covered the full land sheet, eight original/export land pairs and all eight swimming pairs at unchanged world scale, comparing head/body ratio, short limbs, gestures, opposing walk phases, hair flow and costume panels. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static review is manual judgment, not native animation acceptance.

- [Fenn land original/export pairs](../../work/town-events/wardrobe-expansion-v1/fenn-swimsuit-3-runtime-v1/original-pose-comparison.png)
- [All eight Fenn swimming original/export pairs](../../work/town-events/wardrobe-expansion-v1/fenn-swimsuit-3-runtime-v1/original-swim-comparison.png)

## Native preview sampling — 2026-12-19

Fenn’s Paper-Boat Swim Set rendered in the native Thread & Tide catalog with the expected identity, coral/ivory panels, full figure and empty hands. Mana’s movement between positions/scenes was sampled. No source or runtime sprite bytes were modified. This does not accept all wardrobe animations, head/body continuity across every transition, both walking directions or every swimming phase. See [native evidence and remaining checks](../../work/native-acceptance-results-20261219.json).


## 2026-12-19 — Native Aishi coast samples

Two native visits sampled Signature swimsuit and purchased Festival swim through land movement, water entry, changing swimming poses in both facings and shore return. Hair, costume identity, compact proportions and shore registration appeared consistent against the original daily look and shop previews; leaving the coast restored daily clothes. No props or scenery baked into these sampled character sprites were observed. No image bytes changed. This does not accept every phase, every owner or all 48 continuation sets. See [live evidence](../../work/native-wardrobe-purchase-results-20261219.json).


## 2026-12-19 — Original Aishi blink and Mana beanbag

Aishi’s restored idle and old blink were different whole drawings. The new reference-guided character-only blink is uniformly registered to the original idle: same y435 baseline, 1px opaque-height difference and 2px width difference. Native Street samples captured closed eyes without the earlier obvious size jump; standing and walking originals remain unchanged. Source, prompt and hashes are in [blink provenance](../../work/town-events/aishi-blink-continuity-20261219/registration.json). No body-part transforms or splicing were used.

Mana’s living-room rest now uses seat contact rather than route feet, with a pose-specific canvas anchor and drawing order above the beanbag. A naturally selected native quiet break visibly seated her on the cushion. Bedroom nap shares the corrected helper but remains separately unobserved. Cloud casual saved equip appeared after reload and process restart; the first pre-reload world appearance was inconclusive, so immediate appearance transitions remain open. These samples do not accept all owners, outfits, phases or facings. See [live results](../../work/native-wardrobe-daily-results-20261219.json).


## 2026-12-19 — Same-session daily switching and coast restoration

Aishi’s Cloud casual visibly switched to the original jacket and back through the native shop without a reload. After a beach visit selected Signature swimsuit, returning to market restored the equipped sweater and grey trousers. Standing and short daily movement samples at normal scene scale retained identity, costume details and apparent proportions, with character-only art and no new image edits. Native re-entry after a full post-restore process restart also displayed Cloud casual. Exact switch-frame latency and every gait/blink/action phase were not measured; this accepts the sampled selection/continuity path, not the complete animation matrix. The earlier inconclusive immediate-equip note is superseded for this case. See [native results](../../work/native-restore-switching-results-20261219.json).

## 2026-12-19 — Wallet and packaging continuation

No sprite bytes changed. Solene’s off-duty catalog preview and short world idle/blink sample remained character-only. Original idle and installed off-duty idle were inspected for braided brown hair, head/body ratio, short limbs and costume continuity; the world sample retained the cream jacket, plum top and green trousers. Native purchase/equip and standalone release persistence passed; a complete same-scale original-versus-equipped world animation matrix was not captured. Aishi Cloud casual also displayed in the standalone release living space. All 48 continuation packages / 1,088 PNGs pass the production bundle audit. Complete action, phase, facing and all-owner proportion/continuity acceptance remains open; packaging success cannot establish anatomical consistency.

## 2026-12-19 — Additional live gait endpoints

Aishi Cloud casual was sampled walking in opposing directions across the living-space floor at 100% scale, followed by the idle endpoints. No obvious head/body scale jump, costume change or floor-registration jump was observed; hands stayed empty. One click outside clear floor did not move the character and is excluded from movement evidence. No sprite bytes changed. The complete phase, facing, action, blink, owner and swimsuit matrix remains open.

## 2026-12-19 — Installed coast and swimming sample

The installed build at normal100% scale displayed Aishi Cloud casual on the Living space/Street/Park route, selected Signature swimwear at the beach, and restored Cloud casual on returning to market. Short samples captured land walking, dry shore → water, distinct right/left swimming gestures and water → dry-sand standing. Apparent head/body scale and costume identity stayed recognizable, with no obvious floor/water registration jump. Hands were empty; no sprite bytes changed or props/scenery were added. This does not establish every swim phase, blink/action, owner or costume. See [installed evidence](../../work/native-installed-runtime-results-20261219.json).

## 2026-12-19 — Supervised-purchase continuation samples

No sprite bytes changed. Short installed Aishi Cloud casual opposing gait/idle and Living/Street/Park/Beach/Market samples retained apparent head/body proportions, empty hands, costume continuity and floor registration at 100% scale. Mana original standing/greeting was also viewed. These repeat limited paths; no new all-owner or complete phase/blink/action acceptance is claimed. The full matrix remains open. See [scoped native findings](../../work/supervised-child-live-results-20261219.json).

## 2026-12-19 — Neri Coastal lounge native gait sample

In the source-linked native app at 100%, Neri wore the saved Coastal lounge (`neri:outfit-5`) in her cottage. Two normal same-room drag/drop interactions were followed by short return walks in opposite directions and a return to her stationary sketch point. Recognizable teal ponytail/coral ribbon, amber eyes, cream wrap layer and sage culottes retained apparent head/body scale and floor registration across the sampled poses. Original versus equipped read and sketch sources were viewed to compare the same authored activity and proportions. No image edits or added props/scenery occurred. The held drag pose, every gait phase, blink and the rest of the full animation matrix remain open. This repositioning was solely a visual check; no shopper was moved into a purchase gate. Aishi Cloud casual also showed a closed-eye blink at normal scale with no obvious size jump. See [scoped results](../../work/shopping-focus-package-results-20261219.json).

## 2026-12-19 — Installed Solene off-duty gait sample

The existing installed app at `http://tauri.localhost/` displayed Solene’s saved off-duty outfit in the apartment lobby at 100%. Aishi reached the lobby through ordinary Living/Street/Square/Second Street/Market/Coast Lane doors so the observer camera could not auto-return mid-sample. Two normal same-room drag/drop interactions and consecutive timed native observations captured several return-walk phases facing left and right, followed by her original standing point. Braided brown hair, cream jacket, plum top, green trousers and apparent scale/floor registration stayed continuous within the sampled outfit. Original and equipped idle references were viewed; exact original head/body parity was not quantified or closed. An earlier observer-camera attempt and initial inconclusive single post-drop captures are excluded from gait acceptance. Held drag, all eight phases, blink and the full action matrix remain open. No image edits, new props/scenery or purchases occurred; repositioning was solely for animation review. See [scoped evidence](../../work/shopping-focus-package-results-20261219.json).
