# Luna and Mira’s house, office routines, and character scale

## Connected home

Luna’s main room now has an obvious crescent-marked wooden interior door, open toward Mira’s room. Mira’s side now uses a clear lower-left floor exit instead of a painted doorway. Luna’s painted door is clickable; the bedroom’s return arrow leads back through the same navigation connection.

The shared passage leaves Luna’s room at (87, 65) and enters Mira’s room at (42, 94). Walkers and the player still share that one pair of entry/exit points. The new room art is versioned so an already-open app does not retain the old backgrounds from its image cache. Existing converted artwork stays available for migration integrity.

Mira’s bed is a smaller low wooden single bed, with a clear mattress, one pillow, and a thin yellow quilt at the foot. Luna’s bed was shortened to make a clear aisle to the new doorway. Both sleep anchors and Luna’s bedside walking approach were realigned; bed-and-sprite previews were visually inspected. Mira’s sleeping sprite was cleaned of a stray red line.

## Office positions

The shared office geometry now reserves separate reachable desk approaches for Orion, Atlas, Iris, Nova, Mana, and Lyra. The four workforce members use the back row; Mana and Lyra use distinct points on the helper row. All use the same saved furniture layout and actor depth calculation. Reserved points avoid overlapping and recalculate for a new edited layout. The desk-row captions that always said Mana or Lyra were removed because those labels looked like actual character locations.

## Scheduled help and leadership

Mana’s weekday office visit is 10:00–11:00, rather than the whole morning. She spends the earlier morning at home and returns to her living space afterward, using the existing walking and transfer routines. Weekends retain their existing leisure schedules.

Lyra has weekday office sessions 09:00–11:30 and 13:30–16:00. The lunch break and weekend leisure remain available. Her scheduled controller captures actual home feet, walks every door to the office, uses her reserved desk, and walks back before handing control to the native library routine. Hidden/paused time is not observed work. Work only earns wages while she is physically stationary at the desk. Visits, gatherings, and phone hangouts respect office availability; no model statement is treated as arrival or completed work.

## Character sizes

All world CharacterGesture actors and Aishi’s avatar share a sizing rule, applied with the scene zoom. Different transparent canvas padding is accounted for: legacy adult canvases use 152 px, newer adult canvases 147 px, and Mana/Mira 140 px. This produces approximately 141 visible pixels for adults and 131 for the children at 100% zoom. Mana’s own bedroom and living space retain their original 19%-of-room scale to match the furniture; the shared map sizing does not override it. Existing sleeping-pose geometry keeps its separate bed alignment. Movement, feet, pathfinding, and full-body diary portraits are unchanged by this render sizing.

## Validation

Checks cover reserved desk separation/reachability with moved furniture, one-hour Mana office days, Lyra’s work/lunch/weekend boundaries, her actual outbound/return passages and hidden-app pause, both bedroom doorway directions, sleep approach reachability, and world sprite scale. The full suite and production build are run after integration. Live UI and AI wording remain for observation in the running app. No development server was launched for this work.

Mira’s foreground return arrow points southwest. Luna’s painted moon door is the clickable entrance to Mira’s bedroom, without a duplicate transfer arrow.
