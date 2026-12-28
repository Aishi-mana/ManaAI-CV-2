# Aishi sprite requirements

User requirements, reaffirmed 2026-12-04:

- Finish the correction through concrete work; acknowledgements alone are not progress.
- Preserve original Aishi identity: silver hairstyle and ahoge, face/expression, gray eyes, asymmetric hoodie sleeve buckles, gray sleeve stripe, blue X marks and zipper accents, cream shirt/pendant, original cargo pouch and boots. Do not invent a different character or feminize/de-age him.
- Use Luna and Lyra's actual sprite rendering and adult chibi head/body balance. Do not retain a tiny head; do not substitute an oversized baby head on a tiny torso.
- Keep shared adult overall height. Enlarging the entire figure by20% was explicitly rejected as making him a giant.
- Extra transparent canvas may accommodate the ahoge; padding must not shrink the visible character.
- Show a direct side-by-side comparison with Luna and Lyra, feet aligned at shared adult height, after each standing revision. Clearly identify a rejected candidate; do not treat tests as proof of artistic match.
- Obtain standing-preview acceptance before generating the full set or installing replacement Aishi assets.
- Future walk: short steps, low foot lifts, very small smooth arm motion near hips, steady head. No body-part cutting/reattaching.
- Approved standing reference: `work/town-events/aishi-standing-v15/aishi-standing.png`. The user accepted this head/body balance. Preserve it for the full set.
- Supply the actual Luna eight-frame walk reference when generating; a standing reference alone is insufficient. Show all eight Aishi walking frames and an animated preview before installation.
- Verify anatomical leg identity: the blue thigh pouch and X-marked boot must alternate between the forward and backward leg positions. Repeated same-leg-leading frames fail review even when all eight files differ.

Original identity: public/companion-room/chibi-template-v1/aishi/aishi-idle.webp

Style references: public/companion-room/luna-template-v1/luna-idle.webp and public/companion-room/lyra-template-v3/lyra-idle.webp.

Installed on 2026-12-05 after explicit user approval: `public/companion-room/aishi-template-v2/`. Twenty slots use the accepted action sheet, accepted eight-frame walk and accepted `sleep-carry-v2.png` corrections. The walk retains its original order and 120 ms timing. Player rendering uses individual images and the shared walking clock rather than the old two-frame atlas. See `aishi-full-template-v2.json` for source hashes and packaged asset hashes.
