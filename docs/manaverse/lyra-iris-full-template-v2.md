# Lyra and Iris full adult chibi templates

Both profiles specify adult, without a numeric age. Their new twenty-slot sets use Luna's shared layout and the common 443px canvas, 420px standing silhouette and floor at 435px. Whole-canvas width matches Luna, Mana, Mira and the twins; no per-map scaling override was added.

Each set contains idle, blink, thought, wave, read, sketch, work, window pause, extended side sleep, drag, seated rest, personal play and eight walk drawings at 90ms. Walk halves were generated separately, then the passing poses were compared side by side to check opposite foot lifts. Lyra's bottle activity uses her new bottle drawing. Iris keeps her writing and paper-flower mannerisms. Ordinary walking uses empty hands.

Artwork was created with the built-in ImageGen tool. Prompts are retained in `lyra-iris-template-v2-prompts.json`; source sheets, normal/slow loops, opposite-leg comparisons, full-pose sheets and bedroom renders are in `work/town-events/lyra-iris-templates-v2`. Packaging crops complete figures from clear gutters, registers/scales them uniformly and encodes transparent lossless WebP. It does not synthesize limbs or repaint artwork.

Current assets are in `public/companion-room/lyra-template-v2` and `public/companion-room/iris-template-v2`. Their two `*-full-template-v2.json` manifests contain source mappings and asset hashes. Existing art is retained for history. Validation covers shared age scale, pose and legacy aliases, automatic blink, eight-frame timing, facing, hidden/reduced-motion behavior, map portrait loading and bedroom placement. Motion quality remains reviewable in the supplied normal and slow previews.
