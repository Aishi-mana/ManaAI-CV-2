# Transition audit

## Door highlights

Neri's exterior door was using a highlight centred at 22% of the beach width, while the revised painted door is at 18%. Pax's door also moved with the market revision. Both doorstep positions and highlights now match their current artwork.

`src/core/manaverseDoors.ts` records painted bounds separately from walkable doorstep points. `ManaverseDoor` uses one bottom-centred positioning rule across neighborhood homes, the main street, Town Hall, Second Street, the Coffee twins' bedroom doors, Mira's door, and office interiors. Angled doors use outlines matching the wall perspective. Pantry/rest-area arch highlights extend to the top of the opening. Door buttons support panning without entering when dragged, plus native keyboard activation and focus highlights.

## Arrow directions and path alignment

Each side of a connection now has its own direction measured against its scene opening. Reversing the arrow from the other map was wrong when the camera changed: the park's street entrance is at the bottom, Coffee Lane is reached through Workforce Lane's foreground, and both Workforce Lane's Second Street exit and Second Street's Workforce Lane exit are on the right in their respective scenes.

Beach-to-market now sits on the promenade. Beach-to-cove sits on the upper headland boardwalk, with a bounded walkable corridor following the timber. It does not enable walking over surrounding water or rocks. Returning from the cove points down through its sandy foreground opening. Doorways, actor arrivals and arrows still share the same physical transfer points.

## Whole-town travel verification

- 40 maps, 42 connections, 84 directed crossings.
- Every arrival/threshold can reach every other threshold on its scene: 204 distinct cross-scene local routes, plus threshold checks.
- Browser traversal clicks the rendered controls and uses the production player movement/arrival hook. It traverses every connection in both directions on desktop and narrow viewports, with no page errors.
- Production outdoor, workforce-home, garden, resident-room and office renderers are mounted in an isolated review page. Mana's two movable rooms use fixtures with their default furniture and the same production movement geometry. The audit does not change user saves or start AI conversations.
- A normal-speed boardwalk walk is cancelled, resumed and completed, followed by a successful return to shore. Most exhaustive crossings use reduced-motion mode so all routes can be checked quickly.
- Regression tests cover interruption, late/hidden movement frames, changed room furniture, blocked travel, scene panning and door activation. An outdated wardrobe dependency mock was repaired so the existing interruption tests run again.
- The supported default room geometry is covered; arbitrary user-generated backgrounds and future artwork still need their own placement review.

## Review files

`work/town-events/transition-audit-v1/` contains the route report, desktop/phone browser reports, the review fixture, and screenshots of the actual highlighted controls. `browser.cjs` runs the full crossing tour. `audit.cjs` checks all threshold routes. No character artwork or accepted animation was changed.

## Coast interaction layout

Beach activities, the shore journal and market shops no longer occupy rows beneath the scene. Painted objects are keyboard-accessible hotspots: the beach's shell stall, rock pools, bench and scraps; the market's clothes, ribbons, paper and keepsake displays. Menus open only on interaction, close with Escape or Close, and restore focus. Choosing a walking destination or starting a shore activity closes the menu to show the scene. An active activity remains mounted while its menu is closed and still cancels correctly when leaving the beach.

The cove's swimming and shore actions also live on the water/sand instead of a fixed bottom panel. Dragging over hotspots pans without opening them. The phone map's outfit-shop shortcut visits the market without opening a shop automatically. Thread & Tide's walking target now matches the painted clothing stall at (42, 76).

### Pane containment correction

The first interaction-menu implementation used `document.body` and the browser's native modal layer. That kept map dimensions stable but wrongly covered and blocked the adjacent chat. It has been replaced with an absolute overlay portalled into the owning `.companion-room`, sized against that pane instead of the browser viewport. Only that pane receives a backdrop. No app-wide native modal or document inert state is used. A paint boundary on Manaverse also contains fixed descendants.

The decoration editor and interactive resident-chat portal were also moved from the document body into their owning pane; resident-chat coordinates are converted from screen to pane space. The existing Mana/Aishi phone and keepsake overlays already target the owning room. Noninteractive speech/drag visuals are not menu surfaces.

`work/town-events/coast-interactions-v1/check.cjs` now exercises production components in a split Manaverse/chat layout: initially hidden menus, object selection, invariant map dimensions, Escape/focus restoration, walking/start behavior, no automatic reopening, narrow-screen bounds, direct cove interactions, phone apps, resident chat, the decoration editor, and resizing an open menu. It verifies that the chat input and button remain operable while each menu is open. Eight browser checks passed without page errors.

`app-check.cjs` additionally runs the complete application entry point in an isolated browser context. It selects Room + Chat, uses Mana's phone map to visit the beach and market, opens both menus, verifies pane bounds and types/clears an unsent chat draft. It also switches an open menu to All three and back. All four checks passed without page errors; screenshots are `full-app-beach.png` and `full-app-market.png`.

43 focused camera, map, coast, wardrobe and transition tests passed, plus the decoration editor history/copy/rotation test. The production build passed with its existing bundle-size warning. User saves and actual messages were not modified.
