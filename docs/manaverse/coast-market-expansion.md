# Coast and market expansion

Shellglass Beach connects to the park and Lantern Market; the covered market also connects to Second Street. Both residents have separate homes and map markers. The swimming cove is reached from the beach. Dive in, follow the park beach exit, enter the cove, then choose **Swim in the cove** or click the water. Arrow keys work in water. Choose **Return to the shore** to walk again.

Neri (27, female) keeps the shore and labels shell observations; she hums because she cannot whistle. Pax (31, male) tends the covered market, reuses ribbons and sometimes apologizes to bumped displays. Both have public phone profiles, portraits, eight-frame walks, personal action sets, home sleep, memories, conversations, interests, days off and real travel routes. Their AI cannot invent purchases, rescues or completed gifts.

Art uses Luna and Lyra as chibi references and the established town interiors as room references. Portraits use natural adult cel-shaded proportions. New sprite figures are registered on a 443px canvas with a 420px standing figure. Walking uses complete generated frames, never spliced limbs. Mana's saved modular fittings and approved walk were not changed.

Beach and cove visits now use the saved wardrobe: entering the coast selects an eligible owned swimsuit and leaving restores the resident’s land outfit. Swimming uses the registered swim animation; see `wardrobe-and-swimming.md` for catalog coverage and known gaps. The market is a covered arcade of small shops. Browsing, stock, purchases and phone-bag behavior are documented in `market-shops.md`. The overview retains its painted illustration with the added destinations and home markers.

## Room cleanup

The built-in image editor removed the outer cream backgrounds from both rooms, and removed Pax's standalone foreground door. Alpha transparency was verified after lossless WebP conversion. Navigation arrows remain separate interactive controls. Furniture and sleep anchors were reviewed again in the renderer.

Installed files: `public/companion-room/coast-market-v1/neri-home.webp` and `pax-home.webp`. Original room assets remain in the work folder as `*-home-before-cleanup.webp`.

Final prompt set used with the built-in image tool:

- Neri: Remove ONLY the pale cream outer backdrop outside the isometric room silhouette, replacing it with genuine alpha transparency. Keep the entire room, floor diamond, walls, furniture, window view, bed, original bold cel-shaded linework, exact camera, geometry, colors and positions unchanged. Preserve the original 1536 by 1024 canvas and edge placement. The cream interior walls must remain opaque. No room redesign, no objects added, no characters, no drop shadow outside the room. Output the same complete room as a transparent-background cutout.
- Pax: Remove the standalone foreground wooden door and its teal arched frame at lower right completely; restore the continuous checker-patterned floor edge where it was occluded. Remove the pale cream backdrop OUTSIDE the isometric room silhouette and make it genuinely alpha transparent. Keep the entire room floor diamond, all walls, furniture, bed, shelf, armchair, window view, bold cel-shaded linework, exact camera, colors and all other positions unchanged. Preserve original 1536 by 1024 canvas and room edge placement. Interior walls stay opaque. Do not add a replacement door or doorway, characters, exterior shadows, or redesign anything. Output the complete room as a transparent cutout.

## Checks

Production build passed. 141 focused checks passed, plus the updated 29-check workforce/phone suite (overlaps the focused set). Browser checks exercised the real player hook, scene components and actors without touching the live save: connected travel, entering water, keyboard swimming, blocked rocks, returning to shore, both homes, bedroom sleep and profile rendering; no page errors or missing image responses. All 40 map routes were audited. An earlier whole-repository test run had failures; this is not a claim that every historical test now passes.

Preview assets and logs live in `work/town-events/coast-market-expansion-v1/`. Source output IDs and installed asset checksums are in `coast-market-expansion-v1.json`.

Beach activities and the saved phone shore journal are documented in `beach-activities.md`.

Adult residents can choose free-afternoon visits to the beach and market; see `resident-destination-outings.md`.

Resident-led group trips and accompanying adults for children are documented in `destination-group-outings.md`.

## Coast Lane apartment growth

Coast Lane reserves eight private apartments per floor. Seven residents currently occupy the first floor, leaving one first-floor apartment open; more can join before the stair opens the second floor. Tavi’s manager suite is separate from the tenant apartments. The second floor uses the established lobby layout, and its residents receive their own room doors and travel routes. Capacity is sixteen apartments across two floors, plus Tavi’s separate suite.

Coast residents are registered in `src/core/coastResidents.ts`; adding a resident there feeds the shared profile, schedule, map, door and home routing. The resident still needs their own approved room art and full sprite set before being considered complete. Existing saves record which residents were already in town. A newly registered resident is queued once, waits for an available moment in their schedule, walks into the assigned lobby, and records arrival in the save. Work, gatherings, events, player-led actions and interruptions keep priority. Neighbors are not forced into a greeting or a memory that was never observed.

The pre-growth six-person roster remains the migration baseline, so even a save that skips this update can recognize later additions without treating existing residents as new. Arrival records survive save and reload and do not replay once completed.
