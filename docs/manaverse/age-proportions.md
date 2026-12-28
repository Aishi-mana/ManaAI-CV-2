> Active world avatars now use the [shared chibi template](chibi-template.md). Earlier natural-proportion assets are retained as history.

# Age-aware avatar proportions

Town sprites keep the cel-shaded anime style while following the known visual age in each resident profile. Adult profiles remain “adult”; no numeric adult ages are invented.

| Visual group | Residents | Anatomy target | Standing height at town 100% |
| --- | --- | --- | --- |
| 7–8 | Mana, Mira | About 4.5 heads; child face, small shoulders and short child limbs | 144 design pixels |
| 9–10 | Git Coffee, Office Coffee | About 5 heads; child build with somewhat longer limbs | 156 design pixels |
| Adult | Aishi’s avatar and all adult residents | About 6.5 heads; adult torso, shoulders and limbs | 180 design pixels |

These are drawing targets, not biological measurements. Hair, hats and headphones are excluded from head-count comparisons. The existing full-body portraits already depict the correct age groups and remain the identity references. Pet Bot keeps its existing size.

`src/core/characterProportions.ts` derives the visual group from profile ages and applies one shared height target on every map. `src/core/ageArtMetrics.json` records actual opaque standing heights, so transparent canvas padding cannot make one resident unexpectedly smaller. Animation frames retain one scale within each sheet and a common floor baseline; poses are never stretched separately to equal heights.

`src/core/ageArtManifest.json` takes precedence over the earlier style-only refresh through `townArt()`. This prevents an older chibi image from returning through a different room, map marker, drag preview or routine. Existing saved personal images and the user’s imported avatar layers are untouched.

The reference sheets preserve each actual activity and prop: sketchbooks and pencils, Lyra’s single bottle, Mira’s leaf and quiet-rest poses, Mana’s watering direction, and the opposite contacts in Office Coffee’s eight-frame walk. The exact built-in ImageGen requests, reference frames and final file hashes are recorded in the age-proportion manifest.

Scripts: `plan_age_art.cjs`, `prepare_age_references.py`, `package_age_art.py`, and `preview_age_art.py`. Packaging stages files without changing the live cast; activation requires all nineteen sheets and measured sizes for all sixteen human avatars.

## Verification

The final production build passed. The full regression suite passed 1,370 tests with two existing skips (1,372 total). All 176 approved age-aware assets passed transparency, margin and hash checks; the sixteen measured standing heights match their age targets, and Office Coffee’s eight live walk frames share the floor baseline. The existing 35-map navigation and activity checks also pass.

See [the exact generation requests, measured actor data and asset hashes](age-proportions-manifest.json). Full-body portraits, backgrounds, saved personal images and imported avatar layers retain their existing artwork.
