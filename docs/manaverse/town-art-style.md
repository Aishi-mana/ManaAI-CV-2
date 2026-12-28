> Active world avatars now use the [shared chibi template](chibi-template.md). Earlier natural-proportion assets are retained as history.

# Manaverse art style

The bundled town uses cel-shaded anime game art: clean dark outlines, flat local colors, one sharply bounded shadow tone per material, restrained highlights, and no painterly grain or airbrushed shading. Character identities, clothing, ages, room layouts, road connections and doorway positions are preserved.

The [age-proportion pass](age-proportions.md) is historical. Active world avatars follow the [shared chibi template](chibi-template.md); existing full-body portraits retain their portrait proportions. New wardrobe sprites must preserve the installed chibi identity/anatomy and contain only the character and worn clothing/accessories, with empty hands and no windows, scenery, furniture or loose objects.

## Asset routing

`src/core/townArtManifest.json` maps original bundled paths to versioned assets under `public/companion-room/cel/`. Rendering, CSS-based sprites, phone portraits and diary guest references use the same lookup. Original artwork remains intact. Saved personal images and user-created items pass through unchanged.

`scripts/plan_town_art_refresh.cjs` inventories active backgrounds, objects, older cast sheets and portraits. `scripts/preview_town_art.py` creates review contact sheets. `scripts/prepare_town_art_refresh.py` crops the generated sheets, registers frames at a shared baseline using one scale per animation, restores the original object canvas footprints and losslessly encodes the approved assets.

The four newest residents already have cel-shaded sheets. Native SVG garden plants, event decorations and home keepsake icons already use flat outlined artwork. These are retained rather than regenerated.

## Walking

Office Coffee uses an eight-frame gentle walking cycle. Her left trouser seam identifies the leg across the two opposite contacts. The notebook is stowed while she walks. The movement clock starts at frame zero when movement begins, advances in sequence, respects reduced motion, and stops when hidden or idle. Walking actors do not also receive the idle breathing deformation.

## Future artwork

Furniture and empty-room generation prompts request this same style and preserve the reference camera. Diary illustrations already request clean cel shading and separate cast references. Historical illustrations are not redrawn automatically.

## Reproduction

Semantic edits were generated with the built-in ImageGen tool using the original asset and the approved Gem sprite as references. The refresh manifest records each exact prompt, original reference path and generated source path. Only cropping, registration, padding, resizing and lossless encoding are performed by the packaging script.

The exact requests and final asset hashes are in [the refresh manifest](town-art-refresh-manifest.json). Activity-pose corrections preserve Luna’s standing sketch/window poses, Lyra’s single bottle, and Mira’s separate drawing, waving, leaf and quiet-rest poses. Mana’s accepted movement sheet contains only idle and walking frames, with opposite leading feet and a passing pose between contacts.

## Verification

The final suite passed 1,367 tests with two existing skips (1,369 total), and the production build passed. The original bundled-asset integrity checks remain valid. All 185 art redirects resolve, 244 refreshed/retained asset hashes are recorded, and Office Coffee’s eight frames have clear margins and a shared floor baseline. Navigation, arrival cameras and reachable activity/transfer spots across all 35 maps passed their existing regression checks. Generated sheets, room layouts, cast proportions and phone crops were also reviewed visually.
