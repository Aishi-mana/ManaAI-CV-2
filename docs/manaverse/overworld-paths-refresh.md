# Overworld paths artwork refresh

## Town overview

The phone map now resolves to `public/companion-room/overworld-paths-v1/overview.webp`. All 30 markers were repositioned against the new illustration. The coast has its own geographical space, including Neri's cottage, the beach, a sheltered cove, the covered market and Pax's home. The established homes and public buildings remain recognizable. Map connection descriptions still come from the actual doorway graph, rather than inferred proximity in the illustration.

## Outdoor backgrounds

| Scene | Revised artwork |
| --- | --- |
| Park | Separate southern town and beach approaches; existing pond, benches and north/side openings retained. The reading pavilion remains a game overlay. |
| Beach | Town approach, market promenade and a distinct headland boardwalk toward the cove. |
| Lantern Market | Open seaside and inland arcade ends, with a clear foreground concourse. |
| Second Street | Southern market branch framed separately from its left/right cross street. |

These scenes resolve through `townArtManifest.json`, so the phone destination cards and the actual scene renderers use the same new backgrounds. Original artwork remains on disk. Each scene keeps its previous pixel dimensions and aspect ratio; the overview is 1536 × 1024.

The main street, square, Garden Lane, Workforce Lane, Coffee Lane and swimming cove were visually reviewed and retained: their existing open paved streets or sandy shoreline already provide space for their connections.

## Deferred controls and travel alignment

The artwork pass left doorway, transition-arrow, collision and route coordinates unchanged; eight relevant files were hashed before installation and checked afterward. The subsequent [transition audit](transition-audit.md) now aligns the arrows, door highlights, coast thresholds and boardwalk walkable bounds, with all connections tested in both directions.

## Validation

- 12 town-map tests passed: all destinations, doorway-derived connections, panning, camera behavior and existing controls.
- Live browser review: 30 markers, no label overlaps or clipping at default zoom; five mapped backgrounds loaded; destination selection and zoom worked; phone viewport pans in both axes; no page errors.
- Production build passed, with the existing large-bundle warning.
- Broader `town-art.test.cjs`: two passed, one failed because the existing logical alias `./companion-room/portraits/gem-fullbody-v1.webp` has no source file. Its redirected target exists. This alias was not changed by the map pass; the test requires even redirected legacy source files to exist.

## Art records and preview

Generated with the built-in image tool. Exact prompts, references and generated source paths are in `work/town-events/overworld-paths-v1/generation.json`. That folder also contains source PNGs, installation hashes, the browser check, the labelled overview and a review page (`review.html`, served through Vite). Installed artwork is in `public/companion-room/overworld-paths-v1/`.
