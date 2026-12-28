# Coffee twins: shared full template

Git Coffee and Office Coffee retain their profile ages of 9–10 and use the rightmost older-child anatomy reference. Both have a 350px standing silhouette on the shared 443px canvas, with a common floor at 435px. Mana and Mira remain 300px; Luna remains 420px. The renderer uses the same whole-canvas width, so relative age height is baked into the artwork.

Each twin has the shared twenty slots: idle, blink, think, wave, read, sketch, work, window, sleep, drag, rest, play, and eight walk phases at 90ms. Walking uses complete generated full-body drawings with free hands and arm swing. Git carries no coffee cup. Office keeps her satchel but puts the notebook away while walking. Drag poses have no comic icons. Sleeping artwork is extended horizontally and angled on the bed by the existing display placement.

Sources and prompts were generated with the built-in ImageGen tool. Packaging only crops clear gutters, uniformly scales/registers complete figures, pads transparent canvases and encodes lossless WebP. The source sheets and previews are retained in `work/town-events/coffee-templates-v2`; final complete assets are in `public/companion-room/git-coffee-template-v2` and `public/companion-room/office-coffee-template-v2`. Prompts are in `coffee-template-v2-prompts.json`; per-frame hashes and mappings are in the two `*-full-template-v2.json` manifests.

Validation: twenty complete frames per twin, profile/drag/blink aliases, shared age scale, eight-frame loops, 90ms timing, facing, hidden/reduced-motion behavior, and bedroom renders. These checks validate wiring and playback; visual motion quality is reviewed through the normal and slow previews.
