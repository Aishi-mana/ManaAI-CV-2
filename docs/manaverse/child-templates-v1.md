# Mana and Mira: first child template batch

Historical first draft. Superseded by `child-templates-v2.md`, which follows the user's middle-child proportion guide and bakes relative height into the shared frame.

Both residents retain their seven-to-eight-year-old profiles and use the approved Luna layout with child anatomy: rounded faces, short limbs and the existing 144-pixel visible town height, compared with the adults' 160 pixels. The new opaque standing bounds are recorded in the common sizing manifest, so transparent padding cannot silently change their scale.

Mira has twenty cells: idle, blink, thought, wave, reading, sketching, leaf exploration, window gaze, sleep, drag, rest, paper-star play and eight walk phases. Mana has the same twenty slots with star-book reading, star sketching, toy-gear exploration and robot play, plus two watering frames and two seated chair-nap frames. Their bed poses use full-length pajamas and socks, no shoes/headphones, with relaxed legs and a small pillow.

Walks retain the approved low-step eight-phase structure at 90 ms per frame. This cadence is shared across the town renderer and Mana's separate bedroom movement path. Idle/blink and existing pose routes retain their normal timing. Props are removed during walking. Mira's asleep sprite uses her measured mattress transform. Mana's bed drawing follows the movable bed's position and mirroring; that display transform does not change her saved location or navigation. Chair naps use separate seated artwork rather than the reclining bed pose.

Final individual cutouts and atlases are under `public/companion-room/mana-template-v1` and `public/companion-room/mira-template-v1`. Pose order, source registration, dimensions and hashes are recorded in the corresponding `mana-full-template-v1.json` and `mira-full-template-v1.json`. `child-template-prompts-v1.json` records the built-in ImageGen prompts and references. Packaging only extracts, uniformly scales, registers, pads and losslessly encodes complete generated figures.

Review posters and walk/blink loops are in `work/town-events/child-templates-v1/{mana,mira}`. `scripts/inspect-child-templates.cjs` exercises the actual town sprite components in an isolated browser profile, including eight-frame playback, facing, hidden/reduced-motion handling, pose routes, bedroom screenshots and a size comparison with Luna. Unit tests cover the complete asset set, legacy aliases, child calibration and moved/mirrored mattress placement. The fixture does not load a user save.

Luna's approved artwork and the rest of the cast remain unchanged. Review this batch before continuing to other residents.
