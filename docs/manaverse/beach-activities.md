# Beach activities and the shore journal

At Shellglass Beach, Aishi can walk to one of three places and take part in a short activity: observe the rock pools (12 seconds), sketch the shore (20 seconds), or clear the three visible paper scraps beside the path (12 seconds). These are solo player activities, not claims that Neri or other residents joined in.

A completed observation records a shore note without collecting wildlife or inventing a species. A completed sketch adds a small line study of the shore and lighthouse to the journal. Beach care removes the three displayed scraps for that town day. No coins, purchases, gifts or relationship credit are granted. Each activity can be recorded once per town day.

The Shore journal app in Aishi's phone keeps completed notes and sketches after leaving the beach and reopening. Existing saved data is preserved. Active attempts are deliberately not restored as completions. Up to 120 validated entries are retained; unknown activities, unfinished durations, duplicate IDs and inconsistent date/time-zone records are rejected.

Participation only advances through small, visible, stationary ticks at the activity point. Walking, leaving, diving out, hiding the app, opening the phone, a long suspended tick, bad-weather shelter or a date/time-zone change cancels the attempt. The active player uses the existing thinking, sketching and working drawings. Accepted walking frames and Mana's modular fittings were not edited. The existing idle/blink fallback remains unchanged when no solo activity is active.

A related travel interruption check exposed a delayed first-frame crossing after a long pause. The player walker now rejects that initial gap as well, while retaining the existing handling for animation-frame timestamps that slightly precede the click.

Validation: production build passed; 44 focused beach, market, map, camera and travel checks passed. The browser exercised actual player travel, movement interruption, a quick phone open/close interruption, all three timed completions, the visible removal of scraps, the sketch in the phone journal and a reload retaining all three records without changing coins. Reports and previews are under `work/town-events/beach-activities-v1/`. Browser tests used isolated saves.
