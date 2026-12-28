# Modular town characters

The in-app [Character builder](character-builder.md), available under More, now edits part positions, joint placements, outfits and sixteen-frame animation clips. Saved projects remain separate from the town during template review.

Luna is the first **review prototype**. No modular artwork has been promoted into the live town, and other residents have not been regenerated. The standing Luna reference remains the style reference. The new renderer is wired behind an explicit `release: "world"` gate; review assets cannot silently replace a resident.

The character owns stable identity and body layers: head/hair, blink expression, torso, arms and legs. An outfit owns dress, cardigan, sleeves, boots and beret. Every layer attaches to a named bone in one 443-pixel square frame. A sleeve uses exactly the arm's transform, and a boot uses exactly the leg's transform. Changing clothes never changes the gait, face, body geometry or world scale.

The gait is sampled from a local sixteen-frame cycle. Opposite legs alternate, the same-side arm swings in the opposite direction to its leg, and the head/torso remain fixed. Visibility and reduced-motion behavior use the existing shared walk clock. Dragging hides the assembled rig just as it hides raster sprites.

`ModularCharacterSprite.tsx` composes generated raster cutouts using SVG; it does not replace character artwork with vector drawings. `modularCharacter.ts` defines the reusable contract, outfit resolution, layer order, validation and gait. `lunaModularCharacter.json` contains the actual attachment positions and default outfit. Unknown outfit IDs resolve to the default outfit.

The demo compares the usual outfit with the **same dress without the cardigan**. This demonstrates removable clothing using existing pieces; it is not a newly designed outfit or a new wardrobe menu. The head remains identical in both versions. New outfit designs and persistent resident wardrobe choices can be added after the template is approved.

Only idle, manual blink and walking are implemented in this prototype. Reading, drawing, carrying and bed-ready sleeping still need modular poses and prop attachments before outfit switching can safely work through all activities. Do not promote the rig by simply flipping its release flag: finish those poses and visually approve the assembled result first. Younger residents will need reviewed child anatomy on the same rig contract, rather than shrunken adult bodies.

Rebuild the cutouts with `scripts/prepare_modular_luna.py`. It performs only cropping, padding and lossless encoding; ImageGen produced the body/clothing artwork and transparent cutouts. Rebuild and inspect the isolated demo with `node scripts/preview-modular-luna.cjs --inspect`. It writes `work/town-events/modular-luna/index.html` and a browser report without reading or altering any user save.
