# Small activities with owned home improvements

All ten characters can choose an optional quiet desk session using an improvement they actually bought and installed:

- Desk lamp: read for a little while, or write a few quiet notes.
- Ceramic planter: check its leaves.
- Wooden bookends: tidy the books between them.

The character's own model chooses a supplied activity or null. The choice includes their recorded reason for the item and current free-time direction. A rest or project intention keeps priority. No activity is available for unpaid goals, unplaced purchases, another character's furniture, or removed ownership evidence.

## Daily rhythm and limits

Planter checks fit daytime home opportunities before 20:00. Lamp reading, note writing, and book tidying fit evening opportunities from 18:00. Every use must fit the character's existing home schedule and the following two minutes. Work, outings, visits, gatherings, town events, other interactions, and sleep keep priority. Uses stop being eligible before 21:40, leaving the existing 21:45 wind-down and bedtime routines intact.

There is at most one model attempt per owner per hour, at least four hours between completed uses, and at most one use of a particular item per town-calendar day. These limits survive reopening. Ordinary home activities continue between these moments; the new choices do not replace the town schedule.

## Walking, appearance, and dialogue

The character pauses their native home actor, walks normally to the desk approach, and spends thirty visible seconds reading/writing or twelve seconds checking/tidying. Mana's approach follows her editable desk; other homes use reachable desk-floor approaches. Existing reading and thinking artwork is reused. The character then walks back to the original paused feet before normal activities resume, avoiding a duplicate sprite or a handoff teleport.

While actually using the item, the lamp gains a warm glow, the planter has a gentle leaf-check sway, and the bookends have a small tidy motion. Reduced-motion preferences keep the static highlight. Inspecting the item shows **In use now**. A short own-model thought can refer to the real activity and original choice reason when the character is in view. It cannot claim a finished book, project, visitor, gift, harvest, or plant growth.

## Completion and interruption

Only elapsed active simulation time at the actual desk counts. Movement, blocked routes, hidden scenes, app suspension, changed priorities, or missing item evidence end an unfinished session and return the character to their usual home position. Long clock gaps never backfill completion. Transient sessions are not restored after reopening.

Completed quiet uses persist in a bounded 120-record history. They enter ordinary activity history for diary context and appear as **Last quiet use** under that item's phone Wallet entry. They do not buy anything, earn money, advance projects, fabricate shared memories, or force a limited core memory.

## Verification

`tests/home-furniture-activities.test.cjs` checks ownership and placement evidence, activity/time choices, work and wind-down priority, rest/project preferences, persisted limits, actual walk/use/return cycles for every character, interruptions and stale model replies, unchanged wallets, and item feedback only during real use. The existing full suite checks compatibility with home visits, savings, schedules, and other activities.
